/**
 * Shutterstock — Main World Injector
 * Override URL.createObjectURL / revokeObjectURL / <a>.click() / fetch / XHR
 * ดักจับทั้ง blob URL และ direct image URL downloads
 * ส่ง blob data กลับไปให้ content script ผ่าน CustomEvent
 */
(function () {
  "use strict";

  const BLOB_STORE = new Map();
  const IMAGE_EXTS = /\.(png|jpg|jpeg|webp|tiff|bmp)(\?|$)/i;
  // Dedup: ป้องกัน event ซ้ำจากหลาย hook พร้อมกัน (cooldown 500ms)
  // ใช้ Map<string, number> เก็บ timestamp ล่าสุด
  const recentSent = new Map();
  const DEDUP_MS = 500;

  const _createObjectURL = URL.createObjectURL.bind(URL);
  const _revokeObjectURL = URL.revokeObjectURL.bind(URL);
  const _anchorClick = HTMLAnchorElement.prototype.click;
  const _fetch = window.fetch;
  const _xhrOpen = XMLHttpRequest.prototype.open;
  const _xhrSend = XMLHttpRequest.prototype.send;

  // ล้าง recentSent ทุก 30 วินาที ไม่ให้สะสม
  setInterval(() => {
    const cutoff = Date.now() - 10000;
    for (const [k, t] of recentSent) {
      if (t < cutoff) recentSent.delete(k);
    }
  }, 30000);

  function sendBlob(blob, filename) {
    if (blob.size < 5000) return;

    // Dedup key: ใช้ size + type เท่านั้น (ไม่ใช้ filename เพราะอาจต่างกันแม้เป็นไฟล์เดียวกัน)
    // cooldown สั้นแค่ 500ms เพื่อป้องกัน multi-hook fire พร้อมกัน
    // แต่ไม่บล็อกการโหลดซ้ำจริงๆ
    const key = blob.size + "-" + blob.type;
    const now = Date.now();
    const lastTime = recentSent.get(key) || 0;
    if (now - lastTime < DEDUP_MS) {
      console.log("[XP-INJ-SS] Dedup skip (same blob within 500ms)");
      return;
    }
    recentSent.set(key, now);

    const reader = new FileReader();
    reader.onload = function () {
      console.log("[XP-INJ-SS] Dispatching ss-blob-download:", filename, (blob.size / 1024).toFixed(1) + "KB");
      window.dispatchEvent(
        new CustomEvent("ss-blob-download", {
          detail: { base64: reader.result, filename, type: blob.type, size: blob.size },
        })
      );
    };
    reader.readAsDataURL(blob);
  }

  function extractFilename(url, downloadAttr) {
    if (downloadAttr && !downloadAttr.startsWith("http")) return downloadAttr;
    try {
      const src = downloadAttr || url;
      const pathname = new URL(src).pathname;
      const parts = pathname.split("/");
      for (let i = parts.length - 1; i >= 0; i--) {
        const seg = decodeURIComponent(parts[i]).trim();
        if (seg && IMAGE_EXTS.test(seg)) return seg;
      }
      const last = decodeURIComponent(parts[parts.length - 1] || "").trim();
      if (last && last.length > 1) return last;
    } catch {}
    return `shutterstock_${Date.now()}.jpg`;
  }

  function isImageUrl(url) {
    if (!url) return false;
    return IMAGE_EXTS.test(url) ||
      url.includes("/image") ||
      (url.includes("shutterstock") && (url.includes(".jpg") || url.includes(".png") || url.includes(".webp")));
  }


  // 1. Intercept createObjectURL — จับ blob ที่สร้างขึ้น
  URL.createObjectURL = function (obj) {
    const url = _createObjectURL(obj);
    if (obj instanceof Blob && obj.size > 5000) {
      BLOB_STORE.set(url, obj);
      console.log("[XP-INJ-SS] Stored blob:", url, obj.type, (obj.size / 1024).toFixed(1) + "KB");
      // เก็บไว้นานขึ้น 5 นาที
      setTimeout(() => BLOB_STORE.delete(url), 300000);
    }
    return url;
  };

  // 2. Delay revokeObjectURL เพื่อให้ทันดักจับ
  URL.revokeObjectURL = function (url) {
    if (BLOB_STORE.has(url)) {
      setTimeout(() => {
        _revokeObjectURL(url);
        BLOB_STORE.delete(url);
      }, 30000);
      return;
    }
    return _revokeObjectURL(url);
  };

  // 3. Intercept anchor click — จับทั้ง blob: และ direct image URL
  HTMLAnchorElement.prototype.click = function () {
    const href = this.href || "";
    const downloadAttr = this.getAttribute("download") || "";

    // Case A: blob: URL
    if (href.startsWith("blob:")) {
      const filename = downloadAttr || `shutterstock_${Date.now()}.png`;
      const blob = BLOB_STORE.get(href);

      if (blob) {
        console.log("[XP-INJ-SS] Anchor click blob:", filename);
        sendBlob(blob, filename);
        return;
      }

      // blob ไม่อยู่ใน store — ลอง fetch
      _fetch(href)
        .then((r) => r.blob())
        .then((fetchedBlob) => {
          if (fetchedBlob.size > 5000) {
            sendBlob(fetchedBlob, filename);
          } else {
            _anchorClick.call(this);
          }
        })
        .catch(() => _anchorClick.call(this));
      return;
    }

    // Case B: Direct image URL
    if (downloadAttr || isImageUrl(href)) {
      const filename = extractFilename(href, downloadAttr);
      console.log("[XP-INJ-SS] Anchor click direct URL:", filename);

      _fetch(href)
        .then((r) => {
          if (!r.ok) throw new Error(`HTTP ${r.status}`);
          return r.blob();
        })
        .then((blob) => {
          if (blob.size > 5000 && (blob.type.startsWith("image/") || IMAGE_EXTS.test(filename))) {
            sendBlob(blob, filename);
          } else {
            _anchorClick.call(this);
          }
        })
        .catch(() => _anchorClick.call(this));
      return;
    }

    return _anchorClick.call(this);
  };

  // 4. Click event listener — จับ click บน <a> ที่มี download หรือ image href
  // ใช้เป็น fallback เผื่อ anchor.click() ไม่ถูกเรียก
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[download], a[href]");
    if (!a) return;

    const href = a.href || "";
    const downloadAttr = a.getAttribute("download");

    if (href.startsWith("blob:") || (downloadAttr !== null && isImageUrl(href))) {
      e.preventDefault();
      e.stopPropagation();

      const filename = extractFilename(href, downloadAttr || "");

      if (href.startsWith("blob:")) {
        const blob = BLOB_STORE.get(href);
        if (blob) {
          sendBlob(blob, filename);
          return false;
        }
      }

      _fetch(href)
        .then((r) => r.blob())
        .then((blob) => {
          if (blob.size > 5000) sendBlob(blob, filename);
        })
        .catch(() => {});
      return false;
    }
  }, true);

  // 5. Intercept fetch — จับ image response ขนาดใหญ่
  window.fetch = async function (...args) {
    const res = await _fetch.apply(this, args);
    try {
      const url = String(args[0]?.url || args[0] || "");
      const ct = res.headers.get("content-type") || "";
      if (ct.startsWith("image/") && isImageUrl(url)) {
        const clone = res.clone();
        const blob = await clone.blob();
        if (blob.size > 50000) {
          const filename = extractFilename(url, "");
          sendBlob(blob, filename);
        }
      }
    } catch (e) {}
    return res;
  };

  // 6. Intercept XMLHttpRequest — Shutterstock อาจใช้ XHR สำหรับ paid downloads
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this._xpUrl = String(url || "");
    return _xhrOpen.call(this, method, url, ...rest);
  };

  XMLHttpRequest.prototype.send = function (...args) {
    this.addEventListener("load", function () {
      try {
        const url = this._xpUrl || "";
        const ct = this.getResponseHeader("content-type") || "";
        if (ct.startsWith("image/") && this.response instanceof Blob && this.response.size > 50000) {
          const filename = extractFilename(url, "");
          console.log("[XP-INJ-SS] XHR image intercepted:", filename);
          sendBlob(this.response, filename);
        }
      } catch (e) {}
    });
    return _xhrSend.apply(this, args);
  };

  // 7. MutationObserver — จับ <a> ที่ถูกเพิ่มเข้ามาใน DOM
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (!(node instanceof HTMLAnchorElement)) continue;
        const href = node.href || "";
        const dl = node.getAttribute("download");
        if (!href.startsWith("blob:") && !(dl !== null && isImageUrl(href))) continue;

        const filename = extractFilename(href, dl || "");
        if (href.startsWith("blob:")) {
          const blob = BLOB_STORE.get(href);
          if (blob) { sendBlob(blob, filename); continue; }
        }
        _fetch(href)
          .then((r) => r.blob())
          .then((blob) => { if (blob.size > 5000) sendBlob(blob, filename); })
          .catch(() => {});
      }
    }
  });
  observer.observe(document, { childList: true, subtree: true });

  console.log("[XP-INJ-SS] Main world injector loaded (blob + direct URL + XHR)");
})();
