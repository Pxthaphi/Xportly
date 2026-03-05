/**
 * Content Script — Freepik
 * Redesigned UX — Iconify Lucide icons · Clean layout
 */

// --- Inject main world script ---
const script = document.createElement("script");
script.src = chrome.runtime.getURL("injector-freepik.js");
script.onload = () => script.remove();
(document.head || document.documentElement).appendChild(script);

// --- Helpers ---
function getConfig() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: "getConfig" }, (resp) => {
      // Map unified storage keys to local names
      resolve({
        webhookUrl: resp?.fpkWebhookUrl || "",
        rowsUrl: resp?.fpkRowsUrl || "",
        enabled: resp?.fpkEnabled !== false,
        stats: resp?.fpkStats || { sent: 0 },
      });
    });
  });
}

async function fetchRows() {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ type: "fetchRows" }, (resp) => {
      if (resp?.error) reject(new Error(resp.error));
      else resolve(resp?.rows || []);
    });
  });
}

function formatSize(bytes) {
  if (!bytes || bytes < 1024) return bytes + " B";
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
  return (bytes / (1024 * 1024)).toFixed(2) + " MB";
}

// =============================================================
// Iconify Lucide SVG Icons (inlined for CSP safety)
// =============================================================
const ICONS = {
  x: '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18 6L6 18M6 6l12 12"/></svg>',
  image: '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15l-3.086-3.086a2 2 0 0 0-2.828 0L6 21"/></g></svg>',
  zap: '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/></svg>',
  folderOpen: '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m6 14l1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/></svg>',
  table: '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2V9M9 21H5a2 2 0 0 1-2-2V9m0 0h18"/></svg>',
  circleCheck: '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M21.801 10A10 10 0 1 1 17 3.335"/><path d="m9 11l3 3L22 4"/></g></svg>',
  circleX: '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="m15 9l-6 6m0-6l6 6"/></g></svg>',
  hash: '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 9h16M4 15h16M10 3L8 21m8-18l-2 18"/></svg>',
  newspaper: '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M15 18h-5m8-4h-8m-6 8h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-4 0v-9a2 2 0 0 1 2-2h2"/><rect width="8" height="4" x="10" y="6" rx="1"/></g></svg>',
  upload: '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="m16 6l-4-4l-4 4m4-4v8"/><rect width="20" height="8" x="2" y="14" rx="2"/><path d="M6 18h.01M10 18h.01"/></g></svg>',
  loader: '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 2v4m4.2 1.8l2.9-2.9M18 12h4m-5.8 4.2l2.9 2.9M12 18v4m-7.1-2.9l2.9-2.9M2 12h4M4.9 4.9l2.9 2.9"/></svg>',
  externalLink: '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 3h6v6m-11 5L21 3m-3 10v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>',
  fileImage: '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"/><path d="M14 2v5a1 1 0 0 0 1 1h5"/><circle cx="10" cy="12" r="2"/><path d="m20 17l-1.296-1.296a2.41 2.41 0 0 0-3.408 0L9 22"/></g></svg>',
};

function icon(name, size = 16) {
  return `<span class="fpk-icon" style="width:${size}px;height:${size}px;font-size:${size}px;">${ICONS[name] || ""}</span>`;
}

// =============================================================
// Modal System
// =============================================================
let _animInterval = null;

function removeModal() {
  if (_animInterval) { clearInterval(_animInterval); _animInterval = null; }
  const el = document.getElementById("fpk-drive-modal-overlay");
  if (el) el.remove();
}

function createOverlay() {
  removeModal();
  const overlay = document.createElement("div");
  overlay.id = "fpk-drive-modal-overlay";
  const modal = document.createElement("div");
  modal.id = "fpk-drive-modal";
  overlay.appendChild(modal);
  document.body.appendChild(overlay);
  return modal;
}

function closeBtn() {
  return `<button class="fpk-close-x" id="fpk-close-btn">${icon("x", 16)}</button>`;
}

