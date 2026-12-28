/**
 * Tiện ích chung cho các bộ kiểm .mjs (chạy qua test/chay-tat-ca.mjs).
 * - rpc(fn, args): gọi /api/rpc, trả nguyên JSON ({ v } hoặc { __nem, thongDiep }).
 * - kiem(dk, ten, chiTiet): in "✅ ĐẠT" / "❌ TRƯỢT" (bộ chạy đếm theo hai chuỗi này).
 * - sql(cau): đọc thẳng D1 local của bộ test (.wrangler-test/) bằng wrangler — chỉ dùng để
 *   soi những bảng không có RPC đọc (nhật ký…). Không bao giờ --remote.
 */
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const BASE_URL = process.env.QC_BASE_URL || 'http://127.0.0.1:8788';
export const GAS_DIR = process.env.QC_GAS_DIR || path.resolve(ROOT, '..', 'QC', 'qc-nvl-tu-apps-script-20261003');

let soDat = 0, soTruot = 0;
const dsTruot = [];

export function kiem(dk, ten, chiTiet) {
  if (dk) { soDat++; console.log('  ✅ ĐẠT: ' + ten); }
  else {
    soTruot++; dsTruot.push(ten);
    console.log('  ❌ TRƯỢT: ' + ten + (chiTiet !== undefined ? '\n        ' + rutGon(chiTiet) : ''));
  }
  return !!dk;
}

export function rutGon(x, n = 700) {
  let s;
  try { s = typeof x === 'string' ? x : JSON.stringify(x); } catch (e) { s = String(x); }
  return s && s.length > n ? s.slice(0, n) + '…' : s;
}

export function muc(t) { console.log('\n' + t); }

export function ketThuc(ten) {
  console.log('\n======================================================');
  console.log(`KẾT QUẢ ${ten}: ${soDat} đạt, ${soTruot} trượt`);
  if (dsTruot.length) console.log('Trượt:\n  - ' + dsTruot.join('\n  - '));
  console.log('======================================================');
  process.exit(soTruot ? 1 : 0);
}

export async function rpc(fn, args = []) {
  const res = await fetch(`${BASE_URL}/api/rpc`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fn, args })
  });
  const txt = await res.text();
  try { return JSON.parse(txt); } catch (e) { return { __http: res.status, __text: txt }; }
}

/** Gọi RPC và trả thẳng phần v (hoặc object lỗi nếu máy chủ ném). */
export async function goi(fn, args = []) {
  const r = await rpc(fn, args);
  if (r && r.__nem) return { __nem: true, loi: r.thongDiep };
  return r ? r.v : r;
}

export const giong = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Đăng nhập QUANTRI với PIN đã đổi (654321); nếu còn PIN mặc định thì đổi rồi đăng nhập lại. */
export async function dangNhapQuanTri() {
  let r = await goi('dangNhap', ['QUANTRI', '654321']);
  if (r && r.ok && !r.phaiDoiPin) return r.token;
  r = await goi('dangNhap', ['QUANTRI', '1234']);
  if (!r || !r.ok) throw new Error('Không đăng nhập được QUANTRI: ' + rutGon(r));
  if (r.phaiDoiPin) {
    const d = await goi('doiPinCuaToi', [r.token, '1234', '654321']);
    if (!d || !d.ok) throw new Error('Không đổi được PIN QUANTRI: ' + rutGon(d));
    r = await goi('dangNhap', ['QUANTRI', '654321']);
  }
  return r.token;
}

export async function dangNhap(ten, pin) {
  const r = await goi('dangNhap', [ten, pin]);
  if (!r || !r.ok) throw new Error('Không đăng nhập được ' + ten + ': ' + rutGon(r));
  return r;
}

/** Tạo (hoặc cập nhật) tài khoản rồi đăng nhập, trả phiên. */
export async function taoTaiKhoan(tokenQt, ten, cap, pin) {
  const r = await goi('luuTaiKhoan', [tokenQt, ten, cap, pin, 'QC']);
  if (!r || !r.ok) throw new Error('Không tạo được tài khoản ' + ten + ': ' + rutGon(r));
  return dangNhap(ten, pin);
}

