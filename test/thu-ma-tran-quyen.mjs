/**
 * MA TRẬN QUYỀN V2 (36 RPC cốt lõi × 6 danh tính):
 * Kiểm tra:
 *  0. Mọi RPC trong BANG_D1 (36 việc cốt lõi) đều khớp chính xác cấp quyền với GAS (HeThong_XacThuc.js),
 *     và 25 RPC cũ đã lược bỏ không còn tồn tại trong BANG_D1.
 *  1. Ma trận 36 việc × 6 danh tính (cấp 0, cấp 1, cấp 2, phải đổi PIN, chưa đăng nhập, phiên giả).
 *  2. Hình dạng lỗi khi bị chặn giống GAS (ném → { __nem }; trả → { ok:false, ma }).
 *  3. Mọi handler trên /api/rpc (trừ dangNhap) đều có trong BANG_QUYEN_ (36 RPC).
 *  4. Khoá KV hệ thống không bị tài khoản thường đọc/ghi qua kvGet/kvSet/kvDelete.
 */
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { kiem, muc, ketThuc, rpc, goi, giong, rutGon, dangNhapQuanTri, dangNhap, taoTaiKhoan, coGas, docGas, GAS_DIR, ROOT } from './lib-kiem.mjs';
import { BANG_QUYEN_ as BANG_D1, VIEC_KHI_PHAI_DOI_PIN_ as DOIPIN_D1 } from '../src/core/quyen.js';

if (!coGas()) { console.log('Không thấy mã GAS ở ' + GAS_DIR + ' (đặt QC_GAS_DIR) — bỏ qua.'); process.exit(1); }

