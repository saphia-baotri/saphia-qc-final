/**
 * BỘ KIỂM THỬ GIAI ĐOẠN 2 — NVL & CÔNG ĐOẠN, SỐ LOT BTP, BẢO TRÌ
 * Kiểm tra các cổng:
 * 1. Đăng nhập và lấy phiên hợp lệ
 * 2. Lưu phiếu NVL thường (không BTP, tự động chuẩn hoá)
 * 3. Kiểm tra kiểm ca: phiếu Công đoạn bắt buộc chọn ca
 * 4. Cấp số Lot BTP tự động (N/1, N/2 cho ca Ngày, Đ/1 cho ca Đêm)
 * 5. Khóa dãy số Lot: chặn sửa ngày/ca khi phiếu đã mang số Lot
 * 6. Sửa phiếu giữ nguyên số Lot đã cấp
 * 7. Mở chốt phiếu (moChotPhieu) ghi nhật ký NhatKyMoChot
 * 8. Gộp mã PO (gopPoBaoCao)
 * 9. Đổi tên máy / người đứng máy (doiTenMayNguoi) ghi nhật ký NhatKyDoiTen
 * 10. Chế độ bảo trì (batBaoTri / tatBaoTri) chặn ghi phiếu
 * 11. Xóa phiếu hẳn (xoaPhieuHan) & Xóa phiếu hàng loạt (xoaPhieuHangLoat)
 * 12. Dự kiến số Lot BTP (duKienSoLotBtp) & Xuất sổ (xuatSoLotBtp)
 * 13. Đối chiếu số Lot BTP (doiChieuSoLotBtp)
 * 14. Lấy chữ ký QC (layChuKy)
 */

const BASE_URL = process.env.QC_BASE_URL || 'http://127.0.0.1:8788';

let passed = 0;
let failed = 0;

function assert(condition, testName, detail = '') {
  if (condition) {
    passed++;
    console.log(`  ✅ ĐẠT: ${testName}`);
  } else {
    failed++;
    console.error(`  ❌ TRƯỢT: ${testName}`);
    if (detail) console.error(`     Chi tiết:`, detail);
  }
}

async function rpc(fn, args = []) {
  const res = await fetch(`${BASE_URL}/api/rpc`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fn, args })
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  }
  return await res.json();
}

