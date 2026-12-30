-- =============================================================================
-- SAPHIA QC — D1 DATABASE SCHEMA (V2 — TINH GỌN & HỢP NHẤT)
-- Hệ thống Quản lý Chất lượng SAPHIA (NVL · Công đoạn · May gia công)
-- =============================================================================

-- 1. BẢNG PHIẾU NVL & CÔNG ĐOẠN
CREATE TABLE IF NOT EXISTS BaoCao (
  id TEXT PRIMARY KEY,
  createdAt INTEGER,
  createdBy TEXT,
  module TEXT,
  tieuChuanId TEXT,
  tieuChuanTen TEXT,
  bieuMauId TEXT,
  bieuMauMa TEXT,
  nccId TEXT,
  nccTen TEXT,
  nvlId TEXT,
  nvlMa TEXT,
  nvlTen TEXT,
  congDoanId TEXT,
  congDoanTen TEXT,
  may TEXT,
  ca TEXT,
  nguoiThucHien TEXT,
  maHangId TEXT,
  maHangMa TEXT,
  maHangTen TEXT,
  ngayKiem TEXT,
  qc TEXT,
  poSo TEXT,
  soLot TEXT,
  slLo REAL,
  mauKiem REAL,
  soLoi REAL,
  soMauLoi REAL,
  choPhep REAL,
  danhGia TEXT,
  ketQuaTuDong TEXT,
  lyDoDanhGia TEXT,
  lyDoDoiKetQua TEXT,
  ghiChu TEXT,
  photoCount INTEGER,
  deletedAt INTEGER,
  deletedBy TEXT,
  thongTinThem_json TEXT,
  tieuChuan_json TEXT,
  rows_json TEXT,
  chiTietLoi_json TEXT,
  binhQuan_json TEXT,
  nhomId TEXT,
  tenHang TEXT,
  trangThai TEXT,
  ketQuaLoThuCong TEXT,
  lyDoKhacTuDong TEXT,
  tenMau TEXT,
  _capNhat INTEGER
);

CREATE INDEX IF NOT EXISTS idx_baocao_ngayKiem ON BaoCao (ngayKiem);
CREATE INDEX IF NOT EXISTS idx_baocao_nhom_soLot ON BaoCao (nhomId, soLot);
CREATE INDEX IF NOT EXISTS idx_baocao_poSo ON BaoCao (poSo);
CREATE INDEX IF NOT EXISTS idx_baocao_trangThai ON BaoCao (trangThai);

-- 2. SỔ SỐ LOT BTP (ghi nguyên tử qua db.batch)
CREATE TABLE IF NOT EXISTS SoLotBTP (
  phieuId TEXT PRIMARY KEY,
  khoa TEXT NOT NULL,
  maNhom TEXT,
  nhomId TEXT,
  ngayLamViec TEXT,
  ca TEXT,
  soThuTu INTEGER NOT NULL,
  soLotTuDong TEXT,
  soLotLuu TEXT,
  nguon TEXT,
  capLuc INTEGER,
  UNIQUE(khoa, soThuTu)
);

CREATE INDEX IF NOT EXISTS idx_solot_khoa ON SoLotBTP (khoa);

-- 3. BẢNG PHIẾU MAY GIA CÔNG
CREATE TABLE IF NOT EXISTS MayBaoCao (
  id TEXT PRIMARY KEY,
  ngayKiemTra TEXT,
  ky TEXT,
  qcKiem TEXT,
  tenGiaCong TEXT,
  poSo TEXT,
  tenHang TEXT,
  slGiaoHang REAL,
  slMauKiem REAL,
  aqlLevel TEXT,
  acceptNT REAL,
  acceptNang REAL,
  acceptNhe REAL,
  loiNghiemTrongText TEXT,
  tongNT REAL,
  loiNangText TEXT,
  tongN REAL,
  loiNheText TEXT,
  tongNhe REAL,
  tongLoi REAL,
  tyLeLoi REAL,
  canhBaoMau TEXT,
  ketQua TEXT,
  xepLoai TEXT,
  isRecheck INTEGER,
  recheckOfId TEXT,
  ghiChu TEXT,
  photoCount INTEGER,
  creatorUserId TEXT,
  createdAt INTEGER,
  aqlOverride TEXT,
  trangThai TEXT,
  lyDoDoiKetQua TEXT,
  _capNhat INTEGER
);

CREATE INDEX IF NOT EXISTS idx_may_ky ON MayBaoCao (ky);
CREATE INDEX IF NOT EXISTS idx_may_poSo ON MayBaoCao (poSo);
CREATE INDEX IF NOT EXISTS idx_may_tenGiaCong ON MayBaoCao (tenGiaCong);
CREATE INDEX IF NOT EXISTS idx_may_ngayKiemTra ON MayBaoCao (ngayKiemTra);

-- 4. BẢNG DÒNG LỖI MAY
CREATE TABLE IF NOT EXISTS MayLoi (
  id TEXT NOT NULL,
  mucDo TEXT,
  tenLoi TEXT,
  soLuong REAL
);

CREATE INDEX IF NOT EXISTS idx_mayloi_id ON MayLoi (id);

