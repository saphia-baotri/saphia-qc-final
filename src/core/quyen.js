/**
 * MA TRẬN PHÂN QUYỀN (V2 — TINH GỌN & HỢP NHẤT)
 * Cấp: 0 = Trưởng phòng QC, 1 = Tổ trưởng QC, 2 = Nhân viên QC
 */

import { TIEN_TO_CHAM_DIEM_MAY } from './chamDiemMay.js';

export const MA_PHIEN_THIEU = 'PHIEN_THIEU';
export const MA_PHIEN_KHONG_HOP_LE = 'PHIEN_KHONG_HOP_LE';
export const MA_PHIEN_HET_HAN = 'PHIEN_HET_HAN';
export const MA_PHIEN_BI_THU_HOI = 'PHIEN_BI_THU_HOI';
export const MA_KHONG_DU_QUYEN = 'KHONG_DU_QUYEN';
export const MA_KHOA_TAM_THOI = 'KHOA_TAM_THOI';

export const BANG_QUYEN_ = {
  /* --- phiên --- */
  lamMoiPhien: 2, dangXuat: 2,

  /* --- mở app và đọc dữ liệu --- */
  khoiDong: 2, kvGet: 2, kvSet: 2, kvDelete: 2,
  danhSachTaiLieu: 2, docKhucTaiLieu: 2, layHoSo: 2, danhSachTapTinHoSo: 2,
  mayKhoiDong: 2,
  duKienSoLotBtp: 2,

  /* --- ghi phiếu: việc hằng ngày của mọi QC --- */
  luuPhieu: 2, mayLuuPhieu: 2, mayLuuKeHoach: 2, luuHoSo: 2,
  batDauTaiTaiLieu: 2, themKhucTaiLieu: 2, ketThucTaiTaiLieu: 2,
  doiPinCuaToi: 2,
  xoaTaiLieu: 2,

  /* --- việc của tổ trưởng trở lên --- */
  xoaPhieuHan: 1, xoaPhieuHangLoat: 1, gopPoBaoCao: 1,
  mayLuuPhieuHangLoat: 1, mayGopCachViet: 1, mayXoaPhieu: 1,
  moChotPhieu: 1,
  xuatSoLotBtp: 1,

  /* --- việc của trưởng phòng --- */
  luuTaiKhoan: 0, xoaTaiKhoan: 0,
  doiChieuSoLotBtp: 0,
  mayCaiDat: 0, xoaHoSo: 0,
  doiTenMayNguoi: 0
};

export const VIEC_KHI_PHAI_DOI_PIN_ = {
  doiPinCuaToi: true,
  dangXuat: true,
  lamMoiPhien: true
};

export function tenCap(cap) {
  const n = Number(cap);
  return n === 0 ? 'Trưởng phòng QC' : n === 1 ? 'Tổ trưởng QC' : 'Nhân viên QC';
}

export function quyenTheoKhoaKv(khoa, viec) {
  const k = String(khoa || '');
  if (k.startsWith(TIEN_TO_CHAM_DIEM_MAY)) return viec === 'kvGet' ? 2 : 0;
  if (k === 'qcapp-settings' || k === 'qc-may-settings') return 0;
  return 2;
}

export function doiQuyen(ph, viec) {
  const mucToiDa = BANG_QUYEN_[viec];
  if (mucToiDa === undefined) {
    throw new Error(MA_KHONG_DU_QUYEN + ': Việc "' + viec + '" chưa được khai trong ma trận quyền.');
  }
  if (ph.phaiDoiPin && VIEC_KHI_PHAI_DOI_PIN_[viec] !== true) {
    throw new Error(MA_KHONG_DU_QUYEN + ': Tài khoản còn dùng mã PIN mặc định. Đổi mã PIN xong mới dùng được chức năng này.');
  }
  if (Number(ph.cap) > Number(mucToiDa)) {
    throw new Error(MA_KHONG_DU_QUYEN + ': Cấp tài khoản của bạn không được phép làm việc này ('
      + viec + '). Cần cấp ' + tenCap(mucToiDa) + ' trở lên.');
  }
  return ph;
}
