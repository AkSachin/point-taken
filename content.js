(() => {
  const SESSION_RE = /\/session\/([0-9a-f-]{36})/i;
  const STORE_KEY = "tpvote.lastValue";
  const HOST_ID = "tp-custom-vote-host";

  const CSS = `
    :host { all: initial; }
    .panel {
      position: fixed; right: 20px; bottom: 20px; z-index: 2147483647;
      width: 260px; box-sizing: border-box; padding: 14px 16px 16px;
      background: #fff; color: #1f2430; border: 1px solid #dfe3ea; border-radius: 12px;
      box-shadow: 0 8px 28px rgba(20, 30, 60, .18);
      font: 14px/1.4 -apple-system, "Segoe UI", Roboto, sans-serif;
    }
    .head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; }
    .title { font-weight: 600; font-size: 13px; letter-spacing: .02em; }
    .toggle { all: unset; cursor: pointer; padding: 0 6px; color: #7a8294; font-size: 18px; line-height: 1; }
    .toggle:hover { color: #1f2430; }
    .row { display: flex; gap: 8px; }
    input {
      flex: 1; min-width: 0; box-sizing: border-box; padding: 9px 11px; font: inherit; color: inherit;
      border: 1px solid #c8cedb; border-radius: 8px; background: #fff; outline: none;
    }
    input:focus { border-color: #4f6df5; box-shadow: 0 0 0 3px rgba(79, 109, 245, .18); }
    button.send {
      padding: 9px 14px; font: inherit; font-weight: 600; color: #fff; cursor: pointer;
      background: #4f6df5; border: 0; border-radius: 8px;
    }
    button.send:hover:not(:disabled) { background: #3d59d8; }
    button.send:disabled { opacity: .55; cursor: default; }
    .status { margin-top: 9px; min-height: 18px; font-size: 12.5px; color: #7a8294; }
    .status.ok { color: #1a8a4a; }
    .status.err { color: #c62f3b; }
    .panel.collapsed .body { display: none; }
    .panel.collapsed .head { margin-bottom: 0; }
    @media (prefers-color-scheme: dark) {
      .panel { background: #20242e; color: #e7eaf1; border-color: #353b4a; }
      input { background: #171a22; border-color: #3b4252; }
    }
  `;

  const sessionId = () => (location.hash.match(SESSION_RE) || [])[1] || null;

  const store = {
    get: () => new Promise((res) => {
      try { chrome.storage.local.get(STORE_KEY, (o) => res(o && o[STORE_KEY] || "")); }
      catch { res(""); }
    }),
    set: (v) => { try { chrome.storage.local.set({ [STORE_KEY]: v }); } catch { /* ignore */ } },
  };

  // Ask the main-world hook for the Bearer token the app last used.
  function getToken() {
    let token = null;
    const onToken = (e) => { token = e.detail; };
    document.addEventListener("tpvote-token", onToken);
    document.dispatchEvent(new CustomEvent("tpvote-get-token"));
    document.removeEventListener("tpvote-token", onToken);
    return token;
  }

  function tokenExpired(bearer) {
    try {
      const payload = JSON.parse(atob(bearer.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
      return payload.exp * 1000 < Date.now();
    } catch { return false; }
  }

  async function sendVote(id, value) {
    const token = getToken();
    if (!token) throw new Error("no auth token captured yet — click any card or reload the page, then retry");
    if (tokenExpired(token)) throw new Error("auth token expired — interact with the page to refresh it, then retry");
    const res = await fetch(`/svc/estimation/sessions/${id}/votes`, {
      method: "PUT",
      credentials: "include",
      headers: { "Content-Type": "application/json", Accept: "*/*", Authorization: token },
      body: JSON.stringify({ value }),
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`HTTP ${res.status}${text ? `: ${text.slice(0, 120)}` : ""}`);
    }
  }

  async function mount() {
    const host = document.createElement("div");
    host.id = HOST_ID;
    const root = host.attachShadow({ mode: "open" });
    root.innerHTML = `
      <style>${CSS}</style>
      <div class="panel">
        <div class="head">
          <span class="title">Point Taken!</span>
          <button class="toggle" title="Collapse / expand">&minus;</button>
        </div>
        <div class="body">
          <div class="row">
            <input type="text" placeholder="5-ish ☕" autocomplete="off" />
            <button class="send">Vote</button>
          </div>
          <div class="status" role="status"></div>
        </div>
      </div>`;
    document.documentElement.appendChild(host);

    const panel = root.querySelector(".panel");
    const input = root.querySelector("input");
    const btn = root.querySelector("button.send");
    const status = root.querySelector(".status");
    const toggle = root.querySelector(".toggle");

    const say = (msg, cls = "") => { status.textContent = msg; status.className = `status ${cls}`; };

    input.value = await store.get();

    toggle.addEventListener("click", () => {
      const c = panel.classList.toggle("collapsed");
      toggle.innerHTML = c ? "+" : "&minus;";
    });

    async function submit() {
      const value = input.value.trim();
      const id = sessionId();
      if (!value) return say("Enter a value first.", "err");
      if (!id) return say("No voting session found in URL.", "err");
      btn.disabled = true;
      say("Sending…");
      try {
        await sendVote(id, value);
        store.set(value);
        say(`Voted ${value}`, "ok");
      } catch (e) {
        say(`Failed: ${e.message}`, "err");
      } finally {
        btn.disabled = false;
      }
    }

    btn.addEventListener("click", submit);
    // stop key events reaching the host app's shortcuts
    input.addEventListener("keydown", (e) => {
      e.stopPropagation();
      if (e.key === "Enter") submit();
    });
    input.addEventListener("keyup", (e) => e.stopPropagation());
    input.addEventListener("keypress", (e) => e.stopPropagation());

    return host;
  }

  // The UI is a hash-routed SPA: show the panel only while a session is open.
  let mounting = false;
  async function sync() {
    const existing = document.getElementById(HOST_ID);
    if (sessionId()) {
      if (!existing && !mounting) {
        mounting = true;
        try { await mount(); } finally { mounting = false; }
      }
    } else if (existing) {
      existing.remove();
    }
  }

  window.addEventListener("hashchange", sync);
  sync();
})();