function statusBadge(status) {
  const colors = {
    "not start": { bg: "#27272a", text: "#71717a", label: "ยังไม่เริ่ม" },
    pending: { bg: "#422006", text: "#fbbf24", label: "รอดำเนินการ" },
    in_progress: { bg: "#172554", text: "#60a5fa", label: "กำลังทำ" },
    completed: { bg: "#052e16", text: "#4ade80", label: "เสร็จแล้ว" },
    uploaded: { bg: "#052e16", text: "#34d399", label: "อัปโหลดแล้ว" },
  };
  const s = colors[status] || { bg: "#27272a", text: "#71717a", label: status || "-" };
  return `<span class="fpk-badge" style="background:${s.bg};color:${s.text};">${s.label}</span>`;
}

// =============================================================
// 1. Row Picker Modal
// =============================================================
function showRowPicker(rows, blob, filename, thumbUrl) {
  const modal = createOverlay();
  let rowsHTML = "";
  rows.forEach((r) => {
    const headline = r.headline || r.article || `Row ${r.id}`;
    const isDone = r.status === "uploaded" || r.status === "completed";
    rowsHTML += `
      <div class="fpk-row-item ${isDone ? "fpk-row-done" : ""}" data-id="${r.id}" data-label="${headline}">
        <div class="fpk-row-left">
          <span class="fpk-row-id">#${r.id}</span>
          <div class="fpk-row-info">
            <span class="fpk-row-headline">${headline}</span>
            ${r.subline ? `<span class="fpk-row-sub">${r.subline}</span>` : ""}
          </div>
        </div>
        <div class="fpk-row-right">${statusBadge(r.status)}</div>
      </div>`;
  });

  modal.innerHTML = `
    ${closeBtn()}
    <div class="fpk-header-section">
      ${thumbUrl ? `<div class="fpk-preview-thumb"><img src="${thumbUrl}" alt=""></div>` : ""}
      <div class="fpk-header-text">
        <div class="fpk-title">${icon("upload", 18)} เลือกปลายทาง</div>
        <div class="fpk-subtitle">เลือกแถวที่ต้องการอัปเดตรูปนี้ลงใน Google Sheet</div>
      </div>
    </div>
    <div class="fpk-file-chip">${icon("fileImage", 14)}<span>${filename}</span></div>
    <div class="fpk-divider"></div>
    <div class="fpk-row-list">${rowsHTML}</div>`;

  document.getElementById("fpk-close-btn").addEventListener("click", removeModal);
  modal.querySelectorAll(".fpk-row-item").forEach((el) => {
    el.addEventListener("click", () => {
      const rowId = el.dataset.id;
      const rowLabel = el.dataset.label;
      removeModal();
      startUpload(blob, filename, thumbUrl, rowId, rowLabel);
    });
  });
}

// =============================================================
// 2. Pipeline Progress Modal
// =============================================================
function createPipelineHTML(step, data = {}) {
  const steps = [
    { id: "freepik", icon: "image", label: "Freepik", color: "#3b82f6" },
    { id: "n8n", icon: "zap", label: "n8n", color: "#f43f5e" },
    { id: "drive", icon: "folderOpen", label: "Drive", color: "#22c55e" },
    { id: "sheet", icon: "table", label: "Sheet", color: "#10b981" },
  ];
  let nodesHTML = "";
  for (let i = 0; i < steps.length; i++) {
    const s = steps[i];
    const isDone = i < step;
    const isActive = i === step;
    const cls = ["fpk-node", isDone ? "done" : "", isActive ? "active" : ""].filter(Boolean).join(" ");
    const nodeColor = isDone ? "#22c55e" : isActive ? s.color : "#3f3f46";
    nodesHTML += `<div class="${cls}" style="--node-color:${nodeColor}">
      <div class="fpk-node-wrap"><div class="fpk-node-icon">${icon(s.icon, 20)}</div></div>
      <span class="fpk-node-label">${s.label}</span>
      ${isDone ? `<span class="fpk-node-check">${icon("circleCheck", 14)}</span>` : ""}
    </div>`;
    if (i < steps.length - 1) {
      const filled = i < step;
      const animating = i === step - 1 && step > 0 && step <= 3;
      nodesHTML += `<div class="fpk-pipe ${filled ? "filled" : ""} ${animating ? "animating" : ""}"></div>`;
    }
  }
  const msgs = ["เตรียมข้อมูล...", "กำลังส่งรูปไปยัง n8n webhook...", "n8n กำลังอัปโหลดเข้า Google Drive...", "กำลังอัปเดตลิงก์ใน Google Sheet..."];
  return `
    ${closeBtn()}
    <div class="fpk-progress-section"><div class="fpk-pipeline">${nodesHTML}</div></div>
    <div class="fpk-title">${data.title || "กำลังดำเนินการ..."}</div>
    <div class="fpk-subtitle">${msgs[step] || ""}</div>
    ${data.targetInfo ? buildTargetCard(data.targetInfo) : ""}
    ${data.filename ? `<div class="fpk-file-chip">${icon("fileImage", 14)}<span>${data.filename}</span></div>` : ""}
    <div class="fpk-step-counter">ขั้นตอน ${Math.min(step + 1, 4)} / 4</div>`;
}

