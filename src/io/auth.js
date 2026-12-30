/**
 * QUẢN LÝ PHIÊN VÀ XÁC THỰC TRÊN D1 (Port từ HeThong_XacThuc.js)
 */

import { bamHex, vanTayTaiKhoan, bangNhauKhongLoThoiGian, kiemPin, PIN_MAC_DINH, laBamPinMoi, bamPinCu } from '../core/pin.js';
import {
  MA_PHIEN_THIEU,
  MA_PHIEN_KHONG_HOP_LE,
  MA_PHIEN_HET_HAN,
  MA_PHIEN_BI_THU_HOI,
  doiQuyen,
  quyenTheoKhoaKv,
  tenCap,
  MA_KHONG_DU_QUYEN
} from '../core/quyen.js';
import { loiCo } from '../core/loi.js';

export const PHIEN_HAN_TUYET_DOI_MS = 16 * 60 * 60 * 1000;
export const PHIEN_HAN_TRUOT_MS = 8 * 60 * 60 * 1000;
export const PHIEN_NGUONG_GIA_HAN_MS = 7 * 60 * 60 * 1000;

export const PIN_SAI_TOI_DA = 5;
export const PIN_KHOA_MS = 15 * 60 * 1000;
export const PIN_QUEN_SAU_MS = 15 * 60 * 1000;

export async function epochPhien(db) {
  try {
    const row = await db.prepare("SELECT giaTri FROM KhoKV WHERE khoa = 'phien-epoch'").first();
    return row ? Number(row.giaTri) || 0 : 0;
  } catch (e) {
    return 0;
  }
}

/* Khoá so khớp tên tài khoản — như GAS `ten.trim().toUpperCase()` (Unicode; UPPER()
   của SQLite chỉ biết ASCII nên "Kê hoạch" không khớp "KÊ HOẠCH"). */
export function khoaTenTaiKhoan(ten) {
  return String(ten == null ? '' : ten).trim().toUpperCase();
}

function dongTaiKhoan_(row) {
  return {
    ten: String(row.ten),
    cap: Number(row.cap) || 0,
    pinBam: String(row.pinBam || ''),
    capNhat: row.capNhat,
    boPhan: row.boPhan || 'QC'
  };
}

/** Toàn bộ tài khoản theo thứ tự dòng (như docTaiKhoan_(true) đọc sheet từ trên xuống). */
export async function docTatCaTaiKhoan(db) {
  const rs = await db.prepare("SELECT rowid AS dong, ten, cap, pinBam, capNhat, boPhan FROM TaiKhoan ORDER BY rowid ASC").all();
  return (rs.results || []).filter(r => r && r.ten).map(r => Object.assign(dongTaiKhoan_(r), { dong: r.dong }));
}

/** Tài khoản ĐẦU TIÊN khớp tên, không phân biệt hoa thường (như vòng `break` của dangNhap). */
export async function docTaiKhoanTheoTen(db, ten) {
  const t = khoaTenTaiKhoan(ten);
  if (!t) return null;
  const ds = await docTatCaTaiKhoan(db);
  for (const tk of ds) if (khoaTenTaiKhoan(tk.ten) === t) return tk;
  return null;
}

/* ----- Khoá ghi nhớ cá nhân (port nguyên văn G HeThong_TienIch.js) ----- */
export const PHAM_VI_KHO_CA_NHAN_ = 'qc-nvl-congdoan:v1';
export function khoaCaNhanTheoPhamVi_(ten, phamVi) { return String(ten) + '@' + String(phamVi); }
export function khoaCaNhanNoiBo_(khoa) {
  const k = String(khoa || '');
  let ten = '';
  if (k === 'qcapp-my-user' || k === 'qcapp-my-user@' + PHAM_VI_KHO_CA_NHAN_) ten = 'qcapp-my-user';
  if (k === 'qcapp-ghinho' || k === 'qcapp-ghinho@' + PHAM_VI_KHO_CA_NHAN_) ten = 'qcapp-ghinho';
  return ten ? khoaCaNhanTheoPhamVi_(ten, PHAM_VI_KHO_CA_NHAN_) : '';
}
export const KHOA_GHI_NHO_ = khoaCaNhanTheoPhamVi_('qcapp-ghinho', PHAM_VI_KHO_CA_NHAN_);
export const KHOA_TEN_NHO_ = khoaCaNhanTheoPhamVi_('qcapp-my-user', PHAM_VI_KHO_CA_NHAN_);
export function khoaGhiNhoTaiKhoan_(ten) {
  return KHOA_GHI_NHO_ + '@TK:' + String(ten == null ? '' : ten).trim().toUpperCase();
}
/* Khoá ghi nhớ của bản port D1 trước đây ('qcapp-ghinho@TK:<TÊN>'). cong-cu/nap-d1
   vẫn nạp dạng này, nên chỉ ĐỌC dự phòng và XOÁ kèm — không ghi mới. */
