// Runs in the page's own JS world so it can see the Authorization header the
// Targetprocess app attaches to its API calls. The isolated content script asks
// for the latest token via a DOM event (dispatchEvent is synchronous).
(() => {
  let token = null;

  const remember = (value) => {
    if (typeof value === "string" && /^Bearer\s+\S+/i.test(value)) token = value;
  };

  const origFetch = window.fetch;
  window.fetch = function (input, init) {
    try {
      const h = (init && init.headers) || (input instanceof Request ? input.headers : null);
      if (h) {
        if (typeof h.get === "function") remember(h.get("authorization"));
        else if (Array.isArray(h)) h.forEach(([k, v]) => /^authorization$/i.test(k) && remember(v));
        else Object.keys(h).forEach((k) => /^authorization$/i.test(k) && remember(h[k]));
      }
    } catch { /* never break the app */ }
    return origFetch.apply(this, arguments);
  };

  const origSet = XMLHttpRequest.prototype.setRequestHeader;
  XMLHttpRequest.prototype.setRequestHeader = function (name, value) {
    try { if (/^authorization$/i.test(name)) remember(value); } catch { /* ignore */ }
    return origSet.apply(this, arguments);
  };

  document.addEventListener("tpvote-get-token", () => {
    document.dispatchEvent(new CustomEvent("tpvote-token", { detail: token }));
  });
})();
