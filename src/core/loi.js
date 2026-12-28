/**
 * QUẢN LÝ LỖI VÀ CHUẨN HOÁ PHẢN HỒI (Port từ HeThong_TienIch.js)
 */

export function maLoiCua(e) {
  const s = String(e && e.message ? e.message : e || '');
  const m = s.match(/^([A-Z_]+):/);
  return m ? m[1] : '';
}

export function loiCo(ma, thongDiep) {
  return new Error(ma + ': ' + thongDiep);
}

export function loiRa(e) {
  const tin = String(e && e.message ? e.message : e);
  return { ok: false, ma: maLoiCua(tin), loi: tin, error: tin };
}
