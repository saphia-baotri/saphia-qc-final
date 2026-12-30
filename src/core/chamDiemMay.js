export const TIEN_TO_CHAM_DIEM_MAY = 'qc-may-score:';
export const CAPA_MAY = Object.freeze({
  'Đạt / Không đến hạn': 10,
  'Thiếu đối sách': 7,
  'Trễ hạn': 3,
  'Không hợp tác': 0
});

const MOC_SAN_LUONG = [
  [1, 0], [10000, 0], [50000, 1], [150000, 2], [300000, 3],
  [450000, 4], [600000, 5], [750000, 6], [900000, 7],
  [1050000, 8], [1200000, 9]
];
const HANG = ['A', 'B', 'C', 'D'];
const DIEM_TRA_HANG = [25, 20, 10, 0];

export function kyChamDiemMay(khoa) {
  if (typeof khoa !== 'string' || !khoa.startsWith(TIEN_TO_CHAM_DIEM_MAY)) return null;
  const ky = khoa.slice(TIEN_TO_CHAM_DIEM_MAY.length);
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(ky) ? ky : null;
}

function soHopLe(giaTri, nhan, min, max, soNguyen = true) {
  const coGiaTri = typeof giaTri === 'number' || (typeof giaTri === 'string' && giaTri.trim() !== '');
  const so = coGiaTri ? Number(giaTri) : NaN;
  if (!Number.isFinite(so) || so < min || so > max || (soNguyen && !Number.isSafeInteger(so))) {
    throw new Error(nhan + ' thiếu hoặc ngoài phạm vi cho phép.');
  }
  return so;
}

export function tinhDiemMay(duLieu) {
  const sanLuong = soHopLe(duLieu?.sanLuong, 'Sản lượng thực tế', 1, 1499000);
  const soLanTra = soHopLe(duLieu.soLanTra, 'Số lần trả hàng', 0, Number.MAX_SAFE_INTEGER);
  const tyLeLoi = soHopLe(duLieu.tyLeLoi, 'Tỷ lệ sản phẩm lỗi (%)', 0, 100, false);
  const taiDien = soHopLe(duLieu.taiDien, 'Số lần lỗi tái diễn', 0, Number.MAX_SAFE_INTEGER);
  const tuanThu = soHopLe(duLieu.tuanThu, 'Điểm tuân thủ', 0, 10);
  if (tuanThu % 2 !== 0) throw new Error('Điểm tuân thủ phải là số chẵn từ 0 đến 10.');
  const capa = duLieu.capa;
  if (!Object.hasOwn(CAPA_MAY, capa)) throw new Error('Chưa chọn kết quả CAPA hợp lệ.');
  const loaiTru = duLieu.loaiTru;
  if (typeof loaiTru !== 'boolean') throw new Error('Chưa xác nhận điều kiện loại trừ thưởng.');

  const traToiDaA = MOC_SAN_LUONG.findLast(([tu]) => sanLuong >= tu)[1];
  const bacTra = Math.min(3, Math.max(0, soLanTra - traToiDaA));
  const diem = {
    tyLeLoi: tyLeLoi <= 0.5 ? 40 : tyLeLoi <= 1 ? 35 : tyLeLoi <= 2 ? 25 : tyLeLoi <= 3 ? 15 : tyLeLoi <= 5 ? 5 : 0,
    traHang: DIEM_TRA_HANG[bacTra],
    taiDien: 15 - Math.min(3, taiDien) * 5,
    capa: CAPA_MAY[capa],
    tuanThu
  };
  const tongDiem = Object.values(diem).reduce((tong, giaTri) => tong + giaTri, 0);
  const xepLoai = tongDiem >= 90 ? 'A' : tongDiem >= 80 ? 'B' : tongDiem >= 65 ? 'C' : 'D';
  const xetThuong = loaiTru ? 'Loại trừ thưởng' :
    sanLuong >= 10000 && (xepLoai === 'A' || xepLoai === 'B') ? 'Xét thưởng ' + xepLoai : 'Không thưởng';

  return {
    phienBan: 1,
    dauVao: { sanLuong, soLanTra, tyLeLoi, taiDien, capa, tuanThu, loaiTru },
    diem, tongDiem, xepLoai, xetThuong, traToiDaA, hangTra: HANG[bacTra]
  };
}
