/**
 * dashboard.js — Dashboard & thống kê tổng quan
 */

const DASHBOARD = {

  render() {
    this.updateStats();
    this.renderTable();
  },

  renderTable() {
    const tbody = document.getElementById('dash-tbody');
    if (!tbody) return;

    tbody.innerHTML = CONFIG.RANGES.map((r, idx) => {
      const used = countUsed(r.cidr);
      const res  = countReserved(r.cidr);
      const free = 256 - used - res;
      const pct  = Math.round((used / 256) * 100);

      // Progress bar width
      const barW = Math.max(pct, 1);

      return `<tr>
        <td>
          <span class="range-code" style="cursor:pointer"
            onclick="APP.showRange('${r.cidr}',${idx})">
            ${r.cidr}.0/24
          </span>
        </td>
        <td>${r.loc || '—'}</td>
        <td>${r.idc || '—'}</td>
        <td style="text-align:center;font-weight:600">256</td>
        <td style="text-align:center">
          <span style="color:#1e8449;font-weight:700">${used}</span>
        </td>
        <td style="text-align:center">
          <span style="color:#27ae60;font-weight:700">${free}</span>
        </td>
        <td>
          <div style="display:flex;align-items:center;gap:6px">
            <div style="flex:1;height:6px;background:#f0f0f0;border-radius:3px;min-width:60px">
              <div style="width:${barW}%;height:100%;background:#27ae60;border-radius:3px;transition:width .3s"></div>
            </div>
            <span style="font-size:10px;color:#888;white-space:nowrap">${pct}%</span>
          </div>
        </td>
        <td>
          <span class="status-dot"></span>
          <span style="color:#27ae60;font-weight:600">Active</span>
        </td>
      </tr>`;
    }).join('');
  },

  updateStats() {
    let totalUsed = 0, totalRes = 0;
    CONFIG.RANGES.forEach(r => {
      totalUsed += countUsed(r.cidr);
      totalRes  += countReserved(r.cidr);
    });
    const e1 = document.getElementById('dash-used');
    const e2 = document.getElementById('dash-res');
    if (e1) e1.textContent = totalUsed;
    if (e2) e2.textContent = totalRes;
  },

  refresh() {
    this.render();
    toast('🔄 Đã làm mới dashboard', 'info');
  },
};