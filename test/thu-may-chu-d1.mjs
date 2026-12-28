/**
 * KIỂM THỬ MÁY CHỦ D1 HỢP NHẤT (V2 CLOUDFLARE)
 * Chạy: node test/chay-tat-ca.mjs thu-may-chu   (cần dữ liệu test/fixture-thu-may-chu.sql đã nạp)
 *
 * Kiểm tra toàn diện kiến trúc V2:
 *  1–2. Giữ nguyên văn chuỗi / số trên D1 cho cả NVL/CĐ và May ("2026-08", "05", "1/2", "=…").
 *  3. Khởi động hợp nhất (khoiDong trả đồng thời NVL/CĐ + May từ 1 D1).
 *  4. Đọc phiếu trực tiếp từ bảng chính D1 (không tách lưu trữ _luuTru) giống hệt hình dạng GAS.
 *  5. Đổi tên máy/người, gộp mã PO, sửa hàng loạt áp dụng xuyên suốt mọi tháng.
 *  6. Chặn toàn bộ các RPC cũ / nợ kỹ thuật Sheets đã lược bỏ.
 *  7. Ảnh & Logo hệ thống dùng chung, danh sách tài khoản không lộ PIN.
 *  8. Cấp Số Lot BTP tự động, đổi cài đặt có hiệu lực ngay & tự đồng bộ qcList sang May.
 *  9. Xoá vĩnh viễn hàng loạt phiếu thùng rác (bảo vệ phiếu đang sống).
 * 10. Ghi nhớ riêng từng tài khoản (qcapp-ghinho, qcapp-my-user).
 */
import {
  kiem, muc, ketThuc, goi, giong, rutGon, dangNhapQuanTri, taoTaiKhoan, sql, phieuKieuGas, khacBiet
} from './lib-kiem.mjs';

const tk = await dangNhapQuanTri();
const kd = async () => {
  const r = await goi('khoiDong', [tk, '']);
  if (!r || !r.ok) throw new Error('khoiDong lỗi: ' + rutGon(r));
  return JSON.parse(r.entries);
};
const theoId = ds => Object.fromEntries(ds.map(e => [e.id, e]));
const tmc = ds => ds.filter(e => String(e.id).startsWith('TMC-')).map(e => e.id).sort();
const mayDs = async () => {
  const r = await goi('mayKhoiDong', [tk]);
  if (!r || !Array.isArray(r.entries)) throw new Error('mayKhoiDong lỗi: ' + rutGon(r));
  return r.entries;
};

const FIX = {
  base: { createdAt: 1755000000000, createdBy: 'SANG', module: 'congdoan', trangThai: 'chot', ca: 'NGÀY', nhomId: 'g2',
    rows_json: JSON.stringify([{ nhan: 'M1', may: '05', nguoiThucHien: 'THU TMC' }]), tieuChuan_json: '{}', thongTinThem_json: '{}',
    chiTietLoi_json: '[]', binhQuan_json: '[]', qc: 'SANG', poSo: '2026-08', soLot: '1/2', ghiChu: '=chú ý', congDoanId: 'cd1', photoCount: 0 }
};
const dongFix = o => Object.assign({}, FIX.base, o);

