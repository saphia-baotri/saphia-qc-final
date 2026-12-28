/**
 * BỘ KIỂM THỬ GIAI ĐOẠN 4 — TÀI LIỆU TIÊU CHUẨN & HỒ SƠ CHỨNG NHẬN (10 RPC)
 * Kiểm tra:
 * 1. Đã gỡ bỏ hoàn toàn 11 RPC Final Inspection & 2 RPC Lịch giao nhận
 * 2. Tài liệu tiêu chuẩn (6 RPC):
 *    danhSachTaiLieu, batDauTaiTaiLieu, themKhucTaiLieu, ketThucTaiTaiLieu, docKhucTaiLieu, xoaTaiLieu
 * 3. Hồ sơ chứng nhận (4 RPC):
 *    layHoSo, luuHoSo, xoaHoSo, danhSachTapTinHoSo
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
  console.log('\n--- BẮT ĐẦU KIỂM THỬ GIAI ĐOẠN 4: TÀI LIỆU & HỒ SƠ CHỨNG NHẬN (V2) ---\n');

  // 1. Đăng nhập thiết lập phiên
  console.log('1. Đăng nhập QUANTRI:');
  let loginRes = await rpc('dangNhap', ['QUANTRI', '654321']);
  if (!loginRes.v || !loginRes.v.ok) {
    loginRes = await rpc('dangNhap', ['QUANTRI', '1234']);
  }
  assert(loginRes.v && loginRes.v.ok, 'Đăng nhập QUANTRI thành công');
  const token = loginRes.v.token;

  // ==========================================
  // PHẦN A: XÁC NHẬN ĐÃ GỠ BỎ FINAL INSPECTION & LỊCH GIAO NHẬN
  // ==========================================
  console.log('\n2. Kiểm tra đã gỡ bỏ hoàn toàn Final Inspection (11 RPC) & Lịch giao nhận (2 RPC):');
  for (const oldFn of ['finalDanhSach', 'finalDocPhieu', 'finalLuuPhieu', 'finalTaoPhienBan', 'layLichGiaoNhan', 'luuLichGiaoNhan']) {
    const resOld = await rpc(oldFn, [token]);
    assert(
      resOld && (resOld.ma === 'RPC_KHONG_TON_TAI' || (resOld.v && resOld.v.ma === 'RPC_KHONG_TON_TAI')),
      `RPC "${oldFn}" đã được gỡ bỏ khỏi /api/rpc`
    );
  }

  // ==========================================
  // PHẦN B: TÀI LIỆU TIÊU CHUẨN (6 RPC)
  // ==========================================
  console.log('\n3. Kiểm thử Danh mục Tài liệu:');

  // 3.1 danhSachTaiLieu
  const dsTl0 = await rpc('danhSachTaiLieu', [token]);
  assert(dsTl0.v && dsTl0.v.ok && Array.isArray(dsTl0.v.ds), 'danhSachTaiLieu trả về mảng danh mục');

  // 3.2 batDauTaiTaiLieu
  const bdRes = await rpc('batDauTaiTaiLieu', [token]);
  assert(bdRes.v && bdRes.v.ok && bdRes.v.maTai, 'batDauTaiTaiLieu cấp mã phiên tải');
  const maTai = bdRes.v.maTai;

  // 3.3 themKhucTaiLieu (2 khúc base64 giả lập)
  const khuc0 = Buffer.from('Phan-1-Du-Lieu-PDF-Tieu-Chuan-').toString('base64');
  const khuc1 = Buffer.from('Phan-2-Noi-Dung-Ket-Thuc.').toString('base64');

  const k0Res = await rpc('themKhucTaiLieu', [token, maTai, 0, khuc0]);
  const k1Res = await rpc('themKhucTaiLieu', [token, maTai, 1, khuc1]);
  assert(k0Res.v && k0Res.v.ok && k1Res.v && k1Res.v.ok, 'themKhucTaiLieu gửi từng khúc thành công');

  // 3.4 ketThucTaiTaiLieu
  const ttTaiLieu = {
    soTL: 'TL-QC-2026-01',
    ten: 'QuyTrinhKiemNvl.pdf',
    loai: 'Tiêu chuẩn',
    ghiChu: 'Tài liệu hướng dẫn mẫu'
  };
  const ktRes = await rpc('ketThucTaiTaiLieu', [token, maTai, 2, ttTaiLieu]);
  assert(ktRes.v && ktRes.v.ok && Array.isArray(ktRes.v.danhSach), 'ketThucTaiTaiLieu ghép khúc và lưu tài liệu thành công');
  const docMoi = ktRes.v.danhSach.find(t => t.soTL === 'TL-QC-2026-01');
  assert(Boolean(docMoi), 'Tài liệu mới có trong danh sách');
  const tlId = docMoi.id;

  // 3.5 docKhucTaiLieu
  const docKhucRes = await rpc('docKhucTaiLieu', [token, tlId, 0, 1000]);
  assert(docKhucRes.v && docKhucRes.v.ok, 'docKhucTaiLieu đọc nội dung base64 thành công');
  assert(docKhucRes.v.khuc === khuc0 + khuc1, 'Nội dung đọc được khớp chính xác dữ liệu đã ghép');
  assert(docKhucRes.v.ten === 'QuyTrinhKiemNvl.pdf', 'Tên tài liệu đúng');

  // 3.6 xoaTaiLieu
  const xoaTlRes = await rpc('xoaTaiLieu', [token, tlId]);
  assert(xoaTlRes.v && xoaTlRes.v.ok, 'xoaTaiLieu xoá mềm tài liệu thành công');
  assert(!xoaTlRes.v.danhSach.some(t => t.id === tlId), 'Tài liệu đã xoá không còn trong danh sách');

  // ==========================================
  // PHẦN C: HỒ SƠ CHỨNG NHẬN (4 RPC)
  // ==========================================
  console.log('\n4. Kiểm thử Hồ sơ & Chứng nhận:');

  // 4.1 layHoSo
  const hs0 = await rpc('layHoSo', [token]);
  assert(hs0.v && hs0.v.ok && Array.isArray(hs0.v.ds), 'layHoSo trả về danh sách hồ sơ');

  // 4.2 luuHoSo
  const testHoSoId = 'hs-iso-' + Date.now();
  const hoSoMau = {
    id: testHoSoId,
    maNhom: testHoSoId,
    loai: 'chứng nhận',
    ten: 'Chứng nhận ISO 9001:2015',
    soHoSo: 'ISO-2026-VN-888',
    toChucCap: 'TUV SUD',
    ngayCapDau: '2023-01-15',
    ngayHetHan: '2026-12-31',
    chuKy: '3 năm',
    nguoiPhuTrach: 'QUANTRI',
    trangThaiTay: 'Bình thường',
    ghiChu: 'Chứng nhận chất lượng toàn diện'
  };

  const luuHsRes = await rpc('luuHoSo', [token, JSON.stringify(hoSoMau)]);
  assert(luuHsRes.v && luuHsRes.v.ok, 'luuHoSo lưu hồ sơ thành công');
  const hsTimThay = luuHsRes.v.ds.find(h => h.id === testHoSoId);
  assert(Boolean(hsTimThay), 'Hồ sơ tìm thấy trong danh sách trả về');
  assert(hsTimThay.toChucCap === 'TUV SUD', 'Thông tin tổ chức cấp chính xác');

  // 4.3 Đính kèm tệp cho hồ sơ và gọi danhSachTapTinHoSo
  const bdDk = await rpc('batDauTaiTaiLieu', [token]);
  const maTaiDk = bdDk.v.maTai;
  const khucDk = Buffer.from('Chung-chi-dinh-kem-pdf').toString('base64');
  await rpc('themKhucTaiLieu', [token, maTaiDk, 0, khucDk]);
  await rpc('ketThucTaiTaiLieu', [token, maTaiDk, 1, {
    ten: 'ChungChi_ISO.pdf',
    loai: 'chứng chỉ',
    hoSoId: testHoSoId
  }]);

  const tepHsRes = await rpc('danhSachTapTinHoSo', [token, testHoSoId]);
  assert(tepHsRes.v && tepHsRes.v.ok && tepHsRes.v.ds.length === 1, 'danhSachTapTinHoSo liệt kê đúng tệp đính kèm của hồ sơ');
  assert(tepHsRes.v.ds[0].ten === 'ChungChi_ISO.pdf', 'Tên tệp đính kèm đúng');

  // 4.4 xoaHoSo
  const xoaHsRes = await rpc('xoaHoSo', [token, testHoSoId]);
  assert(xoaHsRes.v && xoaHsRes.v.ok, 'xoaHoSo xoá mềm hồ sơ thành công');
  assert(!xoaHsRes.v.ds.some(h => h.id === testHoSoId), 'Hồ sơ đã xoá không còn trong layHoSo');

  // ==========================================
  // TỔNG KẾT
  // ==========================================
  console.log(`\n========================================`);
  console.log(`KẾT QUẢ: ${passed} ĐẠT, ${failed} TRƯỢT (Tổng: ${passed + failed})`);
  console.log(`========================================\n`);

  if (failed > 0) {
    process.exit(1);
  }
}

run().catch(err => {
  console.error('LỖI KHÔNG MONG MUỐN KHI CHẠY KIỂM THỬ:', err);
  process.exit(1);
});