export function khoaGhiNhoTaiKhoanCuD1_(ten) {
  return 'qcapp-ghinho@TK:' + String(ten == null ? '' : ten).trim().toUpperCase();
}

/** Như docGhiNhoTaiKhoan_ (G HeThong_TienIch.js): bản riêng → (bản D1 cũ) → bản chung cũ → null. */
export async function docGhiNhoTaiKhoan(db, ten) {
  const doc = async (k) => {
    const r = await db.prepare("SELECT giaTri FROM KhoKV WHERE khoa = ?").bind(k).first();
    return r && r.giaTri != null ? String(r.giaTri) : null;
  };
  if (String(ten == null ? '' : ten).trim()) {
    const v = await doc(khoaGhiNhoTaiKhoan_(ten));
    if (v !== null) return v;
    const vCu = await doc(khoaGhiNhoTaiKhoanCuD1_(ten));
    if (vCu !== null) return vCu;
  }
  return await doc(KHOA_GHI_NHO_);
}

export async function docDanhSachTaiKhoan(db) {
  const rows = await db.prepare("SELECT ten, cap, boPhan FROM TaiKhoan ORDER BY ten ASC").all();
  return (rows.results || []).map(r => ({
    ten: r.ten,
    cap: Number(r.cap) || 0,
    boPhan: r.boPhan || 'QC'
  }));
}

export async function daDatPinTheoLuatMoi(db, tk, capXet) {
  if (!tk) return false;
  try {
    const k = 'pinLuat:' + String(tk.ten).trim().toUpperCase();
    const row = await db.prepare("SELECT giaTri FROM KhoKV WHERE khoa = ?").bind(k).first();
    if (!row || !row.giaTri) return false;
    const can = capXet === undefined ? Number(tk.cap) || 0 : Number(capXet) || 0;
    const dau = (await bamHex(String(tk.pinBam || ''))) + '|' + can;
    return String(row.giaTri) === dau;
  } catch (e) {
    return false;
  }
}

export async function ghiDauLuatPin(db, ten, pinBam, cap) {
  const k = 'pinLuat:' + String(ten).trim().toUpperCase();
  const dau = (await bamHex(String(pinBam || ''))) + '|' + (Number(cap) || 0);
  await db.prepare("INSERT OR REPLACE INTO KhoKV (khoa, giaTri) VALUES (?, ?)").bind(k, dau).run();
}

export async function laPinMacDinhDaDanhDau(db, tk) {
  try {
    const k = 'pinMacDinh:' + String(tk.ten).trim().toUpperCase();
    const row = await db.prepare("SELECT giaTri FROM KhoKV WHERE khoa = ?").bind(k).first();
    if (!row || !row.giaTri) return false;
    const b = await bamHex(String(tk.pinBam || ''));
    return bangNhauKhongLoThoiGian(row.giaTri, b);
  } catch (e) {
    return false;
  }
}

export async function ghiTrangThaiPinMacDinh(db, ten, pinBam, laMacDinh) {
  const k = 'pinMacDinh:' + String(ten).trim().toUpperCase();
  if (laMacDinh) {
    const b = await bamHex(String(pinBam || ''));
    await db.prepare("INSERT OR REPLACE INTO KhoKV (khoa, giaTri) VALUES (?, ?)").bind(k, b).run();
  } else {
    await db.prepare("DELETE FROM KhoKV WHERE khoa = ?").bind(k).run();
  }
}

