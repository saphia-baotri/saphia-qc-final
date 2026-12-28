/**
 * KIỂM SỐ LOT BTP THEO MỤC 5 + MỤC 8 KẾ HOẠCH (KE-HOACH-CHI-TIET-CHUYEN-QC-CLOUDFLARE.md) và mayLuuPhieuHangLoat 100 phiếu.
 * Chạy: node test/chay-tat-ca.mjs thu-so-lot
 *
 * Đối chiếu GAS (qc-nvl-tu-apps-script-20261003):
 *  - NVL_SoLotBtp.js:53-66   khoá dãy MA|ngày|ca, định dạng N/x · Đ/x
 *  - NVL_SoLotBtp.js:77-118  deXuatCapSoLotBtp_ (max + 1, baseline soThuTuDauTien)
 *  - NVL_SoLotBtp.js:465-535 baoDamBaselineSoLotBtp_ (phiếu BTP có trước sổ được ghi sổ 'lich_su' theo createdAt)
 *  - NVL_SoLotBtp.js:668-676, 702-703 chặn đổi ngày/ca/nhóm khi đã có Lot
 *  - NVL_SoLotBtp.js:702-721 lưu lại cùng phieuId dùng lại số cũ
 */
import { kiem, muc, ketThuc, goi, giong, rutGon, dangNhapQuanTri } from './lib-kiem.mjs';

const tk = await dangNhapQuanTri();
const so = async () => { const r = await goi('xuatSoLotBtp', [tk]); return (r && r.ds) || []; };
const phieu = (id, o = {}) => JSON.stringify(Object.assign({ id, module: 'congdoan', ngayKiem: '2097-05-05', ca: 'NGÀY', nhomId: 'g1', trangThai: 'chot', rows: [], poSo: 'PO-LOT-' + id }, o));
const N = 20;
const lotCua = r => (r && r.ok && r.entry ? r.entry.soLot : null);

/* ========================= 1. 20 LƯỢT SONG SONG CÙNG KHOÁ ========================= */
muc(`1. ${N} lượt luuPhieu song song cùng khoá (BTP-SOI|2097-05-05|NGÀY) + ${N} lượt cùng lúc ở ca ĐÊM`);
{
  const lo = Date.now();
  const yc = [];
  for (let i = 1; i <= N; i++) yc.push(goi('luuPhieu', [tk, phieu('SL-NGAY-' + i)]).then(r => ({ ca: 'NGÀY', i, r })));
  for (let i = 1; i <= N; i++) yc.push(goi('luuPhieu', [tk, phieu('SL-DEM-' + i, { ca: 'ĐÊM' })]).then(r => ({ ca: 'ĐÊM', i, r })));
  const kq = await Promise.all(yc);
  const ms = Date.now() - lo;
  const loi = kq.filter(x => !(x.r && x.r.ok));
  kiem(loi.length === 0, `${2 * N} lượt đều thành công (${ms} ms, không lỗi tranh chấp)`, loi.slice(0, 3));
  for (const [ca, kh] of [['NGÀY', 'N'], ['ĐÊM', 'Đ']]) {
    const lots = kq.filter(x => x.ca === ca).map(x => lotCua(x.r));
    const dungDang = lots.every(l => new RegExp('^' + kh + '/[1-9]\\d*$').test(String(l)));
    const stt = lots.map(l => Number(String(l).split('/')[1])).sort((a, b) => a - b);
    kiem(dungDang, `ca ${ca}: mọi Lot đúng định dạng ${kh}/x`, lots);
    kiem(new Set(lots).size === N, `ca ${ca}: ${N} Lot không trùng`, lots);
    kiem(giong(stt, Array.from({ length: N }, (_, k) => k + 1)), `ca ${ca}: không nhảy số — đúng dãy 1..${N}`, stt);
  }
  const ds = await so();
  const khoaN = ds.filter(r => r.khoa === 'BTP-SOI|2097-05-05|NGÀY');
  const capKhoa = new Set(ds.map(r => r.khoa + '#' + r.soThuTu));
  kiem(khoaN.length === N && capKhoa.size === ds.length, `sổ SoLotBTP: đúng ${N} dòng cho khoá ca NGÀY, không trùng (khoa, soThuTu) trên toàn sổ`, { n: khoaN.length, tong: ds.length, khac: capKhoa.size });
  const theoPhieu = Object.fromEntries(khoaN.map(r => [r.phieuId, r]));
  const khop = kq.filter(x => x.ca === 'NGÀY').every(x => theoPhieu['SL-NGAY-' + x.i] && theoPhieu['SL-NGAY-' + x.i].soLotLuu === lotCua(x.r));
  kiem(khop, 'sổ và phiếu nói cùng một Lot cho từng phiếu (soLotLuu = entry.soLot)', khoaN.slice(0, 3));
  const e = JSON.parse((await goi('khoiDong', [tk, ''])).entries).filter(x => /^SL-NGAY-/.test(x.id));
  kiem(e.length === N && e.every(x => theoPhieu[x.id] && x.soLot === theoPhieu[x.id].soLotLuu), 'BaoCao đọc lại đúng Lot đã cấp cho cả ' + N + ' phiếu', e.length);
}