/* =============================== 1–2. GIỮ NGUYÊN VĂN =============================== */
muc('1. Lưu rồi đọc lại phiếu NVL/CĐ trên D1 giữ nguyên văn từng ô (9 kịch bản)');
{
  const goc = {
    id: 'TMC-VB-1', module: 'congdoan', ngayKiem: '2026-08-02', ca: 'NGÀY', nhomId: 'g2', trangThai: 'chot', createdAt: 1755000000123,
    poSo: '2026-08', soLot: '1/2', may: '05', ghiChu: '=chú ý', tenHang: '00123', slLo: 5, tenMau: '02/2026',
    rows: [{ nhan: 'M1', may: '05', nguoiThucHien: 'THU TMC' }], congDoanId: 'cd1'
  };
  const luu = await goi('luuPhieu', [tk, JSON.stringify(goc)]);
  const e = theoId(await kd())['TMC-VB-1'] || {};
  const ra = luu && luu.entry ? luu.entry : {};
  const kb = (ten, truong, laSo) => kiem(e[truong] !== undefined && giong(e[truong], ra[truong])
    && (laSo ? typeof e[truong] === 'number' : typeof e[truong] === 'string'),
  ten + ' (gửi ' + rutGon(goc[truong], 40) + ', lưu ' + rutGon(ra[truong], 40) + ', đọc lại ' + rutGon(e[truong], 40) + ')', { luu: luu && luu.ok, e: e[truong] });
  kb('PO "2026-08" không thành ngày', 'poSo');
  kb('Số Lot "1/2" không thành ngày', 'soLot');
  kb('máy "05" giữ số 0 đầu', 'may');
  kiem(e.rows && e.rows[0] && ra.rows && ra.rows[0] && e.rows[0].may === ra.rows[0].may && typeof e.rows[0].may === 'string', 'máy "05" trong bảng mẫu (rows) giữ nguyên', e.rows);
  kb('ghi chú "=chú ý" không thành công thức', 'ghiChu');
  kb('ngày kiểm "2026-08-02" là chuỗi', 'ngayKiem');
  kb('tên hàng "00123" giữ số 0 đầu', 'tenHang');
  kb('createdAt là số', 'createdAt', true);
  kb('tên mẫu "02/2026" là chuỗi', 'tenMau');
}

muc('2. Lưu rồi đọc lại phiếu May trên D1 giữ nguyên văn (5 kịch bản)');
{
  const goc = { id: 'TMC-VB-M1', ky: '2026-08', ngayKiemTra: '2026-08-15', qcKiem: 'VY', tenGiaCong: 'XUONG A TMC', poSo: '02/2026',
    tenHang: 'TUI 05', ghiChu: '=x', slGiaoHang: 100, slMauKiem: 20, aqlAccept: [0, 1, 2], trangThai: 1, createdAt: 1755000000000 };
  const luu = await goi('mayLuuPhieu', [tk, JSON.stringify(goc)]);
  const e = theoId(await mayDs())['TMC-VB-M1'] || {};
  const ra = luu && luu.entry ? luu.entry : {};
  for (const [truong, ten] of [['ky', 'kỳ "2026-08"'], ['ngayKiemTra', 'ngày kiểm "2026-08-15"'], ['poSo', 'PO "02/2026"'], ['tenHang', 'tên hàng "TUI 05"'], ['ghiChu', 'ghi chú "=x"']]) {
    kiem(typeof e[truong] === 'string' && e[truong] === String(ra[truong]), ten + ' đọc lại đúng nguyên văn (' + rutGon(e[truong], 30) + ')', { luu: luu && luu.ok, ra: ra[truong], e: e[truong] });
  }
}

/* ============================ 3. KHỞI ĐỘNG HỢP NHẤT ============================ */
muc('3. Khởi động hợp nhất: khoiDong trả đồng thời dữ liệu NVL/CĐ và May từ chung 1 D1');
{
  const r = await goi('khoiDong', [tk, '']);
  kiem(r && r.ok && r.may && Array.isArray(r.may.entries) && Array.isArray(r.may.plan) && r.may.settings,
    'khoiDong trả về đầy đủ nhánh may (entries, plan, settings) ngay trong lần tải đầu tiên', r && r.may);
}