export async function phaiDoiPin(db, tk) {
  if (!tk) return false;
  if (!laBamPinMoi(tk.pinBam)) {
    const hashCu = await bamPinCu(tk.ten, PIN_MAC_DINH);
    if (bangNhauKhongLoThoiGian(tk.pinBam, hashCu)) return true;
  }
  if (await laPinMacDinhDaDanhDau(db, tk)) return true;
  if (Number(tk.cap) === 0 && !(await daDatPinTheoLuatMoi(db, tk))) return true;
  return false;
}

/**
 * CHỐNG DÒ PIN — ghi NGUYÊN TỬ trước khi so PIN (một câu INSERT…ON CONFLICT…RETURNING).
 * Luật như GAS dangNhap: đang khoá thì không đổi gì; sai lẻ tẻ cách nhau ≥ PIN_QUEN_SAU_MS
 * thì đếm lại từ 1; chạm PIN_SAI_TOI_DA thì khoá PIN_KHOA_MS và đặt đếm về 0.
 * Trả { soLan, khoaDenLuc, lanCuoi, dangKhoaTruoc, khoaLuotNay }.
 * Đúng PIN thì gọi xoaPinSai (như xoaPinSai_).
 */
export async function tangPinSai(db, khoaTen, bayGio) {
  const dem = "(CASE WHEN PinSai.lanCuoi > 0 AND ?2 - PinSai.lanCuoi < ?3 THEN PinSai.soLan + 1 ELSE 1 END)";
  const dangKhoa = "(PinSai.khoaDenLuc > ?2)";
  const r = await db.prepare(
    `INSERT INTO PinSai (ten, soLan, khoaDenLuc, lanCuoi)
       VALUES (?1, CASE WHEN 1 >= ?4 THEN 0 ELSE 1 END, CASE WHEN 1 >= ?4 THEN ?2 + ?5 ELSE 0 END, ?2)
     ON CONFLICT(ten) DO UPDATE SET
       soLan = CASE WHEN ${dangKhoa} THEN PinSai.soLan WHEN ${dem} >= ?4 THEN 0 ELSE ${dem} END,
       khoaDenLuc = CASE WHEN ${dangKhoa} THEN PinSai.khoaDenLuc WHEN ${dem} >= ?4 THEN ?2 + ?5 ELSE 0 END,
       lanCuoi = CASE WHEN ${dangKhoa} THEN PinSai.lanCuoi ELSE ?2 END
     RETURNING soLan, khoaDenLuc, lanCuoi`
  ).bind(khoaTen, bayGio, PIN_QUEN_SAU_MS, PIN_SAI_TOI_DA, PIN_KHOA_MS).first();
  const kq = {
    soLan: Number(r && r.soLan) || 0,
    khoaDenLuc: Number(r && r.khoaDenLuc) || 0,
    lanCuoi: Number(r && r.lanCuoi) || 0
  };
  kq.dangKhoaTruoc = kq.khoaDenLuc > bayGio && kq.lanCuoi !== bayGio;
  kq.khoaLuotNay = kq.khoaDenLuc > bayGio && kq.lanCuoi === bayGio;
  return kq;
}

export async function xoaPinSai(db, khoaTen) {
  await db.prepare("DELETE FROM PinSai WHERE ten = ?").bind(khoaTen).run();
}

