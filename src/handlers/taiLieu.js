/**
 * HANDLER TÀI LIỆU TIÊU CHUẨN (Port từ TaiLieu.js)
 */

import { canhCua } from '../io/auth.js';
import { loiRa } from '../core/loi.js';
import {
  khoaTaiLieu, khoaKhucTaiLieu, base64ToBytes, coR2, r2Put, r2Get, r2Delete, ghiBytes, docKhucBase64
} from '../io/media.js';

/* Đoán MIME theo đuôi file — port nguyên văn doanMime_ (TaiLieu.js). */
function doanMime(ten) {
  const duoi = String(ten || '').toLowerCase().split('.').pop();
  if (duoi === 'jpg' || duoi === 'jpeg') return 'image/jpeg';
  if (duoi === 'png') return 'image/png';
  if (duoi === 'webp') return 'image/webp';
  if (duoi === 'gif') return 'image/gif';
  return 'application/pdf';
}

/* Ghép các khúc base64. Giao diện cắt một chuỗi base64 liền nên nối thẳng là đúng;
   nếu mọi khúc đều đủ bội 4 ký tự thì giải từng khúc (chịu được khúc có '=' riêng). */
function giaiCacKhuc(dsKhuc) {
  if (dsKhuc.every(k => k.length % 4 === 0)) {
    const phan = dsKhuc.map(base64ToBytes);
    const tong = phan.reduce((n, u) => n + u.length, 0);
    const ra = new Uint8Array(tong);
    let o = 0;
    for (const u of phan) { ra.set(u, o); o += u.length; }
    return ra;
  }
  return base64ToBytes(dsKhuc.join(''));
}

export const COT_TAILIEU = ['id', 'soTL', 'ten', 'loai', 'fileId', 'coChu', 'nguoiDang', 'ngayDang', 'ghiChu', 'xoaLuc', 'xoaBoi', 'hoSoId'];

function pad4(n) {
  let s = String(n);
  while (s.length < 4) s = '0' + s;
  return s;
}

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
 * 1. danhSachTaiLieu
 */
export async function danhSachTaiLieu(db, pt) {
  try {
    await canhCua(db, pt, 'danhSachTaiLieu');
    const rows = await db.prepare(`
      SELECT id, soTL, ten, loai, coChu, nguoiDang, ngayDang, ghiChu
      FROM TaiLieu
      WHERE (xoaLuc IS NULL OR xoaLuc = '')
        AND (hoSoId IS NULL OR hoSoId = '')
      ORDER BY ngayDang DESC
    `).all();

    const ds = (rows.results || []).map(t => ({
      id: t.id,
      soTL: t.soTL || '',
      ten: t.ten || '',
      loai: t.loai || '',
      coChu: Number(t.coChu) || 0,
      nguoiDang: t.nguoiDang || '',
      ngayDang: t.ngayDang || '',
      ghiChu: t.ghiChu || ''
    }));

    return { ok: true, ds };
  } catch (e) {
    return loiRa(e);
  }
}

/**
 * 2. batDauTaiTaiLieu
 */
export async function batDauTaiTaiLieu(db, pt) {
  try {
    await canhCua(db, pt, 'batDauTaiTaiLieu');
    return { ok: true, maTai: 'tl' + Date.now() + Math.floor(Math.random() * 1000) };
  } catch (e) {
    return loiRa(e);
  }
}

/**
 * 3. themKhucTaiLieu
 */
export async function themKhucTaiLieu(db, pt, maTai, thuTu, khuc, env) {
  try {
    await canhCua(db, pt, 'themKhucTaiLieu');
    // Khúc tạm cất trên R2 (không chiếm chỗ D1), dọn ở ketThucTaiTaiLieu
    const khoa = khoaKhucTaiLieu(maTai, thuTu);
    await r2Put(env, khoa, String(khuc || ''), 'text/plain; charset=utf-8', { dang: 'khuc-tam' });
    return { ok: true };
  } catch (e) {
    return loiRa(e);
  }
}

/**
 * 4. ketThucTaiTaiLieu
 */