function buildTargetCard(info) {
  if (!info || (!info.rowId && !info.rowLabel)) return "";
  return `<div class="fpk-target-card">
    ${info.rowId ? `<div class="fpk-target-item">${icon("hash", 14)}<span class="fpk-target-key">Row</span><span class="fpk-target-val accent">${info.rowId}</span></div>` : ""}
    ${info.rowLabel ? `<div class="fpk-target-item">${icon("newspaper", 14)}<span class="fpk-target-key">หัวข้อ</span><span class="fpk-target-val">${info.rowLabel}</span></div>` : ""}
  </div>`;
}

function showPipeline(data) {
  const modal = createOverlay();
  modal.innerHTML = createPipelineHTML(1, { ...data, title: "กำลังอัปโหลด..." });
  let step = 1;
  _animInterval = setInterval(() => {
    step++;
    if (step > 3) { clearInterval(_animInterval); _animInterval = null; return; }
    modal.innerHTML = createPipelineHTML(step, { ...data, title: "กำลังอัปโหลด..." });
  }, 1500);
}

// =============================================================
// 3. Success Modal
// =============================================================
function showSuccess(data) {
  const modal = createOverlay();
  modal.innerHTML = `
    ${closeBtn()}
    <div class="fpk-result-icon success">${icon("circleCheck", 32)}</div>
    <div class="fpk-title">อัปโหลดสำเร็จ</div>
    <div class="fpk-subtitle">รูปถูกส่งไป Google Drive และอัปเดต Sheet เรียบร้อยแล้ว</div>
    ${buildTargetCard(data.targetInfo)}
    ${data.filename ? `<div class="fpk-file-chip">${icon("fileImage", 14)}<span>${data.filename}</span></div>` : ""}
    <div class="fpk-actions">
      ${data.driveLink ? `<a class="fpk-btn primary" href="${data.driveLink}" target="_blank">${icon("folderOpen", 15)} เปิดใน Drive</a>` : ""}
      <a class="fpk-btn green" href="https://docs.google.com/spreadsheets/d/1ki-2C3I7w9P11nwh7X2uatYvwZJUF0-JljV2XXlN4OQ/edit?usp=sharing" target="_blank">${icon("table", 15)} เปิด Google Sheet</a>
    </div>`;
  document.getElementById("fpk-close-btn").addEventListener("click", removeModal);
}

// =============================================================
// 4. Error Modal
// =============================================================
function showError(data) {
  const modal = createOverlay();
  modal.innerHTML = `
    ${closeBtn()}
    <div class="fpk-result-icon error">${icon("circleX", 32)}</div>
    <div class="fpk-title">เกิดข้อผิดพลาด</div>
    <div class="fpk-subtitle">${data.message || "ไม่สามารถอัปโหลดได้"}</div>
    ${data.filename ? `<div class="fpk-file-chip">${icon("fileImage", 14)}<span>${data.filename}</span></div>` : ""}`;
  document.getElementById("fpk-close-btn").addEventListener("click", removeModal);
}