/* ======================= 4. ĐỌC PHIẾU XUYÊN SUỐT TỪ BẢNG CHÍNH ======================= */
muc('4. Đọc toàn bộ phiếu các tháng trực tiếp từ bảng chính D1 (không còn tách lưu trữ _luuTru)');
{
  const E0 = await kd();
  const m = theoId(E0);
  const ids = tmc(E0);
  const ds = [
    ['TMC-n1', { ngayKiem: '2026-08-02' }],
    ['TMC-n4', { ngayKiem: '2026-08-05', trangThai: 'moi', deletedAt: 1756000000000, deletedBy: 'LAN' }],
    ['TMC-n6', { ngayKiem: '2026-09-01' }],
    ['TMC-n10', { ngayKiem: '2026-08-31', poSo: 'TMC PO 77' }]
  ];
  const kbAll = [];
  for (const [id, o] of ds) {
    const k = khacBiet(m[id], phieuKieuGas(dongFix(Object.assign({ id }, o))));
    if (k.length) kbAll.push(id + ' → ' + k.join('; '));
  }
  const coDu = ['TMC-n1', 'TMC-n10', 'TMC-n4', 'TMC-n6', 'TMC-n9'].every(x => ids.includes(x));
  kiem(coDu && kbAll.length === 0,
    'khoiDong trả đủ toàn bộ phiếu các tháng trong bảng chính, khớp từng trường kiểu GAS',
    { coDu, kbAll });

  const M1 = theoId(await mayDs());
  const m1 = M1['TMC-m1'] || {}, m7 = M1['TMC-m7'] || {}, m4 = M1['TMC-m4'] || {};
  kiem(giong(m1.loiNghiemTrong, [{ ten: 'Q01 ĐỨT CHỈ', soLuong: 1 }]) && giong(m1.loiNhe, [{ ten: '-chỉ thừa', soLuong: 2 }])
    && giong(m7.loiNhe, [{ ten: 'T05', soLuong: 4 }]) && giong(m4.loiNhe, [{ ten: 'M02', soLuong: 1 }]),
  'dòng lỗi MayLoi đi theo phiếu đầy đủ cho tất cả các tháng', { m1: [m1.loiNghiemTrong, m1.loiNhe], m7: m7.loiNhe, m4: m4.loiNhe });
}

/* =================== 5. ĐỔI TÊN / GỘP PO / SỬA HÀNG LOẠT XUYÊN SUỐT =================== */
muc('5. Đổi tên / gộp mã PO / sửa hàng loạt áp dụng xuyên suốt trên bảng chính');
{
  const dt = await goi('doiTenMayNguoi', [tk, JSON.stringify({ loai: 'nguoi', cu: 'THU TMC', moi: 'THU HÀ TMC' })]);
  const sauDoi = (await kd()).filter(e => String(e.id).startsWith('TMC-'));
  const conCu = sauDoi.filter(e => (e.rows || []).some(r => r.nguoiThucHien === 'THU TMC')).map(e => e.id);
  let nk = null, loiSql = '';
  try { nk = sql("SELECT phieuId, dong FROM NhatKyDoiTen WHERE tenCu = 'THU TMC'"); } catch (e) { loiSql = e.message; }
  const coN1 = nk && nk.some(r => r.phieuId === 'TMC-n1');
  const coN6 = nk && nk.some(r => r.phieuId === 'TMC-n6');
  kiem(dt && dt.ok && conCu.length === 0 && coN1 && coN6,
    'đổi tên người cập nhật toàn bộ phiếu và ghi nhật ký NhatKyDoiTen',
    { dt, conCu, nk, loiSql });

  const gp = await goi('gopPoBaoCao', [tk, JSON.stringify({ 'TMC PO 77': 'TMC-PO-77' })]);
  const n10 = theoId(await kd())['TMC-n10'] || {};
  kiem(gp && gp.ok && gp.soPhieuDoi >= 1 && n10.poSo === 'TMC-PO-77',
    'gộp mã PO sửa TMC-n10 ("TMC PO 77" → "TMC-PO-77")', { gp, poSo: n10.poSo });

  const hl = await goi('mayLuuPhieuHangLoat', [tk, JSON.stringify([{ id: 'TMC-m3', ky: '', ngayKiemTra: '2026-08-20', tenGiaCong: 'XƯỞNG B TMC', poSo: 'TMC-PO-1', trangThai: 1, loiNhe: [{ ten: 'T01', soLuong: 1 }] }])]);
  const ltHl = theoId(await mayDs())['TMC-m3'] || {};
  kiem(hl && hl.ok && ltHl.tenGiaCong === 'XƯỞNG B TMC'
    && Array.isArray(ltHl.loiNhe) && ltHl.loiNhe.length === 1 && /^T01\b/.test(ltHl.loiNhe[0].ten) && ltHl.loiNhe[0].soLuong === 1,
    'sửa hàng loạt phiếu May cập nhật đúng phiếu và dòng lỗi tại chỗ', { hl, ltHl: [ltHl.tenGiaCong, ltHl.loiNhe] });
}

