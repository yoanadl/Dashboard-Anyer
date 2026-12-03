/* Local storage layer for the hosted version of the IT Anyer tracker.
   It stands in for the claude.ai artifact APIs (db, user, downloads) so the
   same page runs on any static host (Vercel, GitHub Pages, Netlify).
   Data lives in this browser's localStorage, seeded from seed.json. */
(function () {
  if (window.claude && window.claude.use) return; // running inside claude.ai: use the real APIs

  const KEY = 'itanyer-store-v1';
  const COLS = ['jobs', 'logs', 'projects', 'progress', 'weeks', 'problems', 'assessment', 'sites'];
  const listeners = {};
  let state = null, newerSeed = null, ready = null;

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const emptyCols = () => Object.fromEntries(COLS.map((n) => [n, {}]));
  function fromBackup(b) {
    const c = emptyCols();
    if (b && b.collections) for (const n of COLS) for (const d of b.collections[n] || []) if (d && d._id) c[n][d._id] = d.data || {};
    return c;
  }
  const hasData = () => state && COLS.some((n) => Object.keys(state.cols[n]).length);
  function persist() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { alert('This browser could not save the change (storage full or blocked).'); throw e; } }
  function load() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }

  async function init() {
    let seed = null;
    try { const r = await fetch('seed.json', {cache: 'no-store'}); if (r.ok) seed = await r.json(); } catch {}
    const seedId = seed && seed.exported ? seed.exported : 'none';
    const cur = load();
    if (cur && cur.cols && (cur.seedId === seedId || cur.dirty)) {
      state = cur;
      if (seed && cur.seedId !== seedId) newerSeed = seed;
    } else {
      state = {seedId, dirty: false, cols: fromBackup(seed)};
      try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {}
    }
  }

  function snap(name) {
    return {metadata: {fromCache: false}, docs: Object.entries(state.cols[name] || {}).map(([id, d]) => ({id, data: () => clone(d)}))};
  }
  function notify(name) { setTimeout(() => (listeners[name] || []).forEach((l) => l.ok(snap(name))), 0); }
  function write(name, fn) { if (!COLS.includes(name)) state.cols[name] = state.cols[name] || {}; fn(state.cols[name]); state.dirty = true; persist(); notify(name); }
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  function split(path) { const i = path.indexOf('/'); return [path.slice(0, i), path.slice(i + 1)]; }

  const db = {
    collection(name) {
      return {
        onSnapshot(ok, err) {
          (listeners[name] = listeners[name] || []).push({ok, err});
          ready.then(() => {
            if (!hasData()) { if (err) setTimeout(() => err({code: 'empty'}), 0); return; }
            ok(snap(name));
          });
          return () => { listeners[name] = (listeners[name] || []).filter((l) => l.ok !== ok); };
        },
        async add(data) { await ready; const id = newId(); write(name, (c) => { c[id] = clone(data); }); return {id}; },
      };
    },
    doc(path) {
      const [name, id] = split(path);
      return {
        async set(data) { await ready; write(name, (c) => { c[id] = clone(data); }); },
        async update(patch) { await ready; write(name, (c) => { c[id] = Object.assign(c[id] || {}, clone(patch)); }); },
        async delete() { await ready; write(name, (c) => { delete c[id]; }); },
      };
    },
  };

  const TYPES = {csv: 'text/csv', json: 'application/json', md: 'text/markdown', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'};
  const downloads = {
    async save({filename, data}) {
      const ext = String(filename).split('.').pop().toLowerCase();
      const blob = new Blob([data], {type: TYPES[ext] || 'application/octet-stream'});
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = filename;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    },
  };
  const user = {async can() { return true; }};

  function restoreFrom(backup, label) {
    if (!backup || backup.app !== 'it-anyer-tracker' || !backup.collections) { alert('That file is not an IT Anyer tracker backup (seed.json).'); return; }
    if (hasData() && !confirm(`Replace the data in this browser with ${label}? Changes made here that are not in that file will be lost.`)) return;
    state = {seedId: state ? state.seedId : 'none', dirty: true, cols: fromBackup(backup)};
    persist(); location.reload();
  }

  function notice(html, buttons) {
    const n = document.createElement('div');
    n.setAttribute('role', 'status');
    n.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:100;background:var(--bg,#fff);color:var(--ink,#111);border:1px solid var(--line,#ccc);border-radius:8px;box-shadow:0 6px 24px rgba(0,0,0,.25);padding:10px 14px;display:flex;gap:10px;align-items:center;font-size:13px;max-width:92vw;flex-wrap:wrap';
    n.innerHTML = `<span>${html}</span>`;
    for (const [label, fn] of buttons) { const b = document.createElement('button'); b.type = 'button'; b.className = 'sm'; b.textContent = label; b.onclick = () => { n.remove(); fn && fn(); }; n.appendChild(b); }
    document.body.appendChild(n);
  }

  ready = init();
  window.claude = {
    use(cap) {
      if (cap === 'db') return ready.then(() => db);
      if (cap === 'downloads') return Promise.resolve(downloads);
      if (cap === 'user') return Promise.resolve(user);
      return Promise.reject(new Error('unavailable'));
    },
  };

  document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('restore-btn');
    if (btn) {
      btn.hidden = false;
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json'; inp.hidden = true; document.body.appendChild(inp);
      btn.addEventListener('click', () => inp.click());
      inp.addEventListener('change', async () => {
        const f = inp.files[0]; inp.value = ''; if (!f) return;
        try { restoreFrom(JSON.parse(await f.text()), f.name); } catch { alert('That file could not be read as JSON.'); }
      });
    }
    ready.then(() => {
      if (newerSeed) notice('The site has a newer shared copy of the data than this browser.', [['Load shared copy', () => restoreFrom(newerSeed, 'the shared copy')], ['Keep mine', () => { state.seedId = newerSeed.exported; persist(); }]]);
    });
  });
  window.addEventListener('storage', (e) => { if (e.key === KEY) { state = load(); COLS.forEach(notify); } });
})();
