/**
 * Xportly v2.0 — Unified Background Service Worker
 * Handles both Canva (image optimization) and Freepik (webhook upload) workflows
 */

// ===================== SHARED STATE =====================
let offscreenDocumentCreated = false;

// ===================== CANVA STATE =====================
let capturedImages = [];
let capturedImageData = null;

// ===================== FREEPIK STATE =====================
const IMAGE_EXTENSIONS = [".png", ".jpg", ".jpeg", ".webp", ".svg"];
const pendingDownloads = new Set();
const DEFAULT_WEBHOOK = "https://flow.intern-studio.com/webhook/freepik-upload";
const DEFAULT_ROWS = "https://flow.intern-studio.com/webhook/freepik-rows";

// ===================== SHARED HELPERS =====================
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function extractFilename(str) {
  // Try to get filename from path (e.g. "My Design.png" → "My Design")
  const decoded = decodeURIComponent(str || "");
  // Match last path segment with image extension
  const match = decoded.match(/([^\/\\]+)\.(png|jpg|jpeg|webp|zip)/i);
  if (match) return match[1].trim();
  // Fallback: last path segment without extension
  const parts = decoded.replace(/[?#].*$/, "").split(/[\/\\]/);
  const last = parts[parts.length - 1]?.trim();
  if (last && last.length > 1) return last.replace(/\.\w+$/, "");
  return "canva-export";
}

// Dedup tracker for background-level downloads
const bgUsedNames = new Map();
function dedupFilename(name) {
  if (!bgUsedNames.has(name)) {
    bgUsedNames.set(name, 1);
    return name;
  }
  const count = bgUsedNames.get(name);
  bgUsedNames.set(name, count + 1);
  return `${name}_${count}`;
}

function isImageFile(filename) {
  return IMAGE_EXTENSIONS.some((ext) => (filename || "").toLowerCase().endsWith(ext));
}

function getFilename(filepath) {
  if (!filepath) return `freepik_${Date.now()}.png`;
  const parts = filepath.replace(/\\/g, "/").split("/");
  return parts[parts.length - 1] || `freepik_${Date.now()}.png`;
}

// ===================== OFFSCREEN MANAGEMENT =====================
async function ensureOffscreenDocument() {
  if (offscreenDocumentCreated) return;
  try {
    await chrome.offscreen.createDocument({
      url: "offscreen.html",
      reasons: ["BLOBS"],
      justification: "Image processing and format conversion",
    });
    offscreenDocumentCreated = true;
  } catch (error) {
    if (!error.message.includes("already exists")) throw error;
    offscreenDocumentCreated = true;
  }
}

async function closeOffscreenDocument() {
  if (!offscreenDocumentCreated) return;
  try {
    await chrome.offscreen.closeDocument();
    offscreenDocumentCreated = false;
  } catch (e) {}
}


// =============================================================
// CANVA — Download interception & image processing
// =============================================================
chrome.downloads.onCreated.addListener(async (downloadItem) => {
  const url = downloadItem.url || "";
  const filename = downloadItem.filename || "";
  const mime = downloadItem.mime || "";

  // --- CANVA downloads ---
  const isCanvaDownload =
    url.includes("canva") ||
    url.includes("export-download") ||
    downloadItem.referrer?.includes("canva");

  const isImage =
    mime.startsWith("image/") ||
    /\.(png|jpg|jpeg|webp)$/i.test(filename) ||
    /\.(png|jpg|jpeg|webp)$/i.test(url);

  const isZip =
    mime === "application/zip" ||
    mime === "application/x-zip-compressed" ||
    /\.zip$/i.test(filename) ||
    /\.zip$/i.test(url);

  if (isCanvaDownload && (isImage || isZip)) {
    console.log("[XP-BG] Canva download intercepted", isZip ? "(ZIP)" : "(Image)");
    try {
      await chrome.downloads.cancel(downloadItem.id);
      chrome.downloads.erase({ id: downloadItem.id });
    } catch (e) {}

    try {
      const response = await fetch(url);
      if (response.ok) {
        const blob = await response.blob();
        if (isZip || blob.type === "application/zip") {
          await handleCanvaZip(blob, extractFilename(filename || url));
        } else if (blob.size > 5000) {
          await handleCanvaSingleImage(blob, extractFilename(filename || url));
        }
      }
    } catch (e) {
      console.log("[XP-BG] Fetch error:", e.message);
    }
    return;
  }

  // --- FREEPIK downloads (legacy fallback via download listener) ---
  // Handled in onChanged listener below
});

// Canva download change listener
chrome.downloads.onChanged.addListener(async (delta) => {
  if (!delta.state || delta.state.current !== "complete") return;
  const downloadId = delta.id;
  if (pendingDownloads.has(downloadId)) return;

  const onFreepik = await isActiveTabFreepik();
  if (!onFreepik) return;

  const config = await chrome.storage.local.get(["fpkEnabled"]);
  if (!config.fpkEnabled) return;

  const [item] = await chrome.downloads.search({ id: downloadId });
  if (!item || !item.filename || !isImageFile(item.filename)) return;

  pendingDownloads.add(downloadId);
  setTimeout(async () => {
    await processFreepikDownload(item);
    pendingDownloads.delete(downloadId);
  }, 500);
});

async function handleCanvaSingleImage(blob, filename) {
  const base64 = await blobToBase64(blob);
  const dedupedName = dedupFilename(filename || "canva-export");
  const imageData = {
    id: Date.now(),
    base64,
    originalSize: blob.size,
    mimeType: blob.type || "image/png",
    filename: dedupedName,
    width: 0,
    height: 0,
    timestamp: Date.now(),
  };
  capturedImages = [imageData];
  capturedImageData = imageData;
  await chrome.storage.session.set({ capturedImages });
  chrome.action.setBadgeText({ text: "1" });
  chrome.action.setBadgeBackgroundColor({ color: "#3b82f6" });
  notifyCanvaTabs(capturedImages);
}

async function handleCanvaZip(blob, zipFilename) {
  try {
    await ensureOffscreenDocument();
    const base64Zip = await blobToBase64(blob);
    const result = await chrome.runtime.sendMessage({
      target: "offscreen",
      type: "EXTRACT_ZIP",
      data: { base64Zip, zipFilename },
    });
    if (result.success && result.images.length > 0) {
      capturedImages = result.images.map((img, index) => ({
        id: Date.now() + index,
        ...img,
        filename: dedupFilename(img.filename || `canva-export`),
        timestamp: Date.now(),
      }));
      capturedImageData = capturedImages[0];
      await chrome.storage.session.set({ capturedImages });
      chrome.action.setBadgeText({ text: String(capturedImages.length) });
      chrome.action.setBadgeBackgroundColor({ color: "#3b82f6" });
      notifyCanvaTabs(capturedImages);
    }
  } catch (e) {
    console.error("[XP-BG] ZIP extraction error:", e);
  }
}

async function notifyCanvaTabs(images) {
  try {
    const tabs = await chrome.tabs.query({ url: "*://*.canva.com/*" });
    for (const tab of tabs) {
      chrome.tabs.sendMessage(tab.id, {
        type: "SHOW_OVERLAY",
        data: images.length === 1 ? images[0] : null,
        images,
      }).catch(() => {});
    }
  } catch (e) {}
}

async function processCanvaImage(options, imageId) {
  let imageToProcess = capturedImageData;
  if (imageId && capturedImages.length > 0) {
    imageToProcess = capturedImages.find((img) => img.id === imageId) || capturedImages[0];
  }
  if (!imageToProcess) {
    const stored = await chrome.storage.session.get("capturedImages");
    capturedImages = stored.capturedImages || [];
    imageToProcess = capturedImages.find((img) => img.id === imageId) || capturedImages[0];
  }
  if (!imageToProcess) return { success: false, error: "No image captured" };

  try {
    await ensureOffscreenDocument();
    return await chrome.runtime.sendMessage({
      target: "offscreen",
      type: "PROCESS_IMAGE",
      data: {
        base64: imageToProcess.base64,
        format: options.format,
        maxSizeKB: options.maxSizeKB,
        resizeWidth: options.resizeWidth,
        originalWidth: imageToProcess.width,
        originalHeight: imageToProcess.height,
      },
    });
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function downloadImage(base64, filename, mimeType) {
  try {
    const extMap = {
      "image/webp": "webp",
      "image/jpeg": "jpg",
      "image/png": "png",
      "application/zip": "zip",
    };
    const ext = extMap[mimeType] || "png";
    const safeName = (filename || "export")
      .replace(/[<>:"/\\|?*]/g, "-")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .substring(0, 100) || "export";

    const downloadId = await chrome.downloads.download({
      url: base64,
      filename: `${safeName}.${ext}`,
      saveAs: true,
    });
    setTimeout(() => closeOffscreenDocument(), 1000);
    return { success: true, downloadId };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

async function createZip(images) {
  try {
    await ensureOffscreenDocument();
    return await chrome.runtime.sendMessage({
      target: "offscreen",
      type: "CREATE_ZIP",
      data: { images },
    });
  } catch (error) {
    return { success: false, error: error.message };
  }
}


// =============================================================
// FREEPIK — Webhook upload helpers
// =============================================================
async function isActiveTabFreepik() {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    return tabs.some((t) => (t.url || "").toLowerCase().includes("freepik.com"));
  } catch {
    return false;
  }
}

async function getFreepikTabId() {
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const fpTab = tabs.find((t) => (t.url || "").toLowerCase().includes("freepik.com"));
    return fpTab?.id || null;
  } catch {
    return null;
  }
}

async function showFreepikModal(tabId, state, data) {
  if (!tabId) return;
  try {
    await chrome.tabs.sendMessage(tabId, { type: "showModal", state, data: data || {} });
  } catch (e) {
    console.warn("[XP-BG] Freepik modal send failed:", e.message);
  }
}

async function addFreepikHistory(entry) {
  const data = await chrome.storage.local.get("fpkHistory");
  const history = data.fpkHistory || [];
  history.unshift({ ...entry, timestamp: new Date().toISOString() });
  if (history.length > 50) history.length = 50;
  await chrome.storage.local.set({ fpkHistory: history });
}

async function processFreepikDownload(downloadItem) {
  const config = await chrome.storage.local.get(["fpkWebhookUrl", "fpkEnabled", "fpkSheetRowId"]);
  if (!config.fpkEnabled) return;

  const filename = getFilename(downloadItem.filename);
  const tabId = await getFreepikTabId();

  if (!config.fpkWebhookUrl) {
    await showFreepikModal(tabId, "error", { filename, message: "ยังไม่ได้ตั้งค่า Webhook URL" });
    return;
  }

  await showFreepikModal(tabId, "uploading", { filename });

  try {
    const fileUrl = "file:///" + downloadItem.filename.replace(/\\/g, "/");
    const response = await fetch(fileUrl);
    if (!response.ok) throw new Error(`Cannot read file (${response.status})`);
    const blob = await response.blob();

    const formData = new FormData();
    formData.append("data", blob, filename);
    formData.append("filename", filename);
    formData.append("source", "freepik-spaces");
    formData.append("timestamp", new Date().toISOString());
    if (config.fpkSheetRowId) formData.append("sheet_row_id", config.fpkSheetRowId);

    const webhookResp = await fetch(config.fpkWebhookUrl, { method: "POST", body: formData });
    if (!webhookResp.ok) throw new Error(`Webhook ${webhookResp.status}`);

    const result = await webhookResp.json().catch(() => ({}));
    await showFreepikModal(tabId, "success", { filename, driveLink: result.driveLink || "" });

    const stats = (await chrome.storage.local.get("fpkStats"))?.fpkStats || { sent: 0 };
    stats.sent += 1;
    stats.lastSent = new Date().toISOString();
    await chrome.storage.local.set({ fpkStats: stats });
  } catch (err) {
    console.error("[XP-BG] Freepik upload failed:", err);
    await showFreepikModal(tabId, "error", { filename, message: err.message });
  }
}

// =============================================================
// UNIFIED MESSAGE HANDLER
// =============================================================
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  handleMessage(msg, sender).then(sendResponse).catch((error) => {
    console.error("[XP-BG] Error:", error);
    sendResponse({ success: false, error: error.message });
  });
  return true;
});

async function handleMessage(msg, sender) {
  switch (msg.type) {
    // --- CANVA messages ---
    case "IMAGE_CAPTURED": {
      capturedImageData = {
        id: Date.now(),
        base64: msg.base64,
        originalSize: msg.originalSize,
        filename: dedupFilename(msg.filename || "canva-export"),
        mimeType: msg.mimeType,
        width: msg.width,
        height: msg.height,
        timestamp: Date.now(),
      };
      capturedImages = [capturedImageData];
      await chrome.storage.session.set({ capturedImages });
      return { success: true };
    }
    case "GET_CAPTURED_IMAGE": {
      if (capturedImages.length === 0) {
        const stored = await chrome.storage.session.get("capturedImages");
        capturedImages = stored.capturedImages || [];
        capturedImageData = capturedImages[0] || null;
      }
      return { success: true, data: capturedImageData, images: capturedImages };
    }
    case "PROCESS_IMAGE":
      return await processCanvaImage(msg.options, msg.imageId);
    case "DOWNLOAD_IMAGE":
      return await downloadImage(msg.base64, msg.filename, msg.mimeType);
    case "CLEAR_CAPTURED":
      capturedImageData = null;
      capturedImages = [];
      bgUsedNames.clear();
      await chrome.storage.session.remove("capturedImages");
      chrome.action.setBadgeText({ text: "" });
      return { success: true };
    case "REMOVE_IMAGE":
      capturedImages = capturedImages.filter((img) => img.id !== msg.imageId);
      capturedImageData = capturedImages[0] || null;
      chrome.action.setBadgeText({ text: capturedImages.length ? String(capturedImages.length) : "" });
      await chrome.storage.session.set({ capturedImages });
      return { success: true, images: capturedImages };
    case "CREATE_ZIP":
      return await createZip(msg.images);

    // --- FREEPIK messages ---
    case "getConfig":
      return await chrome.storage.local.get(["fpkWebhookUrl", "fpkRowsUrl", "fpkEnabled", "fpkStats"]);
    case "getHistory": {
      const d = await chrome.storage.local.get("fpkHistory");
      return d.fpkHistory || [];
    }
    case "addHistory":
      await addFreepikHistory(msg.entry);
      return { ok: true };
    case "incrementStats": {
      const stats = (await chrome.storage.local.get("fpkStats"))?.fpkStats || { sent: 0 };
      stats.sent += 1;
      stats.lastSent = new Date().toISOString();
      await chrome.storage.local.set({ fpkStats: stats });
      return { ok: true };
    }
    case "fetchRows": {
      const config = await chrome.storage.local.get(["fpkRowsUrl"]);
      const rowsUrl = config.fpkRowsUrl;
      if (!rowsUrl) throw new Error("ยังไม่ได้ตั้งค่า Rows URL");
      const resp = await fetch(rowsUrl);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      return { rows: data.rows || [] };
    }
    case "saveConfig":
      await chrome.storage.local.set({
        fpkWebhookUrl: msg.webhookUrl,
        fpkRowsUrl: msg.rowsUrl || "",
        fpkEnabled: msg.enabled,
      });
      return { ok: true };
    case "testWebhook": {
      const config = await chrome.storage.local.get(["fpkWebhookUrl"]);
      if (!config.fpkWebhookUrl) return { ok: false, error: "No webhook URL" };
      const canvas = new OffscreenCanvas(200, 200);
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#536dfe";
      ctx.fillRect(0, 0, 200, 200);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 20px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("TEST OK", 100, 105);
      const testBlob = await canvas.convertToBlob({ type: "image/png" });
      const formData = new FormData();
      formData.append("data", testBlob, "test_freepik_image.png");
      formData.append("filename", "test_freepik_image.png");
      formData.append("source", "freepik-spaces-test");
      formData.append("timestamp", new Date().toISOString());
      const resp = await fetch(config.fpkWebhookUrl, { method: "POST", body: formData });
      if (!resp.ok) throw new Error(`${resp.status}`);
      const result = await resp.json().catch(() => ({}));
      return { ok: true, result };
    }
    case "openSettingsModal": {
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      const tab = tabs[0];
      if (tab?.id) {
        await chrome.tabs.sendMessage(tab.id, { type: "showSettingsModal" });
      }
      return { ok: true };
    }

    default:
      return { success: false, error: "Unknown message type" };
  }
}

// =============================================================
// INSTALL — set defaults for both features
// =============================================================
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.get(["fpkWebhookUrl", "fpkRowsUrl"], (existing) => {
    const updates = {};
    if (!existing.fpkWebhookUrl) updates.fpkWebhookUrl = DEFAULT_WEBHOOK;
    if (!existing.fpkRowsUrl) updates.fpkRowsUrl = DEFAULT_ROWS;
    if (!existing.fpkWebhookUrl) {
      updates.fpkEnabled = true;
      updates.fpkSheetRowId = "";
      updates.fpkStats = { sent: 0 };
      updates.fpkHistory = [];
    }
    if (Object.keys(updates).length > 0) chrome.storage.local.set(updates);
  });
  chrome.storage.session.remove("capturedImages");
  console.log("[XP-BG] Xportly v2.0 installed/updated");
});

// =============================================================
// ICON CLICK — context-aware action
// =============================================================
chrome.action.onClicked.addListener(async (tab) => {
  const url = tab?.url || "";

  // On Canva — show overlay if images captured
  if (url.includes("canva.com")) {
    if (capturedImages.length === 0) {
      const stored = await chrome.storage.session.get("capturedImages");
      capturedImages = stored.capturedImages || [];
      capturedImageData = capturedImages[0] || null;
    }
    if (capturedImages.length > 0 && tab.id) {
      chrome.tabs.sendMessage(tab.id, {
        type: "SHOW_OVERLAY",
        data: capturedImages.length === 1 ? capturedImages[0] : null,
        images: capturedImages,
      }).catch(() => {});
    }
    return;
  }

  // On Freepik — show settings modal
  if (url.includes("freepik.com") && tab.id) {
    try {
      await chrome.tabs.sendMessage(tab.id, { type: "showSettingsModal" });
    } catch {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id },
        files: ["content-freepik.js"],
      });
      await chrome.scripting.insertCSS({
        target: { tabId: tab.id },
        files: ["freepik-modal.css"],
      });
      setTimeout(async () => {
        try {
          await chrome.tabs.sendMessage(tab.id, { type: "showSettingsModal" });
        } catch {}
      }, 300);
    }
    return;
  }
});

console.log("[XP-BG] Xportly v2.0 background started");
