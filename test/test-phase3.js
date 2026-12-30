/**
 * BỘ KIỂM THỬ GIAI ĐOẠN 3 — PHÂN HỆ MAY GIA CÔNG HỢP NHẤT (V2)
 * Kiểm tra các cổng:
 * 1. Đăng nhập và xác thực
 * 2. mayCaiDat (lưu danh mục cài đặt May vào bảng CaiDat chung khóa 'qc-may-settings')
 * 3. mayKhoiDong & đồng bộ với khoiDong chung
 * 4. mayLuuKeHoach (lưu kế hoạch đăng ký sản lượng)
 * 5. mayLuuPhieu (lưu phiếu kiểm May kèm dòng lỗi MayLoi, tính AQL, chuẩn hóa)
 * 6. mayLuuPhieuHangLoat (lưu nhiều phiếu trong 1 lượt gọi)
 * 7. mayGopCachViet (gộp cách viết mã PO và xưởng gia công đồng bộ trên phiếu, kế hoạch và cài đặt)
 * 8. mayXoaPhieu (xóa phiếu kiểm May)
 * 9. Đồng bộ tự động danh sách QC (qcList -> qcUsers) và kiểm tra gỡ bỏ RPC cũ (mayDongPO, mayMoPhieu, mayLayAnh...)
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
  console.log('\n--- BẮT ĐẦU KIỂM THỬ GIAI ĐOẠN 3: PHÂN HỆ MAY GIA CÔNG HỢP NHẤT (V2) ---\n');

  // 1. Đăng nhập với QUANTRI
  console.log('1. Đăng nhập thiết lập phiên:');
  let loginRes = await rpc('dangNhap', ['QUANTRI', '654321']);
  if (!loginRes.v || !loginRes.v.ok) {
    loginRes = await rpc('dangNhap', ['QUANTRI', '1234']);
  }
  assert(loginRes.v && loginRes.v.ok, 'Đăng nhập QUANTRI thành công');
  const token = loginRes.v.token;

  // 2. mayCaiDat: Thiết lập cài đặt danh mục xưởng và danh mục lỗi trong bảng CaiDat chung
  console.log('\n2. Cài đặt phân hệ May (mayCaiDat -> CaiDat chung):');
  const caiDatMau = {
    contractors: ['XƯỞNG MAY A', 'XƯỞNG MAY B'],
    qcUsers: ['SANG', 'VY'],
    defectList: [],
    criticalDefects: []
  };
  const resCd = await rpc('mayCaiDat', [token, JSON.stringify(caiDatMau)]);
  assert(resCd.v && resCd.v.ok, 'Lưu cài đặt May thành công');

  // Kiểm tra đọc trực tiếp qua kvGet('qc-may-settings') từ bảng CaiDat chung
  const resKvMay = await rpc('kvGet', [token, 'qc-may-settings']);
  assert(resKvMay.v && Boolean(resKvMay.v.value), 'Cài đặt May được lưu chung trong bảng CaiDat (khoa = qc-may-settings)');

  // 3. mayKhoiDong: Mở phân hệ May
  console.log('\n3. Khởi động phân hệ May (mayKhoiDong):');
  const resKd = await rpc('mayKhoiDong', [token]);
  assert(resKd.v && resKd.v.ok, 'mayKhoiDong trả về thành công', resKd);
  assert(Array.isArray(resKd.v.entries), 'entries là mảng');
  assert(Array.isArray(resKd.v.plan), 'plan là mảng');
  assert(resKd.v.settings && Array.isArray(resKd.v.settings.contractors), 'settings chứa danh mục contractors');
  assert(resKd.v.settings.defectList.length > 50, 'defectList được tự động điền từ danh mục 121 mã lỗi chuẩn');

  // 4. mayLuuKeHoach: Lưu đăng ký sản lượng May
  console.log('\n4. Đăng ký sản lượng kế hoạch May (mayLuuKeHoach):');
  const planList = [
    { id: 'KH-01', tenGiaCong: 'XƯỞNG MAY A', ky: '2026-10', poSo: 'PO-MAY-100', slDangKy: 5000, ghiChu: 'Giao đợt 1' },
    { id: 'KH-02', tenGiaCong: 'XƯỞNG MAY B', ky: '2026-10', poSo: 'PO-MAY-200', slDangKy: 8000, slDieuChinh: -200, ghiChu: 'Giao đợt 2' }
  ];
  const resPlan = await rpc('mayLuuKeHoach', [token, JSON.stringify(planList)]);
  assert(resPlan.v && resPlan.v.ok, 'mayLuuKeHoach thành công');

  const resKdSauPlan = await rpc('mayKhoiDong', [token]);
  assert(resKdSauPlan.v.plan.length === 2, 'Kế hoạch đã được lưu và đọc lại đủ 2 dòng');
  assert(resKdSauPlan.v.plan.find(p => p.id === 'KH-01')?.slDieuChinh === 0, 'Kế hoạch cũ thiếu sản lượng điều chỉnh mặc định bằng 0');
  assert(resKdSauPlan.v.plan.find(p => p.id === 'KH-02')?.slDieuChinh === -200, 'Mở lại kế hoạch giữ phần sản lượng điều chỉnh âm');

  // 5. mayLuuPhieu: Lưu phiếu kiểm May kèm dòng lỗi
  console.log('\n5. Lưu phiếu kiểm May (mayLuuPhieu):');
  const phieuMay1 = {
    id: 'MAY-P01',
    ngayKiemTra: '2026-10-22',
    ky: '2026-10',
    qcKiem: 'sang', // Chuẩn hóa thành SANG
    tenGiaCong: 'xưởng may a', // Chuẩn hóa
    poSo: 'PO-MAY-100',
    tenHang: 'túi siêu thị pp',
    slGiaoHang: 2000,
    slMauKiem: 125,
    aqlLevel: '1.5 / 2.5 / 4',
    aqlAccept: [0, 5, 10],
    loiNghiemTrong: [{ ten: 'Q14 THIẾU QUAI XÁCH', soLuong: 0 }],
    loiNang: [{ ten: 'Q01 CUỐN QUAI', soLuong: 2 }, { ten: 'M01 ĐỨT CHỈ MIỆNG', soLuong: 1 }],
    loiNhe: [{ ten: 'S01 CHỈ THỪA', soLuong: 3 }],
    tongNT: 0,
    tongN: 3,
    tongNhe: 3,
    tongLoi: 6,
    tyLeLoi: 4.8,
    ketQua: 'PASS',
    xepLoai: 'A',
    trangThai: 1,
    ghiChu: 'Hàng may đẹp'
  };

  const resLuuMay = await rpc('mayLuuPhieu', [token, JSON.stringify(phieuMay1)]);
  assert(resLuuMay.v && resLuuMay.v.ok, 'mayLuuPhieu thành công', resLuuMay);
  assert(resLuuMay.v.entry.qcKiem === 'SANG', 'qcKiem được chuẩn hóa thành SANG');

  // Đọc lại qua mayKhoiDong
  const resDoc = await rpc('mayKhoiDong', [token]);
  assert(resDoc.v && Array.isArray(resDoc.v.entries), 'mayKhoiDong trả về mảng phiếu');
  const foundP1 = resDoc.v.entries.find(e => e.id === 'MAY-P01');
  assert(Boolean(foundP1), 'Tìm thấy phiếu MAY-P01 vừa lưu');
  assert(foundP1.loiNang.length === 2, 'loiNang có đúng 2 lỗi');
  assert(foundP1.loiNhe.length === 1 && foundP1.loiNhe[0].soLuong === 3, 'loiNhe có đúng 1 lỗi số lượng 3');

  // 6. mayLuuPhieuHangLoat: Lưu danh sách phiếu
  console.log('\n6. Lưu phiếu hàng loạt (mayLuuPhieuHangLoat):');
  const phieuHangLoat = [
    {
      id: 'MAY-HL-01',
      ngayKiemTra: '2026-10-22',
      ky: '2026-10',
      tenGiaCong: 'XƯỞNG MAY A',
      poSo: 'PO-HL-1',
      trangThai: 1,
      loiNang: [{ ten: 'Q01 CUỐN QUAI', soLuong: 1 }]
    },
    {
      id: 'MAY-HL-02',
      ngayKiemTra: '2026-10-22',
      ky: '2026-10',
      tenGiaCong: 'XƯỞNG MAY B',
      poSo: 'PO-HL-2',
      trangThai: 1,
      loiNhe: [{ ten: 'S01 CHỈ THỪA', soLuong: 2 }]
    }
  ];
  const resHL = await rpc('mayLuuPhieuHangLoat', [token, JSON.stringify(phieuHangLoat)]);
  assert(resHL.v && resHL.v.ok && resHL.v.count === 2, 'mayLuuPhieuHangLoat thành công 2 phiếu');

  // 7. mayGopCachViet: Gộp cách viết mã PO và tên xưởng
  console.log('\n7. Gộp cách viết mã PO và đơn vị gia công (mayGopCachViet):');
  const dauVaoDiem = {
    sanLuong: 300000, soLanTra: 2, tyLeLoi: 2, taiDien: 0,
    capa: 'Đạt / Không đến hạn', tuanThu: 6, loaiTru: false
  };
  const luuDiem = (ky, ten, sua = {}) => rpc('kvSet', [token, 'qc-may-score:' + ky,
    JSON.stringify({ ...dauVaoDiem, ...sua, ten }), true]);
  const docDiem = async ky => {
    const res = await rpc('kvGet', [token, 'qc-may-score:' + ky, true]);
    return JSON.parse(res.v?.value || '[]');
  };
  const tenCu = 'XƯỞNG MAY B';
  const tenMoi = 'CÔNG TY MAY B';
  assert((await luuDiem('2026-10', tenCu.toLowerCase())).v === true, 'Lưu điểm xưởng theo cách viết cũ');
  assert((await luuDiem('2026-11', tenCu)).v === true &&
    (await luuDiem('2026-11', tenMoi, { tuanThu: 8 })).v === true, 'Lưu hai bản điểm trùng xưởng trong cùng kỳ');
  const [diemCu] = await docDiem('2026-10');
  const mapGop = {
    po: { 'PO-HL-1': 'PO-HL-VIP' },
    giaCong: { [tenCu]: tenMoi }
  };
  const resGop = await rpc('mayGopCachViet', [token, JSON.stringify(mapGop)]);
  assert(resGop.v && resGop.v.ok, 'mayGopCachViet thành công', resGop.v);
  assert(resGop.v.oPO >= 1, 'Đổi ít nhất 1 ô PO');
  assert(resGop.v.oGiaCong >= 1, 'Đổi ít nhất 1 ô Gia công');
  assert(resGop.v.danhMuc >= 1, 'Cập nhật danh mục cài đặt');
  const planSauGop = (await rpc('mayKhoiDong', [token])).v.plan.find(p => p.id === 'KH-02');
  assert(planSauGop?.tenGiaCong === tenMoi && planSauGop.slDangKy + planSauGop.slDieuChinh === 7800,
    'Kế hoạch theo tên xưởng mới và giữ đúng tổng sản lượng sau điều chỉnh');
  const diemThang10 = await docDiem('2026-10');
  assert(diemThang10.length === 1 && diemThang10[0].ten === tenMoi && diemThang10[0].tongDiem === 81 &&
    diemThang10[0].capNhatLuc === diemCu?.capNhatLuc && diemThang10[0].capNhatBoi === diemCu?.capNhatBoi,
    'Điểm kỳ cũ chuyển sang tên mới, giữ nguyên điểm và thông tin lần chấm');
  const diemThang11 = await docDiem('2026-11');
  assert(diemThang11.length === 1 && diemThang11[0].ten === tenMoi && diemThang11[0].tongDiem === 83,
    'Hai bản điểm cùng kỳ gộp thành một bản theo lần cập nhật mới nhất');

  // 8. mayXoaPhieu: Xóa phiếu
  console.log('\n8. Xóa phiếu May (mayXoaPhieu):');
  const resXoaOk = await rpc('mayXoaPhieu', [token, 'MAY-HL-01']);
  assert(resXoaOk.v && resXoaOk.v.ok && resXoaOk.v.id === 'MAY-HL-01', 'Xóa phiếu May thành công');

  // 9. Kiểm tra các RPC cũ của May (đóng/mở PO, tải ảnh May) đã được gỡ bỏ
  console.log('\n9. Kiểm tra gỡ bỏ Đóng/Mở PO May & Tải ảnh May:');
  for (const oldMayFn of ['mayDongPO', 'mayMoPhieu', 'mayDocPoLog', 'mayLuuAnh', 'mayLayAnh', 'mayXoaAnh']) {
    const resOld = await rpc(oldMayFn, [token]);
    assert(
      resOld && (resOld.ma === 'RPC_KHONG_TON_TAI' || (resOld.v && resOld.v.ma === 'RPC_KHONG_TON_TAI')),
      `RPC cũ "${oldMayFn}" đã được gỡ bỏ khỏi /api/rpc`
    );
  }

  console.log('\n==================================================');
  console.log(`KẾT QUẢ KIỂM THỬ GIAI ĐOẠN 3: ${passed} ĐẠT, ${failed} TRƯỢT`);
  console.log('==================================================\n');

  if (failed > 0) process.exit(1);
}

run().catch(err => {
  console.error('LỖI KHÔNG MONG MUỐN:', err);
  process.exit(1);
});
