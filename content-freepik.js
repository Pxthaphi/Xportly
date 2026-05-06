/**
 * Content Script — Freepik
 * Redesigned UX — Iconify Lucide icons · Clean layout
 */

// --- Inject main world script ---
const script = document.createElement("script");
script.src = chrome.runtime.getURL("injector-freepik.js");
script.onload = () => script.remove();
(document.head || document.documentElement).appendChild(script);

// --- Destinations ---
const DESTINATIONS = {
  efinanceThai: {
    label: "efinanceThai",
    uploadUrl: "https://flow.intern-studio.com/webhook/freepik-upload-efinanceThai",
    rowsUrl: "https://flow.intern-studio.com/webhook/freepik-rows-efinanceThai",
    color: "#3b82f6",
    logo: "icons/efinanceThai-logo.webp",
    sheetUrl: "https://docs.google.com/spreadsheets/d/1ki-2C3I7w9P11nwh7X2uatYvwZJUF0-JljV2XXlN4OQ/edit?gid=2047763470#gid=2047763470",
  },
  "efin.finance": {
    label: "efin.finance",
    uploadUrl: "https://flow.intern-studio.com/webhook/freepik-upload-efin.finance",
    rowsUrl: "https://flow.intern-studio.com/webhook/freepik-rows-efin.finance",
    color: "#f59e0b",
    logo: "icons/efin.finance-logo.webp",
    sheetUrl: "https://docs.google.com/spreadsheets/d/1ki-2C3I7w9P11nwh7X2uatYvwZJUF0-JljV2XXlN4OQ/edit?gid=1920533362#gid=1920533362",
  },
  ESG: {
    label: "ESG",
    uploadUrl: "https://flow.intern-studio.com/webhook/freepik-upload-esg",
    rowsUrl: "https://flow.intern-studio.com/webhook/freepik-rows-esg",
    color: "#10b981",
    logo: "icons/ESG-logo.webp",
    sheetUrl: "https://docs.google.com/spreadsheets/d/1ki-2C3I7w9P11nwh7X2uatYvwZJUF0-JljV2XXlN4OQ/edit?gid=2086658319#gid=2086658319",
  },
};

// --- Helpers ---
function getConfig() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: "getConfig" }, (resp) => {
      resolve({
        webhookUrl: resp?.fpkWebhookUrl || "",
        rowsUrl: resp?.fpkRowsUrl || "",
        enabled: resp?.fpkEnabled !== false,
        stats: resp?.fpkStats || { sent: 0 },
      });
    });
  });
}