/* ============================ 2. RETRY CÙNG phieuId ============================ */
muc('2. Lưu lại cùng phieuId trả số cũ, không tiêu thụ số mới');
{
  const cu = lotCua(await goi('luuPhieu', [tk, phieu('SL-NGAY-7', { ghiChu: 'lưu lại lần 1' })]));
  const nhieu = await Promise.all(Array.from({ length: 5 }, (_, k) => goi('luuPhieu', [tk, phieu('SL-NGAY-7', { ghiChu: 'lưu lại song song ' + k })]))) ;
  const dsSo = (await so()).filter(r => r.phieuId === 'SL-NGAY-7');
  const goc = dsSo[0] || {};
  kiem(cu && nhieu.every(r => lotCua(r) === cu) && dsSo.length === 1 && goc.soLotLuu === cu,
    'lưu lại SL-NGAY-7 (1 lượt + 5 lượt song song): cùng Lot ' + cu + ', sổ vẫn 1 dòng', { cu, nhieu: nhieu.map(lotCua), dsSo });
  /* Bấm Lưu 2 lần (mạng chập chờn) cho một phiếu MỚI: 5 lượt song song cùng id mới */
  const moi = await Promise.all(Array.from({ length: 5 }, () => goi('luuPhieu', [tk, phieu('SL-NGAY-DUP')])));
  const lots = moi.map(lotCua);
  const dong = (await so()).filter(r => r.phieuId === 'SL-NGAY-DUP');
  kiem(moi.every(r => r && r.ok) && new Set(lots).size === 1 && lots[0] === 'N/' + (N + 1) && dong.length === 1,
    `phiếu mới gửi 5 lượt song song cùng id: 1 dòng sổ, cùng Lot N/${N + 1}`, { lots, dong: dong.length, loi: moi.filter(r => !(r && r.ok)).slice(0, 2) });
  const ke = lotCua(await goi('luuPhieu', [tk, phieu('SL-NGAY-KE')]));
  kiem(ke === 'N/' + (N + 2), `phiếu kế tiếp nhận N/${N + 2} (retry không làm nhảy số)`, ke);
  const tay = await goi('luuPhieu', [tk, phieu('SL-NGAY-7', { soLot: 'N/7A' })]);
  const tay2 = await goi('luuPhieu', [tk, phieu('SL-NGAY-7', { soLot: '' })]);
  const dsTay = (await so()).filter(r => r.phieuId === 'SL-NGAY-7')[0] || {};
  kiem(lotCua(tay) === 'N/7A' && lotCua(tay2) === dsTay.soLotTuDong && dsTay.soThuTu === Number(String(cu).split('/')[1]),
    'sửa tay Lot thành "N/7A" được giữ; xoá trắng thì về số tự động cũ, soThuTu không đổi (NVL_SoLotBtp.js:700-706)', { tay: lotCua(tay), tay2: lotCua(tay2), dsTay });
}