/* ====================== 6. CHẶN CÁC RPC ĐÃ LƯỢC BỎ ====================== */
muc('6. Bảo vệ /api/rpc: các RPC lưu trữ, bảo trì, phục hồi, chữ ký, đóng PO, Final, Lịch cũ đều đã gỡ bỏ');
{
  const ds = [
    'luuTruXemTruoc', 'luuTruChay', 'luuTruTheoLich', 'luuTruHoanTac', 'ltChayLuuTru_',
    'khoiTao', 'nhapKhoiPhuc', 'thayAnhKhoiPhuc', 'batBaoTri', 'tatBaoTri', 'xemBaoTri',
    'lietKeSoLotBtpCho', 'xuLySoLotBtpCho', 'layChuKy',
    'mayDongPO', 'mayMoPhieu', 'mayDocPoLog', 'mayLayAnh', 'mayLuuAnh', 'mayXoaAnh',
    'finalDanhSach', 'finalLuuPhieu', 'layLichGiaoNhan', 'luuLichGiaoNhan'
  ];
  const kq = {};
  for (const fn of ds) {
    const res = await fetch(`${process.env.QC_BASE_URL || 'http://127.0.0.1:8788'}/api/rpc`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fn, args: [tk] })
    }).then(r => r.json());
    kq[fn] = res;
  }
  kiem(ds.every(fn => kq[fn] && (kq[fn].__nem || kq[fn].ok === false || (kq[fn].v && kq[fn].v.ok === false))),
    'toàn bộ 24 RPC cũ / nội bộ đều bị từ chối trên /api/rpc', kq);
}

/* ============================ 7. ẢNH & LOGO HỆ THỐNG ============================ */
muc('7. Ảnh phiếu NVL/CĐ & Logo hệ thống dùng chung');
{
  await goi('kvSet', [tk, 'qcapp-photo-tmc-a', 'data:image/jpeg;base64,QU5ILTE=']);
  const a1 = await goi('kvGet', [tk, 'qcapp-photo-tmc-a']);
  const a2 = await goi('kvGet', [tk, 'qcapp-photo-tmc-a']);
  kiem(a1 && a2 && a1.value === 'data:image/jpeg;base64,QU5ILTE=' && a2.value === a1.value, 'đọc ảnh 2 lần liên tiếp ra cùng nội dung', [a1, a2]);
  await goi('kvSet', [tk, 'qcapp-photo-tmc-a', 'data:image/jpeg;base64,QU5ILTI=']);
  const a3 = await goi('kvGet', [tk, 'qcapp-photo-tmc-a']);
  await goi('kvDelete', [tk, 'qcapp-photo-tmc-a']);
  const a4 = await goi('kvGet', [tk, 'qcapp-photo-tmc-a']);
  kiem(a3 && a3.value === 'data:image/jpeg;base64,QU5ILTI=' && a4 === null, 'ghi ảnh mới → đọc ra ảnh mới; xoá → null', [a3, a4]);
  const logoCu = await goi('kvGet', [tk, 'qcapp-logo']);
  const l1 = (await goi('khoiDong', [tk, ''])).coLogo;
  await goi('kvDelete', [tk, 'qcapp-logo']);
  const l2 = (await goi('khoiDong', [tk, ''])).coLogo;
  if (logoCu && logoCu.value) await goi('kvSet', [tk, 'qcapp-logo', logoCu.value]);
  const l3 = (await goi('khoiDong', [tk, ''])).coLogo;
  kiem(l1 === true && l2 === false && l3 === true, 'cờ có logo đổi ngay khi xoá / ghi lại logo', [l1, l2, l3]);
  const g = await goi('khoiDong', [tk, '']);
  kiem(g && g.ok === true && Array.isArray(g.taiKhoan) && g.taiKhoan.length > 0 && g.taiKhoan.every(t => !('pinBam' in t) && !('pin' in t)),
    'mở app trả danh sách tài khoản sẵn có, không lộ PIN', g && g.taiKhoan);
}

