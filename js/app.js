/**
 * app.js — Điều hướng & khởi tạo
 */

const APP = {

  /** Hiển thị trang thông thường */
  showPage(id, el) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item, .nav-sub').forEach(n => n.classList.remove('active'));

    const page = document.getElementById('page-' + id);
    if (page) page.classList.add('active');
    if (el)   el.classList.add('active');

    STATE.currentRange    = null;
    STATE.currentRangeIdx = null;

    const meta = {
      'dashboard' : { title:'🏠 Dashboard',                crumb:'Tổng Quan'            },
      'alerts'    : { title:'⚠️ Cảnh báo & Sự cố',        crumb:'Tổng Quan'            },
      'catalog'   : { title:'⚙️ Danh mục hệ thống',       crumb:'Thông Tin Chung'      },
      'ip-local'  : { title:'🖥️ Địa chỉ IP Local',        crumb:'Địa Chỉ IP Local'     },
      'vlan'      : { title:'🔀 Thông tin VLAN',           crumb:'Thông Tin VLAN'       },
      'link'      : { title:'🔗 Thông tin đường truyền',   crumb:'Đường Truyền'         },
    };
    const m = meta[id] || { title: id, crumb: '' };
    document.getElementById('page-title').textContent = m.title;
    document.getElementById('breadcrumb').innerHTML   =
      `<span>${m.crumb}</span> › ${m.title}`;

    if (id === 'catalog')   CATALOG.render();
    if (id === 'dashboard') DASHBOARD.render();
  },

  /** Hiển thị trang dải IP Public */
  showRange(cidr, idx) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-item, .nav-sub').forEach(n => n.classList.remove('active'));

    document.getElementById('page-range').classList.add('active');
    const navEl = document.getElementById('nav-range-' + idx);
    if (navEl) navEl.classList.add('active');

    STATE.currentRange    = cidr;
    STATE.currentRangeIdx = idx;
    STATE.filter = 'all';
    STATE.search = '';

    const inp = document.getElementById('range-search');
    if (inp) inp.value = '';

    const r = CONFIG.RANGES[idx];
    document.getElementById('rh-title').textContent = r.cidr + '.0/24';
    document.getElementById('rh-loc').textContent   = r.loc + (r.idc ? ' · ' + r.idc : '');
    document.getElementById('rh-range').textContent = r.cidr + '.0/24';
    document.getElementById('range-hdr-bar').style.background =
      `linear-gradient(135deg, ${r.color}, ${r.color}cc)`;

    document.getElementById('page-title').textContent = '🌐 ' + r.label;
    document.getElementById('breadcrumb').innerHTML =
      `<span>Địa Chỉ IP Public</span> › ${r.cidr}.0/24`;

    document.getElementById('unsaved-badge').classList.remove('show');
    TABLE.render();
  },

  /** Toggle collapse section sidebar */
  toggleSection(key) {
    const body = document.getElementById('nav-section-' + key);
    const icon = document.getElementById('nav-arrow-'   + key);
    if (!body) return;
    const collapsed = body.classList.toggle('collapsed');
    if (icon) icon.textContent = collapsed ? '▶' : '▼';
    try {
      const s = JSON.parse(localStorage.getItem('ipp_nav') || '{}');
      s[key] = collapsed;
      localStorage.setItem('ipp_nav', JSON.stringify(s));
    } catch(e) {}
  },

  /** Khôi phục trạng thái collapse */
  restoreNavState() {
    try {
      const s = JSON.parse(localStorage.getItem('ipp_nav') || '{}');
      Object.keys(s).forEach(key => {
        if (s[key]) {
          const body = document.getElementById('nav-section-' + key);
          const icon = document.getElementById('nav-arrow-'   + key);
          if (body) body.classList.add('collapsed');
          if (icon) icon.textContent = '▶';
        }
      });
    } catch(e) {}
  },

  /** Cập nhật badge số IP đã dùng trên sidebar */
  updateNavBadge(cidr, used) {
    const idx = CONFIG.RANGES.findIndex(r => r.cidr === cidr);
    if (idx < 0) return;
    const cnt = document.querySelector(`#nav-range-${idx} .ip-cnt`);
    if (cnt) cnt.textContent = used;
  },

  /** Tìm kiếm toàn cục */
  globalSearch(v) {
    if (!v || v.length < 2) return;
    const kw = v.toLowerCase();
    for (let ri = 0; ri < CONFIG.RANGES.length; ri++) {
      const r = CONFIG.RANGES[ri];
      for (let i = 0; i < 256; i++) {
        const d = STATE.data[r.cidr]?.[i];
        if (!d) continue;
        const hay = [r.cidr+'.'+i, d.local, d.loc, d.unit, d.nat, d.service, d.status, d.note]
          .join(' ').toLowerCase();
        if (hay.includes(kw)) {
          this.showRange(r.cidr, ri);
          STATE.search = kw;
          const inp = document.getElementById('range-search');
          if (inp) inp.value = v;
          TABLE.render();
          toast(`🔍 Tìm thấy trong ${r.cidr}.x`, 'info');
          return;
        }
      }
    }
    toast('Không tìm thấy: ' + v, 'warn');
  },

  /** Build menu sidebar — phần IP Public có collapse */
  buildRangeNav() {
    const nav = document.getElementById('range-nav');
    if (!nav) return;

    let html = `
      <div class="nav-sec-hdr" onclick="APP.toggleSection('ip')">
        <span class="nav-sec-label">Địa Chỉ IP Public</span>
        <span class="nav-arrow" id="nav-arrow-ip">▼</span>
      </div>
      <div class="nav-section-body" id="nav-section-ip">
    `;
    CONFIG.RANGES.forEach((r, i) => {
      const used = countUsed(r.cidr);
      html += `<div class="nav-sub" id="nav-range-${i}"
        onclick="APP.showRange('${r.cidr}',${i})">
        <span class="ip-pill">${r.label}</span>
        <span class="ip-cnt">${used}</span>
      </div>`;
    });
    html += `</div>`;
    nav.innerHTML = html;
  },

  /** Khởi tạo */
  init() {
    initData();
    this.buildRangeNav();
    this.restoreNavState();
    DASHBOARD.render();
    console.log('✅ Network Portal loaded');
  },
};

window.onload = function() { APP.init(); };