/* ======================= 3. ĐỔI NGÀY / CA / NHÓM BỊ CHẶN ======================= */
muc('3. Đổi ngày / ca / nhóm của phiếu đã có Lot bị chặn (NVL_SoLotBtp.js:668-676, 703)');
{
  const id = 'SL-NGAY-3';
  const truoc = (await so()).find(r => r.phieuId === id);
  const bienThe = [
    ['đổi ngày', { ngayKiem: '2097-05-06' }],
    ['đổi ca', { ca: 'ĐÊM' }],
    ['đổi nhóm sang nhóm BTP khác (nk-maytui / BTP-MAYTUI)', { nhomId: 'nk-maytui' }],
    ['đổi ngày kèm cờ __soLotBtpTuSinh', { ngayKiem: '2097-05-07', __soLotBtpTuSinh: true }],
    ['đổi ca khi phiếu đang lưu tạm (tam)', { ca: 'ĐÊM', trangThai: 'tam' }]
  ];
  for (const [ten, o] of bienThe) {
    const r = await goi('luuPhieu', [tk, phieu(id, o)]);
    kiem(r && r.ok === false && /^Không đổi được ngày\/ca\/nhóm/.test(r.loi || '') && (r.loi || '').includes(truoc ? truoc.soLotLuu : '???'),
      ten + ' → bị chặn, câu báo bắt đầu "Không đổi được ngày/ca/nhóm" và nêu Lot cũ', r);
  }
  const sau = (await so()).find(r => r.phieuId === id);
  const e = JSON.parse((await goi('khoiDong', [tk, ''])).entries).find(x => x.id === id) || {};
  kiem(giong(truoc, sau) && e.ngayKiem === '2097-05-05' && e.ca === 'NGÀY' && e.nhomId === 'g1', 'sau các lượt bị chặn: sổ và phiếu không đổi', { truoc, sau, e: [e.ngayKiem, e.ca, e.nhomId] });
  const nhomCungMa = await goi('luuPhieu', [tk, phieu(id, { nhomId: 'nk-soi' })]);
  kiem(nhomCungMa && nhomCungMa.ok && lotCua(nhomCungMa) === (truoc && truoc.soLotLuu), 'đổi sang nhóm khác id nhưng cùng mã BTP-SOI (cùng khoá) → cho lưu, giữ Lot', nhomCungMa);
  await goi('luuPhieu', [tk, phieu(id)]);
}

/* ========================= 4. BASELINE soThuTuDauTien ========================= */
muc('4. Baseline: phiếu BTP có trước sổ (fixture TMC-LOT-CU-1/2 mang N/1, N/2, sổ chưa có dòng) — NVL_SoLotBtp.js:465-535, 698, 723-726');
{
  const dk = await goi('duKienSoLotBtp', [tk, JSON.stringify({ nhomId: 'g1', ngayKiem: '2098-03-03', ca: 'NGÀY' })]);
  kiem(dk && dk.ok && dk.soLot === 'N/3', 'duKienSoLotBtp cho khoá có phiếu lịch sử → N/3 (không gợi ý lại N/1)', dk);
  const r = await goi('luuPhieu', [tk, phieu('SL-BASE-MOI', { ngayKiem: '2098-03-03' })]);
  kiem(r && r.ok && lotCua(r) === 'N/3', 'phiếu mới cùng khoá nhận N/3 — không cấp trùng Lot N/1 của phiếu lịch sử', r && (r.entry ? r.entry.soLot : r));
  const ds = (await so()).filter(x => x.khoa === 'BTP-SOI|2098-03-03|NGÀY');
  const cu1 = ds.find(x => x.phieuId === 'TMC-LOT-CU-1'), cu2 = ds.find(x => x.phieuId === 'TMC-LOT-CU-2');
  kiem(cu1 && cu2 && cu1.nguon === 'lich_su' && cu1.soThuTu === 1 && cu2.soThuTu === 2 && cu1.soLotLuu === 'N/1',
    'sổ ghi 2 phiếu lịch sử nguồn "lich_su" theo createdAt (soThuTu 1, 2), giữ nguyên Lot cũ', ds);
  const all = await so();
  kiem(all.some(x => x.phieuId === '__BASELINE_V1__'), 'sổ có dòng đánh dấu baseline __BASELINE_V1__ (chỉ dựng một lần)', all.length);
  const luuLai = await goi('luuPhieu', [tk, phieu('TMC-LOT-CU-1', { ngayKiem: '2098-03-03', soLot: 'N/1', poSo: 'PO-LOT-CU' })]);
  kiem(luuLai && luuLai.ok && lotCua(luuLai) === 'N/1', 'lưu lại phiếu lịch sử giữ nguyên Lot N/1', luuLai);
}