-- 5. KẾ HOẠCH ĐĂNG KÝ SẢN LƯỢNG MAY
CREATE TABLE IF NOT EXISTS MayKeHoach (
  id TEXT PRIMARY KEY,
  tenGiaCong TEXT,
  ky TEXT,
  poSo TEXT,
  slDangKy REAL,
  slDieuChinh REAL NOT NULL DEFAULT 0,
  ghiChu TEXT
);

-- 6. DANH MỤC LỖI MAY (121 mã lỗi chuẩn hóa)
CREATE TABLE IF NOT EXISTS MayDanhMucLoi (
  ma TEXT PRIMARY KEY,
  tenLoi TEXT,
  viTri TEXT,
  mucThuongGap TEXT,
  trangThai TEXT
);

-- 7. ĐỀ XUẤT LỖI MAY (sổ ghi nhận mã lỗi KHÁC)
CREATE TABLE IF NOT EXISTS MayDeXuatLoi (
  thoiGian TEXT,
  nguon TEXT,
  phieuId TEXT,
  ngayKiem TEXT,
  qc TEXT,
  xuong TEXT,
  maKhac TEXT,
  moTa TEXT,
  muc TEXT,
  soLuong REAL,
  soLan REAL,
  trangThai TEXT
);

-- 8. CÀI ĐẶT HỆ THỐNG HỢP NHẤT (NVL · Công đoạn · May)
CREATE TABLE IF NOT EXISTS CaiDat (
  khoa TEXT PRIMARY KEY,
  giaTri TEXT
);

-- 9. TÀI KHOẢN & PHÂN QUYỀN
CREATE TABLE IF NOT EXISTS TaiKhoan (
  ten TEXT PRIMARY KEY,
  cap INTEGER NOT NULL DEFAULT 2,
  pinBam TEXT NOT NULL,
  capNhat TEXT,
  boPhan TEXT DEFAULT 'QC'
);

-- 10. PHIÊN ĐĂNG NHẬP
CREATE TABLE IF NOT EXISTS Phien (
  digest TEXT PRIMARY KEY,
  ten TEXT NOT NULL,
  cap INTEGER NOT NULL,
  boPhan TEXT DEFAULT 'QC',
  taoLuc INTEGER NOT NULL,
  hetHanLuc INTEGER NOT NULL,
  hanTuyetDoi INTEGER NOT NULL,
  tkVanTay TEXT,
  epoch INTEGER DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_phien_ten ON Phien (ten);
CREATE INDEX IF NOT EXISTS idx_phien_hetHan ON Phien (hetHanLuc);

-- 11. CHỐNG DÒ PIN
CREATE TABLE IF NOT EXISTS PinSai (
  ten TEXT PRIMARY KEY,
  soLan INTEGER DEFAULT 0,
  khoaDenLuc INTEGER DEFAULT 0,
  lanCuoi INTEGER DEFAULT 0
);

-- 12. KHO KEY-VALUE CẤU HÌNH & GHI NHỚ
CREATE TABLE IF NOT EXISTS KhoKV (
  khoa TEXT PRIMARY KEY,
  giaTri TEXT
);

-- 13. TẬP TIN & ẢNH (ánh xạ R2 Key)
CREATE TABLE IF NOT EXISTS TapTin (
  khoa TEXT PRIMARY KEY,
  r2Key TEXT,
  tenTep TEXT,
  kieu TEXT,
  kichThuoc INTEGER,
  ngayTao TEXT
);

-- 14. TÀI LIỆU TIÊU CHUẨN / AUDIT
CREATE TABLE IF NOT EXISTS TaiLieu (
  id TEXT PRIMARY KEY,
  soTL TEXT,
  ten TEXT,
  loai TEXT,
  fileId TEXT,
  coChu TEXT,
  nguoiDang TEXT,
  ngayDang TEXT,
  ghiChu TEXT,
  xoaLuc TEXT,
  xoaBoi TEXT,
  hoSoId TEXT
);

-- 15. HỒ SƠ CHỨNG NHẬN
CREATE TABLE IF NOT EXISTS HoSo (
  id TEXT PRIMARY KEY,
  maNhom TEXT,
  loai TEXT,
  ten TEXT,
  soHoSo TEXT,
  toChucCap TEXT,
  ngayCapDau TEXT,
  ngayHetHan TEXT,
  chuKy TEXT,
  nguoiPhuTrach TEXT,
  trangThaiTay TEXT,
  ghiChu TEXT,
  nguoiTao TEXT,
  capNhat TEXT,
  xoaLuc TEXT,
  xoaBoi TEXT
);

-- 16. NHẬT KÝ ĐỔI TÊN & MỞ CHỐT
CREATE TABLE IF NOT EXISTS NhatKyDoiTen (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  luc TEXT,
  nguoi TEXT,
  loai TEXT,
  congDoanId TEXT,
  tenCu TEXT,
  tenMoi TEXT,
  phieuId TEXT,
  dong TEXT,
  oPhieuCu TEXT,
  rows_json_cu TEXT
);

CREATE TABLE IF NOT EXISTS NhatKyMoChot (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  thoiGian TEXT,
  nguoiMo TEXT,
  capNguoiMo TEXT,
  phieuId TEXT,
  ngayKiem TEXT,
  congDoan TEXT,
  poSo TEXT,
  soLot TEXT,
  lyDo TEXT,
  trangThaiCu TEXT,
  ketQuaLoCu TEXT,
  lyDoKhacTuDongCu TEXT,
  rows_json_cu TEXT
);