// =============================================================
// 5. Upload Flow
// =============================================================
async function startUpload(blob, filename, thumbUrl, rowId, rowLabel) {
  const config = await getConfig();
  const targetInfo = { rowId, rowLabel };
  showPipeline({ filename, thumbUrl, targetInfo });

  try {
    const formData = new FormData();
    formData.append("data", blob, filename);
    formData.append("filename", filename);
    formData.append("source", "freepik-spaces");
    formData.append("timestamp", new Date().toISOString());
    formData.append("sheet_row_id", rowId);

    const resp = await fetch(config.webhookUrl, { method: "POST", body: formData });
    if (!resp.ok) throw new Error(`Webhook responded ${resp.status}`);

    const result = await resp.json().catch(() => ({}));
    await new Promise((r) => setTimeout(r, 2500));

    showSuccess({ filename, thumbUrl, targetInfo, driveLink: result.driveLink || "" });

    chrome.runtime.sendMessage({ type: "incrementStats" });
    chrome.runtime.sendMessage({
      type: "addHistory",
      entry: { filename, rowId, rowLabel, status: "success", driveLink: result.driveLink || "", fileSize: blob.size, webhookUrl: config.webhookUrl },
    });
  } catch (err) {
    console.error("[XP-FPK] Upload failed:", err);
    showError({ filename, message: err.message });
    chrome.runtime.sendMessage({
      type: "addHistory",
      entry: { filename, rowId, rowLabel, status: "error", error: err.message, fileSize: blob.size, webhookUrl: config.webhookUrl },
    });
  }
}

// =============================================================
// 6. รับ blob จาก injector → แสดง Row Picker
// =============================================================
window.addEventListener("fpk-blob-download", async (e) => {
  const { base64, filename, type, size } = e.detail;
  console.log("[XP-FPK] Blob received:", filename, (size / 1024).toFixed(1) + "KB");

  const config = await getConfig();
  if (!config?.enabled || !config?.webhookUrl) {
    if (!config?.webhookUrl) showError({ filename, message: "ยังไม่ได้ตั้งค่า Webhook URL" });
    return;
  }

  const resp = await fetch(base64);
  const blob = await resp.blob();
  let thumbUrl = "";
  try { thumbUrl = URL.createObjectURL(blob); } catch {}

  let fname = filename || `freepik_${Date.now()}.png`;
  if (!fname.includes(".")) {
    const ext = (type || "image/png").split("/")[1] || "png";
    fname += `.${ext === "jpeg" ? "jpg" : ext}`;
  }

  const modal = createOverlay();
  modal.innerHTML = `
    ${closeBtn()}
    <div class="fpk-loading-section">
      <div class="fpk-spinner">${icon("loader", 24)}</div>
      <div class="fpk-title">กำลังโหลดข้อมูล...</div>
      <div class="fpk-subtitle">ดึงรายการแถวจาก Google Sheet</div>
    </div>`;
  document.getElementById("fpk-close-btn").addEventListener("click", removeModal);

  try {
    const rows = await fetchRows();
    removeModal();
    showRowPicker(rows, blob, fname, thumbUrl);
  } catch (err) {
    removeModal();
    showError({ filename: fname, message: `ดึงข้อมูลจาก Sheet ไม่ได้: ${err.message}` });
  }
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "showSettingsModal") showSettingsModal();
});

