/* ═══════════════════════════════════════════════════════════
   api.js — Giao tiếp với Google Apps Script
   ✏️  Không cần sửa file này trừ khi thay đổi cấu trúc API
═══════════════════════════════════════════════════════════ */

const API = (() => {
  const _cache = {};

  /* ── Helpers ─────────────────────────────────────────── */
  function _key(action, params) {
    return action + JSON.stringify(params || {});
  }
  function _valid(key) {
    return _cache[key] && (Date.now() - _cache[key].ts < CONFIG.CACHE_TTL);
  }
  function _bust() {
    Object.keys(_cache).forEach(k => delete _cache[k]);
  }

  /* ── GET ─────────────────────────────────────────────── */
  async function get(action, params = {}) {
    if (!CONFIG.API_URL) throw new Error('NO_API');
    const key = _key(action, params);
    if (_valid(key)) return _cache[key].data;

    const qs  = new URLSearchParams({ action, ...params }).toString();
    const res = await fetch(`${CONFIG.API_URL}?${qs}`);
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'API GET error');

    _cache[key] = { data: json.data, ts: Date.now() };
    return json.data;
  }

  /* ── POST ────────────────────────────────────────────── */
  async function post(action, data = {}) {
    if (!CONFIG.API_URL) throw new Error('NO_API');
    const res = await fetch(CONFIG.API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...data }),
    });
    const json = await res.json();
    if (!json.success) throw new Error(json.error || 'API POST error');
    _bust();
    return json.data;
  }

  /* ── Public methods ──────────────────────────────────── */
  return {
    getAllData:        ()            => get('getAll'),
    getCatalogs:      ()            => get('getCatalogs'),
    getIPRange:       (range)       => get('getIPRange', { range }),
    saveIPRow:        (data)        => post('saveIP',       { data }),
    saveBatch:        (range, rows) => post('saveBatch',    { range, rows }),
    addCatalog:       (type, item)  => post('addCatalog',   { type, item }),
    updateCatalog:    (type, i, it) => post('updateCatalog',{ type, idx: i, item: it }),
    deleteCatalog:    (type, i)     => post('deleteCatalog',{ type, idx: i }),
    initSheets:       ()            => post('initSheets',   {}),
    clearCache:       ()            => _bust(),
  };
})();