/* ===================== 5. mayLuuPhieuHangLoat 100 PHIẾU ===================== */
muc('5. mayLuuPhieuHangLoat 100 phiếu (mục 8: Đồng thời)');
{
  const ds = Array.from({ length: 100 }, (_, i) => ({
    id: 'HL-' + String(i + 1).padStart(3, '0'), ky: '2097-05', ngayKiemTra: '2097-05-' + String(1 + (i % 28)).padStart(2, '0'), qcKiem: 'VY',
    tenGiaCong: 'XƯỞNG HL', poSo: 'PO-HL-' + (i % 5), tenHang: 'TÚI HL ' + i, slGiaoHang: 100 + i, slMauKiem: 20, aqlAccept: [0, 1, 2],
    tongNT: 0, tongN: 0, tongNhe: 1, tongLoi: 1, tyLeLoi: 5, ketQua: 'PASS', xepLoai: 'A', trangThai: 1, createdAt: 1755000000000 + i,
    loiNhe: [{ ten: 'LỖI HL ' + i, soLuong: 1 }]
  }));
  let lo = Date.now();
  const r1 = await goi('mayLuuPhieuHangLoat', [tk, JSON.stringify(ds)]);
  const ms1 = Date.now() - lo;
  const doc1 = (((await goi('mayKhoiDong', [tk])) || {}).entries || []).filter(e => /^HL-\d{3}$/.test(e.id));
  kiem(r1 && r1.ok && r1.count === 100 && doc1.length === 100, `lưu mới 100 phiếu trong một lượt (${ms1} ms)`, { r1, n: doc1.length });
  const m = Object.fromEntries(doc1.map(e => [e.id, e]));
  const dung = ds.every(x => m[x.id] && m[x.id].tenHang === x.tenHang && m[x.id].slGiaoHang === x.slGiaoHang && m[x.id].loiNhe.length === 1 && m[x.id].loiNhe[0].soLuong === 1);
  kiem(dung, '100 phiếu đọc lại đúng từng trường + đúng 1 dòng lỗi mỗi phiếu', doc1.slice(0, 1));
  const ds2 = ds.map(x => Object.assign({}, x, { tenGiaCong: 'XƯỞNG HL MỚI' }));
  lo = Date.now();
  const [ra, rb] = await Promise.all([
    goi('mayLuuPhieuHangLoat', [tk, JSON.stringify(ds2.slice(0, 60))]),
    goi('mayLuuPhieuHangLoat', [tk, JSON.stringify(ds2.slice(40))])
  ]);
  const ms2 = Date.now() - lo;
  const doc2 = (((await goi('mayKhoiDong', [tk])) || {}).entries || []).filter(e => /^HL-\d{3}$/.test(e.id));
  const loiTrung = doc2.filter(e => e.loiNhe.length !== 1).map(e => e.id);
  kiem(ra && ra.ok && rb && rb.ok && doc2.length === 100 && doc2.every(e => e.tenGiaCong === 'XƯỞNG HL MỚI') && loiTrung.length === 0,
    `sửa lại 100 phiếu bằng 2 lượt song song chồng nhau 20 phiếu (${ms2} ms): vẫn 100 phiếu, không nhân đôi dòng lỗi`, { ra, rb, n: doc2.length, loiTrung: loiTrung.slice(0, 5) });
}

ketThuc('thu-so-lot-btp');
