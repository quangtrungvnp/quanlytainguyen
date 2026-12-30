/* ═══════════════════════════════════════════════════════════
   catalog.js — Quản lý danh mục: Đơn vị / NAT / Trạng thái
   ✏️  Sửa file này khi thay đổi logic danh mục
═══════════════════════════════════════════════════════════ */

/* ── Render toàn bộ 3 danh mục ───────────────────────── */
function renderCatalogs() {
  ['unit', 'nat', 'status'].forEach(type => _renderCatalogBlock(type));
}

function _renderCatalogBlock(type) {
  const listEl = document.getElementById('list-' + type);
  const cntEl  = document.getElementById('cnt-'  + type);
  if (!listEl) return;

  const items = STATE.catalog[type];
  cntEl.textContent = items.length;

  listEl.innerHTML = items.map((item, i) => `
    <div class="cat-item">
      <span class="cat-color" style="background:${item.color || '#aaa'}"></span>
      <span class="cat-name">${item.name}</span>
      <span class="cat-desc">${item.desc || ''}</span>
      <div class="cat-acts">
        <button class="btn-icon edit" data-type="${type}" data-idx="${i}" title="Chỉnh sửa">✏️</button>
        <button class="btn-icon del"  data-type="${type}" data-idx="${i}" title="Xóa">🗑️</button>
      </div>
    </div>
  `).join('');

  // Gắn event cho các nút edit / delete
  listEl.querySelectorAll('.btn-icon.edit').forEach(btn => {
    btn.addEventListener('click', () => openEditModal(btn.dataset.type, +btn.dataset.idx));
  });
  listEl.querySelectorAll('.btn-icon.del').forEach(btn => {
    btn.addEventListener('click', () => deleteCatalogItem(btn.dataset.type, +btn.dataset.idx));
  });

  // Render color picker
  _renderColorPicker('cp-' + type, type);
}

/* ── Color picker ─────────────────────────────────────── */
function _renderColorPicker(containerId, type) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = CONFIG.COLORS.map(c => `
    <span class="color-dot${STATE.selectedColor[type] === c ? ' selected' : ''}"
          style="background:${c}"
          data-color="${c}" data-type="${type}"></span>
  `).join('');
  el.querySelectorAll('.color-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      STATE.selectedColor[dot.dataset.type] = dot.dataset.color;
      _renderColorPicker(containerId, type);
    });
  });
}

/* ── Thêm item ────────────────────────────────────────── */
function addCatalogItem(type) {
  const pfx  = { unit: 'au', nat: 'an', status: 'as' }[type];
  const name = document.getElementById(pfx + '-name').value.trim();
  const desc = document.getElementById(pfx + '-desc').value.trim();
  if (!name) { UI.toast('Vui lòng nhập tên!', 'warn'); return; }

  const item = { name, desc, color: STATE.selectedColor[type] };
  STATE.catalog[type].push(item);
  document.getElementById(pfx + '-name').value = '';
  document.getElementById(pfx + '-desc').value = '';
  _renderCatalogBlock(type);
  UI.toast('✅ Đã thêm: ' + name, 'success');

  // Lưu lên Sheets nếu có API
  if (CONFIG.API_URL) {
    API.addCatalog(type, item).catch(e => UI.toast('❌ ' + e.message, 'error'));
  }
}

/* ── Xóa item ─────────────────────────────────────────── */
function deleteCatalogItem(type, idx) {
  const name = STATE.catalog[type][idx]?.name;
  if (!confirm(`Xóa "${name}"?`)) return;
  STATE.catalog[type].splice(idx, 1);
  _renderCatalogBlock(type);
  UI.toast('🗑️ Đã xóa: ' + name, 'warn');

  if (CONFIG.API_URL) {
    API.deleteCatalog(type, idx).catch(e => UI.toast('❌ ' + e.message, 'error'));
  }
}

/* ── Modal chỉnh sửa ─────────────────────────────────── */
function openEditModal(type, idx) {
  const item = STATE.catalog[type][idx];
  document.getElementById('modal-title').textContent = '✏️ Chỉnh sửa: ' + item.name;
  document.getElementById('modal-name').value  = item.name;
  document.getElementById('modal-desc').value  = item.desc || '';
  document.getElementById('modal-type').value  = type;
  document.getElementById('modal-idx').value   = idx;
  STATE.modalColor = item.color || CONFIG.COLORS[0];

  // Render color picker trong modal
  const cp = document.getElementById('modal-colors');
  cp.innerHTML = CONFIG.COLORS.map(c => `
    <span class="color-dot${STATE.modalColor === c ? ' selected' : ''}"
          style="background:${c}" data-color="${c}"></span>
  `).join('');
  cp.querySelectorAll('.color-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      STATE.modalColor = dot.dataset.color;
      cp.querySelectorAll('.color-dot').forEach(d => d.classList.remove('selected'));
      dot.classList.add('selected');
    });
  });

  document.getElementById('modal-overlay').classList.add('open');
}

function closeModal() {
  document.getElementById('modal-overlay').classList.remove('open');
}

function saveModal() {
  const type = document.getElementById('modal-type').value;
  const idx  = +document.getElementById('modal-idx').value;
  const name = document.getElementById('modal-name').value.trim();
  const desc = document.getElementById('modal-desc').value.trim();
  if (!name) { UI.toast('Vui lòng nhập tên!', 'warn'); return; }

  const item = { name, desc, color: STATE.modalColor };
  STATE.catalog[type][idx] = item;
  closeModal();
  _renderCatalogBlock(type);
  UI.toast('✅ Đã cập nhật: ' + name, 'success');

  if (CONFIG.API_URL) {
    API.updateCatalog(type, idx, item).catch(e => UI.toast('❌ ' + e.message, 'error'));
  }
}