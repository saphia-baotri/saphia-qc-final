/**
 * LỚP LƯU ẢNH / TỆP TRÊN R2 (thay DriveApp + file .txt chứa data URL của bản GAS)
 *
 * Nguyên tắc:
 *  - Bytes nằm trên R2 (binding `MEDIA`). D1 chỉ giữ CHỈ MỤC trong bảng `TapTin`
 *    (khoa, r2Key, tenTep, kieu, kichThuoc, ngayTao).
 *  - Khoá R2 = khoá logic cũ, giữ nguyên:
 *      · NVL/CĐ: 'qcapp-photo-…', 'qcapp-chuky-<TÊN IN HOA>', 'qcapp-logo'
 *      · May:    'may-photo-' + key           (xem khoaAnhMay)
 *      · Final:  'fi-anh-' + fileId           (xem khoaAnhFinal; fileId cũ là mã file Drive)
 *      · Tài liệu / tệp Hồ sơ: fileId của dòng TaiLieu (xem khoaTaiLieu)
 *  - RPC vẫn trả data URL / base64 đúng như bản GAS. Ghi một data URL thì đọc lại
 *    phải ra ĐÚNG chuỗi đó: trước khi lưu dạng bytes có kiểm khứ hồi; chuỗi không
 *    khứ hồi được (base64 lạ, không phải data URL) thì lưu nguyên văn dạng text.
 *  - Đường đọc dự phòng: R2 chưa có mà D1 (KhoKV) còn bản data URL/base64 cũ thì
 *    vẫn trả được — để chuyển dần, không phải chép hết ảnh trước khi chạy.
 *
 * customMetadata trên mỗi object R2:
 *   dang:   'dataurl' | 'bytes' | 'text'
 *   tienTo: phần trước dấu phẩy của data URL gốc (chỉ khi dang = 'dataurl')
 */

const KHUC_MA_HOA = 0x8000;

/* ---------------------------- khoá theo phân hệ ---------------------------- */

export function laTapTinNvl(khoa) {
  const k = String(khoa || '');
  return k.indexOf('qcapp-photo-') === 0 || k === 'qcapp-logo';
}

export function khoaTaiLieu(fileId) {
  return String(fileId == null ? '' : fileId);
}

export function khoaKhucTaiLieu(maTai, thuTu) {
  let s = String(thuTu);
  while (s.length < 4) s = '0' + s;
  return 'tam-tl-' + String(maTai) + '-' + s;
}

/* ------------------------------ base64 ⇄ bytes ------------------------------ */

export function bytesToBase64(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = '';
  for (let i = 0; i < u8.length; i += KHUC_MA_HOA) {
    bin += String.fromCharCode.apply(null, u8.subarray(i, i + KHUC_MA_HOA));
  }
  return btoa(bin);
}

/** Ném lỗi khi chuỗi không phải base64 hợp lệ. */
export function base64ToBytes(b64) {
  const bin = atob(String(b64 || ''));
  const u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return u8;
}

/**
 * Tách data URL thành { tienTo, contentType, bytes }. Trả null nếu không phải
 * data URL base64 hoặc không khứ hồi đúng từng ký tự.
 */
export function tachDataUrl(chuoi) {
  const s = String(chuoi == null ? '' : chuoi);
  if (s.indexOf('data:') !== 0) return null;
  const phay = s.indexOf(',');
  if (phay < 0) return null;
  const tienTo = s.slice(0, phay);
  if (!/;base64$/i.test(tienTo)) return null;
  const b64 = s.slice(phay + 1);
  let bytes;
  try { bytes = base64ToBytes(b64); } catch (e) { return null; }
  if (bytesToBase64(bytes) !== b64) return null;
  const contentType = tienTo.slice(5).split(';')[0] || 'application/octet-stream';
  return { tienTo, contentType, bytes };
}

export function ghepDataUrl(contentType, bytes) {
  return 'data:' + (contentType || 'application/octet-stream') + ';base64,' + bytesToBase64(bytes);
}

