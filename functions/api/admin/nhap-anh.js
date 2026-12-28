/**
 * POST /api/admin/nhap-anh — NHẬP ẢNH / TỆP KHI DI TRÚ (Drive → R2)
 *
 * Gọi từ script GAS chạy tay (UrlFetchApp), nhiều đợt. Bảo vệ bằng header
 *   X-Admin-Secret: <giá trị secret ADMIN_SECRET>
 * Secret KHÔNG nằm trong repo: local đặt trong .dev.vars, bản thật đặt bằng
 *   wrangler pages secret put ADMIN_SECRET
 * Chưa đặt secret thì endpoint từ chối mọi yêu cầu (503).
 *
 * Thân yêu cầu (JSON) — một mục, hoặc { ds: [mục, ...] } để gửi nhiều mục một lượt:
 *   {
 *     khoa:        bắt buộc. Khoá R2 = khoá logic cũ:
 *                    NVL/CĐ  'qcapp-photo-…' | 'qcapp-chuky-<TÊN IN HOA>' | 'qcapp-logo'
 *                    May     'may-photo-' + key
 *                    Final   'fi-anh-' + fileId (fileId đúng như cột FinalInspectionAnh.fileId)
 *                    Tài liệu/Hồ sơ  fileId (đúng như cột TaiLieu.fileId)
 *     dataUrl:     nội dung dạng chuỗi (file .txt chứa data URL của NVL/Final) — đọc lại ra đúng chuỗi
 *     base64:      HOẶC bytes dạng base64 (ảnh May .jpg, PDF tài liệu)
 *     contentType: kiểu MIME khi gửi base64 (mặc định application/octet-stream)
 *     tenTep:      tên file gốc (ghi vào chỉ mục TapTin), tuỳ chọn
 *     neuChuaCo:   true → đã có object trên R2 thì bỏ qua (chạy lại đợt hỏng không ghi đè)
 *   }
 *
 * Trả về: { ok:true, khoa, r2Key, kichThuoc, dang, boQua? }
 *      hoặc { ok:true, kq:[...từng mục, mục lỗi có ok:false, loi] } khi gửi ds.
 */

import { ghiChuoi, ghiBytes, base64ToBytes, coR2, r2Head, docChiMuc, ghiChiMuc } from '../../../src/io/media.js';

const TOI_DA_MUC = 200;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

/* So sánh hằng thời gian (không lộ độ dài khớp qua thời gian phản hồi). */
async function bangNhau(a, b) {
  const enc = new TextEncoder();
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest('SHA-256', enc.encode(String(a))),
    crypto.subtle.digest('SHA-256', enc.encode(String(b)))
  ]);
  const x = new Uint8Array(ha), y = new Uint8Array(hb);
  let khac = 0;
  for (let i = 0; i < x.length; i++) khac |= x[i] ^ y[i];
  return khac === 0;
}

function kiemKhoa(khoa) {
  const k = String(khoa == null ? '' : khoa);
  if (!k) throw new Error('Thiếu khoa');
  if (k.length > 512) throw new Error('khoa quá dài (tối đa 512 ký tự)');
  if (k.charAt(0) === '/' || k.indexOf('..') >= 0 || /[\u0000-\u001f]/.test(k)) {
    throw new Error('khoa không hợp lệ: ' + k);
  }
  return k;
}

async function nhapMot(env, m) {
  const khoa = kiemKhoa(m && m.khoa);
  const coDataUrl = typeof m.dataUrl === 'string';
  const coBase64 = typeof m.base64 === 'string';
  if (coDataUrl === coBase64) throw new Error('Cần đúng MỘT trong hai trường dataUrl hoặc base64 (' + khoa + ')');

  if (m.neuChuaCo === true) {
    const head = await r2Head(env, khoa);
    if (head) {
      /* Object đã có: chỉ bảo đảm chỉ mục trỏ đúng khoá R2 (dòng nhập từ sheet còn giữ mã file Drive). */
      const cm = await docChiMuc(env.DB, khoa);
      if (!cm || cm.r2Key !== khoa) {
        await ghiChiMuc(env.DB, {
          khoa, r2Key: khoa, tenTep: (m.tenTep || (cm && cm.tenTep) || ''),
          kieu: (head.httpMetadata && head.httpMetadata.contentType) || '', kichThuoc: head.size
        });
      }
      return { ok: true, khoa, r2Key: khoa, kichThuoc: head.size, boQua: true };
    }
  }

  const tuyChon = { tenTep: m.tenTep ? String(m.tenTep) : '', khoaCu: [khoa] };
  const kq = coDataUrl
    ? await ghiChuoi(env, env.DB, khoa, m.dataUrl, tuyChon)
    : await ghiBytes(env, env.DB, khoa, base64ToBytes(m.base64), m.contentType ? String(m.contentType) : '', tuyChon);
  return { ok: true, khoa: kq.khoa, r2Key: kq.r2Key, kichThuoc: kq.kichThuoc, dang: kq.dang };
}

export async function onRequestPost({ request, env }) {
  if (!env.ADMIN_SECRET) {
    return json({ ok: false, loi: 'Chưa đặt secret ADMIN_SECRET — endpoint nhập ảnh đang khoá' }, 503);
  }
  const guiLen = request.headers.get('X-Admin-Secret') || '';
  if (!guiLen || !(await bangNhau(guiLen, env.ADMIN_SECRET))) {
    return json({ ok: false, loi: 'Sai hoặc thiếu X-Admin-Secret' }, 401);
  }
  if (!coR2(env)) return json({ ok: false, loi: 'Chưa cấu hình binding R2 MEDIA' }, 500);
  if (!env.DB) return json({ ok: false, loi: 'Chưa cấu hình binding D1 DB' }, 500);

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ ok: false, loi: 'Thân yêu cầu không phải JSON hợp lệ' }, 400);
  }

  if (body && Array.isArray(body.ds)) {
    if (body.ds.length > TOI_DA_MUC) {
      return json({ ok: false, loi: 'Tối đa ' + TOI_DA_MUC + ' mục mỗi lượt' }, 400);
    }
    const kq = [];
    for (const m of body.ds) {
      try {
        kq.push(await nhapMot(env, m || {}));
      } catch (e) {
        kq.push({ ok: false, khoa: m && m.khoa, loi: String(e && e.message ? e.message : e) });
      }
    }
    return json({ ok: true, kq });
  }

  try {
    return json(await nhapMot(env, body || {}));
  } catch (e) {
    return json({ ok: false, loi: String(e && e.message ? e.message : e) }, 400);
  }
}
