/**
 * Canva — Main World Injector
 * Intercepts downloads and prevents default Canva download
 */
(function () {
  "use strict";

  console.log("[XP-INJ-Canva] Starting...");

  const captured = new Set();
  const pendingBlobUrls = new Set();
  const usedNames = new Map(); // track name usage for dedup

  /**
   * Extract design name from Canva page title
   * Canva titles look like: "Design Name - Canva" or "Design Name"
   */
  function getCanvaDesignName() {
    const title = document.title || "";
    // Strip " - Canva" suffix if present
    let name = title.replace(/\s*[-–—]\s*Canva\s*$/i, "").trim();
    if (!name || name.toLowerCase() === "canva") return "";
    // Sanitize for filename
    return name.replace(/[<>:"/\\|?*]/g, "-").replace(/\s+/g, " ").trim();
  }

  /**
   * Get a unique filename — appends _1, _2, etc. if duplicated
   */
  function dedup(name) {
    if (!usedNames.has(name)) {
      usedNames.set(name, 1);
      return name;
    }
    const count = usedNames.get(name);
    usedNames.set(name, count + 1);
    return `${name}_${count}`;
  }

  /**
   * Resolve the best filename:
   * 1. <a download="..."> attribute (Canva sets this to design name)
   * 2. Page title (design name)
   * 3. Fallback "canva-export"
   */
  function resolveFilename(downloadAttr) {
    let raw = "";
    if (downloadAttr) {
      // Strip extension if Canva added one (e.g. "My Design.png")
      raw = downloadAttr.replace(/\.(png|jpg|jpeg|webp|svg|pdf|gif|zip)$/i, "").trim();
    }
    if (!raw) {
      raw = getCanvaDesignName();
    }
    if (!raw) {
      raw = "canva-export";
    }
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

  // 1. Intercept createObjectURL
  const origCreateURL = URL.createObjectURL;
  URL.createObjectURL = function (obj) {
    const url = origCreateURL.apply(this, arguments);
    if (obj instanceof Blob) {
      if ((obj.type?.startsWith("image/") && obj.size > 50000) || obj.size > 100000) {
        pendingBlobUrls.add(url);
        send(obj, resolveFilename(""));
      }
    }
    return url;
  };

  // 2. Intercept anchor click
  const origClick = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (this.download || this.href?.startsWith("blob:")) {
      if (this.href?.startsWith("blob:") && pendingBlobUrls.has(this.href)) {
        return; // Block download
      }
      if (this.href?.startsWith("blob:")) {
        fetch(this.href)
          .then((r) => r.blob())
          .then((blob) => {
            if (blob.size > 50000) {
              send(blob, resolveFilename(this.download));
              return;
            }
            origClick.apply(this, arguments);
          })
          .catch(() => origClick.apply(this, arguments));
        return;
      }
    }
    return origClick.apply(this, arguments);
  };

  // 3. Intercept appendChild
  const origAppendChild = Node.prototype.appendChild;
  Node.prototype.appendChild = function (child) {
    if (child instanceof HTMLAnchorElement && child.href?.startsWith("blob:") && pendingBlobUrls.has(child.href)) {
      return child;
    }
    return origAppendChild.apply(this, arguments);
  };

  // 4. Intercept fetch
  const origFetch = window.fetch;
  window.fetch = async function (...args) {
    const res = await origFetch.apply(this, args);
    try {
      const url = String(args[0]?.url || args[0] || "");
      const ct = res.headers.get("content-type") || "";
      if (ct.startsWith("image/") && !url.includes(".svg")) {
        const clone = res.clone();
        const blob = await clone.blob();
        if (blob.size > 50000) send(blob, resolveFilename(""));
      }
    } catch (e) {}
    return res;
  };

  // 5. Intercept XHR
  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (m, url) {
    this._url = url;
    return origOpen.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function () {
    this.addEventListener("load", () => {
      try {
        const ct = this.getResponseHeader("content-type") || "";
        if (ct.startsWith("image/") && this.response instanceof Blob && this.response.size > 50000) {
          send(this.response, resolveFilename(""));
        }
      } catch (e) {}
    });
    return origSend.apply(this, arguments);
  };

  // 6. Click listener
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a");
    if (!a) return;
    if (a.download || a.href?.startsWith("blob:")) {
      if (a.href?.startsWith("blob:")) {
        e.preventDefault();
        e.stopPropagation();
        fetch(a.href)
          .then((r) => r.blob())
          .then((blob) => { if (blob.size > 50000) send(blob, resolveFilename(a.download)); })
          .catch(() => {});
        return false;
      }
    }
  }, true);

  // 7. MutationObserver
  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node instanceof HTMLAnchorElement && node.href?.startsWith("blob:")) {
          fetch(node.href)
            .then((r) => r.blob())
            .then((blob) => {
              if (blob.size > 50000) {
                pendingBlobUrls.add(node.href);
                send(blob, resolveFilename(node.download));
              }
            })
            .catch(() => {});
        }
      }
    }
  });
  observer.observe(document, { childList: true, subtree: true });

  console.log("[XP-INJ-Canva] Ready");
})();
