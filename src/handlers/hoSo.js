/**
 * HANDLER HỒ SƠ & CHỨNG NHẬN (Port từ HoSoChungNhan.js)
 */

import { canhCua } from '../io/auth.js';
import { loiRa } from '../core/loi.js';

export const COT_HOSO = [
  'id', 'maNhom', 'loai', 'ten', 'soHoSo', 'toChucCap',
  'ngayCapDau', 'ngayHetHan', 'chuKy', 'nguoiPhuTrach',
  'trangThaiTay', 'ghiChu', 'nguoiTao', 'capNhat', 'xoaLuc', 'xoaBoi'
];

function gioVn(d = new Date()) {
  const vn = new Date(d.getTime() + 7 * 3600 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  const yyyy = vn.getUTCFullYear();
  const mm = pad(vn.getUTCMonth() + 1);
  const dd = pad(vn.getUTCDate());
  const hh = pad(vn.getUTCHours());
  const mi = pad(vn.getUTCMinutes());
  const ss = pad(vn.getUTCSeconds());
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}`;
}

/**
 * 1. layHoSo
 */
export async function layHoSo(db, pt) {
  try {
    await canhCua(db, pt, 'layHoSo');
    const rows = await db.prepare(`
      SELECT * FROM HoSo
      WHERE (xoaLuc IS NULL OR xoaLuc = '')
      ORDER BY capNhat DESC
    `).all();

    const ds = (rows.results || []).map(r => {
      const o = {};
      for (const c of COT_HOSO) o[c] = r[c] == null ? '' : String(r[c]);
      return o;
    });

    return { ok: true, ds };
  } catch (e) {
    return loiRa(e);
  }
}

/**
 * 2. luuHoSo
 */
export async function luuHoSo(db, pt, chuoiJSON) {
  let ph;
  try {
    ph = await canhCua(db, pt, 'luuHoSo');
  } catch (err) {
    return loiRa(err);
  }

  try {
    const e = typeof chuoiJSON === 'string' ? JSON.parse(chuoiJSON) : chuoiJSON;
    if (!e || !e.id) throw new Error('Mục hồ sơ thiếu id');
    if (!String(e.ten || '').trim()) throw new Error('Thiếu tên chứng nhận/hồ sơ');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(e.ngayHetHan || ''))) {
      throw new Error('Thiếu hoặc sai định dạng ngày hết hạn');
    }

    const gio = gioVn();
    const item = { ...e };
    item.maNhom = item.maNhom || item.id;
    item.nguoiTao = item.nguoiTao || ph.ten;
    item.capNhat = gio;
    item.xoaLuc = '';
    item.xoaBoi = '';

    const params = COT_HOSO.map(c => item[c] == null ? '' : item[c]);
    const sets = COT_HOSO.filter(c => c !== 'id').map(c => `${c} = excluded.${c}`).join(', ');

    await db.prepare(`
      INSERT INTO HoSo (${COT_HOSO.join(', ')})
      VALUES (${COT_HOSO.map(() => '?').join(', ')})
      ON CONFLICT(id) DO UPDATE SET ${sets}
    `).bind(...params).run();

    const layRes = await layHoSo(db, pt);
    return { ok: true, ds: layRes.ds };
  } catch (err) {
    return loiRa(err);
  }
}

/**
 * 3. xoaHoSo (Yêu cầu cấp 0)
 */
export async function xoaHoSo(db, pt, id) {
  let ph;
  try {
    ph = await canhCua(db, pt, 'xoaHoSo');
  } catch (err) {
    return loiRa(err);
  }

  try {
    const row = await db.prepare("SELECT * FROM HoSo WHERE id = ? AND (xoaLuc IS NULL OR xoaLuc = '')").bind(String(id)).first();
    if (!row) return loiRa('Không tìm thấy mục hồ sơ');

    const gio = gioVn();
    await db.prepare("UPDATE HoSo SET xoaLuc = ?, xoaBoi = ? WHERE id = ?").bind(gio, ph.ten, String(id)).run();

    const layRes = await layHoSo(db, pt);
    return { ok: true, ds: layRes.ds };
  } catch (err) {
    return loiRa(err);
  }
}

/**
 * 4. danhSachTapTinHoSo
 */
export async function danhSachTapTinHoSo(db, pt, hoSoId) {
  try {
    await canhCua(db, pt, 'danhSachTapTinHoSo');
    const rows = await db.prepare(`
      SELECT id, ten, loai, coChu, nguoiDang, ngayDang
      FROM TaiLieu
      WHERE (xoaLuc IS NULL OR xoaLuc = '')
        AND hoSoId = ?
      ORDER BY ngayDang DESC
    `).bind(String(hoSoId || '')).all();

    const ds = (rows.results || []).map(t => ({
      id: t.id,
      ten: t.ten || '',
      loai: t.loai || '',
      coChu: Number(t.coChu) || 0,
      nguoiDang: t.nguoiDang || '',
      ngayDang: t.ngayDang || ''
    }));

    return { ok: true, ds };
  } catch (e) {
    return loiRa(e);
  }
}
