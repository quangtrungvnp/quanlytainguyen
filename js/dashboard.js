/**
 * dashboard.js — Dashboard & thống kê tổng quan
 * ✏️  Sửa tại đây khi muốn thêm cột/thống kê mới
 */

const DASHBOARD = {

  /** Render bảng tổng quan các dải */
  render() {
    const tbody = document.getElementById('dash-tbody');
    if (!tbody) return;

    tbody.innerHTML = CONFIG.RANGES.map((r, idx) => {
      const used = countUsed(r.cidr);
      const res  = countReserved(r.cidr);
      const free = 256 - used - res;
      const pct  = Math.round((used / 256) * 100);

      return `<tr>
        <td>
          <span class="range-code" style="cursor:pointer;text-decoration:underline"
            onclick="APP.showRange('${r.cidr}', ${idx})">
            ${r.cidr}.0/24
          </span>
        </td>
        <td>${r.loc || '—'}</td>
        <td>${r.idc || '—'}</td>
        <td style="text-align:center">256</td>
        <td style="text-align:center">
          <span style="color:#1e8449;font-weight:700">${used || '—'}</span>
        </td>
        <td style="text-align:center">
          <span style="color:#27ae60;font-weight:700">${free}</span>
        </td>
        <td>
          <span class="status-dot"></span>Active
        </td>
      </tr>`;
    }).join('');

    this.updateStats();
  },

  /** Cập nhật 4 stat cards */
  updateStats() {
    let totalUsed = 0, totalRes = 0;
    CONFIG.RANGES.forEach(r => {
      totalUsed += countUsed(r.cidr);
      totalRes  += countReserved(r.cidr);
    });
    const el1 = document.getElementById('dash-used');
    const el2 = document.getElementById('dash-res');
    if (el1) el1.textContent = totalUsed || '0';
    if (el2) el2.textContent = totalRes  || '0';
  },

  /** Làm mới dashboard (gọi từ nút Làm mới) */
  refresh() {
    this.render();
    toast('🔄 Đã làm mới dashboard', 'info');
  },
};