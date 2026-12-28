/**
 * CHUẨN HOÁ KHI LƯU PHIẾU VÀ CÀI ĐẶT (Port từ ChuanHoa_KhiLuu.js)
 */

import { chChu_, chQC, chNcc, chTenHang, chNcr, chNguoi, chMay } from './quyTac.js';
import { CH_CD_CO_DANH_SACH } from './nhanSu.js';
import { CH_MA_LOI, chTraLoi_ } from './maLoi.js';

export function chChuoi_(v, f) {
  return typeof v === 'string' && v ? f(v) : v;
}

/**
 * Chuẩn hoá phiếu NVL & Công đoạn trước khi lưu
 */
export function chChuanPhieuNvl_(e) {
  if (!e) return e;
  e.qc = chChuoi_(e.qc, chQC);
  e.nccTen = chChuoi_(e.nccTen, chNcc);
  e.tenHang = chChuoi_(e.tenHang, chTenHang);
  e.nvlTen = chChuoi_(e.nvlTen, chTenHang);
  e.tenMau = chChuoi_(e.tenMau, chTenHang);
  e.maHangTen = chChuoi_(e.maHangTen, chTenHang);
  e.lyDoDoiKetQua = chChuoi_(e.lyDoDoiKetQua, chNcr);
  e.nguoiThucHien = chChuoi_(e.nguoiThucHien, chNguoi);
  e.may = chChuoi_(e.may, function (s) { return chMay(s, e.congDoanTen); });

  if (Array.isArray(e.rows)) {
    e.rows.forEach(function (m) {
      if (!m) return;
      m.may = chChuoi_(m.may, function (s) { return chMay(s, e.congDoanTen); });
      m.nguoiThucHien = chChuoi_(m.nguoiThucHien, chNguoi);

      // Chặn khi lưu phiếu còn sống; phiếu đang bị xoá (vào Thùng rác) thì cho qua
      if (!e.deletedAt && typeof m.nguoiThucHien === 'string' && /^\d+([.,]\d+)?$/.test(m.nguoiThucHien)) {
        throw new Error('[KIỂM TRA] Dòng mẫu ' + (m.nhan || '') + ': ô Người đứng máy đang ghi số "' + m.nguoiThucHien
          + '". Ghi tên người (chọn trong danh sách), không ghi số.');
      }

      // Công đoạn có danh sách thợ: chốt phiếu thì dòng nào đã có máy phải có người đứng máy
      if (!e.deletedAt && e.trangThai === 'chot' && Array.isArray(CH_CD_CO_DANH_SACH)
          && CH_CD_CO_DANH_SACH.indexOf(chChu_(e.congDoanTen)) >= 0 && m.may && !m.nguoiThucHien) {
        throw new Error('[KIỂM TRA] Dòng mẫu ' + (m.nhan || '') + ' (máy ' + m.may + ') chưa chọn Người đứng máy. '
          + 'Chọn người rồi chốt lại; chưa biết thì bấm Lưu tạm.');
      }
    });
  }
  return e;
}

/**
 * Phiếu Công đoạn phải chọn ca sản xuất (ca làm ra sản phẩm: Ngày hoặc Đêm)
 */
export function chKiemCa_(e) {
  if (!e || e.deletedAt || e.module !== 'congdoan') return;
  if (!String(e.ca || '').trim()) {
    throw new Error('[KIỂM TRA] Chưa chọn Ca sản xuất. Chọn ca làm ra sản phẩm được kiểm (Ngày hoặc Đêm), không phải ca làm việc của QC.');
  }
}

/* ---------------- Mã lỗi May (GAS ChuanHoa_KhiLuu.js:95-151) ----------------
   MayDanhMucLoi: Trưởng phòng / Tổ trưởng sửa — thêm dòng = cấp mã mới, "NGƯNG" = thôi dùng.
   MayDeXuatLoi: máy chủ tự ghi mỗi lần QC dùng mã KHÁC (…99). */

/** Danh mục lỗi đang dùng: đọc MayDanhMucLoi; bảng rỗng (hoặc lỗi đọc) thì dùng bảng gốc CH_MA_LOI. */
export async function chTraLoiHienHanh_(db) {
  let dm = null;
  try {
    const r = await db.prepare(
      "SELECT ma, tenLoi, viTri, mucThuongGap, trangThai FROM MayDanhMucLoi ORDER BY rowid"
    ).all();
    const rows = (r && r.results) || [];
    if (rows.length) {
      dm = rows.map(function (x) {
        return [x.ma == null ? '' : x.ma, x.tenLoi == null ? '' : x.tenLoi, x.viTri == null ? '' : x.viTri,
          x.mucThuongGap == null ? '' : x.mucThuongGap, x.trangThai == null ? '' : x.trangThai];
      });
    }
  } catch (e) { dm = null; }
  return chTraLoi_(dm && dm.length ? dm : CH_MA_LOI);
}

function gioVnNgayPhut_(d = new Date()) {
  const vn = new Date(d.getTime() + 7 * 3600 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return pad(vn.getUTCDate()) + '/' + pad(vn.getUTCMonth() + 1) + '/' + vn.getUTCFullYear()
    + ' ' + pad(vn.getUTCHours()) + ':' + pad(vn.getUTCMinutes());
}

/** Ghi các dòng lỗi KHÁC của một phiếu May vào MayDeXuatLoi (bỏ qua dòng đã ghi trước đó). */
export async function chGhiDeXuatLoi_(db, e) {
  const dong = [];
  ['loiNghiemTrong', 'loiNang', 'loiNhe'].forEach(function (k) {
    const muc = { loiNghiemTrong: 'Nghiêm trọng', loiNang: 'Nặng', loiNhe: 'Nhẹ' }[k];
    (e[k] || []).forEach(function (d) {
      const m = String(d && d.ten || '').match(/^([A-Z]99) KHÁC(?: - (.*))?$/);
      if (m) dong.push([m[1], m[2] || '', muc, Number(d.soLuong) || 0]);
    });
  });
  if (!dong.length) return 0;
  const id = String(e.id);
  const r = await db.prepare("SELECT phieuId, maKhac, moTa FROM MayDeXuatLoi WHERE phieuId = ?").bind(id).all();
  const daCo = {};
  ((r && r.results) || []).forEach(function (x) {
    daCo[String(x.phieuId == null ? '' : x.phieuId) + '|' + String(x.maKhac == null ? '' : x.maKhac)
      + '|' + String(x.moTa == null ? '' : x.moTa)] = 1;
  });
  const moi = dong.filter(function (x) { return !daCo[id + '|' + x[0] + '|' + x[1]]; });
  if (moi.length) {
    const tg = gioVnNgayPhut_();
    await db.batch(moi.map(function (x) {
      return db.prepare(
        "INSERT INTO MayDeXuatLoi (thoiGian, nguon, phieuId, ngayKiem, qc, xuong, maKhac, moTa, muc, soLuong, soLan, trangThai) "
        + "VALUES (?, 'Phiếu mới', ?, ?, ?, ?, ?, ?, ?, ?, '', '')"
      ).bind(tg, id, String(e.ngayKiemTra || ''), String(e.qcKiem || ''), String(e.tenGiaCong || ''),
        x[0], x[1], x[2], x[3]);
    }));
  }
  return moi.length;
}
