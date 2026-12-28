/**
 * BỘ KIỂM THỬ ĐẦY ĐỦ CHO GIAI ĐOẠN 1 — SAPHIA QC CLOUDFLARE
 * Kiểm tra các cổng: Static HTML, Shim, RPC API, Xác thực, Phiên, KhoiDong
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
  console.log('\n--- BẮT ĐẦU KIỂM THỬ GIAI ĐOẠN 1 (NỀN TẢNG CLOUDFLARE PAGES + D1) ---\n');

  // 1. Kiểm tra static assets
  console.log('1. Kiểm tra tài nguyên tĩnh (public assets):');
  const resHtml = await fetch(`${BASE_URL}/`);
  const htmlText = await resHtml.text();
  assert(resHtml.ok && htmlText.includes('shim-gas.js'), 'Trang chủ Index.html nạp shim-gas.js');
  assert(htmlText.includes('id="root"'), 'Index.html chứa thẻ root của React');
  assert(htmlText.includes('id="dang-tai"'), 'Index.html chứa màn hình chờ');
  assert(htmlText.includes('/assets/app.js') && !htmlText.includes('atob('), 'Index.html nạp trực tiếp /assets/app.js chuẩn UTF-8 (đã gỡ bỏ Base64)');

  const resAppJs = await fetch(`${BASE_URL}/assets/app.js`);
  const appJsText = await resAppJs.text();
  assert(resAppJs.ok && appJsText.includes('QcDanhGia') && appJsText.includes('inDocLapTuElement'), 'File tĩnh /assets/app.js chứa QcDanhGia hợp nhất (@63) và hàm in A4 độc lập');

  const resShim = await fetch(`${BASE_URL}/shim-gas.js`);
  const shimText = await resShim.text();
  assert(resShim.ok && shimText.includes('window.google'), 'Shim-gas.js tồn tại và khởi tạo google.script.run');

  // 2. Kiểm tra khoiDong khi chưa có token
  console.log('\n2. Kiểm tra khoiDong khi chưa đăng nhập (không kèm phiên):');
  const kqChuaDangNhap = await rpc('khoiDong', ['', '']);
  assert(
    kqChuaDangNhap && kqChuaDangNhap.v && kqChuaDangNhap.v.ok === false,
    'khoiDong trả về ok: false khi thiếu token'
  );
  assert(
    kqChuaDangNhap.v.ma === 'PHIEN_THIEU',
    'khoiDong báo đúng mã lỗi PHIEN_THIEU để client bật modal đăng nhập'
  );

  // 3. Kiểm tra đăng nhập với mật khẩu sai
  console.log('\n3. Kiểm tra đăng nhập sai PIN:');
  const kqSaiPin = await rpc('dangNhap', ['QUANTRI', '9999']);
  assert(kqSaiPin && kqSaiPin.v && kqSaiPin.v.ok === false, 'Đăng nhập sai PIN trả về ok: false');
  assert(kqSaiPin.v.ma === 'SAI_THONG_TIN', 'Báo mã lỗi SAI_THONG_TIN chuẩn bảo mật');

  const kqSaiUser = await rpc('dangNhap', ['NGUOILAPTRINH_KHONGCO', '1234']);
  assert(kqSaiUser && kqSaiUser.v && kqSaiUser.v.ok === false, 'Đăng nhập tài khoản không tồn tại trả về ok: false');

  // 4. Kiểm tra đăng nhập thành công (QUANTRI)
  console.log('\n4. Kiểm tra đăng nhập thành công (QUANTRI):');
  let usedPin = '6767';
  let kqLoginAdmin = await rpc('dangNhap', ['QUANTRI', '6767']);
  if (!kqLoginAdmin || !kqLoginAdmin.v || !kqLoginAdmin.v.ok) {
    usedPin = '1234';
    kqLoginAdmin = await rpc('dangNhap', ['QUANTRI', '1234']);
  }
  let adminToken;
  if (kqLoginAdmin && kqLoginAdmin.v && kqLoginAdmin.v.ok === true) {
    assert(kqLoginAdmin.v.ten === 'QUANTRI', 'Tên tài khoản khớp QUANTRI');
    assert(kqLoginAdmin.v.cap === 0, 'Cấp tài khoản là 0 (Trưởng phòng QC)');
    assert(Boolean(kqLoginAdmin.v.token), 'Phát token phiên ngẫu nhiên');
    adminToken = kqLoginAdmin.v.token;

    if (kqLoginAdmin.v.phaiDoiPin === true) {
      // 5. Kiểm tra tài khoản phải đổi PIN bị chặn thao tác quản trị
      console.log('\n5. Kiểm tra chặn thao tác khi tài khoản còn phải đổi PIN:');
      const kqChanKv = await rpc('kvGet', [adminToken, 'qcapp-settings']);
      assert(
        kqChanKv && (
          (kqChanKv.__nem && String(kqChanKv.thongDiep || '').includes('KHONG_DU_QUYEN')) ||
          (kqChanKv.v && kqChanKv.v.ok === false && kqChanKv.v.ma === 'KHONG_DU_QUYEN')
        ),
        'Chặn thành công truy cập Cài đặt khi chưa đổi PIN mặc định'
      );

      // 6. Kiểm tra đổi mã PIN (doiPinCuaToi)
      console.log('\n6. Kiểm tra đổi mã PIN của QUANTRI:');
      const kqDoiPinLoi = await rpc('doiPinCuaToi', [adminToken, usedPin, '123']);
      assert(kqDoiPinLoi && kqDoiPinLoi.v && kqDoiPinLoi.v.ok === false, 'Đổi PIN dưới 6 số cho cấp 0 bị từ chối');

      const kqDoiPinOk = await rpc('doiPinCuaToi', [adminToken, usedPin, '654321']);
      assert(kqDoiPinOk && kqDoiPinOk.v && kqDoiPinOk.v.ok === true, 'Đổi PIN 6 số cho cấp 0 thành công');

      const kqLoginMoi = await rpc('dangNhap', ['QUANTRI', '654321']);
      assert(kqLoginMoi && kqLoginMoi.v && kqLoginMoi.v.ok === true, 'Đăng nhập thành công với PIN mới 654321');
      assert(kqLoginMoi.v.phaiDoiPin === false, 'Sau khi đổi PIN, phaiDoiPin = false');
      adminToken = kqLoginMoi.v.token;
    }
  } else {
    const kqLoginDaDoi = await rpc('dangNhap', ['QUANTRI', '654321']);
    assert(kqLoginDaDoi && kqLoginDaDoi.v && kqLoginDaDoi.v.ok === true, 'Đăng nhập thành công với PIN 654321');
    assert(kqLoginDaDoi.v.ten === 'QUANTRI', 'Tên tài khoản khớp QUANTRI');
    assert(kqLoginDaDoi.v.cap === 0, 'Cấp tài khoản là 0 (Trưởng phòng QC)');
    assert(Boolean(kqLoginDaDoi.v.token), 'Phát token phiên ngẫu nhiên');
    assert(kqLoginDaDoi.v.phaiDoiPin === false, 'Sau khi đổi PIN, phaiDoiPin = false');
    adminToken = kqLoginDaDoi.v.token;
  }

  // 7. Kiểm tra đăng nhập tài khoản nhân viên QC01 (cấp 2)
  console.log('\n7. Kiểm tra đăng nhập tài khoản nhân viên (QC01 - PIN: 1234):');
  const kqLoginQc = await rpc('dangNhap', ['QC01', '1234']);
  assert(kqLoginQc && kqLoginQc.v && kqLoginQc.v.ok === true, 'QC01 đăng nhập thành công');
  assert(kqLoginQc.v.cap === 2, 'Cấp tài khoản QC01 là 2 (Nhân viên QC)');
  const qcToken = kqLoginQc.v.token;

  // 8. Kiểm tra làm mới phiên (lamMoiPhien)
  console.log('\n8. Kiểm tra gia hạn và làm mới phiên:');
  const kqLamMoi = await rpc('lamMoiPhien', [qcToken]);
  assert(kqLamMoi && kqLamMoi.v && kqLamMoi.v.ok === true, 'lamMoiPhien trả về ok: true');
  assert(kqLamMoi.v.ten === 'QC01', 'Danh tính phiên khớp QC01');
  assert(kqLamMoi.v.cap === 2, 'Cấp khớp 2');

  // 9. Kiểm tra khoiDong tải dữ liệu với phiên hợp lệ
  console.log('\n9. Kiểm tra khoiDong với phiên hợp lệ:');
  const kqKhoiDong = await rpc('khoiDong', [adminToken, '']);
  assert(kqKhoiDong && kqKhoiDong.v && kqKhoiDong.v.ok === true, 'khoiDong thành công');
  assert(typeof kqKhoiDong.v.entries === 'string', 'entries là chuỗi JSON');

  const entries = JSON.parse(kqKhoiDong.v.entries || '[]');
  assert(Array.isArray(entries) && entries.length >= 1, `entries chứa ${entries.length} phiếu mẫu`);
  if (entries.length > 0) {
    const p1 = entries.find(e => e.id === 'TEST-001') || entries[0];
    assert(Boolean(p1.id), 'Phiếu có ID hợp lệ');
    assert(Array.isArray(p1.rows), 'Trường rows đã được parse thành mảng object');
    if (p1.id === 'TEST-001') {
      assert(p1.congDoanTen === 'Công đoạn Dệt', 'Tên công đoạn khớp');
    }
  }

  assert(typeof kqKhoiDong.v.settings === 'string', 'settings là chuỗi JSON cấu hình');
  const settings = JSON.parse(kqKhoiDong.v.settings || '{}');
  assert(Array.isArray(settings.tieuChuanList), 'Cài đặt chứa danh mục tieuChuanList');
  assert(Array.isArray(settings.congDoanCatalog), 'Cài đặt chứa danh mục congDoanCatalog');

  assert(Array.isArray(kqKhoiDong.v.taiKhoan), 'taiKhoan là mảng danh sách tài khoản');
  assert(kqKhoiDong.v.taiKhoan.some(t => t.ten === 'QUANTRI'), 'Danh sách tài khoản có QUANTRI');
  assert(kqKhoiDong.v.taiKhoan.every(t => !t.pin && !t.pinBam), 'Tuyệt đối KHÔNG lộ mã PIN trong danh sách gửi về client');
  assert(kqKhoiDong.v.may && Array.isArray(kqKhoiDong.v.may.entries) && kqKhoiDong.v.may.settings, 'khoiDong trả về đồng thời dữ liệu hợp nhất của phân hệ May (may.entries, may.plan, may.settings)');

  // 10. Kiểm tra kvGet và kvSet
  console.log('\n10. Kiểm tra kvGet và kvSet:');
  const kqGetSettings = await rpc('kvGet', [adminToken, 'qcapp-settings']);
  assert(kqGetSettings && kqGetSettings.v && Boolean(kqGetSettings.v.value), 'QUANTRI đọc được qcapp-settings');

  const kqSetPersonal = await rpc('kvSet', [qcToken, 'qcapp-my-user', 'QC01_TEST_NOTE']);
  assert(kqSetPersonal && kqSetPersonal.v === true, 'kvSet ghi thành công cài đặt cá nhân');

  const kqGetPersonal = await rpc('kvGet', [qcToken, 'qcapp-my-user']);
  // GAS (HeThong_TienIch.js:270-284): "qcapp-my-user" luôn trả tên tài khoản CỦA PHIÊN, kvSet khoá này không ghi gì.
  assert(kqGetPersonal && kqGetPersonal.v && kqGetPersonal.v.value === 'QC01',
    'kvGet("qcapp-my-user") trả tên tài khoản của phiên (QC01), không phải giá trị trình duyệt gửi lên', kqGetPersonal);

  // 11. Kiểm tra đăng xuất (dangXuat)
  console.log('\n11. Kiểm tra đăng xuất:');
  const kqDangXuat = await rpc('dangXuat', [qcToken]);
  assert(kqDangXuat && kqDangXuat.v && kqDangXuat.v.ok === true, 'Đăng xuất trả về ok: true');

  // Thử gọi lại bằng token vừa đăng xuất
  const kqSauDangXuat = await rpc('khoiDong', [qcToken, '']);
  assert(
    kqSauDangXuat && kqSauDangXuat.v && kqSauDangXuat.v.ok === false,
    'Gọi API sau khi đăng xuất bị chặn thành công'
  );
  assert(
    kqSauDangXuat.v.ma === 'PHIEN_KHONG_HOP_LE',
    'Báo mã PHIEN_KHONG_HOP_LE chuẩn xác'
  );

  console.log('\n======================================================');
  console.log(`KẾT QUẢ KIỂM THỬ: ${passed} ĐẠT, ${failed} TRƯỢT`);
  console.log('======================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

run().catch(err => {
  console.error('Lỗi khi chạy kiểm thử:', err);
  process.exit(1);
});
