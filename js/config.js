/**
 * config.js — Cấu hình toàn cục
 * ✏️  Thêm/sửa dải IP tại đây, không cần sửa file khác
 */

const CONFIG = {

  // ── Danh sách dải IP /24 ──────────────────────────────
  // Để thêm dải mới: copy 1 object và sửa thông tin
  RANGES: [
    {
      cidr : '113.191.41',
      label: '113.191.41.x /24',
      loc  : '57A Huỳnh Thúc Kháng',
      idc  : '',
      color: '#1a5fa8',   // màu gradient header
    },
    {
      cidr : '123.29.67',
      label: '123.29.67.x /24',
      loc  : '97 Nguyễn Chí Thanh',
      idc  : '',
      color: '#16a085',
    },
    {
      cidr : '14.225.101',
      label: '14.225.101.x /24',
      loc  : 'IDC Hòa Lạc',
      idc  : 'IDC Hòa Lạc',
      color: '#8e44ad',
    },
    {
      cidr : '123.31.36',
      label: '123.31.36.x /24',
      loc  : 'IDC Nam Thăng Long',
      idc  : 'IDC Nam Thăng Long',
      color: '#d35400',
    },
    {
      cidr : '123.31.37',
      label: '123.31.37.x /24',
      loc  : 'IDC Nam Thăng Long',
      idc  : 'IDC Nam Thăng Long',
      color: '#c0392b',
    },
    {
      cidr : '14.225.61',
      label: '14.225.61.x /24',
      loc  : 'IDC Nam Thăng Long',
      idc  : 'IDC Nam Thăng Long',
      color: '#27ae60',
    },
  ],

  // ── Màu dùng cho color-picker danh mục ───────────────
  COLORS: [
    '#e74c3c','#e67e22','#f1c40f','#27ae60',
    '#1abc9c','#2980d9','#8e44ad','#95a5a6',
    '#2c3e50','#16a085',
  ],

  // ── Dữ liệu mặc định cho .0 và .255 ─────────────────
  // Tự động áp dụng khi chưa có dữ liệu
  PREFILL: {
    0:   { nat: 'Reserved', status: 'Dự phòng', note: 'Network address' },
    1:   { nat: 'Management', unit: 'Phòng Hạ tầng', service: 'Default Gateway', status: 'Đang sử dụng' },
    255: { nat: 'Reserved', status: 'Dự phòng', note: 'Broadcast' },
  },

  // ── Google Apps Script URL (để trống = chạy demo) ────
  // Hướng dẫn: xem file gas/Code.gs
  API_URL: '',

  // ── Phiên bản ─────────────────────────────────────────
  VERSION: 'v1.0',
  UPDATED: '30/12/2026',
};