/* ============================ 8. LƯU PHIẾU & SỐ LOT & ĐỒNG BỘ QC ============================ */
muc('8. Lưu phiếu: nhóm thường không cấp Lot; nhóm BTP cấp Số Lot; đổi cài đặt có hiệu lực ngay & đồng bộ qcList sang May');
{
  const p = (id, nhom) => JSON.stringify({ id, module: 'congdoan', ngayKiem: '2097-10-07', ca: 'NGÀY', nhomId: nhom, trangThai: 'chot', createdAt: Date.now(), rows: [] });
  await goi('luuPhieu', [tk, p('TMC-a1', 'g2')]);
  const r = await goi('luuPhieu', [tk, p('TMC-a2', 'g2')]);
  kiem(r && r.ok && r.soLotBtp === null && !r.entry.soLot, 'phiếu nhóm thường (NVL-VAI) lần 2: lưu được, không cấp Lot', r);
  const b = await goi('luuPhieu', [tk, p('TMC-b1', 'g1')]);
  kiem(b && b.ok && b.soLotBtp && b.entry.soLot === 'N/1', 'phiếu nhóm BTP-SOI cấp Số Lot N/1 (khoá mới)', b);
  const cu = await goi('kvGet', [tk, 'qcapp-settings']);
  const s = JSON.parse(cu.value);
  const s2 = JSON.parse(cu.value);
  s2.nhomKiemList = s2.nhomKiemList.map(n => n.id === 'g2' ? Object.assign({}, n, { ma: 'BTP-SOI' }) : n);
  s2.qcList = [...(s2.qcList || []), 'QC_DONG_BO_MOI'];
  const ghi = await goi('kvSet', [tk, 'qcapp-settings', JSON.stringify(s2)]);
  const c = await goi('luuPhieu', [tk, p('TMC-c1', 'g2')]);
  const mayKdSau = await goi('mayKhoiDong', [tk]);
  const maySauDongBo = mayKdSau && mayKdSau.settings;
  await goi('kvSet', [tk, 'qcapp-settings', JSON.stringify(s)]);
  kiem(ghi === true && c && c.ok && c.entry.soLot, 'đổi cài đặt (g2 thành BTP-SOI) → có hiệu lực ngay, không chờ cache', { ghi, c });
  kiem(maySauDongBo && Array.isArray(maySauDongBo.qcUsers) && maySauDongBo.qcUsers.includes('QC_DONG_BO_MOI'),
    'lưu qcList trong qcapp-settings tự động đồng bộ danh sách nhân viên QC sang May (qcUsers)', maySauDongBo && maySauDongBo.qcUsers);
}

