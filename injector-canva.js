/**
 * Canva — Main World Injector
 * Intercepts ONLY actual downloads (anchor click with download attr / blob URL)
 * Does NOT intercept canvas rendering, image imports, or fetch/XHR
 */
(function () {
  "use strict";

  console.log("[XP-INJ-Canva] Starting...");

  const captured = new Set();
  const usedNames = new Map();

  // Store blobs created via createObjectURL so we can read them later on download
  const BLOB_STORE = new Map();

  function getCanvaDesignName() {
    const title = document.title || "";
    let name = title.replace(/\s*[-–—]\s*Canva\s*$/i, "").trim();
    if (!name || name.toLowerCase() === "canva") return "";
    return name.replace(/[<>:"/\\|?*]/g, "-").replace(/\s+/g, " ").trim();
  }

  function dedup(name) {
    if (!usedNames.has(name)) {
      usedNames.set(name, 1);
      return name;
    }
    const count = usedNames.get(name);
    usedNames.set(name, count + 1);
    return `${name}_${count}`;
  }

  function resolveFilename(downloadAttr) {
    let raw = "";
    if (downloadAttr) {
      raw = downloadAttr.replace(/\.(png|jpg|jpeg|webp|svg|pdf|gif|zip)$/i, "").trim();
    }
    if (!raw) raw = getCanvaDesignName();
    if (!raw) raw = "canva-export";
    return dedup(raw);
  }

  function send(blob, name) {
    const key = blob.size + "-" + (name || "");
    if (captured.has(key)) return;
    if (blob.size < 5000) return;
    captured.add(key);

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        window.postMessage({
          type: "CANVA_EXPORT_CAPTURED",
          source: "smart-canva-exporter",
          data: {
            base64: reader.result,
            originalSize: blob.size,
            mimeType: blob.type || "image/png",
            filename: name || "canva-export",
            width: img.naturalWidth,
            height: img.naturalHeight,
          },
          showOverlay: true,
        }, "*");
      };
      img.onerror = () => {
        window.postMessage({
          type: "CANVA_EXPORT_CAPTURED",
          source: "smart-canva-exporter",
          data: {
            base64: reader.result,
            originalSize: blob.size,
            mimeType: blob.type || "image/png",
            filename: name || "canva-export",
            width: 0,
            height: 0,
          },
          showOverlay: true,
        }, "*");
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(blob);
  }

  // 1. Intercept createObjectURL — ONLY store blobs, do NOT send/trigger overlay
  const origCreateURL = URL.createObjectURL;
  URL.createObjectURL = function (obj) {
    const url = origCreateURL.apply(this, arguments);
    if (obj instanceof Blob && obj.size > 50000) {
      BLOB_STORE.set(url, obj);
      // Auto-cleanup after 5 minutes
      setTimeout(() => BLOB_STORE.delete(url), 300000);
    }
    return url;
  };

  // Delay revokeObjectURL so we can still read blobs on download
  const origRevokeURL = URL.revokeObjectURL;
  URL.revokeObjectURL = function (url) {
    if (BLOB_STORE.has(url)) {
      setTimeout(() => {
        origRevokeURL.apply(this, [url]);
        BLOB_STORE.delete(url);
      }, 30000);
      return;
    }
    return origRevokeURL.apply(this, arguments);
  };

  const origClick = HTMLAnchorElement.prototype.click;
  const origFetch = window.fetch;

  // 2. Intercept anchor click — ONLY trigger on actual download actions
  HTMLAnchorElement.prototype.click = function () {
    const href = this.href || "";
    const downloadAttr = this.getAttribute("download");

    // Only intercept if this is a download action (has download attr or blob: URL)
    if (href.startsWith("blob:")) {
      const filename = resolveFilename(downloadAttr || "");
      const blob = BLOB_STORE.get(href);

      if (blob && blob.size > 50000) {
        // This is a real download — intercept it
        send(blob, filename);
        return; // Block the default download
      }

      // Blob not in store — try to fetch it
      origFetch(href)
        .then((r) => r.blob())
        .then((fetchedBlob) => {
          if (fetchedBlob.size > 50000) {
            send(fetchedBlob, filename);
          } else {
            origClick.call(this);
          }
        })
        .catch(() => origClick.call(this));
      return;
    }

    // Non-blob links — pass through
    return origClick.call(this);
  };

  // 3. Click event listener — catch clicks on <a> with download attribute
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a) return;

    const href = a.href || "";
    const downloadAttr = a.getAttribute("download");

    // Only intercept blob: downloads
    if (href.startsWith("blob:") && (downloadAttr !== null || downloadAttr !== undefined)) {
      e.preventDefault();
      e.stopPropagation();

      const filename = resolveFilename(downloadAttr || "");
      const blob = BLOB_STORE.get(href);

      if (blob && blob.size > 50000) {
        send(blob, filename);
        return false;
      }

      origFetch(href)
        .then((r) => r.blob())
        .then((blob) => { if (blob.size > 50000) send(blob, filename); })
        .catch(() => {});
      return false;
    }
  }, true);

  // 4. MutationObserver — catch dynamically created <a> download links
  //    Only intercept anchors that have a download attribute (real exports)
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (!(node instanceof HTMLAnchorElement)) continue;
        const href = node.href || "";
        const downloadAttr = node.getAttribute("download");

        // Only intercept if it has a download attribute AND is a blob URL
        if (!href.startsWith("blob:") || downloadAttr === null) continue;

        const filename = resolveFilename(downloadAttr || "");
        const blob = BLOB_STORE.get(href);
        if (blob && blob.size > 50000) {
          send(blob, filename);
          continue;
        }

        origFetch(href)
          .then((r) => r.blob())
          .then((blob) => {
            if (blob.size > 50000) send(blob, filename);
          })
          .catch(() => {});
      }
    }
  });
  observer.observe(document, { childList: true, subtree: true });

  // NOTE: We intentionally do NOT intercept fetch() or XHR responses.
  // Those were causing false triggers when Canva loads images onto the canvas
  // (imports, thumbnails, previews, etc.)

  console.log("[XP-INJ-Canva] Ready (download-only mode)");
})();