async function fetchRows(rowsUrl) {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ type: "fetchRows", rowsUrl }, (resp) => {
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
  download: '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4m4-5l5 5l5-5m-5 5V3"/></svg>',
  send: '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11z m7.378-20.772l-8.27 8.27"/></svg>',
  globe: '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20a14.5 14.5 0 0 0 0-20M2 12h20"/></g></svg>',
  arrowLeft: '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m12 19l-7-7l7-7m7 7H5"/></svg>',
  logIn: '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4m-5-4l5-5l-5-5m5 5H3"/></svg>',
  logOut: '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4m7 14l5-5l-5-5m5 5H9"/></svg>',
  shield: '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2"><path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12l2 2l4-4"/></g></svg>',
  sparkles: '<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="m12 3l-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275zM5 3v4M19 17v4M3 5h4M17 19h4"/></svg>',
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

  // Prevent host page from stealing keyboard events inside our modal
  const stopHostCapture = (e) => { e.stopPropagation(); };
  overlay.addEventListener("keydown", stopHostCapture, true);
  overlay.addEventListener("keyup", stopHostCapture, true);
  overlay.addEventListener("keypress", stopHostCapture, true);
  overlay.addEventListener("input", stopHostCapture, true);
  overlay.addEventListener("focusin", stopHostCapture, true);
  overlay.addEventListener("focusout", stopHostCapture, true);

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
function showRowPicker(rows, blob, filename, thumbUrl, destination) {
  const modal = createOverlay();
  const dest = DESTINATIONS[destination];

  // กรอง row ว่างออก (ชื่อ default "Row X" หรือไม่มี headline)
  const realRows = rows.filter((r) => {
    const headline = r.headline || r.article || "";
    return headline && !/^Row\s*\d+$/i.test(headline.trim());
  });
  const hasRealData = realRows.length > 0;

  let rowsHTML = "";
  if (hasRealData) {
    realRows.forEach((r) => {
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
  }

  const emptyStateHTML = `
    <div class="fpk-empty-state">
      <div class="fpk-empty-icon">${icon("table", 32)}</div>
      <div class="fpk-empty-title">ยังไม่มีข้อมูลใน Sheet</div>
      <div class="fpk-empty-desc">กรุณาเพิ่มข้อมูลใน Google Sheet ก่อนแล้วลองใหม่อีกครั้ง</div>
      <a class="fpk-btn primary" href="${dest.sheetUrl}" target="_blank" style="margin-top:12px;">${icon("externalLink", 15)} เปิด Google Sheet</a>
    </div>`;

  modal.innerHTML = `
    ${closeBtn()}
    <div class="fpk-header-section">
      ${thumbUrl ? `<div class="fpk-preview-thumb"><img src="${thumbUrl}" alt=""></div>` : ""}
      <div class="fpk-header-text">
        <div class="fpk-title">${icon("upload", 18)} เลือกปลายทาง</div>
        <div class="fpk-subtitle">เลือกแถวที่ต้องการอัปเดตรูปนี้ลงใน <span style="color:${dest.color};font-weight:600;">${dest.label}</span></div>
      </div>
    </div>
    <div class="fpk-file-chip">${icon("fileImage", 14)}<span>${filename}</span></div>
    <div class="fpk-divider"></div>
    ${hasRealData ? `
      <div class="fpk-row-list-header">
        <span class="fpk-row-list-title">${realRows.length} รายการ</span>
      </div>
      <div class="fpk-row-list">${rowsHTML}</div>
    ` : emptyStateHTML}
    <div class="fpk-back-row"><button class="fpk-btn fpk-btn-back" id="fpk-back-btn">${icon("arrowLeft", 14)} ย้อนกลับ</button></div>`;

  document.getElementById("fpk-close-btn").addEventListener("click", removeModal);
  document.getElementById("fpk-back-btn").addEventListener("click", () => {
    removeModal();
    showDestinationPicker(blob, filename, thumbUrl);
  });
  if (hasRealData) {
    modal.querySelectorAll(".fpk-row-item").forEach((el) => {
      el.addEventListener("click", () => {
        const rowId = el.dataset.id;
        const rowLabel = el.dataset.label;
        removeModal();
        startUpload(blob, filename, thumbUrl, rowId, rowLabel, destination);
      });
    });
  }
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
  const dest = data.destination ? DESTINATIONS[data.destination] : null;
  const sheetUrl = dest?.sheetUrl || "https://docs.google.com/spreadsheets/d/1ki-2C3I7w9P11nwh7X2uatYvwZJUF0-JljV2XXlN4OQ/edit";
  modal.innerHTML = `
    ${closeBtn()}
    <div class="fpk-result-icon success">${icon("circleCheck", 32)}</div>
    <div class="fpk-title">อัปโหลดสำเร็จ</div>
    <div class="fpk-subtitle">รูปถูกส่งไป Google Drive และอัปเดต Sheet เรียบร้อยแล้ว</div>
    ${buildTargetCard(data.targetInfo)}
    ${data.filename ? `<div class="fpk-file-chip">${icon("fileImage", 14)}<span>${data.filename}</span></div>` : ""}
    <div class="fpk-actions">
      ${data.driveLink ? `<a class="fpk-btn primary" href="${data.driveLink}" target="_blank">${icon("folderOpen", 15)} เปิดใน Drive</a>` : ""}
      <a class="fpk-btn green" href="${sheetUrl}" target="_blank">${icon("table", 15)} เปิด Google Sheet</a>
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
async function startUpload(blob, filename, thumbUrl, rowId, rowLabel, destination) {
  const dest = DESTINATIONS[destination];
  const targetInfo = { rowId, rowLabel, destination: dest.label };
  showPipeline({ filename, thumbUrl, targetInfo });

  try {
    const formData = new FormData();
    formData.append("data", blob, filename);
    formData.append("filename", filename);
    formData.append("source", "freepik-spaces");
    formData.append("destination", destination);
    formData.append("timestamp", new Date().toISOString());
    formData.append("sheet_row_id", rowId);

    const resp = await fetch(dest.uploadUrl, { method: "POST", body: formData });
    if (!resp.ok) throw new Error(`Webhook responded ${resp.status}`);

    const result = await resp.json().catch(() => ({}));
    await new Promise((r) => setTimeout(r, 2500));

    showSuccess({ filename, thumbUrl, targetInfo, driveLink: result.driveLink || "", destination });

    chrome.runtime.sendMessage({ type: "incrementStats" });
    chrome.runtime.sendMessage({
      type: "addHistory",
      entry: { filename, rowId, rowLabel, destination, status: "success", driveLink: result.driveLink || "", fileSize: blob.size, webhookUrl: dest.uploadUrl },
    });
  } catch (err) {
    console.error("[XP-FPK] Upload failed:", err);
    showError({ filename, message: err.message });
    chrome.runtime.sendMessage({
      type: "addHistory",
      entry: { filename, rowId, rowLabel, destination, status: "error", error: err.message, fileSize: blob.size, webhookUrl: dest.uploadUrl },
    });
  }
}

// =============================================================
// Auth — check login before showing action chooser
// =============================================================
function checkAuth() {
  return new Promise((resolve) => {
    chrome.runtime.sendMessage({ type: "getAuthStatus" }, (resp) => {
      resolve(resp || { loggedIn: false });
    });
  });
}

function showLoginModal(blob, filename, thumbUrl) {
  const modal = createOverlay();
  modal.innerHTML = `
    ${closeBtn()}
    <div class="fpk-result-icon" style="background:rgba(139,92,246,0.12);">${icon("shield", 32)}</div>
    <div class="fpk-title">เข้าสู่ระบบก่อนใช้งาน</div>
    <div class="fpk-subtitle">กรุณา Login เพื่อเชื่อมต่อ Extension กับ Dashboard</div>
    <div class="fpk-actions" style="flex-direction:column;gap:8px;">
      <button class="fpk-btn primary" id="fpk-login-btn" style="width:100%;justify-content:center;">${icon("logIn", 15)} เข้าสู่ระบบ</button>
      <button class="fpk-btn" id="fpk-login-download" style="width:100%;justify-content:center;background:#27272a;color:#a1a1aa;">${icon("download", 15)} โหลดลงเครื่องแทน</button>
    </div>
    <div id="fpk-login-status" class="fpk-settings-status" style="margin-top:8px;"></div>`;

  document.getElementById("fpk-close-btn").addEventListener("click", removeModal);

  document.getElementById("fpk-login-download").addEventListener("click", () => {
    removeModal();
    downloadToLocal(blob, filename);
  });

  document.getElementById("fpk-login-btn").addEventListener("click", () => {
    const statusEl = document.getElementById("fpk-login-status");
    const loginBtn = document.getElementById("fpk-login-btn");
    loginBtn.disabled = true;
    loginBtn.classList.add("fpk-icon-spin");
    loginBtn.innerHTML = `${icon("loader", 15)} กำลังเปิดหน้า Login...`;
    statusEl.textContent = "เปิดหน้า Login แล้ว — กรุณาอนุญาตในหน้าเว็บ";
    statusEl.className = "fpk-settings-status";

    chrome.runtime.sendMessage({ type: "startLogin" }, (resp) => {
      if (resp?.ok) {
        removeModal();
        showActionChooser(blob, filename, thumbUrl);
      } else {
        statusEl.textContent = resp?.error || "Login ไม่สำเร็จ กรุณาลองใหม่";
        statusEl.className = "fpk-settings-status fail";
        loginBtn.disabled = false;
        loginBtn.classList.remove("fpk-icon-spin");
        loginBtn.innerHTML = `${icon("logIn", 15)} เข้าสู่ระบบ`;
      }
    });
  });
}

// =============================================================
// 6. รับ blob จาก injector → เช็ค auth → แสดง Action Chooser
// =============================================================
window.addEventListener("fpk-blob-download", async (e) => {
  const { base64, filename, type, size } = e.detail;
  console.log("[XP-FPK] Blob received:", filename, (size / 1024).toFixed(1) + "KB");

  const config = await getConfig();
  if (!config?.enabled) return;

  const resp = await fetch(base64);
  const blob = await resp.blob();
  let thumbUrl = "";
  try { thumbUrl = URL.createObjectURL(blob); } catch {}

  let fname = filename || `freepik_${Date.now()}.png`;
  if (!fname.includes(".")) {
    const ext = (type || "image/png").split("/")[1] || "png";
    fname += `.${ext === "jpeg" ? "jpg" : ext}`;
  }

  // Check auth before showing action chooser
  const auth = await checkAuth();
  if (!auth.loggedIn) {
    showLoginModal(blob, fname, thumbUrl);
    return;
  }

  showActionChooser(blob, fname, thumbUrl);
});

// =============================================================
// 6a. Action Chooser — โหลดลงเครื่อง หรือ ส่งไป Flow
// =============================================================
// =============================================================
// Dashboard URL — ส่งรูปไปหน้า Create ของ Web Dashboard
// =============================================================
// Support both localhost and 127.0.0.1 — try localhost first, fallback to 127.0.0.1
const DASHBOARD_HOSTS = ["https://xflowly.intern-studio.com", "http://localhost:3000", "http://127.0.0.1:3000"];
const DASHBOARD_API_PATH = "/api/upload/pending";

async function getActiveDashboardHost() {
  for (const host of DASHBOARD_HOSTS) {
    try {
      const r = await fetch(`${host}/api/brands`, { method: "GET", signal: AbortSignal.timeout(2000) });
      if (r.ok) return host;
    } catch {}
  }
  return DASHBOARD_HOSTS[0];
}

async function getDashboardApiUrl() {
  const host = await getActiveDashboardHost();
  return `${host}${DASHBOARD_API_PATH}`;
}

async function sendToDashboard(blob, filename, thumbUrl) {
  const modal = createOverlay();
  modal.innerHTML = `
    ${closeBtn()}
    <div class="fpk-dash-status">
      ${thumbUrl ? `<div class="fpk-preview-thumb"><img src="${thumbUrl}" alt=""></div>` : ""}
      <div class="fpk-dash-steps">
        <div class="fpk-dash-step active">
          <div class="fpk-dash-dot pulse"></div>
          <span>กำลังค้นหา Dashboard...</span>
        </div>
        <div class="fpk-dash-step pending">
          <div class="fpk-dash-dot"></div>
          <span>ส่งรูปไป Dashboard</span>
        </div>
        <div class="fpk-dash-step pending">
          <div class="fpk-dash-dot"></div>
          <span>Dashboard โหลดรูป</span>
        </div>
      </div>
      <div class="fpk-file-chip">${icon("fileImage", 14)}<span>${filename}</span><span style="margin-left:auto;color:#52525b;">${formatSize(blob.size)}</span></div>
    </div>`;
  document.getElementById("fpk-close-btn").addEventListener("click", removeModal);

  try {
    const resp = await new Promise((r) =>
      chrome.runtime.sendMessage({ type: "getDashboardSessionId" }, r)
    );
    const sessions = resp?.sessions || [];

    if (sessions.length === 0) {
      removeModal();
      showDashboardSessionPrompt(blob, filename, thumbUrl);
      return;
    }

    if (sessions.length === 1) {
      // Single tab — send directly
      removeModal();
      await uploadToDashboard(blob, filename, thumbUrl, sessions[0].sessionId);
      return;
    }

    // Multiple tabs — show picker
    removeModal();
    showDashboardTabPicker(sessions, blob, filename, thumbUrl);
  } catch (err) {
    removeModal();
    showError({ filename, message: `ส่งไป Dashboard ไม่ได้: ${err.message}` });
  }
}

function showDashboardTabPicker(sessions, blob, filename, thumbUrl) {
  const modal = createOverlay();
  let listHTML = "";
  sessions.forEach((s, i) => {
    listHTML += `
      <div class="fpk-action-item fpk-dest-item" data-idx="${i}">
        <div class="fpk-action-icon" style="background:rgba(139,92,246,0.12);color:#8b5cf6;">${icon("globe", 24)}</div>
        <div class="fpk-action-info">
          <span class="fpk-action-label">${s.label}</span>
          <span class="fpk-action-desc" style="font-family:monospace;font-size:10px;">${s.sessionId.slice(0, 8)}...</span>
        </div>
      </div>`;
  });

  modal.innerHTML = `
    ${closeBtn()}
    <div class="fpk-header-section">
      ${thumbUrl ? `<div class="fpk-preview-thumb"><img src="${thumbUrl}" alt=""></div>` : ""}
      <div class="fpk-header-text">
        <div class="fpk-title">${icon("globe", 18)} เลือก Dashboard Tab</div>
        <div class="fpk-subtitle">พบ ${sessions.length} tab ที่เปิดอยู่ — เลือก tab ที่ต้องการส่งรูปไป</div>
      </div>
    </div>
    <div class="fpk-file-chip">${icon("fileImage", 14)}<span>${filename}</span></div>
    <div class="fpk-divider"></div>
    <div class="fpk-action-list fpk-list">${listHTML}</div>
    <div class="fpk-back-row"><button class="fpk-btn fpk-btn-back" id="fpk-back-btn">${icon("arrowLeft", 14)} ย้อนกลับ</button></div>`;

  document.getElementById("fpk-close-btn").addEventListener("click", removeModal);
  document.getElementById("fpk-back-btn").addEventListener("click", () => {
    removeModal();
    showActionChooser(blob, filename, thumbUrl);
  });

  modal.querySelectorAll(".fpk-dest-item").forEach((el) => {
    el.addEventListener("click", () => {
      const idx = parseInt(el.dataset.idx);
      const session = sessions[idx];
      removeModal();
      uploadToDashboard(blob, filename, thumbUrl, session.sessionId);
    });
  });
}

async function uploadToDashboard(blob, filename, thumbUrl, sessionId) {
  const MAX_IMAGE_SIZE = 30 * 1024 * 1024;
  if (blob.size > MAX_IMAGE_SIZE) {
    showError({ filename, message: `รูปใหญ่เกินไป (${formatSize(blob.size)}) — จำกัดไว้ที่ 30 MB` });
    return;
  }

  const modal = createOverlay();
  const sizeMB = (blob.size / (1024 * 1024)).toFixed(2);
  const shortName = filename.length > 36 ? filename.slice(0, 33) + "…" : filename;

  const STEPS = [
    { id: "connect", icon: "globe", label: "เชื่อมต่อ", color: "#3b82f6" },
    { id: "prepare", icon: "image", label: "เตรียมรูป", color: "#f59e0b" },
    { id: "upload",  icon: "upload", label: "ส่งรูป", color: "#8b5cf6" },
    { id: "receive", icon: null, label: "Dashboard", color: "#22c55e", logo: true },
  ];

  const MSGS = [
    "กำลังเชื่อมต่อ Dashboard...",
    "กำลังเตรียมรูปภาพ...",
    "กำลังส่งรูปภาพไป Dashboard...",
    "รอ Dashboard รับรูปภาพ...",
  ];

  function buildPipeline(step, extra = {}) {
    let nodesHTML = "";
    for (let i = 0; i < STEPS.length; i++) {
      const s = STEPS[i];
      const isDone = i < step;
      const isActive = i === step;
      const cls = ["fpk-node", isDone ? "done" : "", isActive ? "active" : ""].filter(Boolean).join(" ");
      const nodeColor = isDone ? "#22c55e" : isActive ? s.color : "#3f3f46";
      nodesHTML += `<div class="${cls}" style="--node-color:${nodeColor}">
        <div class="fpk-node-wrap"><div class="fpk-node-icon">${s.logo ? `<img src="${chrome.runtime.getURL("icons/Logo-White.png")}" style="width:22px;height:22px;object-fit:contain;">` : icon(s.icon, 20)}</div></div>
        <span class="fpk-node-label">${s.label}</span>
        ${isDone ? `<span class="fpk-node-check">${icon("circleCheck", 14)}</span>` : ""}
      </div>`;
      if (i < STEPS.length - 1) {
        const filled = i < step;
        const animating = i === step - 1 && step > 0;
        nodesHTML += `<div class="fpk-pipe ${filled ? "filled" : ""} ${animating ? "animating" : ""}"></div>`;
      }
    }

    modal.innerHTML = `
      ${closeBtn()}
      <div class="fpk-progress-section"><div class="fpk-pipeline">${nodesHTML}</div></div>
      <div class="fpk-title">${extra.title || MSGS[step] || "กำลังดำเนินการ..."}</div>
      <div class="fpk-subtitle">${extra.subtitle || ""}</div>
      ${extra.bodyHTML || ""}
      <div class="fpk-file-chip">${icon("fileImage", 14)}<span>${shortName}</span><span style="margin-left:auto;color:#52525b;">${sizeMB} MB</span></div>
      <div class="fpk-step-counter">ขั้นตอน ${Math.min(step + 1, STEPS.length)} / ${STEPS.length}</div>`;
    document.getElementById("fpk-close-btn").addEventListener("click", removeModal);
  }

  try {
    // Step 0: เชื่อมต่อ
    buildPipeline(0);
    const apiUrl = await getDashboardApiUrl();
    const tokenResp = await new Promise(r => chrome.runtime.sendMessage({ type: "getAuthToken" }, r));
    const authHeaders = tokenResp?.token
      ? { "Content-Type": "application/json", Authorization: "Bearer " + tokenResp.token }
      : { "Content-Type": "application/json" };

    // Step 1: เตรียมรูป
    buildPipeline(1);
    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

    // Step 2: ส่งรูป + progress
    buildPipeline(2, {
      bodyHTML: `<div style="padding:0 4px;margin-bottom:12px;">
        <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
          <span style="font-size:11px;color:#52525b;">อัปโหลด</span>
          <span id="fpk-pct" style="font-size:11px;color:#a78bfa;font-weight:600;">0%</span>
        </div>
        <div style="height:4px;background:#27272a;border-radius:4px;overflow:hidden;">
          <div id="fpk-bar" style="height:100%;width:0%;background:linear-gradient(90deg,#7c3aed,#a78bfa);border-radius:4px;transition:width 0.3s ease;"></div>
        </div>
      </div>`
    });

    let pDone = false, pVal = 0;
    const pInt = setInterval(() => {
      if (pDone) return;
      pVal = Math.min(pVal + Math.random() * 15 + 5, 90);
      const pe = document.getElementById("fpk-pct");
      const be = document.getElementById("fpk-bar");
      if (pe) pe.textContent = Math.round(pVal) + "%";
      if (be) be.style.width = pVal + "%";
    }, 300);

    const resp = await fetch(apiUrl, {
      method: "POST",
      headers: authHeaders,
      body: JSON.stringify({ session_id: sessionId, filename, mime_type: blob.type || "image/png", data: base64, size_bytes: blob.size }),
    });

    pDone = true;
    clearInterval(pInt);
    if (!resp.ok) throw new Error("HTTP " + resp.status);

    const pe = document.getElementById("fpk-pct");
    const be = document.getElementById("fpk-bar");
    if (pe) pe.textContent = "100%";
    if (be) be.style.width = "100%";

    const result = await resp.json();
    const imageId = result?.id;

    // Step 3: รอ Dashboard รับรูป
    await new Promise(r => setTimeout(r, 400));
    buildPipeline(3);

    if (imageId) {
      const host = apiUrl.replace("/api/upload/pending", "");
      for (let i = 0; i < 30; i++) {
        await new Promise(r => setTimeout(r, 1000));
        try {
          const cr = await fetch(host + "/api/upload/pending?check_id=" + imageId, { headers: authHeaders });
          if (cr.ok) { const cd = await cr.json(); if (cd.consumed) break; }
        } catch {}
      }
    }

    // Done — all nodes green
    buildPipeline(4, {
      title: "ส่งรูปสำเร็จ",
      subtitle: "รูปภาพแสดงบน Dashboard แล้ว"
    });

    chrome.runtime.sendMessage({ type: "incrementStats" });

    // Auto-focus dashboard tab after short delay
    setTimeout(() => {
      chrome.runtime.sendMessage({ type: "focusDashboardTab", sessionId });
      removeModal();
    }, 1200);
  } catch (err) {
    removeModal();
    showError({ filename, message: "ส่งไป Dashboard ไม่ได้: " + err.message });
  }
}

function showDashboardSessionPrompt(blob, filename, thumbUrl) {
  const modal = createOverlay();
  modal.innerHTML = `
    ${closeBtn()}
    <div class="fpk-header-section">
      <div class="fpk-header-text">
        <div class="fpk-title">${icon("globe", 18)} เชื่อมต่อ Dashboard</div>
        <div class="fpk-subtitle">วาง Session ID จากหน้า "สร้างงานใหม่" ของ Web Dashboard</div>
      </div>
    </div>
    <div class="fpk-field">
      <label class="fpk-label">Session ID</label>
      <input type="text" class="fpk-input" id="fpk-session-input" placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx">
    </div>
    <div class="fpk-actions" style="margin-top:12px;">
      <button class="fpk-btn primary" id="fpk-session-save">${icon("circleCheck", 15)} บันทึกและส่ง</button>
      <button class="fpk-btn fpk-btn-back" id="fpk-session-back">${icon("arrowLeft", 14)} ย้อนกลับ</button>
    </div>`;

  document.getElementById("fpk-close-btn").addEventListener("click", removeModal);
  document.getElementById("fpk-session-back").addEventListener("click", () => {
    removeModal();
    showActionChooser(blob, filename, thumbUrl);
  });
  document.getElementById("fpk-session-save").addEventListener("click", async () => {
    const input = document.getElementById("fpk-session-input").value.trim();
    if (!input) return;
    await chrome.storage.local.set({ dashboardSessionId: input });
    removeModal();
    sendToDashboard(blob, filename, thumbUrl);
  });
}

function showActionChooser(blob, filename, thumbUrl) {
  const modal = createOverlay();
  const logoUrl = chrome.runtime.getURL("icons/Logo-White.png");
  modal.innerHTML = `
    ${closeBtn()}
    <div class="fpk-header-section">
      ${thumbUrl ? `<div class="fpk-preview-thumb"><img src="${thumbUrl}" alt=""></div>` : ""}
      <div class="fpk-header-text">
        <div class="fpk-title">${icon("image", 18)} เลือกการดำเนินการ</div>
        <div class="fpk-subtitle">ต้องการทำอะไรกับรูปนี้?</div>
      </div>
    </div>
    <div class="fpk-file-chip">${icon("fileImage", 14)}<span>${filename}</span><span style="margin-left:auto;color:#52525b;">${formatSize(blob.size)}</span></div>
    <div class="fpk-divider"></div>
    <div class="fpk-action-list fpk-grid">
      <div class="fpk-action-item fpk-action-wide" id="fpk-act-quickcreate">
        <div class="fpk-action-icon" style="background:rgba(251,146,60,0.12);color:#fb923c;">${icon("sparkles", 24)}</div>
        <div class="fpk-action-info">
          <span class="fpk-action-label">สร้างงานเลย</span>
          <span class="fpk-action-desc">กรอกข้อมูล + สร้างจบใน Extension</span>
        </div>
      </div>
      <div class="fpk-action-item" id="fpk-act-download">
        <div class="fpk-action-icon" style="background:rgba(34,197,94,0.12);color:#22c55e;">${icon("download", 24)}</div>
        <div class="fpk-action-info">
          <span class="fpk-action-label">โหลดลงเครื่อง</span>
          <span class="fpk-action-desc">บันทึกไฟล์ลง Downloads</span>
        </div>
      </div>
      <div class="fpk-action-item" id="fpk-act-dashboard">
        <div class="fpk-action-icon" style="background:rgba(139,92,246,0.12);padding:0;overflow:hidden;"><img src="${logoUrl}" style="width:100%;height:100%;object-fit:contain;padding:10px;"></div>
        <div class="fpk-action-info">
          <span class="fpk-action-label">ส่งไป Xflowly</span>
          <span class="fpk-action-desc">ส่งรูปไปหน้าสร้างงาน</span>
        </div>
      </div>
    </div>`;

  document.getElementById("fpk-close-btn").addEventListener("click", removeModal);

  document.getElementById("fpk-act-download").addEventListener("click", () => {
    removeModal();
    downloadToLocal(blob, filename);
  });

  document.getElementById("fpk-act-dashboard").addEventListener("click", () => {
    removeModal();
    sendToDashboard(blob, filename, thumbUrl);
  });

  document.getElementById("fpk-act-quickcreate").addEventListener("click", () => {
    removeModal();
    showQuickCreateModal(blob, filename, thumbUrl);
  });
}

// =============================================================
// Custom Date Picker
// =============================================================
const THAI_MONTHS_SHORT = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const THAI_MONTHS_FULL = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
const WEEKDAYS = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

function formatThaiDate(dateStr) {
  if (!dateStr) return "";
  const d = new Date(dateStr);
  return `${d.getDate()} ${THAI_MONTHS_SHORT[d.getMonth()]} ${d.getFullYear() + 543}`;
}

function initDatePickers(container) {
  container.querySelectorAll(".fpk-datepicker-wrap").forEach(wrap => {
    const input = wrap.querySelector(".fpk-dp-input");
    const trigger = wrap.querySelector(".fpk-datepicker-trigger");
    let currentMonth = new Date().getMonth();
    let currentYear = new Date().getFullYear();
    let selectedDate = null;
    let dropdownEl = null;

    function renderCalendar() {
      if (dropdownEl) dropdownEl.remove();
      dropdownEl = document.createElement("div");
      dropdownEl.className = "fpk-dp-dropdown";

      const firstDay = new Date(currentYear, currentMonth, 1).getDay();
      const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
      const daysInPrev = new Date(currentYear, currentMonth, 0).getDate();
      const today = new Date();
      const todayStr = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,"0")}-${String(today.getDate()).padStart(2,"0")}`;

      let weekdaysHTML = WEEKDAYS.map(d => `<div class="fpk-dp-weekday">${d}</div>`).join("");

      let daysHTML = "";
      for (let i = firstDay - 1; i >= 0; i--) {
        const day = daysInPrev - i;
        const m = currentMonth === 0 ? 11 : currentMonth - 1;
        const y = currentMonth === 0 ? currentYear - 1 : currentYear;
        const ds = `${y}-${String(m+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
        const sel = selectedDate === ds ? " selected" : "";
        daysHTML += `<button class="fpk-dp-day other-month${sel}" data-date="${ds}">${day}</button>`;
      }
      for (let day = 1; day <= daysInMonth; day++) {
        const ds = `${currentYear}-${String(currentMonth+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
        const isToday = ds === todayStr ? " today" : "";
        const sel = selectedDate === ds ? " selected" : "";
        daysHTML += `<button class="fpk-dp-day${isToday}${sel}" data-date="${ds}">${day}</button>`;
      }
      const totalCells = firstDay + daysInMonth;
      const remaining = (7 - (totalCells % 7)) % 7;
      for (let day = 1; day <= remaining; day++) {
        const m = currentMonth === 11 ? 0 : currentMonth + 1;
        const y = currentMonth === 11 ? currentYear + 1 : currentYear;
        const ds = `${y}-${String(m+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
        const sel = selectedDate === ds ? " selected" : "";
        daysHTML += `<button class="fpk-dp-day other-month${sel}" data-date="${ds}">${day}</button>`;
      }

      dropdownEl.innerHTML = `
        <div class="fpk-dp-header">
          <span class="fpk-dp-month-label">${THAI_MONTHS_FULL[currentMonth]} ${currentYear + 543}</span>
          <div class="fpk-dp-nav">
            <button class="fpk-dp-nav-btn" id="fpk-dp-prev">‹</button>
            <button class="fpk-dp-nav-btn" id="fpk-dp-next">›</button>
          </div>
        </div>
        <div class="fpk-dp-weekdays">${weekdaysHTML}</div>
        <div class="fpk-dp-days">${daysHTML}</div>
        <div class="fpk-dp-footer">
          <button class="fpk-dp-footer-btn" id="fpk-dp-clear">ล้าง</button>
          <button class="fpk-dp-footer-btn accent" id="fpk-dp-today">วันนี้</button>
        </div>`;

      wrap.appendChild(dropdownEl);

      dropdownEl.querySelector("#fpk-dp-prev").addEventListener("click", (e) => {
        e.stopPropagation();
        currentMonth--;
        if (currentMonth < 0) { currentMonth = 11; currentYear--; }
        renderCalendar();
      });
      dropdownEl.querySelector("#fpk-dp-next").addEventListener("click", (e) => {
        e.stopPropagation();
        currentMonth++;
        if (currentMonth > 11) { currentMonth = 0; currentYear++; }
        renderCalendar();
      });
      dropdownEl.querySelector("#fpk-dp-clear").addEventListener("click", (e) => {
        e.stopPropagation();
        selectedDate = null;
        input.value = "";
        closeDropdown();
      });
      dropdownEl.querySelector("#fpk-dp-today").addEventListener("click", (e) => {
        e.stopPropagation();
        selectDate(todayStr);
      });
      dropdownEl.querySelectorAll(".fpk-dp-day").forEach(btn => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          selectDate(btn.dataset.date);
        });
      });
    }

    function selectDate(dateStr) {
      selectedDate = dateStr;
      input.value = formatThaiDate(dateStr);
      input.dataset.isoValue = dateStr;
      closeDropdown();
    }

    function closeDropdown() {
      if (dropdownEl) { dropdownEl.remove(); dropdownEl = null; }
    }

    function toggleDropdown(e) {
      e.stopPropagation();
      if (dropdownEl) { closeDropdown(); return; }
      renderCalendar();
    }

    trigger.addEventListener("click", toggleDropdown);

    document.addEventListener("click", (e) => {
      if (dropdownEl && !wrap.contains(e.target)) closeDropdown();
    });
  });
}

// =============================================================
// 6a-2. Quick Create Modal — Multi-Step Wizard
// =============================================================
// Brand slug → DESTINATIONS logo mapping
const BRAND_LOGO_MAP = {
  efinancethai: { logo: "icons/efinanceThai-logo.webp", color: "#3b82f6" },
  "efin-finance": { logo: "icons/efin.finance-logo.webp", color: "#f59e0b" },
  esg: { logo: "icons/ESG-logo.webp", color: "#10b981" },
  stockpickup: { logo: "icons/efinanceThai-logo.webp", color: "#f97316" },
};

function qcStepIndicator(current) {
  const steps = [
    { num: 1, label: "แบรนด์" },
    { num: 2, label: "Template" },
    { num: 3, label: "เนื้อหา" },
  ];
  let html = '<div class="fpk-steps-bar">';
  steps.forEach((s, i) => {
    const cls = i < current ? "done" : i === current ? "active" : "";
    html += `<div class="fpk-step-item ${cls}">`;
    html += `<div class="fpk-step-dot ${cls}">${i < current ? icon("circleCheck", 14) : s.num}</div>`;
    html += `<span class="fpk-step-lbl ${cls}">${s.label}</span>`;
    html += `</div>`;
    if (i < steps.length - 1) html += `<div class="fpk-step-line ${i < current ? "done" : ""}"></div>`;
  });
  html += '</div>';
  return html;
}

// Sort templates by number of words (5, 10, 20)
function sortByWordCount(a, b) {
  const getNum = (name) => { const m = name.match(/(\d+)\s*คำ/); return m ? parseInt(m[1], 10) : Infinity; };
  return getNum(a.templateName) - getNum(b.templateName);
}

// Thumbnail cache to avoid re-fetching
const _thumbCache = {};

async function fetchTemplateThumbnail(host, designId) {
  if (_thumbCache[designId]) return _thumbCache[designId];
  try {
    const resp = await chrome.runtime.sendMessage({ type: "fetchThumbnail", apiUrl: host, designId });
    const url = resp?.thumbnail?.url || null;
    if (url) _thumbCache[designId] = url;
    return url;
  } catch { return null; }
}

async function showQuickCreateModal(blob, filename, thumbUrl) {
  // State
  let qcBrands = [];
  let qcSelectedBrand = null;
  let qcSelectedTemplate = null;
  let qcHost = "";

  const modal = createOverlay();
  modal.classList.add("fpk-panel");

  // Show loading
  modal.innerHTML = `
    <div class="fpk-panel-header">
      ${closeBtn()}
      <div class="fpk-header-section">
        ${thumbUrl ? `<div class="fpk-preview-thumb"><img src="${thumbUrl}" alt=""></div>` : ""}
        <div class="fpk-header-text">
          <div class="fpk-title">${icon("sparkles", 18)} สร้างงานเลย</div>
          <div class="fpk-subtitle">กรอกข้อมูลแล้วสร้างงานได้ทันที</div>
        </div>
      </div>
    </div>
    <div class="fpk-panel-body">
      <div style="text-align:center;padding:30px 0;">
        <div class="fpk-spinner">${icon("loader", 24)}</div>
        <div style="font-size:13px;color:#71717a;margin-top:8px;">กำลังโหลดข้อมูล...</div>
      </div>
    </div>`;
  document.getElementById("fpk-close-btn").addEventListener("click", removeModal);

  // Fetch brands
  try {
    qcHost = await getActiveDashboardHost();
    const resp = await chrome.runtime.sendMessage({ type: "fetchBrands", apiUrl: qcHost });
    qcBrands = resp.brands || [];
  } catch (e) {
    modal.querySelector(".fpk-panel-body").innerHTML = `
      <div style="text-align:center;padding:20px;color:#f87171;font-size:13px;">โหลดข้อมูลไม่สำเร็จ: ${e.message}</div>
      <div class="fpk-back-row"><button class="fpk-btn fpk-btn-back" id="fpk-back-btn">${icon("arrowLeft", 14)} ย้อนกลับ</button></div>`;
    document.getElementById("fpk-back-btn")?.addEventListener("click", () => { removeModal(); showActionChooser(blob, filename, thumbUrl); });
    return;
  }

  // ---- STEP 1: Brand Picker ----
  function renderStep1() {
    let brandsHTML = "";
    qcBrands.forEach((b) => {
      const mapped = BRAND_LOGO_MAP[b.slug] || {};
      const color = mapped.color || "#3b82f6";
      const logoPath = mapped.logo;
      const logoHTML = logoPath
        ? `<div class="fpk-dest-logo"><img src="${chrome.runtime.getURL(logoPath)}" alt="${b.name}"></div>`
        : `<div class="fpk-brand-fallback" style="background:${color};">${b.name.charAt(0).toUpperCase()}</div>`;
      brandsHTML += `
        <div class="fpk-brand-card" data-slug="${b.slug}">
          ${logoHTML}
          <span class="fpk-brand-name">${b.name}</span>
        </div>`;
    });

    modal.querySelector(".fpk-panel-body").innerHTML = `
      <div class="fpk-file-chip">${icon("fileImage", 14)}<span>${filename}</span><span style="margin-left:auto;color:#52525b;">${formatSize(blob.size)}</span></div>
      ${qcStepIndicator(0)}
      <div class="fpk-divider"></div>
      <div class="fpk-title" style="font-size:14px;margin-bottom:12px;">${icon("image", 16)} เลือกแบรนด์</div>
      <div class="fpk-brand-grid">${brandsHTML}</div>
      <div class="fpk-back-row"><button class="fpk-btn fpk-btn-back" id="fpk-back-btn">${icon("arrowLeft", 14)} ย้อนกลับ</button></div>`;

    document.getElementById("fpk-back-btn").addEventListener("click", () => { removeModal(); showActionChooser(blob, filename, thumbUrl); });

    modal.querySelectorAll(".fpk-brand-card").forEach((el) => {
      el.addEventListener("click", () => {
        const slug = el.dataset.slug;
        qcSelectedBrand = qcBrands.find((b) => b.slug === slug);
        if (qcSelectedBrand) renderStep2("");
      });
    });
  }

  // ---- STEP 2: Template Picker (Masonry + Search + Sentiment Groups) ----
  function renderStep2(searchQuery) {
    searchQuery = searchQuery || "";
    const allTemplates = qcSelectedBrand.templates || [];
    if (allTemplates.length === 0) {
      qcSelectedTemplate = null;
      renderStep3();
      return;
    }
    if (allTemplates.length === 1) {
      qcSelectedTemplate = allTemplates[0];
      renderStep3();
      return;
    }

    // Filter by search
    const filtered = searchQuery
      ? allTemplates.filter((t) => t.templateName.toLowerCase().includes(searchQuery.toLowerCase()))
      : allTemplates;

    // Group for efinanceThai: เชิงบวก (เขียว) / เชิงลบ (แดง)
    const positiveTemplates = filtered.filter((t) => t.templateName.includes("เขียว")).sort(sortByWordCount);
    const negativeTemplates = filtered.filter((t) => t.templateName.includes("แดง")).sort(sortByWordCount);
    const otherTemplates = filtered.filter((t) => !t.templateName.includes("เขียว") && !t.templateName.includes("แดง"));
    const hasSentimentGroups = positiveTemplates.length > 0 || negativeTemplates.length > 0;

    function buildCardHTML(t) {
      return `
        <div class="fpk-masonry-item fpk-tmpl-card" data-tid="${t.templateId}" data-thumb-id="${t.thumbnailDesignId || t.templateId}">
          <div class="fpk-tmpl-thumb-full">
            <span class="fpk-tmpl-placeholder">${icon("image", 24)}</span>
          </div>
          <div class="fpk-tmpl-info">
            <span class="fpk-tmpl-name">${t.templateName}</span>
          </div>
        </div>`;
    }

    let contentHTML = "";
    if (hasSentimentGroups) {
      if (positiveTemplates.length > 0) {
        contentHTML += `
          <div class="fpk-sentiment-group">
            <div class="fpk-sentiment-label">
              <span class="fpk-sentiment-dot" style="background:#4ade80;"></span>
              <span style="color:#4ade80;">เชิงบวก (เขียว)</span>
            </div>
            <div class="fpk-masonry" id="fpk-masonry-positive">${positiveTemplates.map(buildCardHTML).join("")}</div>
          </div>`;
      }
      if (negativeTemplates.length > 0) {
        contentHTML += `
          <div class="fpk-sentiment-group">
            <div class="fpk-sentiment-label">
              <span class="fpk-sentiment-dot" style="background:#f87171;"></span>
              <span style="color:#f87171;">เชิงลบ (แดง)</span>
            </div>
            <div class="fpk-masonry" id="fpk-masonry-negative">${negativeTemplates.map(buildCardHTML).join("")}</div>
          </div>`;
      }
      if (otherTemplates.length > 0) {
        contentHTML += `
          <div class="fpk-sentiment-group">
            <div class="fpk-sentiment-label">
              <span class="fpk-sentiment-dot" style="background:#71717a;"></span>
              <span style="color:#a1a1aa;">อื่นๆ</span>
            </div>
            <div class="fpk-masonry" id="fpk-masonry-other">${otherTemplates.map(buildCardHTML).join("")}</div>
          </div>`;
      }
    } else {
      contentHTML = `<div class="fpk-masonry" id="fpk-masonry-all">${filtered.map(buildCardHTML).join("")}</div>`;
    }

    if (filtered.length === 0) {
      contentHTML = `<div style="text-align:center;padding:20px;color:#52525b;font-size:13px;">ไม่พบ template ที่ค้นหา</div>`;
    }

    const mapped = BRAND_LOGO_MAP[qcSelectedBrand.slug] || {};
    const brandColor = mapped.color || "#3b82f6";

    modal.querySelector(".fpk-panel-body").innerHTML = `
      <div class="fpk-file-chip">${icon("fileImage", 14)}<span>${filename}</span><span style="margin-left:auto;color:#52525b;">${formatSize(blob.size)}</span></div>
      ${qcStepIndicator(1)}
      <div class="fpk-divider"></div>
      <div class="fpk-title" style="font-size:14px;margin-bottom:4px;">${icon("image", 16)} เลือก Template</div>
      <div class="fpk-subtitle" style="margin-bottom:8px;">แบรนด์: <span style="color:${brandColor};font-weight:600;">${qcSelectedBrand.name}</span></div>
      <div class="fpk-search-box">
        <span class="fpk-search-icon">${icon("image", 14)}</span>
        <input id="fpk-tmpl-search" class="fpk-search-input" placeholder="ค้นหา template..." value="${searchQuery}" />
      </div>
      <div class="fpk-tmpl-scroll">${contentHTML}</div>
      <div class="fpk-back-row"><button class="fpk-btn fpk-btn-back" id="fpk-back-btn">${icon("arrowLeft", 14)} ย้อนกลับ</button></div>`;

    document.getElementById("fpk-back-btn").addEventListener("click", renderStep1);

    // Search handler with debounce
    let searchTimer = null;
    document.getElementById("fpk-tmpl-search").addEventListener("input", (e) => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => renderStep2(e.target.value), 300);
    });
    // Auto-focus search
    document.getElementById("fpk-tmpl-search").focus();

    // Load thumbnails async
    modal.querySelectorAll(".fpk-tmpl-card").forEach((card) => {
      const thumbId = card.dataset.thumbId;
      const thumbEl = card.querySelector(".fpk-tmpl-thumb-full");
      thumbEl.innerHTML = `<span class="fpk-tmpl-loading">${icon("loader", 20)}</span>`;
      fetchTemplateThumbnail(qcHost, thumbId).then((url) => {
        if (url) {
          const img = document.createElement("img");
          img.alt = "";
          img.src = url;
          img.onload = () => {
            thumbEl.innerHTML = "";
            thumbEl.appendChild(img);
          };
        } else {
          thumbEl.innerHTML = `<span class="fpk-tmpl-placeholder">${icon("image", 24)}</span>`;
        }
      });
    });

    // Click handler
    modal.querySelectorAll(".fpk-tmpl-card").forEach((el) => {
      el.addEventListener("click", () => {
        const tid = el.dataset.tid;
        qcSelectedTemplate = allTemplates.find((t) => t.templateId === tid);
        if (qcSelectedTemplate) renderStep3();
      });
    });
  }

  // ---- STEP 3: Content Form ----
  function renderStep3() {
    const mapped = BRAND_LOGO_MAP[qcSelectedBrand.slug] || {};
    const brandColor = mapped.color || "#3b82f6";
    const tmplName = qcSelectedTemplate?.templateName || "-";
    const tmplThumbId = qcSelectedTemplate?.thumbnailDesignId || qcSelectedTemplate?.templateId || "";
    const cachedThumb = _thumbCache[tmplThumbId] || "";

    // Dynamic fields from template
    const templateFields = (qcSelectedTemplate?.fields || []).slice().sort((a, b) => {
      const aIsDate = a.fieldType === "date" || a.fieldKey.includes("วันที่");
      const bIsDate = b.fieldType === "date" || b.fieldKey.includes("วันที่");
      if (aIsDate && !bIsDate) return 1;
      if (!aIsDate && bIsDate) return -1;
      const priority = { "บรรทัดเน้น": 0, "พาดหัว": 0, "บรรทัดรอง": 1, "บรรทัดที่3": 2, "บรรทัดที่ 3": 2 };
      const aPri = priority[a.fieldKey] ?? (a.sortOrder + 10);
      const bPri = priority[b.fieldKey] ?? (b.sortOrder + 10);
      return aPri - bPri;
    });
    const textFields = templateFields.filter(f => f.fieldType !== "image");
    const hasFields = textFields.length > 0;

    // Fallback to legacy fields if template has no field definitions
    const showLine3 = qcSelectedBrand.slug === "esg" || qcSelectedBrand.slug === "stockpickup";

    const selectedInfoHTML = `
      <div class="fpk-qc-selected-info">
        ${cachedThumb ? `<div class="fpk-qc-selected-thumb"><img src="${cachedThumb}" alt=""></div>` : ""}
        <div class="fpk-qc-selected-text">
          <div class="fpk-qc-selected-brand" style="color:${brandColor};">${qcSelectedBrand.name}</div>
          <div class="fpk-qc-selected-tmpl">${tmplName}</div>
        </div>
      </div>`;

    let fieldsHTML = "";
    if (hasFields) {
      textFields.forEach(f => {
        const isDate = f.fieldType === "date" || f.fieldKey.includes("วันที่");
        let label = f.displayName || f.fieldKey;
        // Clean up ugly fieldKey names
        if (label === "วันที่ที่แปลง") label = "วันที่";
        const ph = f.placeholder || `${label}...`;
        if (isDate) {
          fieldsHTML += `<div class="fpk-field">
            <label class="fpk-label">${label}${f.isRequired ? ' <span style="color:#f87171;">*</span>' : ""}</label>
            <div class="fpk-datepicker-wrap" data-dp-key="${f.fieldKey}">
              <div class="fpk-datepicker-trigger">
                <input type="text" readonly class="fpk-input fpk-qc-field fpk-dp-input" data-key="${f.fieldKey}" placeholder="${ph || 'เลือกวันที่'}" />
                <span class="fpk-dp-icon">${icon("hash", 14)}</span>
              </div>
            </div>
          </div>`;
        } else {
          fieldsHTML += `<div class="fpk-field">
            <label class="fpk-label">${label}${f.isRequired ? ' <span style="color:#f87171;">*</span>' : ""}</label>
            <input type="text" class="fpk-input fpk-qc-field" data-key="${f.fieldKey}" placeholder="${ph}" />
          </div>`;
        }
      });
    } else {
      // No fields defined — skip input section
      fieldsHTML = "";
    }

    modal.querySelector(".fpk-panel-body").innerHTML = `
      <div class="fpk-file-chip">${icon("fileImage", 14)}<span>${filename}</span><span style="margin-left:auto;color:#52525b;">${formatSize(blob.size)}</span></div>
      ${qcStepIndicator(2)}
      <div class="fpk-divider"></div>
      ${selectedInfoHTML}
      ${fieldsHTML}
      <button id="fpk-qc-submit" class="fpk-btn primary" style="width:100%;justify-content:center;margin-top:8px;">
        ${icon("send", 14)} สร้างงาน
      </button>
      <div id="fpk-qc-status" class="fpk-settings-status"></div>
      <div class="fpk-back-row"><button class="fpk-btn fpk-btn-back" id="fpk-back-btn">${icon("arrowLeft", 14)} ย้อนกลับ</button></div>`;

    document.getElementById("fpk-back-btn").addEventListener("click", () => {
      if (qcSelectedBrand && qcSelectedBrand.templates.length > 1) renderStep2("");
      else renderStep1();
    });

    // Initialize custom datepickers
    initDatePickers(modal);

    document.getElementById("fpk-qc-submit").addEventListener("click", async () => {
      const statusEl = document.getElementById("fpk-qc-status");
      const submitBtn = document.getElementById("fpk-qc-submit");

      if (!qcSelectedTemplate) { statusEl.textContent = "กรุณาเลือก template"; statusEl.className = "fpk-settings-status fail"; return; }

      const MAX_IMAGE_SIZE = 30 * 1024 * 1024;
      if (blob.size > MAX_IMAGE_SIZE) { statusEl.textContent = `รูปใหญ่เกินไป (${formatSize(blob.size)}) — จำกัด 30 MB`; statusEl.className = "fpk-settings-status fail"; return; }

      // Validate required fields
      if (hasFields) {
        for (const f of textFields) {
          if (f.isRequired) {
            const el = modal.querySelector(`.fpk-qc-field[data-key="${f.fieldKey}"]`);
            if (!el || !el.value.trim()) {
              statusEl.textContent = `กรุณากรอก "${f.displayName || f.fieldKey}"`;
              statusEl.className = "fpk-settings-status fail";
              el?.focus();
              return;
            }
          }
        }
      }

      submitBtn.disabled = true;
      submitBtn.innerHTML = `${icon("loader", 14)} กำลังสร้าง...`;
      statusEl.textContent = "";

      try {
        const base64 = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });

        // Build message payload
        const msgPayload = {
          type: "quickCreateJob",
          apiUrl: qcHost,
          brand: qcSelectedBrand.slug,
          templateId: qcSelectedTemplate.templateId,
          imageBase64: base64,
          imageFilename: filename,
          imageMimeType: blob.type || "image/png",
        };

        if (hasFields) {
          const fv = {};
          modal.querySelectorAll(".fpk-qc-field").forEach(el => {
            const key = el.dataset.key;
            // For date pickers, use the ISO value stored in data attribute
            const val = el.dataset.isoValue || el.value.trim();
            if (key && val) fv[key] = val;
          });
          msgPayload.fieldValues = fv;
        } else {
          // No fields — send empty
          msgPayload.fieldValues = {};
        }

        const resp = await chrome.runtime.sendMessage(msgPayload);

        if (resp?.error) throw new Error(resp.error);

        const jobId = resp.job?.id;
        if (jobId) {
          removeModal();
          showQuickCreatePipeline(jobId, qcHost, filename, thumbUrl, qcSelectedBrand, qcSelectedTemplate);
        } else {
          removeModal();
          showSuccess({ filename, message: "สร้างงานสำเร็จ!" });
        }
      } catch (e) {
        statusEl.textContent = "เกิดข้อผิดพลาด: " + e.message;
        statusEl.className = "fpk-settings-status fail";
        submitBtn.disabled = false;
        submitBtn.innerHTML = `${icon("send", 14)} สร้างงาน`;
      }
    });
  }

  // Start at step 1
  renderStep1();
}

// =============================================================
// 6a-3. Quick Create Pipeline — แสดงสถานะ + poll จนเสร็จ
// =============================================================
function qcPipelineHTML(step, data = {}) {
  const steps = [
    { id: "create", icon: "sparkles", label: "สร้างงาน", color: "#f97316" },
    { id: "canva", icon: "image", label: "Canva", color: "#8b5cf6" },
    { id: "drive", icon: "folderOpen", label: "Drive", color: "#22c55e" },
    { id: "done", icon: "circleCheck", label: "เสร็จสิ้น", color: "#4ade80" },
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
      const animating = i === step - 1 && step > 0 && step < steps.length;
      nodesHTML += `<div class="fpk-pipe ${filled ? "filled" : ""} ${animating ? "animating" : ""}"></div>`;
    }
  }
  const msgs = [
    "กำลังส่งงานไป n8n...",
    "Canva กำลังสร้าง design...",
    "กำลังอัปโหลดเข้า Google Drive...",
    "เสร็จเรียบร้อย!",
  ];
  return `
    <div class="fpk-progress-section"><div class="fpk-pipeline">${nodesHTML}</div></div>
    <div class="fpk-title">${data.title || "กำลังดำเนินการ..."}</div>
    <div class="fpk-subtitle">${data.stepMsg || msgs[step] || ""}</div>
    ${data.filename ? `<div class="fpk-file-chip">${icon("fileImage", 14)}<span>${data.filename}</span></div>` : ""}
    <div class="fpk-step-counter">ขั้นตอน ${Math.min(step + 1, steps.length)} / ${steps.length}</div>`;
}

function showQuickCreatePipeline(jobId, apiHost, filename, thumbUrl, brand, template) {
  const modal = createOverlay();
  const mapped = BRAND_LOGO_MAP[brand.slug] || {};
  const brandColor = mapped.color || "#3b82f6";

  // Initial state: step 0 (creating)
  modal.innerHTML = `
    ${closeBtn()}
    ${qcPipelineHTML(0, { title: "กำลังสร้างงาน...", filename })}`;
  document.getElementById("fpk-close-btn").addEventListener("click", removeModal);

  // Poll job status — start immediately, no fake delay
  let pollCount = 0;
  const maxPolls = 180; // 3 minutes at 1s interval
  const pollInterval = setInterval(async () => {
    pollCount++;
    if (pollCount > maxPolls) {
      clearInterval(pollInterval);
      modal.innerHTML = `
        ${closeBtn()}
        <div class="fpk-result-icon" style="background:rgba(251,146,60,0.12);color:#fb923c;">${icon("loader", 32)}</div>
        <div class="fpk-title">ใช้เวลานานกว่าปกติ</div>
        <div class="fpk-subtitle">งานยังอยู่ในคิว — ดูสถานะได้ที่หน้า Dashboard</div>
        <div class="fpk-actions">
          <button class="fpk-btn primary" id="fpk-pipeline-close">${icon("circleCheck", 15)} ปิด</button>
        </div>`;
      document.getElementById("fpk-close-btn")?.addEventListener("click", removeModal);
      document.getElementById("fpk-pipeline-close")?.addEventListener("click", removeModal);
      return;
    }

    try {
      const resp = await chrome.runtime.sendMessage({ type: "pollJobStatus", apiUrl: apiHost, jobId });
      const job = resp?.job;
      if (!job) return;

      // Map job status/step to pipeline step based on actual DB values
      let pipeStep = 0;
      let stepMsg = "กำลังรอคิว...";
      const step = job.step || "";
      
      if (job.status === "pending" || job.status === "not_start") {
        pipeStep = 0;
        stepMsg = "กำลังรอคิว...";
      } else if (step === "uploading_image") {
        pipeStep = 1;
        stepMsg = "กำลังอัปโหลดรูปไป Canva...";
      } else if (step === "autofill") {
        pipeStep = 1;
        stepMsg = "Canva กำลัง autofill design...";
      } else if (step === "exporting") {
        pipeStep = 2;
        stepMsg = "กำลัง export design...";
      } else if (step === "uploading_drive") {
        pipeStep = 2;
        stepMsg = "กำลังอัปโหลดเข้า Google Drive...";
      } else if (job.status === "in_progress") {
        pipeStep = 1;
        stepMsg = "กำลังดำเนินการ...";
      }

      if (job.status === "completed") {
        clearInterval(pollInterval);
        pipeStep = 3;

        // Build result with preview + links
        const previewUrl = job.previewUrl || job.viewUrl || "";
        const driveUrl = job.driveUrl || "";
        const editUrl = job.editUrl || "";

        let resultHTML = `
          ${closeBtn()}
          <div class="fpk-result-icon success">${icon("circleCheck", 32)}</div>
          <div class="fpk-title">สร้างงานสำเร็จ!</div>
          <div class="fpk-subtitle">Design ถูกสร้างและอัปโหลดเรียบร้อยแล้ว</div>`;

        // Show preview image
        if (previewUrl) {
          resultHTML += `
            <div class="fpk-qc-result-preview">
              <img src="${previewUrl}" alt="Design preview" />
            </div>`;
        }

        // Info card
        resultHTML += `
          <div class="fpk-target-card">
            <div class="fpk-target-item">${icon("image", 14)}<span class="fpk-target-key">แบรนด์</span><span class="fpk-target-val" style="color:${brandColor};">${brand.name}</span></div>
            <div class="fpk-target-item">${icon("newspaper", 14)}<span class="fpk-target-key">Template</span><span class="fpk-target-val">${template?.templateName || "-"}</span></div>
          </div>`;

        // Action buttons
        resultHTML += `<div class="fpk-actions">`;
        if (editUrl) {
          resultHTML += `<a class="fpk-btn primary" href="${editUrl}" target="_blank">${icon("image", 15)} แก้ไขใน Canva</a>`;
        }
        if (driveUrl) {
          resultHTML += `<a class="fpk-btn green" href="${driveUrl}" target="_blank">${icon("folderOpen", 15)} เปิดใน Drive</a>`;
        }
        resultHTML += `</div>`;

        modal.innerHTML = resultHTML;
        document.getElementById("fpk-close-btn")?.addEventListener("click", removeModal);
        return;
      }

      if (job.status === "error") {
        clearInterval(pollInterval);
        const errMsg = job.errorMessage || "ไม่สามารถสร้าง design ได้ — ลองใหม่อีกครั้ง";
        modal.innerHTML = `
          ${closeBtn()}
          <div class="fpk-result-icon error">${icon("circleX", 32)}</div>
          <div class="fpk-title">เกิดข้อผิดพลาด</div>
          <div class="fpk-subtitle">${errMsg}</div>
          <div class="fpk-actions">
            <button class="fpk-btn primary" id="fpk-pipeline-close">${icon("circleCheck", 15)} ปิด</button>
          </div>`;
        document.getElementById("fpk-close-btn")?.addEventListener("click", removeModal);
        document.getElementById("fpk-pipeline-close")?.addEventListener("click", removeModal);
        return;
      }

      // Update pipeline UI
      if (!document.getElementById("fpk-drive-modal-overlay")) { clearInterval(pollInterval); return; }
      modal.innerHTML = `
        ${closeBtn()}
        ${qcPipelineHTML(pipeStep, { title: "กำลังดำเนินการ...", stepMsg, filename })}`;
      document.getElementById("fpk-close-btn").addEventListener("click", removeModal);

    } catch (e) {
      // Network error — keep polling
    }
  }, 1000);
}

// =============================================================
// 6b. Download ลงเครื่องโดยตรง
// =============================================================
function downloadToLocal(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.style.display = "none";
  document.body.appendChild(a);

  // ใช้ original click เพื่อไม่ให้ injector ดักจับซ้ำ
  Object.getPrototypeOf(Object.getPrototypeOf(a)).click.call(a);
  setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 1000);
}

// =============================================================
// 6c. Destination Picker — เลือกปลายทาง Flow
// =============================================================
function showDestinationPicker(blob, filename, thumbUrl) {
  const modal = createOverlay();
  let destsHTML = "";
  for (const [key, dest] of Object.entries(DESTINATIONS)) {
    const logoUrl = chrome.runtime.getURL(dest.logo);
    destsHTML += `
      <div class="fpk-action-item fpk-dest-item" data-dest="${key}">
        <div class="fpk-dest-logo"><img src="${logoUrl}" alt="${dest.label}"></div>
        <div class="fpk-action-info">
          <span class="fpk-action-label">${dest.label}</span>
          <span class="fpk-action-desc">ส่งรูปไปยัง ${dest.label}</span>
        </div>
      </div>`;
  }

  modal.innerHTML = `
    ${closeBtn()}
    <div class="fpk-header-section">
      ${thumbUrl ? `<div class="fpk-preview-thumb"><img src="${thumbUrl}" alt=""></div>` : ""}
      <div class="fpk-header-text">
        <div class="fpk-title">${icon("send", 18)} เลือกปลายทาง</div>
        <div class="fpk-subtitle">ส่งรูปไปยัง Flow ไหน?</div>
      </div>
    </div>
    <div class="fpk-file-chip">${icon("fileImage", 14)}<span>${filename}</span></div>
    <div class="fpk-divider"></div>
    <div class="fpk-action-list fpk-grid">${destsHTML}</div>
    <div class="fpk-back-row"><button class="fpk-btn fpk-btn-back" id="fpk-back-btn">${icon("arrowLeft", 14)} ย้อนกลับ</button></div>`;

  document.getElementById("fpk-close-btn").addEventListener("click", removeModal);
  document.getElementById("fpk-back-btn").addEventListener("click", () => {
    removeModal();
    showActionChooser(blob, filename, thumbUrl);
  });

  modal.querySelectorAll(".fpk-dest-item").forEach((el) => {
    el.addEventListener("click", () => {
      const destination = el.dataset.dest;
      removeModal();
      loadRowsAndPick(blob, filename, thumbUrl, destination);
    });
  });
}

// =============================================================
// 6d. โหลด rows แล้วแสดง Row Picker
// =============================================================
async function loadRowsAndPick(blob, filename, thumbUrl, destination) {
  const dest = DESTINATIONS[destination];

  const modal = createOverlay();
  modal.innerHTML = `
    ${closeBtn()}
    <div class="fpk-loading-section">
      <div class="fpk-spinner">${icon("loader", 24)}</div>
      <div class="fpk-title">กำลังโหลดข้อมูล...</div>
      <div class="fpk-subtitle">ดึงรายการแถวจาก <span style="color:${dest.color};font-weight:600;">${dest.label}</span></div>
    </div>`;
  document.getElementById("fpk-close-btn").addEventListener("click", removeModal);

  try {
    const rows = await fetchRows(dest.rowsUrl);
    removeModal();
    showRowPicker(rows, blob, filename, thumbUrl, destination);
  } catch (err) {
    removeModal();
    showError({ filename, message: `ดึงข้อมูลจาก Sheet ไม่ได้: ${err.message}` });
  }
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === "showSettingsModal") showSettingsModal();
});

// =============================================================
// 7. Settings & History Modal
// =============================================================
async function showSettingsModal() {
  const config = await getConfig();
  const history = await new Promise((r) => chrome.runtime.sendMessage({ type: "getHistory" }, r));
  const authStatus = await checkAuth();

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
        <div class="fpk-divider"></div>
        <div class="fpk-settings-header" style="margin-top:8px;">
          <div class="fpk-title" style="justify-content:flex-start;font-size:14px;">${icon("shield", 16)} บัญชี Dashboard</div>
        </div>
        ${authStatus.loggedIn ? `
          <div class="fpk-target-card" style="margin-bottom:8px;">
            <div class="fpk-target-item">${icon("circleCheck", 14)}<span class="fpk-target-key">สถานะ</span><span class="fpk-target-val accent">เชื่อมต่อแล้ว</span></div>
            <div class="fpk-target-item">${icon("newspaper", 14)}<span class="fpk-target-key">ชื่อ</span><span class="fpk-target-val">${authStatus.user?.displayName || "-"}</span></div>
            <div class="fpk-target-item">${icon("hash", 14)}<span class="fpk-target-key">อีเมล</span><span class="fpk-target-val">${authStatus.user?.email || "-"}</span></div>
          </div>
          <button class="fpk-btn" id="fpk-s-logout" style="background:#27272a;color:#f87171;width:100%;justify-content:center;">${icon("logOut", 14)} ออกจากระบบ</button>
        ` : `
          <div class="fpk-target-card" style="margin-bottom:8px;">
            <div class="fpk-target-item">${icon("circleX", 14)}<span class="fpk-target-key">สถานะ</span><span class="fpk-target-val error-text">ยังไม่ได้เข้าสู่ระบบ</span></div>
          </div>
          <button class="fpk-btn primary" id="fpk-s-login" style="width:100%;justify-content:center;">${icon("logIn", 14)} เข้าสู่ระบบ</button>
        `}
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

  // Login/Logout in settings
  const logoutBtn = document.getElementById("fpk-s-logout");
  if (logoutBtn) {
    logoutBtn.addEventListener("click", () => {
      chrome.runtime.sendMessage({ type: "logout" }, () => {
        removeModal();
        showSettingsModal();
      });
    });
  }
  const loginBtn = document.getElementById("fpk-s-login");
  if (loginBtn) {
    loginBtn.addEventListener("click", () => {
      loginBtn.disabled = true;
      loginBtn.classList.add("fpk-icon-spin");
      loginBtn.innerHTML = `${icon("loader", 14)} กำลังเปิดหน้า Login...`;
      chrome.runtime.sendMessage({ type: "startLogin" }, (resp) => {
        removeModal();
        showSettingsModal();
      });
    });
  }
}

console.log("[XP-FPK] Content script loaded");