/* ========================== 9. XOÁ VĨNH VIỄN HÀNG LOẠT ========================== */
muc('9. Xoá vĩnh viễn hàng loạt');
{
  for (let i = 1; i <= 10; i++) {
    await goi('luuPhieu', [tk, JSON.stringify({ id: 'TMC-t' + i, module: 'nvl', ngayKiem: '2026-10-01', nhomId: 'g2', trangThai: 'chot', rows: [],
      deletedAt: [2, 3, 4, 7, 9].includes(i) ? 1 : '' })]);
  }
  const r = await goi('xoaPhieuHangLoat', [tk, JSON.stringify(['TMC-t2', 'TMC-t3', 'TMC-t4', 'TMC-t7', 'TMC-t9', 'TMC-t5'])]);
  const con = (await kd()).filter(e => /^TMC-t\d+$/.test(e.id)).map(e => e.id).sort((a, b) => +a.slice(5) - +b.slice(5));
  kiem(r && r.ok && giong(con, ['TMC-t1', 'TMC-t5', 'TMC-t6', 'TMC-t8', 'TMC-t10']) && giong(r.conSong, ['TMC-t5']),
    'xoá 5 phiếu thùng rác, bỏ qua phiếu còn sống', { con, r });
}

/* ========================== 10. GHI NHỚ RIÊNG TỪNG TÀI KHOẢN ========================== */
muc('10. Ghi nhớ riêng từng tài khoản');
{
  const KG = 'qcapp-ghinho@qc-nvl-congdoan:v1', KU = 'qcapp-my-user@qc-nvl-congdoan:v1';
  const lan = (await taoTaiKhoan(tk, 'TMCLAN', 2, '2468')).token;
  let vy = (await taoTaiKhoan(tk, 'TMCVY', 2, '1357')).token;
  const k0 = await goi('khoiDong', [lan, '']);
  kiem(k0 && k0.ok && (k0.ghinho === null || k0.ghinho === '{}') && k0.user === 'TMCLAN',
    'chưa có bản riêng: ghinho rỗng; tên nhớ = chính tài khoản đang đăng nhập', { ghinho: k0 && k0.ghinho, user: k0 && k0.user });
  await goi('kvSet', [lan, KG, JSON.stringify({ module: 'congdoan', ca: 'NGÀY' }), false]);
  await goi('kvSet', [vy, KG, JSON.stringify({ module: 'may', ca: 'ĐÊM' }), false]);
  const kL = await goi('khoiDong', [lan, '']), kV = await goi('khoiDong', [vy, '']);
  const caL = (() => { try { return JSON.parse(kL.ghinho).ca; } catch (e) { return undefined; } })();
  const caV = (() => { try { return JSON.parse(kV.ghinho).ca; } catch (e) { return undefined; } })();
  kiem(caL === 'NGÀY' && caV === 'ĐÊM', 'LAN và VY mỗi người nhớ lựa chọn của mình', { lan: kL.ghinho, vy: kV.ghinho });
  const gL = await goi('kvGet', [lan, KG, false]);
  kiem(gL && JSON.parse(gL.value).ca === 'NGÀY', 'ghi của VY không đè ghi nhớ của LAN', gL);
  const g = await goi('kvGet', [vy, KG, false]);
  await goi('kvSet', [vy, KU, 'TMCLAN', false]);
  const u = await goi('kvGet', [vy, KU, false]);
  kiem(g && JSON.parse(g.value).ca === 'ĐÊM' && u && u.value === 'TMCVY', 'kvGet theo phiên; tên nhớ (qcapp-my-user) luôn = tài khoản của phiên', { g, u });
  const x = await goi('xoaTaiKhoan', [tk, 'TMCVY']);
  vy = (await taoTaiKhoan(tk, 'TMCVY', 2, '1357')).token;
  const gVyMoi = await goi('kvGet', [vy, KG, false]);
  const gLan = await goi('kvGet', [lan, KG, false]);
  kiem(x && x.ok && gVyMoi === null && gLan && JSON.parse(gLan.value).ca === 'NGÀY',
    'xoá tài khoản VY thì xoá luôn ghi nhớ của VY, LAN còn nguyên', { x: x && x.ok, gVyMoi, gLan });
}

ketThuc('thu-may-chu-d1 (V2)');