/* ------------------------------ R2 cấp thấp ------------------------------ */

export function coR2(env) {
  return Boolean(env && env.MEDIA && typeof env.MEDIA.get === 'function');
}

function boR2(env) {
  if (!coR2(env)) throw new Error('Chưa cấu hình kho ảnh R2 (binding MEDIA) — không ghi được ảnh/tệp');
  return env.MEDIA;
}

export async function r2Put(env, r2Key, body, contentType, customMetadata) {
  return boR2(env).put(String(r2Key), body, {
    httpMetadata: { contentType: contentType || 'application/octet-stream' },
    customMetadata: customMetadata || {}
  });
}

export async function r2Get(env, r2Key, tuyChon) {
  if (!coR2(env) || !r2Key) return null;
  return env.MEDIA.get(String(r2Key), tuyChon);
}

export async function r2Head(env, r2Key) {
  if (!coR2(env) || !r2Key) return null;
  return env.MEDIA.head(String(r2Key));
}

export async function r2Delete(env, r2Keys) {
  if (!coR2(env)) return;
  const ds = (Array.isArray(r2Keys) ? r2Keys : [r2Keys]).filter(Boolean).map(String);
  if (ds.length) await env.MEDIA.delete(ds);
}

/* ------------------------------ chỉ mục TapTin ------------------------------ */

function gioVn(d = new Date()) {
  const vn = new Date(d.getTime() + 7 * 3600 * 1000);
  const p = (n) => String(n).padStart(2, '0');
  return `${vn.getUTCFullYear()}-${p(vn.getUTCMonth() + 1)}-${p(vn.getUTCDate())} ${p(vn.getUTCHours())}:${p(vn.getUTCMinutes())}:${p(vn.getUTCSeconds())}`;
}

export async function docChiMuc(db, khoa) {
  return db.prepare("SELECT khoa, r2Key, tenTep, kieu, kichThuoc, ngayTao FROM TapTin WHERE khoa = ?")
    .bind(String(khoa)).first();
}

export async function ghiChiMuc(db, hang) {
  await db.prepare(`
    INSERT INTO TapTin (khoa, r2Key, tenTep, kieu, kichThuoc, ngayTao) VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(khoa) DO UPDATE SET r2Key = excluded.r2Key, tenTep = excluded.tenTep,
      kieu = excluded.kieu, kichThuoc = excluded.kichThuoc, ngayTao = excluded.ngayTao
  `).bind(
    String(hang.khoa), String(hang.r2Key || hang.khoa), String(hang.tenTep || ''),
    String(hang.kieu || ''), Number(hang.kichThuoc) || 0, String(hang.ngayTao || gioVn())
  ).run();
}

export async function xoaChiMuc(db, khoa) {
  await db.prepare("DELETE FROM TapTin WHERE khoa = ?").bind(String(khoa)).run();
}

async function xoaKhoKvCu(db, khoaCu) {
  const ds = (khoaCu || []).filter(Boolean).map(String);
  if (!ds.length) return;
  await db.prepare(`DELETE FROM KhoKV WHERE khoa IN (${ds.map(() => '?').join(', ')})`).bind(...ds).run();
}

async function docKhoKvCu(db, khoaCu) {
  for (const k of (khoaCu || []).filter(Boolean)) {
    const row = await db.prepare("SELECT giaTri FROM KhoKV WHERE khoa = ?").bind(String(k)).first();
    if (row && row.giaTri != null && row.giaTri !== '') return String(row.giaTri);
  }
  return null;
}

/** Các khoá R2 có thể chứa object của `khoa`: r2Key trong chỉ mục (nếu khác) rồi tới chính khoa. */
function ungVienR2(chiMuc, khoa) {
  const ra = [];
  if (chiMuc && chiMuc.r2Key) ra.push(String(chiMuc.r2Key));
  if (ra.indexOf(String(khoa)) < 0) ra.push(String(khoa));
  return ra;
}