export async function ketThucTaiTaiLieu(db, pt, maTai, soKhuc, thongTin, env) {
  let ph;
  try {
    ph = await canhCua(db, pt, 'ketThucTaiTaiLieu');
  } catch (e) {
    return loiRa(e);
  }

  const n = Number(soKhuc) || 0;
  const tamKeys = [];
  for (let i = 0; i < n; i++) tamKeys.push(khoaKhucTaiLieu(maTai, i));

  try {
    const dsKhuc = [];
    for (let i = 0; i < n; i++) {
      const k = tamKeys[i];
      let khuc = null;
      const obj = await r2Get(env, k);
      if (obj) khuc = await obj.text();
      else {
        // Dự phòng: khúc gửi lên trước khi chuyển sang R2 còn nằm trong KhoKV
        const row = await db.prepare("SELECT giaTri FROM KhoKV WHERE khoa = ?").bind(k).first();
        if (row && row.giaTri != null) khuc = String(row.giaTri);
      }
      if (khuc == null) {
        throw new Error('Thiếu khúc số ' + (i + 1) + '/' + n + ' — tải lại từ đầu');
      }
      dsKhuc.push(khuc);
    }
    const b64Dai = dsKhuc.reduce((d, k) => d + k.length, 0);

    const tt = thongTin || {};
    const ten = String(tt.ten || 'tai-lieu.pdf');
    const fileId = 'tlfile-' + String(maTai);

    // Bytes thật lên R2 (khoá = fileId), chỉ mục vào TapTin
    const bytes = giaiCacKhuc(dsKhuc);
    await ghiBytes(env, db, khoaTaiLieu(fileId), bytes, doanMime(ten), { tenTep: ten, khoaCu: [fileId] });

    const id = 'tl' + Date.now() + Math.floor(Math.random() * 1000);
    const gio = gioVn();

    await db.prepare(`
      INSERT INTO TaiLieu (id, soTL, ten, loai, fileId, coChu, nguoiDang, ngayDang, ghiChu, xoaLuc, xoaBoi, hoSoId)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      id,
      String(tt.soTL || ''),
      ten,
      String(tt.loai || ''),
      fileId,
      String(b64Dai),
      // Người đăng = người ĐANG đăng nhập (xoaTaiLieu kiểm quyền xoá theo cột này), không nhận từ gói gửi lên.
      String(ph.ten || ''),
      gio,
      String(tt.ghiChu || ''),
      '',
      '',
      String(tt.hoSoId || '')
    ).run();

    const dsRes = await danhSachTaiLieu(db, pt);
    return { ok: true, danhSach: dsRes.ds };
  } catch (e) {
    return loiRa(e);
  } finally {
    /* Dọn khúc tạm dù thành công hay hỏng — như bản GAS */
    try { if (coR2(env) && tamKeys.length) await r2Delete(env, tamKeys); } catch (e2) {}
    try {
      if (tamKeys.length) {
        await db.prepare(`DELETE FROM KhoKV WHERE khoa IN (${tamKeys.map(() => '?').join(', ')})`).bind(...tamKeys).run();
      }
    } catch (e3) {}
  }
}

/**
 * 5. docKhucTaiLieu
 */
export async function docKhucTaiLieu(db, pt, id, viTri, dai, env) {
  try {
    await canhCua(db, pt, 'docKhucTaiLieu');
    const row = await db.prepare("SELECT * FROM TaiLieu WHERE id = ?").bind(String(id)).first();
    if (!row) return loiRa('Không tìm thấy tài liệu');

    const v = Number(viTri) || 0;
    const d = Number(dai) || 900000;
    // R2 (đọc theo khoảng byte khi viTri chia hết cho 4); dự phòng base64 cũ trong KhoKV
    const kq = await docKhucBase64(env, db, khoaTaiLieu(row.fileId), v, d, { khoaCu: [String(row.fileId)] });
    if (!kq) {
      return loiRa('Nội dung tài liệu không tồn tại hoặc đã bị xoá');
    }

    return {
      ok: true,
      khuc: kq.khuc,
      tong: kq.tong,
      ten: row.ten || ''
    };
  } catch (e) {
    return loiRa(e);
  }
}

/**
 * 6. xoaTaiLieu
 */
export async function xoaTaiLieu(db, pt, id) {
  let ph;
  try {
    ph = await canhCua(db, pt, 'xoaTaiLieu');
  } catch (err) {
    return loiRa(err);
  }

  try {
    const row = await db.prepare("SELECT * FROM TaiLieu WHERE id = ?").bind(String(id)).first();
    if (!row) return loiRa('Không tìm thấy tài liệu');

    if (Number(ph.cap) !== 0 && String(row.nguoiDang || '').trim().toUpperCase() !== ph.ten.trim().toUpperCase()) {
      return loiRa('Chỉ xoá được tài liệu do chính mình đăng');
    }

    const gio = gioVn();
    await db.prepare("UPDATE TaiLieu SET xoaLuc = ?, xoaBoi = ? WHERE id = ?").bind(gio, ph.ten, String(id)).run();

    const dsRes = await danhSachTaiLieu(db, pt);
    return { ok: true, danhSach: dsRes.ds };
  } catch (e) {
    return loiRa(e);
  }
}