/** Đọc D1 local của bộ test bằng wrangler. Trả mảng dòng; lỗi thì ném. */
export function sql(cau) {
  const persist = process.env.QC_TEST_PERSIST;
  if (!persist) throw new Error('Thiếu QC_TEST_PERSIST — hãy chạy qua test/chay-tat-ca.mjs');
  const wr = path.join(ROOT, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
  const r = spawnSync(process.execPath, [wr, 'd1', 'execute', 'saphia-qc-db', '--local', '--persist-to', persist,
    '--json', '--command', cau], { cwd: ROOT, encoding: 'utf8', env: { ...process.env, WRANGLER_SEND_METRICS: 'false', NO_COLOR: '1' } });
  if (r.status !== 0) throw new Error('wrangler d1 execute lỗi: ' + (r.stderr || r.stdout));
  const j = JSON.parse(r.stdout);
  return (Array.isArray(j) ? j[0] : j).results || [];
}

export function coGas() { return fs.existsSync(path.join(GAS_DIR, 'HeThong_XacThuc.js')); }
export function docGas(file) { return fs.readFileSync(path.join(GAS_DIR, file), 'utf8'); }

/** Hình dạng phiếu NVL/CĐ đúng như GAS docDsBaoCao_ (NVL_KhoDuLieu.js:77-112) dựng từ một dòng bảng. */
export const COT_BAOCAO = ['id', 'createdAt', 'createdBy', 'module', 'tieuChuanId', 'tieuChuanTen', 'bieuMauId', 'bieuMauMa',
  'nccId', 'nccTen', 'nvlId', 'nvlMa', 'nvlTen', 'congDoanId', 'congDoanTen', 'may', 'ca', 'nguoiThucHien',
  'maHangId', 'maHangMa', 'maHangTen', 'ngayKiem', 'qc', 'poSo', 'soLot', 'slLo', 'mauKiem',
  'soLoi', 'soMauLoi', 'choPhep', 'danhGia', 'ketQuaTuDong', 'lyDoDanhGia', 'lyDoDoiKetQua', 'ghiChu', 'photoCount',
  'deletedAt', 'deletedBy', 'thongTinThem_json', 'tieuChuan_json', 'rows_json', 'chiTietLoi_json', 'binhQuan_json',
  'nhomId', 'tenHang', 'trangThai', 'ketQuaLoThuCong', 'lyDoKhacTuDong', 'tenMau'];
const COT_SO = ['createdAt', 'slLo', 'mauKiem', 'soLoi', 'soMauLoi', 'choPhep', 'photoCount', 'deletedAt'];

export function phieuKieuGas(dong) {
  const e = {};
  for (const ten of COT_BAOCAO) {
    const v = dong[ten];
    if (ten.endsWith('_json')) {
      const goc = ten.slice(0, -5);
      const rong = goc === 'tieuChuan' || goc === 'thongTinThem' ? {} : [];
      try { e[goc] = v ? JSON.parse(v) : rong; } catch (x) { e[goc] = rong; }
    } else if (COT_SO.includes(ten)) {
      e[ten] = (v === '' || v === null || v === undefined) ? null : Number(v);
    } else {
      e[ten] = v === null || v === undefined ? '' : String(v);
    }
  }
  if (!e.deletedAt) { delete e.deletedAt; delete e.deletedBy; }
  return e;
}

/** So hai phiếu theo từng trường (bỏ qua thứ tự khoá). Trả danh sách khác biệt. */
export function khacBiet(thuc, mongDoi) {
  const ra = [];
  const keys = new Set([...Object.keys(thuc || {}), ...Object.keys(mongDoi || {})]);
  for (const k of keys) {
    const a = thuc ? thuc[k] : undefined, b = mongDoi ? mongDoi[k] : undefined;
    if (!(k in (thuc || {}))) ra.push(k + ': thiếu (GAS có ' + rutGon(b, 60) + ')');
    else if (!(k in (mongDoi || {}))) ra.push(k + ': thừa (' + rutGon(a, 60) + ', GAS không có trường này)');
    else if (!giong(a, b)) ra.push(k + ': ' + rutGon(a, 60) + ' ≠ GAS ' + rutGon(b, 60));
  }
  return ra;
}
