/**
 * Freepik — Main World Injector
 * Override URL.createObjectURL / revokeObjectURL / <a>.click()
 * ส่ง blob data กลับไปให้ content script ผ่าน CustomEvent
 */
(function () {
  "use strict";

  const BLOB_STORE = new Map();
  const _createObjectURL = URL.createObjectURL.bind(URL);
  const _revokeObjectURL = URL.revokeObjectURL.bind(URL);
  const _anchorClick = HTMLAnchorElement.prototype.click;

  URL.createObjectURL = function (obj) {
    const url = _createObjectURL(obj);
    if (obj instanceof Blob && obj.size > 50000) {
      BLOB_STORE.set(url, obj);
      console.log("[XP-INJ-FPK] Stored blob:", url, obj.type, (obj.size / 1024).toFixed(1) + "KB");
      setTimeout(() => BLOB_STORE.delete(url), 120000);
    }
    return url;
  };

  URL.revokeObjectURL = function (url) {
    if (BLOB_STORE.has(url)) {
      setTimeout(() => {
        _revokeObjectURL(url);
        BLOB_STORE.delete(url);
      }, 15000);
      return;
    }
    return _revokeObjectURL(url);
  };

  HTMLAnchorElement.prototype.click = function () {
    const href = this.href || "";
    if (href.startsWith("blob:")) {
      const filename = this.getAttribute("download") || "";
      const blob = BLOB_STORE.get(href);

      if (blob) {
        // Only intercept image blobs
        if (!blob.type || !blob.type.startsWith("image/")) {
          return _anchorClick.call(this);
        }
        const reader = new FileReader();
        reader.onload = function () {
          window.dispatchEvent(
            new CustomEvent("fpk-blob-download", {
              detail: { base64: reader.result, filename, type: blob.type, size: blob.size },
            })
          );
        };
        reader.readAsDataURL(blob);
        return;
      }

      fetch(href)
        .then((r) => r.blob())
        .then((fetchedBlob) => {
          // Only intercept image blobs
          if (!fetchedBlob.type || !fetchedBlob.type.startsWith("image/")) {
            return _anchorClick.call(this);
          }
          const reader = new FileReader();
          reader.onload = function () {
            window.dispatchEvent(
              new CustomEvent("fpk-blob-download", {
                detail: { base64: reader.result, filename, type: fetchedBlob.type, size: fetchedBlob.size },
              })
            );
          };
          reader.readAsDataURL(fetchedBlob);
        })
        .catch(() => _anchorClick.call(this));
      return;
    }
    return _anchorClick.call(this);
  };

  console.log("[XP-INJ-FPK] Main world injector loaded");
})();
