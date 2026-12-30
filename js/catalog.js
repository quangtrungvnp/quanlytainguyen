/**
 * catalog.js — Quản lý danh mục hệ thống
 * ✏️  Sửa tại đây khi muốn thêm loại danh mục mới
 */

const CATALOG = {

  // Định nghĩa 3 loại danh mục
  TYPES: [
    { key: 'unit',   label: 'Đơn vị quản lý', cls: 'blue'   },
    { key: 'nat',    label: 'Loại NAT',        cls: 'orange' },
    { key: 'status', label: 'Trạng thái',      cls: 'green'  },
  ],

  /** Render toàn bộ trang danh mục */
  render() {
    const grid = document.getElementById('cat-grid');
    if (!grid) return;

    grid.innerHTML = this.TYPES.map(t => `
      <div class="cat-block">
        <div class="cat-hdr ${t.cls}">
          <h4>${t.label}</h4>
          <span class="cnt-badge" id="cnt-${t.key}">${STATE.catalog[t.key].length}</span>
        </div>

        <div class="cat-list" id="list-${t.key}">
          ${this._renderItems(t.key)}
        </div>

        <div class="add-form">
          <input type="text" id="add-${t.key}"
            placeholder="Tên mới..."
            onkeydown="if(event.key==='Enter') CATALOG.add('${t.key}')">
          <div class="color-picker" id="cp-${t.key}">
            ${CONFIG.COLORS.map(c =>
              `<div class="color-dot" style="background:${c}"
                onclick="CATALOG.pickColor(this,'${t.key}')"></div>`
            ).join('')}
          </div>
          <button class="btn-add" onclick="CATALOG.add('${t.key}')">+ Thêm</button>
        </div>
      </div>
    `).join('');
  },

  /** Render danh sách items của 1 type */
  _renderItems(type) {
    return STATE.catalog[type].map((item, i) => `
      <div class="cat-item" id="cat-${type}-${i}">
        <div class="cat-color" style="background:${item.color}"></div>
        <span class="cat-name">${esc(item.name)}</span>
        ${item.desc ? `<span style="font-size:10px;color:#aaa;flex:0 0 auto;max-width:80px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${esc(item.desc)}">${esc(item.desc)}</span>` : ''}
        <div class="cat-acts">
          <button class="btn-icon edit" onclick="CATALOG.openEdit('${type}',${i})" title="Sửa">✏️</button>
          <button class="btn-icon del"  onclick="CATALOG.del('${type}',${i})"      title="Xóa">🗑️</button>
        </div>
      </div>
    `).join('');
  },

  /** Chọn màu trong add-form */
  pickColor(el, type) {
    document.querySelectorAll(`#cp-${type} .color-dot`)
      .forEach(d => d.classList.remove('selected'));
    el.classList.add('selected');
  },

  /** Thêm item mới */
  add(type) {
    const inp   = document.getElementById('add-' + type);
    const name  = inp.value.trim();
    if (!name) { toast('Vui lòng nhập tên!', 'warn'); return; }
    if (STATE.catalog[type].some(x => x.name === name)) {
      toast('Tên đã tồn tại!', 'warn'); return;
    }
    const dot   = document.querySelector(`#cp-${type} .color-dot.selected`);
    const color = dot ? dot.style.background : CONFIG.COLORS[0];

    STATE.catalog[type].push({ name, color, desc: '' });
    inp.value = '';
    persistCatalog();
    this.render();
    toast(`✅ Đã thêm: ${name}`, 'success');
  },

  /** Xóa item */
  del(type, idx) {
    const name = STATE.catalog[type][idx]?.name;
    if (!confirm(`Xóa "${name}"?\nLưu ý: các IP đang dùng giá trị này sẽ không bị ảnh hưởng.`)) return;
    STATE.catalog[type].splice(idx, 1);
    persistCatalog();
    this.render();
    toast(`🗑️ Đã xóa: ${name}`, 'info');
  },

  /** Mở modal sửa */
  openEdit(type, idx) {
    STATE.modalType = type;
    STATE.modalIdx  = idx;
    const item = STATE.catalog[type][idx];

    document.getElementById('modal-title').textContent = 'Sửa danh mục';
    document.getElementById('modal-name').value = item.name;
    document.getElementById('modal-desc').value = item.desc || '';

    const cp = document.getElementById('modal-color-picker');
    cp.innerHTML = CONFIG.COLORS.map(c =>
      `<div class="color-dot${c === item.color ? ' selected' : ''}"
        style="background:${c}"
        onclick="this.parentNode.querySelectorAll('.color-dot').forEach(d=>d.classList.remove('selected'));this.classList.add('selected')">
      </div>`
    ).join('');

    document.getElementById('modal-overlay').classList.add('open');
    setTimeout(() => document.getElementById('modal-name').focus(), 100);
  },

  /** Đóng modal */
  closeModal() {
    document.getElementById('modal-overlay').classList.remove('open');
    STATE.modalType = null;
    STATE.modalIdx  = null;
  },

  /** Lưu từ modal */
  saveModal() {
    const name = document.getElementById('modal-name').value.trim();
    if (!name) { toast('Vui lòng nhập tên!', 'warn'); return; }

    const dot   = document.querySelector('#modal-color-picker .color-dot.selected');
    const color = dot ? dot.style.background : CONFIG.COLORS[0];
    const desc  = document.getElementById('modal-desc').value.trim();

    STATE.catalog[STATE.modalType][STATE.modalIdx] = { name, color, desc };
    persistCatalog();
    this.render();
    this.closeModal();
    toast('✅ Đã cập nhật danh mục', 'success');
  },
};

// Đóng modal khi click overlay
document.addEventListener('click', e => {
  if (e.target.id === 'modal-overlay') CATALOG.closeModal();
});