export async function phienCua(db, pt) {
  const token = String(pt == null ? '' : pt).trim();
  if (!token) {
    throw loiCo(MA_PHIEN_THIEU, 'Lượt gọi không kèm phiên đăng nhập. Tải lại trang rồi đăng nhập.');
  }

  const digest = await bamHex(token);
  const row = await db.prepare(
    "SELECT digest, ten, cap, boPhan, taoLuc, hetHanLuc, hanTuyetDoi, tkVanTay, epoch FROM Phien WHERE digest = ?"
  ).bind(digest).first();

  if (!row) {
    throw loiCo(MA_PHIEN_KHONG_HOP_LE, 'Phiên đăng nhập không còn hiệu lực.');
  }

  const bayGio = Date.now();
  if (bayGio > Number(row.hetHanLuc) || bayGio > Number(row.hanTuyetDoi)) {
    await db.prepare("DELETE FROM Phien WHERE digest = ?").bind(digest).run();
    throw loiCo(MA_PHIEN_HET_HAN, 'Phiên đăng nhập đã hết hạn. Đăng nhập lại để tiếp tục.');
  }

  const currentEpoch = await epochPhien(db);
  if (Number(row.epoch || 0) !== currentEpoch) {
    await db.prepare("DELETE FROM Phien WHERE digest = ?").bind(digest).run();
    throw loiCo(MA_PHIEN_BI_THU_HOI, 'Toàn bộ phiên đăng nhập đã bị thu hồi. Đăng nhập lại.');
  }

  const tk = await docTaiKhoanTheoTen(db, row.ten);
  if (!tk) {
    await db.prepare("DELETE FROM Phien WHERE digest = ?").bind(digest).run();
    throw loiCo(MA_PHIEN_BI_THU_HOI, 'Tài khoản không còn tồn tại.');
  }

  const vtHienTai = await vanTayTaiKhoan(tk);
  if (vtHienTai !== String(row.tkVanTay || '')) {
    await db.prepare("DELETE FROM Phien WHERE digest = ?").bind(digest).run();
    throw loiCo(MA_PHIEN_BI_THU_HOI, 'Tài khoản vừa được cập nhật (đổi PIN, đổi cấp hoặc đổi bộ phận). Đăng nhập lại.');
  }

  // Gia hạn trượt
  const hanMoi = Math.min(bayGio + PHIEN_HAN_TRUOT_MS, Number(row.hanTuyetDoi) || 0);
  if (Number(row.hetHanLuc) - bayGio < PHIEN_NGUONG_GIA_HAN_MS && hanMoi > Number(row.hetHanLuc)) {
    await db.prepare("UPDATE Phien SET hetHanLuc = ? WHERE digest = ?").bind(hanMoi, digest).run();
  }

  return {
    ten: tk.ten,
    cap: Number(tk.cap) || 0,
    boPhan: String(tk.boPhan || 'QC'),
    phaiDoiPin: await phaiDoiPin(db, tk),
    hetHanLuc: Number(row.hetHanLuc) || 0,
    digest
  };
}

export async function canhCua(db, pt, viec) {
  const ph = await phienCua(db, pt);
  return doiQuyen(ph, viec);
}

export async function canhCuaKv(db, pt, viec, khoa) {
  const ph = await canhCua(db, pt, viec);
  const can = quyenTheoKhoaKv(khoa, viec);
  if (Number(ph.cap) > Number(can)) {
    throw loiCo(MA_KHONG_DU_QUYEN, 'Chỉ ' + tenCap(can) + ' được sửa "' + String(khoa) + '".');
  }
  return ph;
}

export async function phatPhien(db, tk) {
  const token = globalThis.crypto.randomUUID() + '.' + globalThis.crypto.randomUUID();
  const digest = await bamHex(token);
  const luc = Date.now();
  const hetHanLuc = luc + PHIEN_HAN_TRUOT_MS;
  const hanTuyetDoi = luc + PHIEN_HAN_TUYET_DOI_MS;
  const epoch = await epochPhien(db);
  const tkVanTay = await vanTayTaiKhoan(tk);

  // Dọn các phiên đã hết hạn
  await db.prepare("DELETE FROM Phien WHERE hetHanLuc < ? OR hanTuyetDoi < ?").bind(luc, luc).run();

  await db.prepare(
    `INSERT INTO Phien (digest, ten, cap, boPhan, taoLuc, hetHanLuc, hanTuyetDoi, tkVanTay, epoch)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).bind(
    digest,
    tk.ten,
    Number(tk.cap) || 0,
    String(tk.boPhan || 'QC'),
    luc,
    hetHanLuc,
    hanTuyetDoi,
    tkVanTay,
    epoch
  ).run();

  return {
    token,
    ban: {
      ten: tk.ten,
      capLucPhat: Number(tk.cap) || 0,
      boPhan: String(tk.boPhan || 'QC'),
      taoLuc: luc,
      hetHanLuc,
      hanTuyetDoi,
      tkVanTay,
      epoch
    }
  };
}