/* ---------- đọc ma trận và hình dạng lỗi từ GAS ---------- */
const xacThuc = docGas('HeThong_XacThuc.js');
const layObj = ten => { const m = xacThuc.match(new RegExp('var ' + ten + '\\s*=\\s*(\\{[\\s\\S]*?\\n\\});')) || xacThuc.match(new RegExp('var ' + ten + '\\s*=\\s*(\\{[^\\n]*\\});')); if (!m) throw new Error('Không đọc được ' + ten); return vm.runInNewContext('(' + m[1] + ')'); };
const BANG_GAS = layObj('BANG_QUYEN_');
const DOIPIN = layObj('VIEC_KHI_PHAI_DOI_PIN_');
const nguonGas = fs.readdirSync(GAS_DIR).filter(f => f.endsWith('.js')).map(f => ({ f, s: docGas(f) }));
function hinhDangGas(fn) {
  for (const { f, s } of nguonGas) {
    const i = s.search(new RegExp('\\nfunction ' + fn + '\\s*\\('));
    if (i < 0) continue;
    const j = s.indexOf('\nfunction ', i + 5);
    const than = s.slice(i, j < 0 ? undefined : j).replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    const dong = s.slice(0, i + 1).split('\n').length;
    const k = than.search(/canhCua(Kv)?_\s*\(/);
    if (k < 0) return { f, dong, kieu: 'khong_phien' };
    return { f, dong, kieu: /\btry\b/.test(than.slice(0, k)) ? 'tra' : 'nem' };
  }
  return null;
}

/* ---------- 0. so ma trận D1 V2 với GAS ---------- */
muc('0. src/core/quyen.js (35 việc có phiên + dangNhap = 36 RPC cốt lõi V2) khớp cấp quyền của GAS (HeThong_XacThuc.js)');
{
  const khac = Object.keys(BANG_D1).filter(k => BANG_GAS[k] !== BANG_D1[k]).map(k => k + ': GAS ' + BANG_GAS[k] + ' / D1 ' + BANG_D1[k]);
  kiem(Object.keys(BANG_D1).length === 35 && khac.length === 0, '35 việc có phiên trong BANG_QUYEN_ khớp 100% cấp quyền với GAS', khac);
  kiem(giong(Object.keys(DOIPIN).sort(), Object.keys(DOIPIN_D1).sort()), 'VIEC_KHI_PHAI_DOI_PIN_ giống hệt', [DOIPIN, DOIPIN_D1]);
}

/* ---------- danh tính ---------- */
const t0 = await dangNhapQuanTri();
const dn1 = await dangNhap('TOTRUONG', '1234');
const dn2 = await dangNhap('QC01', '1234');
const dnPin = await taoTaiKhoan(t0, 'TMCDOIPIN', 2, '1234');   // PIN mặc định → phải đổi PIN
muc('Danh tính dùng cho ma trận');
kiem(dn1.cap === 1 && !dn1.phaiDoiPin && dn2.cap === 2 && !dn2.phaiDoiPin, 'TOTRUONG cấp 1, QC01 cấp 2, không phải đổi PIN', [dn1.cap, dn1.phaiDoiPin, dn2.cap, dn2.phaiDoiPin]);
kiem(dnPin.phaiDoiPin === true, 'tài khoản TMCDOIPIN (PIN 1234) bị đánh dấu phải đổi PIN', dnPin);
const DANH_TINH = [
  { ten: 'cấp 0', token: t0, cap: 0 },
  { ten: 'cấp 1', token: dn1.token, cap: 1 },
  { ten: 'cấp 2', token: dn2.token, cap: 2 },
  { ten: 'phải đổi PIN', token: dnPin.token, cap: 2, doiPin: true },
  { ten: 'chưa đăng nhập', token: '', khong: 'PHIEN_THIEU' },
  { ten: 'phiên giả', token: 'gia.' + 'x'.repeat(40), khong: 'PHIEN_KHONG_HOP_LE' }
];
const PIN_DN = { 'cấp 0': ['QUANTRI', '654321'], 'cấp 1': ['TOTRUONG', '1234'], 'cấp 2': ['QC01', '1234'], 'phải đổi PIN': ['TMCDOIPIN', '1234'] };

const mayCd = await goi('mayKhoiDong', [t0]);
const THAM_SO = {
  mayCaiDat: [JSON.stringify((mayCd && mayCd.settings) || {})],
  mayLuuKeHoach: [JSON.stringify((mayCd && mayCd.plan) || [])],
  gopPoBaoCao: ['{}'],
  kvGet: ['qcapp-my-user'], kvSet: ['qcapp-tmc-khong-co', 'x'], kvDelete: ['qcapp-tmc-khong-co'],
  duKienSoLotBtp: ['{}'], doiChieuSoLotBtp: [JSON.stringify({ apDung: false })]
};

const LOI_PHIEN = /PHIEN_THIEU|PHIEN_KHONG_HOP_LE|PHIEN_HET_HAN|PHIEN_BI_THU_HOI/;
function phanLoai(r) {
  if (r && r.__nem) return { kieu: 'nem', tin: String(r.thongDiep || '') };
  if (r && r.__http) return { kieu: 'http', tin: r.__http + ' ' + r.__text };
  const v = r ? r.v : undefined;
  if (v === null || v === undefined) return { kieu: 'rong', tin: String(v) };
  if (v && v.ok === false) return { kieu: 'tra', tin: String(v.ma || '') + ' ' + String(v.loi || '') };
  return { kieu: 'ok', tin: '' };
}
const biChanQuyen = p => /KHONG_DU_QUYEN/.test(p.tin);
const biChanPhien = p => LOI_PHIEN.test(p.tin);
const chuaCo = p => /đang được chuyển đổi/.test(p.tin);

const dsViec = Object.keys(BANG_D1).sort();
const chuaCoRpc = [], saiHinhDang = [];
muc('1. Ma trận ' + dsViec.length + ' việc × ' + DANH_TINH.length + ' danh tính');
for (const fn of dsViec) {
  const can = BANG_D1[fn];
  const gas = hinhDangGas(fn);
  const sai = [];
  let laChuaCo = false;
  for (const dt of DANH_TINH) {
    let token = dt.token;
    if (fn === 'dangXuat' && PIN_DN[dt.ten]) token = (await dangNhap(...PIN_DN[dt.ten])).token;
    const r = await rpc(fn, [token, ...(THAM_SO[fn] || [])]);
    const p = phanLoai(r);
    if (chuaCo(p)) { laChuaCo = true; continue; }
    let mongChan, ma;
    if (gas && gas.kieu === 'khong_phien') mongChan = false;
    else if (dt.khong) { mongChan = true; ma = dt.khong; }
    else if (dt.doiPin) { mongChan = DOIPIN[fn] !== true; ma = 'KHONG_DU_QUYEN'; }
    else { mongChan = dt.cap > can; ma = 'KHONG_DU_QUYEN'; }
    const thucChan = biChanQuyen(p) || biChanPhien(p);
    if (mongChan !== thucChan) { sai.push(dt.ten + ': mong ' + (mongChan ? 'CHẶN ' + ma : 'CHO') + ', thực ' + p.kieu + ' ' + rutGon(p.tin, 90)); continue; }
    if (mongChan && !new RegExp(ma).test(p.tin)) sai.push(dt.ten + ': chặn sai mã (mong ' + ma + '): ' + rutGon(p.tin, 90));
    if (mongChan && gas && gas.kieu !== p.kieu) saiHinhDang.push({ fn, dt: dt.ten, gas: gas.kieu, d1: p.kieu, nguon: gas.f + ':' + gas.dong });
  }
  if (laChuaCo) { chuaCoRpc.push(fn); kiem(false, fn + ' (cần cấp ≤ ' + can + '): RPC CHƯA CÓ trên /api/rpc', gas && gas.f + ':' + gas.dong); continue; }
  kiem(sai.length === 0, fn + ' (cần cấp ≤ ' + can + (DOIPIN[fn] ? ', được dùng khi phải đổi PIN' : '') + ')', sai);
}

muc('2. Hình dạng lỗi khi bị chặn giống GAS (ném → { __nem }; trả → { ok:false, ma })');
{
  const theoFn = {};
  for (const x of saiHinhDang) (theoFn[x.fn] = theoFn[x.fn] || x);
  const ds = Object.values(theoFn);
  for (const x of ds) {
    kiem(false, x.fn + ': GAS ' + (x.gas === 'nem' ? 'NÉM lỗi (canhCua_ ngoài try)' : 'TRẢ { ok:false }') + ' ở ' + x.nguon + ', D1 ' +
      ({ tra: 'trả { ok:false }', nem: 'ném { __nem }', rong: 'trả null/undefined (nuốt lỗi quyền)', ok: 'trả thành công' }[x.d1] || x.d1));
  }
  kiem(true, 'các RPC còn lại có hình dạng lỗi giống GAS (' + (dsViec.length - ds.length - chuaCoRpc.length) + ' việc)');
}

muc('3. RPC ngoài BANG_QUYEN_ trên /api/rpc');
{
  const rpcSrc = fs.readFileSync(path.join(ROOT, 'functions', 'api', 'rpc.js'), 'utf8');
  const dsD1 = [...rpcSrc.matchAll(/^\s{2}(\w+): \(db, args(?:, env)?\)/gm)].map(m => m[1]);
  const ngoai = dsD1.filter(fn => !(fn in BANG_D1) && fn !== 'dangNhap');
  kiem(ngoai.length === 0 && dsD1.length === 36, 'mọi RPC (35 việc có phiên + dangNhap = 36 RPC cốt lõi) đều khớp chính xác với BANG_QUYEN_', ngoai);
}

muc('4. Khoá KV hệ thống không lọt qua kvGet/kvSet/kvDelete');
{
  const t2 = dn2.token;
  const g1 = await goi('kvGet', [t2, 'KIEM_TRA_MA']);
  kiem(g1 === null, 'cấp 2 kvGet("KIEM_TRA_MA") → null (không lộ mã kiểm tra)', g1);
  const g2 = await goi('kvGet', [t2, 'pinLuat:QUANTRI']);
  kiem(g2 === null, 'cấp 2 kvGet("pinLuat:QUANTRI") → null (không lộ dấu băm PIN)', g2);
  const s1 = await goi('kvSet', [t2, 'qc-may-settings', '{}']);
  kiem(s1 && s1.__nem && /KHONG_DU_QUYEN/.test(s1.loi || ''), 'cấp 2 kvSet("qc-may-settings") bị chặn KHONG_DU_QUYEN', s1);
  const d1 = await goi('kvDelete', [dnPin.token, 'pinMacDinh:TMCDOIPIN']);
  const sauXoa = await goi('dangNhap', ['TMCDOIPIN', '1234']);
  kiem(sauXoa && sauXoa.phaiDoiPin === true, 'tài khoản phải đổi PIN không tự gỡ cờ "pinMacDinh" qua kvDelete', { d1, phaiDoiPin: sauXoa && sauXoa.phaiDoiPin });
  const d2 = await goi('kvDelete', [t2, 'pinLuat:QUANTRI']);
  const qt = await goi('lamMoiPhien', [t0]);
  kiem(qt && qt.ok && qt.phaiDoiPin === false, 'cấp 2 kvDelete("pinLuat:QUANTRI") không làm Trưởng phòng bị ép đổi PIN', { d2, lamMoiPhien: qt });
  const t0moi = await dangNhapQuanTri();
  const s2 = await goi('kvSet', [t2, 'phien-epoch', '7']);
  const conPhien = await goi('lamMoiPhien', [t0moi]);
  kiem(s2 === false && conPhien && conPhien.ok === true, 'cấp 2 kvSet("phien-epoch") → false, không thu hồi được phiên của mọi người', { s2, conPhien });
}

ketThuc('thu-ma-tran-quyen (V2)');