async function run() {
  console.log('\n--- BẮT ĐẦU KIỂM THỬ GIAI ĐOẠN 2: NVL, CÔNG ĐOẠN & SỐ LOT BTP ---\n');

  // 1. Đăng nhập với QUANTRI
  console.log('1. Đăng nhập và thiết lập phiên:');
  let loginRes = await rpc('dangNhap', ['QUANTRI', '654321']);
  if (!loginRes.v || !loginRes.v.ok) {
    loginRes = await rpc('dangNhap', ['QUANTRI', '1234']);
    if (loginRes.v && loginRes.v.phaiDoiPin) {
      await rpc('doiPinCuaToi', [loginRes.v.token, '1234', '654321']);
      loginRes = await rpc('dangNhap', ['QUANTRI', '654321']);
    }
  }
  assert(loginRes.v && loginRes.v.ok, 'Đăng nhập QUANTRI thành công');
  const token = loginRes.v.token;

  // Lấy danh mục nhóm từ Cài đặt thực tế
  const kdRes = await rpc('khoiDong', [token, '']);
  const settings = JSON.parse(kdRes.v.settings || '{}');
  const btpGroup = (settings.nhomKiemList || []).find(n => n.loai === 'btp') || { id: 'nk-soi', ma: 'BTP-SOI' };
  const nvlGroup = (settings.nhomKiemList || []).find(n => n.loai === 'nvl') || { id: 'nk-vaipp', ma: 'NVL-VAICUONDET' };
  const testNhomBtp = btpGroup.id;
  const testNhomNvl = nvlGroup.id;
  const testDate = '2099-01-01'; // Dùng ngày tương lai để không bị trùng số thứ tự với dữ liệu sản xuất thật

  // 2. Lưu phiếu NVL thường (không phải BTP)
  console.log(`\n2. Lưu phiếu kiểm NVL thông thường (module = nvl, nhóm ${testNhomNvl}):`);
  const phieuNvlThuong = {
    id: 'NVL-TEST-01',
    module: 'nvl',
    ngayKiem: testDate,
    nhomId: testNhomNvl,
    tenHang: 'vải dệt pp', // Sẽ được chuẩn hóa
    qc: 'sang',            // Sẽ được chuẩn hóa thành 'SANG'
    poSo: 'po 888',
    trangThai: 'chot',
    slLo: 1000,
    mauKiem: 10,
    soLoi: 0,
    rows: []
  };

  const resLuuThuong = await rpc('luuPhieu', [token, JSON.stringify(phieuNvlThuong)]);
  assert(resLuuThuong.v && resLuuThuong.v.ok, 'luuPhieu NVL thành công', resLuuThuong);
  assert(resLuuThuong.v.entry.qc === 'SANG', 'QC được chuẩn hóa thành chữ in hoa SANG');
  assert(resLuuThuong.v.entry.createdBy === 'QUANTRI', 'createdBy tự động gán là QUANTRI');
  assert(resLuuThuong.v.soLotBtp === null, 'Phiếu NVL thường không sinh số Lot BTP');

  // 3. Kiểm tra kiểm ca (chKiemCa_): Phiếu Công đoạn không có Ca phải bị chặn
  console.log('\n3. Kiểm tra ràng buộc Ca sản xuất đối với phiếu Công đoạn:');
  const phieuCdThieuCa = {
    id: 'CD-TEST-THIEU-CA',
    module: 'congdoan',
    ngayKiem: testDate,
    nhomId: testNhomBtp,
    ca: '', // Thiếu ca
    trangThai: 'chot',
    rows: []
  };
  const resThieuCa = await rpc('luuPhieu', [token, JSON.stringify(phieuCdThieuCa)]);
  assert(
    resThieuCa.v && resThieuCa.v.ok === false && resThieuCa.v.loi.includes('Chưa chọn Ca sản xuất'),
    'Phiếu Công đoạn thiếu ca bị chặn đúng quy định'
  );

  // 4. Cấp số Lot BTP tự động: Ca Ngày và Ca Đêm
  console.log('\n4. Cấp số Lot BTP tự động:');
  const idNgay1 = 'BTP-TEST-NGAY-01';
  const idNgay2 = 'BTP-TEST-NGAY-02';
  const idDem1 = 'BTP-TEST-DEM-01';

  const phieuBtpNgay1 = {
    id: idNgay1,
    module: 'congdoan',
    ngayKiem: testDate,
    ca: 'NGÀY',
    nhomId: testNhomBtp,
    trangThai: 'chot',
    poSo: 'PO-BTP-01',
    rows: [{ nhan: 'M1', may: 'mc01', nguoiThucHien: 'thợ dệt a' }]
  };
  const resLot1 = await rpc('luuPhieu', [token, JSON.stringify(phieuBtpNgay1)]);
  assert(resLot1.v && resLot1.v.ok, 'Lưu phiếu BTP ca Ngày 1 thành công', resLot1);
  assert(resLot1.v.entry.soLot === 'N/1', 'Phiếu đầu tiên ca Ngày nhận số Lot N/1', resLot1.v.entry.soLot);

  const phieuBtpNgay2 = {
    id: idNgay2,
    module: 'congdoan',
    ngayKiem: testDate,
    ca: 'NGÀY',
    nhomId: testNhomBtp,
    trangThai: 'chot',
    poSo: 'PO-BTP-02',
    rows: []
  };
  const resLot2 = await rpc('luuPhieu', [token, JSON.stringify(phieuBtpNgay2)]);
  assert(resLot2.v && resLot2.v.ok && resLot2.v.entry.soLot === 'N/2', 'Phiếu thứ hai ca Ngày nhận số Lot N/2');

  const phieuBtpDem1 = {
    id: idDem1,
    module: 'congdoan',
    ngayKiem: testDate,
    ca: 'ĐÊM',
    nhomId: testNhomBtp,
    trangThai: 'chot',
    poSo: 'PO-BTP-03',
    rows: []
  };
  const resLotDem1 = await rpc('luuPhieu', [token, JSON.stringify(phieuBtpDem1)]);
  assert(resLotDem1.v && resLotDem1.v.ok && resLotDem1.v.entry.soLot === 'Đ/1', 'Phiếu đầu tiên ca Đêm nhận số Lot Đ/1');

  // 5. Khóa dãy số Lot: Không cho đổi ngày / ca khi đã mang số Lot
  console.log('\n5. Khóa dãy số Lot (loiDoiKhoaSoLotBtp_):');
  const phieuDoiKhoa = {
    id: idNgay1,
    module: 'congdoan',
    ngayKiem: '2099-01-02', // Cố ý đổi ngày
    ca: 'NGÀY',
    nhomId: testNhomBtp,
    trangThai: 'chot',
    rows: []
  };
  const resDoiKhoa = await rpc('luuPhieu', [token, JSON.stringify(phieuDoiKhoa)]);
  assert(
    resDoiKhoa.v && resDoiKhoa.v.ok === false && resDoiKhoa.v.loi.includes('Không đổi được ngày/ca/nhóm'),
    'Chặn đổi ngày/ca của phiếu đã được cấp số Lot',
    resDoiKhoa.v.loi
  );

  // 6. Sửa nội dung phiếu giữ nguyên số Lot đã cấp
  console.log('\n6. Sửa nội dung phiếu đã có số Lot:');
  const phieuSua = {
    id: idNgay1,
    module: 'congdoan',
    ngayKiem: testDate,
    ca: 'NGÀY',
    nhomId: testNhomBtp,
    trangThai: 'chot',
    ghiChu: 'Đã cập nhật ghi chú mới',
    rows: []
  };
  const resSua = await rpc('luuPhieu', [token, JSON.stringify(phieuSua)]);
  assert(resSua.v && resSua.v.ok, 'Sửa phiếu thành công');
  assert(resSua.v.entry.soLot === 'N/1', 'Số Lot giữ nguyên N/1');
  assert(resSua.v.entry.ghiChu === 'Đã cập nhật ghi chú mới', 'Ghi chú được cập nhật');

  // 7. Mở chốt phiếu (moChotPhieu)
  console.log('\n7. Mở chốt phiếu (moChotPhieu):');
  const resMoChot = await rpc('moChotPhieu', [token, JSON.stringify({ id: idNgay1, lyDo: 'Sửa lại số lượng mẫu đo' })]);
  assert(resMoChot.v && resMoChot.v.ok && resMoChot.v.daMo === true && resMoChot.v.trangThai === 'tam', 'Mở chốt phiếu thành công chuyển về trangThai: tam');

  // 8. Gộp mã PO (gopPoBaoCao)
  console.log('\n8. Gộp mã PO (gopPoBaoCao):');
  const resGopPo = await rpc('gopPoBaoCao', [token, JSON.stringify({ 'PO 888': 'PO-888' })]);
  assert(resGopPo.v && resGopPo.v.ok && resGopPo.v.soPhieuDoi >= 1, 'Gộp mã PO đổi po 888 thành PO-888 thành công');

  // 9. Đổi tên máy / người đứng máy (doiTenMayNguoi)
  console.log('\n9. Đổi tên máy / người đứng máy:');
  const tenThoCu = 'THO TEST ' + Date.now();
  const tenThoMoi = 'THO MOI ' + Date.now();
  await rpc('luuPhieu', [token, JSON.stringify({
    id: 'PHIEU-THO-' + Date.now(),
    module: 'congdoan',
    ngayKiem: '2026-10-22',
    ca: 'NGÀY',
    nhomId: 'g2',
    trangThai: 'chot',
    nguoiThucHien: tenThoCu,
    rows: [{ nhan: 'M1', may: 'MC01', nguoiThucHien: tenThoCu }]
  })]);

  const resDoiTen = await rpc('doiTenMayNguoi', [token, JSON.stringify({
    loai: 'nguoi',
    cu: tenThoCu,
    moi: tenThoMoi
  })]);
  assert(resDoiTen.v && resDoiTen.v.ok && resDoiTen.v.soPhieuDoi >= 1, 'Đổi tên thợ đứng máy thành công cập nhật vào phiếu và rows_json');

  // 10. Kiểm tra các RPC cũ (bảo trì, phục hồi, Số Lot chờ, chữ ký) đã được gỡ bỏ hoàn toàn
  console.log('\n10. Kiểm tra gỡ bỏ cổng bảo trì, Số Lot chờ và chữ ký điện tử:');
  for (const oldFn of ['batBaoTri', 'tatBaoTri', 'xemBaoTri', 'nhapKhoiPhuc', 'lietKeSoLotBtpCho', 'xuLySoLotBtpCho', 'layChuKy']) {
    const resOld = await rpc(oldFn, [token]);
    assert(
      resOld && (resOld.ma === 'RPC_KHONG_TON_TAI' || (resOld.v && resOld.v.ma === 'RPC_KHONG_TON_TAI')),
      `RPC cũ "${oldFn}" đã được gỡ bỏ khỏi /api/rpc (trả về RPC_KHONG_TON_TAI)`
    );
  }

  // 11. Xóa phiếu hẳn (xoaPhieuHan) & Xóa phiếu hàng loạt (xoaPhieuHangLoat)
  console.log('\n11. Kiểm tra xóa phiếu:');
  // Tạo 1 phiếu để xóa hẳn
  await rpc('luuPhieu', [token, JSON.stringify({
    id: 'PHIEU-XOA-01',
    module: 'nvl',
    ngayKiem: '2026-10-22',
    nhomId: 'g2',
    rows: []
  })]);
  const resXoaHan = await rpc('xoaPhieuHan', [token, 'PHIEU-XOA-01']);
  assert(resXoaHan.v && resXoaHan.v.ok && resXoaHan.v.daXoa === true, 'xoaPhieuHan xoá thành công');

  // Tạo 2 phiếu: 1 phiếu đang sống, 1 phiếu có deletedAt (trong thùng rác)
  await rpc('luuPhieu', [token, JSON.stringify({
    id: 'PHIEU-SONG',
    module: 'nvl',
    ngayKiem: '2026-10-22',
    nhomId: testNhomNvl,
    rows: []
  })]);
  await rpc('luuPhieu', [token, JSON.stringify({
    id: 'PHIEU-RAC',
    module: 'nvl',
    ngayKiem: testDate,
    nhomId: testNhomNvl,
    deletedAt: Date.now(),
    deletedBy: 'QUANTRI',
    rows: []
  })]);

  const resXoaHangLoat = await rpc('xoaPhieuHangLoat', [token, JSON.stringify(['PHIEU-SONG', 'PHIEU-RAC', 'ID-KHONG-CO'])]);
  assert(resXoaHangLoat.v && resXoaHangLoat.v.ok, 'xoaPhieuHangLoat chạy thành công');
  assert(resXoaHangLoat.v.daXoa.includes('PHIEU-RAC'), 'Phiếu trong thùng rác PHIEU-RAC được xoá');
  assert(resXoaHangLoat.v.conSong.includes('PHIEU-SONG'), 'Phiếu còn sống PHIEU-SONG được bỏ qua bảo vệ an toàn');
  assert(resXoaHangLoat.v.boQua.includes('ID-KHONG-CO'), 'ID không tồn tại được xếp vào boQua');

  // 12. Dự kiến số Lot BTP (duKienSoLotBtp) & Xuất sổ (xuatSoLotBtp)
  console.log('\n12. Dự kiến số Lot & Xuất sổ:');
  const resDuKien = await rpc('duKienSoLotBtp', [token, JSON.stringify({
    nhomId: testNhomBtp,
    ngayKiem: testDate,
    ca: 'NGÀY'
  })]);
  assert(resDuKien.v && resDuKien.v.ok && resDuKien.v.soLot === 'N/3', 'duKienSoLotBtp dự đoán chính xác số tiếp theo là N/3', resDuKien);

  const resXuatSo = await rpc('xuatSoLotBtp', [token]);
  assert(resXuatSo.v && resXuatSo.v.ok && Array.isArray(resXuatSo.v.ds), 'xuatSoLotBtp trả về danh sách sổ cấp số');
  assert(resXuatSo.v.ds.some(r => r.phieuId === idNgay1), `Sổ chứa phiếu ${idNgay1}`);

  // 13. Đối chiếu số Lot BTP (doiChieuSoLotBtp)
  console.log('\n13. Đối chiếu số Lot BTP:');
  const resDoiChieu = await rpc('doiChieuSoLotBtp', [token, JSON.stringify({ apDung: false })]);
  assert(resDoiChieu.v && resDoiChieu.v.ok && resDoiChieu.v.baoCao, 'doiChieuSoLotBtp xem trước thành công');

  console.log('\n==================================================');
  console.log(`KẾT QUẢ KIỂM THỬ: ${passed} ĐẠT, ${failed} TRƯỢT`);
  console.log('==================================================\n');

  if (failed > 0) process.exit(1);
}

run().catch(err => {
  console.error('LỖI KHÔNG MONG MUỐN:', err);
  process.exit(1);
});