async function timObject(env, db, khoa) {
  if (!coR2(env)) return { obj: null, chiMuc: await docChiMuc(db, khoa) };
  const chiMuc = await docChiMuc(db, khoa);
  for (const k of ungVienR2(chiMuc, khoa)) {
    const obj = await env.MEDIA.get(k);
    if (obj) return { obj, chiMuc, r2Key: k };
  }
  return { obj: null, chiMuc };
}

/* ------------------------------ ghi / đọc / xoá ------------------------------ */

/**
 * Ghi một CHUỖI (thường là data URL) sao cho đọc lại ra đúng chuỗi đó.
 * tuyChon: { tenTep, khoaCu: [khoá KhoKV cũ cần dọn sau khi ghi R2] }
 */
export async function ghiChuoi(env, db, khoa, chuoi, tuyChon = {}) {
  const s = String(chuoi == null ? '' : chuoi);
  const du = tachDataUrl(s);
  let body, contentType, meta, kichThuoc;
  if (du) {
    body = du.bytes; contentType = du.contentType; kichThuoc = du.bytes.length;
    meta = { dang: 'dataurl', tienTo: du.tienTo };
  } else {
    body = new TextEncoder().encode(s); contentType = 'text/plain; charset=utf-8'; kichThuoc = body.length;
    meta = { dang: 'text' };
  }
  await r2Put(env, khoa, body, contentType, meta);
  await ghiChiMuc(db, { khoa, r2Key: khoa, tenTep: tuyChon.tenTep || '', kieu: contentType, kichThuoc });
  await xoaKhoKvCu(db, tuyChon.khoaCu);
  return { khoa, r2Key: khoa, kichThuoc, dang: meta.dang, contentType };
}

/** Ghi BYTES thô (tài liệu PDF, ảnh May, ảnh nhập từ Drive). */
export async function ghiBytes(env, db, khoa, bytes, contentType, tuyChon = {}) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const ct = contentType || 'application/octet-stream';
  await r2Put(env, khoa, u8, ct, { dang: 'bytes' });
  if (tuyChon.chiMuc !== false) {
    await ghiChiMuc(db, { khoa, r2Key: khoa, tenTep: tuyChon.tenTep || '', kieu: ct, kichThuoc: u8.length });
  }
  await xoaKhoKvCu(db, tuyChon.khoaCu);
  return { khoa, r2Key: khoa, kichThuoc: u8.length, dang: 'bytes', contentType: ct };
}

async function objectThanhChuoi(obj, tuyChon) {
  const meta = obj.customMetadata || {};
  const ct = (obj.httpMetadata && obj.httpMetadata.contentType) || 'application/octet-stream';
  const buf = new Uint8Array(await obj.arrayBuffer());
  if (meta.dang === 'text') return new TextDecoder().decode(buf);
  if (tuyChon && tuyChon.tienToBytes) return tuyChon.tienToBytes + ',' + bytesToBase64(buf);
  if (meta.dang === 'dataurl' && meta.tienTo) return meta.tienTo + ',' + bytesToBase64(buf);
  return ghepDataUrl(ct.split(';')[0], buf);
}

/**
 * Đọc lại chuỗi đã ghi (data URL). Trả null khi không có ở đâu cả.
 * tuyChon: { khoaCu: [khoá KhoKV dự phòng], tienToBytes: ép tiền tố data URL cho bytes/dataurl }
 */
export async function docChuoi(env, db, khoa, tuyChon = {}) {
  const r = await timObject(env, db, khoa);
  if (r.obj) return objectThanhChuoi(r.obj, tuyChon);
  return docKhoKvCu(db, tuyChon.khoaCu);
}

/**
 * Đọc bản chụp đầy đủ để hoàn tác (fail-closed: lỗi R2 thì ném ra).
 * { co, value, chiMuc, nguon: 'r2' | 'kv' | '' }
 */