// =============================================================
// 7. Settings & History Modal
// =============================================================
async function showSettingsModal() {
  const config = await getConfig();
  const history = await new Promise((r) => chrome.runtime.sendMessage({ type: "getHistory" }, r));

  const modal = createOverlay();
  const webhookUrl = config.webhookUrl || "";
  const rowsUrl = config.rowsUrl || "";
  const enabled = config.enabled !== false;
  const stats = config.stats || { sent: 0 };

  let historyHTML = "";
  if (history && history.length > 0) {
    history.slice(0, 30).forEach((h, idx) => {
      const time = new Date(h.timestamp).toLocaleString("th-TH", {
        year: "numeric", month: "short", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
      });
      const isOk = h.status === "success";
      const sizeStr = h.fileSize ? formatSize(h.fileSize) : "-";
      historyHTML += `
        <div class="fpk-hist-card" data-idx="${idx}">
          <div class="fpk-hist-card-header">
            <span class="fpk-hist-status ${isOk ? "ok" : "fail"}">${isOk ? icon("circleCheck", 16) : icon("circleX", 16)}</span>
            <div class="fpk-hist-card-title">
              <span class="fpk-hist-file">${h.filename || "unknown"}</span>
              <span class="fpk-hist-time">${time}</span>
            </div>
            <span class="fpk-hist-chevron">${icon("x", 10)}</span>
          </div>
          <div class="fpk-hist-card-body">
            <div class="fpk-hist-detail">
              <div class="fpk-hist-detail-row">${icon("hash", 13)}<span class="fpk-hd-key">Row ID</span><span class="fpk-hd-val accent">${h.rowId || "-"}</span></div>
              <div class="fpk-hist-detail-row">${icon("newspaper", 13)}<span class="fpk-hd-key">หัวข้อ</span><span class="fpk-hd-val">${h.rowLabel || "-"}</span></div>
              <div class="fpk-hist-detail-row">${icon("image", 13)}<span class="fpk-hd-key">ขนาดไฟล์</span><span class="fpk-hd-val">${sizeStr}</span></div>
              <div class="fpk-hist-detail-row">${icon("zap", 13)}<span class="fpk-hd-key">สถานะ</span><span class="fpk-hd-val ${isOk ? "accent" : "error-text"}">${isOk ? "สำเร็จ" : "ล้มเหลว"}</span></div>
              ${!isOk && h.error ? `<div class="fpk-hist-detail-row">${icon("circleX", 13)}<span class="fpk-hd-key">ข้อผิดพลาด</span><span class="fpk-hd-val error-text">${h.error}</span></div>` : ""}
              ${isOk && h.driveLink ? `<div class="fpk-hist-detail-row">${icon("folderOpen", 13)}<span class="fpk-hd-key">Drive</span><a class="fpk-hd-link" href="${h.driveLink}" target="_blank">${icon("externalLink", 12)} เปิดลิงก์</a></div>` : ""}
              <div class="fpk-hist-detail-row">${icon("zap", 13)}<span class="fpk-hd-key">Webhook</span><span class="fpk-hd-val mono">${h.webhookUrl || "-"}</span></div>
            </div>
          </div>
        </div>`;
    });
  } else {
    historyHTML = '<div class="fpk-hist-empty">ยังไม่มีประวัติ</div>';
  }

  modal.classList.add("fpk-panel");
  modal.innerHTML = `
    ${closeBtn()}
    <div class="fpk-panel-header">
      <div class="fpk-settings-tabs">
        <button class="fpk-tab active" data-tab="history">${icon("newspaper", 14)} ประวัติ</button>
        <button class="fpk-tab" data-tab="settings">${icon("zap", 14)} ตั้งค่า</button>
      </div>
    </div>
    <div class="fpk-panel-body">
      <div class="fpk-tab-content" id="fpk-tab-history">
        <div class="fpk-settings-header">
          <div class="fpk-title" style="justify-content:flex-start;">${icon("newspaper", 18)} ประวัติการอัปโหลด</div>
          <div class="fpk-subtitle" style="text-align:left;">รายการรูปที่ส่งไป Google Drive ล่าสุด</div>
        </div>
        <div class="fpk-stats-row">
          <div class="fpk-stat-card"><span class="fpk-stat-num">${stats.sent || 0}</span><span class="fpk-stat-label">รูปที่ส่งแล้ว</span></div>
          <div class="fpk-stat-card"><span class="fpk-stat-num">${stats.lastSent ? new Date(stats.lastSent).toLocaleString("th-TH", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "short" }) : "-"}</span><span class="fpk-stat-label">ส่งล่าสุด</span></div>
        </div>
        <div class="fpk-hist-list">${historyHTML}</div>
      </div>
      <div class="fpk-tab-content" id="fpk-tab-settings" style="display:none;">
        <div class="fpk-settings-header">
          <div class="fpk-title" style="justify-content:flex-start;">${icon("zap", 18)} ตั้งค่า</div>
          <div class="fpk-subtitle" style="text-align:left;">กำหนดค่า webhook สำหรับเชื่อมต่อ n8n</div>
        </div>
        <div class="fpk-field"><label class="fpk-label">Webhook URL (ส่งรูป)</label><input type="text" class="fpk-input" id="fpk-s-webhook" value="${webhookUrl}" placeholder="https://flow.intern-studio.com/webhook/freepik-upload"></div>
        <div class="fpk-field"><label class="fpk-label">Rows URL (ดึงรายการ)</label><input type="text" class="fpk-input" id="fpk-s-rows" value="${rowsUrl}" placeholder="https://flow.intern-studio.com/webhook/freepik-rows"></div>
        <div class="fpk-toggle-row">
          <span class="fpk-toggle-label">เปิดใช้งาน Extension</span>
          <label class="fpk-switch"><input type="checkbox" id="fpk-s-enabled" ${enabled ? "checked" : ""}><span class="fpk-slider"></span></label>
        </div>
        <div class="fpk-actions" style="margin-top:16px;">
          <button class="fpk-btn primary" id="fpk-s-save">${icon("circleCheck", 15)} บันทึก</button>
          <button class="fpk-btn" id="fpk-s-test" style="background:#27272a;color:#a1a1aa;">${icon("zap", 15)} ทดสอบ</button>
        </div>
        <div class="fpk-settings-status" id="fpk-s-status"></div>
      </div>
    </div>`;

  document.getElementById("fpk-close-btn").addEventListener("click", removeModal);

  // Tab switching
  modal.querySelectorAll(".fpk-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      modal.querySelectorAll(".fpk-tab").forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById("fpk-tab-history").style.display = tab.dataset.tab === "history" ? "" : "none";
      document.getElementById("fpk-tab-settings").style.display = tab.dataset.tab === "settings" ? "" : "none";
    });
  });

  // Expand/collapse history cards
  modal.querySelectorAll(".fpk-hist-card-header").forEach((header) => {
    header.addEventListener("click", () => header.closest(".fpk-hist-card").classList.toggle("expanded"));
  });

  // Save
  document.getElementById("fpk-s-save").addEventListener("click", () => {
    chrome.runtime.sendMessage({
      type: "saveConfig",
      webhookUrl: document.getElementById("fpk-s-webhook").value.trim(),
      rowsUrl: document.getElementById("fpk-s-rows").value.trim(),
      enabled: document.getElementById("fpk-s-enabled").checked,
    }, () => {
      const st = document.getElementById("fpk-s-status");
      st.textContent = "บันทึกแล้ว";
      st.className = "fpk-settings-status ok";
      setTimeout(() => { st.textContent = ""; st.className = "fpk-settings-status"; }, 2500);
    });
  });

  // Test
  document.getElementById("fpk-s-test").addEventListener("click", () => {
    const st = document.getElementById("fpk-s-status");
    st.textContent = "กำลังทดสอบ...";
    st.className = "fpk-settings-status";
    chrome.runtime.sendMessage({ type: "testWebhook" }, (resp) => {
      if (resp?.ok) {
        st.textContent = "ทดสอบสำเร็จ";
        st.className = "fpk-settings-status ok";
      } else {
        st.textContent = `ไม่สำเร็จ: ${resp?.error || "Unknown"}`;
        st.className = "fpk-settings-status fail";
      }
      setTimeout(() => { st.textContent = ""; st.className = "fpk-settings-status"; }, 4000);
    });
  });
}

console.log("[XP-FPK] Content script loaded");