export async function chupNhanh(env, db, khoa, tuyChon = {}) {
  const r = await timObject(env, db, khoa);
  if (r.obj) return { co: true, value: await objectThanhChuoi(r.obj, tuyChon), chiMuc: r.chiMuc || null, nguon: 'r2' };
  const kv = await docKhoKvCu(db, tuyChon.khoaCu);
  if (kv != null) return { co: true, value: kv, chiMuc: r.chiMuc || null, nguon: 'kv' };
  /* R2 lỗi thì get() ném ra (không trả null), nên null ở đây đúng là CHƯA CÓ nội dung.
     Chỉ mục (nếu có — vd dòng nhập từ sheet TapTin còn trỏ mã file Drive) vẫn được
     trả kèm để nhánh hoàn tác dựng lại đúng dòng cũ thay vì xoá. */
  return { co: false, value: '', chiMuc: r.chiMuc || null, nguon: '' };
}

/**
 * Đọc BYTES. Dự phòng KhoKV: giá trị cũ là base64 trần (tài liệu) hoặc data URL.
 * Trả { bytes, contentType, kichThuoc } hoặc null.
 */
export async function docBytes(env, db, khoa, tuyChon = {}) {
  const r = await timObject(env, db, khoa);
  if (r.obj) {
    const buf = new Uint8Array(await r.obj.arrayBuffer());
    const ct = (r.obj.httpMetadata && r.obj.httpMetadata.contentType) || 'application/octet-stream';
    return { bytes: buf, contentType: ct, kichThuoc: buf.length };
  }
  const kv = await docKhoKvCu(db, tuyChon.khoaCu);
  if (kv == null) return null;
  const du = tachDataUrl(kv);
  if (du) return { bytes: du.bytes, contentType: du.contentType, kichThuoc: du.bytes.length };
  return { bytes: base64ToBytes(kv), contentType: 'application/octet-stream', kichThuoc: null, base64Goc: kv };
}

/**
 * Đọc một đoạn base64 [viTri, viTri+dai) của tệp mà không phải mã hoá cả tệp,
 * khi viTri chia hết cho 4 (giao diện cắt khúc 900.000 ký tự). Ngược lại đọc cả tệp.
 * Trả { khuc, tong } hoặc null.
 */
export async function docKhucBase64(env, db, khoa, viTri, dai, tuyChon = {}) {
  const v = Math.max(0, Number(viTri) || 0);
  const d = Math.max(0, Number(dai) || 0);
  if (coR2(env)) {
    const chiMuc = await docChiMuc(db, khoa);
    for (const k of ungVienR2(chiMuc, khoa)) {
      const head = await env.MEDIA.head(k);
      if (!head) continue;
      const size = head.size;
      const tong = 4 * Math.ceil(size / 3);
      if (v % 4 === 0) {
        const offset = (v / 4) * 3;
        if (offset >= size || d === 0) return { khuc: '', tong };
        const length = Math.min(size - offset, Math.ceil(d / 4) * 3);
        const obj = await env.MEDIA.get(k, { range: { offset, length } });
        if (!obj) continue;
        const b64 = bytesToBase64(new Uint8Array(await obj.arrayBuffer()));
        return { khuc: b64.substring(0, d), tong };
      }
      const obj = await env.MEDIA.get(k);
      if (!obj) continue;
      const b64 = bytesToBase64(new Uint8Array(await obj.arrayBuffer()));
      return { khuc: b64.substring(v, v + d), tong: b64.length };
    }
  }
  const kv = await docKhoKvCu(db, tuyChon.khoaCu);
  if (kv == null) return null;
  const du = tachDataUrl(kv);
  const b64 = du ? bytesToBase64(du.bytes) : kv;
  return { khuc: b64.substring(v, v + d), tong: b64.length };
}

/** Xoá object R2 + chỉ mục + bản KhoKV cũ. Không có gì để xoá cũng coi là xong. */
export async function xoaTep(env, db, khoa, tuyChon = {}) {
  const chiMuc = await docChiMuc(db, khoa);
  if (coR2(env)) await r2Delete(env, ungVienR2(chiMuc, khoa));
  await xoaChiMuc(db, khoa);
  await xoaKhoKvCu(db, tuyChon.khoaCu);
  return true;
}
