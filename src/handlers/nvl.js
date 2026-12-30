/**
 * HANDLER NVL & CÔNG ĐOẠN (V2 — TINH GỌN & HỢP NHẤT)
 * Đã lược bỏ: _luuTru, kiemSoatGhi (bảo trì), lietKeSoLotBtpCho, xuLySoLotBtpCho, layChuKy.
 * Hợp nhất dữ liệu khởi động May vào chung khoiDong.
 */

import {
  canhCua, canhCuaKv, docDanhSachTaiKhoan, docGhiNhoTaiKhoan,
  khoaCaNhanNoiBo_, khoaGhiNhoTaiKhoan_, khoaGhiNhoTaiKhoanCuD1_, KHOA_GHI_NHO_, KHOA_TEN_NHO_
} from '../io/auth.js';
import { loiRa } from '../core/loi.js';
import { chChuanPhieuNvl_, chKiemCa_, chChuoi_ } from '../core/chuanHoa/khiLuu.js';
import { chTen, chNcc, chNguoi, chMay } from '../core/chuanHoa/quyTac.js';
import {
  PHIEU_DANH_DAU_SOLOT_BTP,
  nhomSoLotBtpTheoId_,
  khoaDaySoLotBtp_,
  dinhDangSoLotBtp_,
  chuanHoaCaSoLotBtp_,
  loiDoiKhoaSoLotBtp_,
  laTrangThaiPhieuBiet_,
  trangThaiTinhSoLotBtp_,
  giaTriSoLotBtpHienHanh_,
  keHoachDoiChieuSoLotBtp_,
  tomTatDoiChieuSoLotBtp_,
  chanKhiKhongDoiChieuDuoc_,
  khoaTenMayNguoi_,
  poTheoBangGop_
} from '../core/soLotBtp.js';
import { tenCap } from '../core/quyen.js';
import { laTapTinNvl, docChuoi, ghiChuoi, xoaTep } from '../io/media.js';
import { mayDuLieuKhoiDong, mayDocSettings, mayLuuSettingsNoiBo, mayDocChamDiem, mayGhiChamDiem } from './may.js';
import { kyChamDiemMay } from '../core/chamDiemMay.js';

export const COT_JSON = ['thongTinThem', 'tieuChuan', 'rows', 'chiTietLoi', 'binhQuan'];

function formatVnDateTime(d = new Date()) {
  const vn = new Date(d.getTime() + 7 * 3600 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  const dd = pad(vn.getUTCDate());
  const mm = pad(vn.getUTCMonth() + 1);
  const yyyy = vn.getUTCFullYear();
  const hh = pad(vn.getUTCHours());
  const mi = pad(vn.getUTCMinutes());
  return `${dd}/${mm}/${yyyy} ${hh}:${mi}`;
}

function formatVnIso(d = new Date()) {
  const vn = new Date(d.getTime() + 7 * 3600 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  const dd = pad(vn.getUTCDate());
  const mm = pad(vn.getUTCMonth() + 1);
  const yyyy = vn.getUTCFullYear();
  const hh = pad(vn.getUTCHours());
  const mi = pad(vn.getUTCMinutes());
  const ss = pad(vn.getUTCSeconds());
  return `${yyyy}-${mm}-${dd} ${hh}:${mi}:${ss}`;
}

export function rowToEntry(row) {
  const e = { ...row };

  for (const goc of COT_JSON) {
    const jsonField = goc + '_json';
    const rawVal = e[jsonField];
    delete e[jsonField];

    if (rawVal) {
      try {
        e[goc] = JSON.parse(rawVal);
      } catch (err) {
        e[goc] = (goc === 'rows' || goc === 'chiTietLoi' || goc === 'binhQuan') ? [] : {};
      }
    } else {
      e[goc] = (goc === 'rows' || goc === 'chiTietLoi' || goc === 'binhQuan') ? [] : {};
    }
  }

  delete e._capNhat;
  delete e._luuTru;
  delete e._dotLuuTru;

  if (!e.deletedAt) { delete e.deletedAt; delete e.deletedBy; }

  return e;
}

export async function docBaoCaoAll(db) {
  const rows = await db.prepare("SELECT * FROM BaoCao ORDER BY ngayKiem DESC, createdAt DESC").all();
  const entries = (rows.results || []).map(rowToEntry);
  return JSON.stringify(entries);
}

function chDsChuan_(ds, f) {
  if (!Array.isArray(ds)) return ds;
  const ra = [], co = {};
  ds.forEach(function (x) {
    const t = typeof x === 'string' ? f(x) : x;
    const k = typeof t === 'string' ? t : JSON.stringify(t);
    if (t === '' || co[k]) return;
    co[k] = 1; ra.push(t);
  });
  return ra;
}

export function chChuanCaiDatNvl_(chuoi) {
  let c;
  try { c = JSON.parse(chuoi); } catch (e) { return chuoi; }
  if (!c || typeof c !== 'object') return chuoi;
  c.qcList = chDsChuan_(c.qcList, chTen);
  if (Array.isArray(c.nccList)) c.nccList.forEach(function (n) { if (n) n.ten = chChuoi_(n.ten, chNcc); });
  if (Array.isArray(c.nguoiThucHienList)) c.nguoiThucHienList.forEach(function (p) { if (p) p.ten = chChuoi_(p.ten, chNguoi); });
  if (Array.isArray(c.congDoanCatalog)) c.congDoanCatalog.forEach(function (d) {
    if (d) d.mayList = chDsChuan_(d.mayList, function (m) { return chMay(m, d.ten); });
  });
  return JSON.stringify(c);
}

export async function docCaiDat(db) {
  const row = await db.prepare("SELECT giaTri FROM CaiDat WHERE khoa = 'qcapp-settings'").first();
  if (!row || row.giaTri == null || row.giaTri === '') return null;
  return { value: String(row.giaTri) };
}

export { docGhiNhoTaiKhoan };

export async function kiemTraCoLogo(db) {
  const rowKv = await db.prepare("SELECT khoa FROM KhoKV WHERE khoa = 'qcapp-logo'").first();
  if (rowKv) return true;
  const row = await db.prepare("SELECT khoa FROM TapTin WHERE khoa = 'qcapp-logo'").first();
  return Boolean(row);
}

async function tuDongDonDepBangCuV2_(db) {
  try {
    const done = await db.prepare("SELECT giaTri FROM KhoKV WHERE khoa = 'v2-schema-cleaned'").first();
    if (done && done.giaTri === '1') return;
    try {
      const legacyMay = await db.prepare("SELECT giaTri FROM MayCaiDat WHERE khoa = 'qc-settings'").first();
      if (legacyMay && legacyMay.giaTri) {
        await db.prepare("INSERT OR IGNORE INTO CaiDat (khoa, giaTri) VALUES ('qc-may-settings', ?)").bind(legacyMay.giaTri).run();
      }
    } catch (e) {}
    const oldTables = [
      'FinalInspectionLichSu', 'FinalInspectionAnh', 'FinalInspectionLoi', 'FinalInspectionSanPham', 'FinalInspection',
      'LichGiaoNhan', 'KhaiBaoPO', 'NhatKyLuuTru', 'NhatKyBaoTri', 'MayNhatKyPO', 'MayCaiDat'
    ];
    for (const tbl of oldTables) {
      try { await db.prepare(`DROP TABLE IF EXISTS ${tbl}`).run(); } catch (e) {}
    }
    try { await db.prepare("UPDATE MayBaoCao SET trangThai = '1' WHERE trangThai = '0'").run(); } catch (e) {}
    await db.prepare("INSERT OR REPLACE INTO KhoKV (khoa, giaTri) VALUES ('v2-schema-cleaned', '1')").run();
  } catch (e) {}
}

/**
 * khoiDong(pt): Mở app, tải toàn bộ dữ liệu NVL, Công đoạn và May trong 1 lượt gọi duy nhất
 */
export async function khoiDong(db, pt) {
  try {
    const ph = await canhCua(db, pt, 'khoiDong');
    await tuDongDonDepBangCuV2_(db);
    const [entriesStr, cd, dsTaiKhoan, ghinhoStr, coLogo, mayData] = await Promise.all([
      docBaoCaoAll(db),
      docCaiDat(db),
      docDanhSachTaiKhoan(db),
      docGhiNhoTaiKhoan(db, ph.ten),
      kiemTraCoLogo(db),
      mayDuLieuKhoiDong(db)
    ]);

    return {
      ok: true,
      entries: entriesStr,
      settings: cd && cd.value ? cd.value : null,
      taiKhoan: dsTaiKhoan,
      ghinho: ghinhoStr,
      user: ph.ten,
      coLogo,
      ten: ph.ten,
      cap: ph.cap,
      boPhan: ph.boPhan,
      phaiDoiPin: ph.phaiDoiPin,
      hetHanLuc: ph.hetHanLuc,
      may: mayData
    };
  } catch (err) {
    return loiRa(err);
  }
}

async function docCaNhanTheoPhien_(db, khoa, ph) {
  const noiBo = khoaCaNhanNoiBo_(khoa), ten = ph && ph.ten ? String(ph.ten) : '';
  if (noiBo === KHOA_TEN_NHO_ && ten) return ten;
  if (noiBo === KHOA_GHI_NHO_) return await docGhiNhoTaiKhoan(db, ten);
  const r = await db.prepare("SELECT giaTri FROM KhoKV WHERE khoa = ?").bind(noiBo).first();
  return r && r.giaTri != null ? String(r.giaTri) : null;
}

async function ghiCaNhanTheoPhien_(db, khoa, ph, giaTri) {
  const noiBo = khoaCaNhanNoiBo_(khoa), ten = ph && ph.ten ? String(ph.ten) : '';
  if (noiBo === KHOA_TEN_NHO_ && ten) return;
  const k = (noiBo === KHOA_GHI_NHO_ && ten) ? khoaGhiNhoTaiKhoan_(ten) : noiBo;
  await db.prepare("INSERT OR REPLACE INTO KhoKV (khoa, giaTri) VALUES (?, ?)").bind(k, String(giaTri)).run();
}

async function xoaCaNhanTheoPhien_(db, khoa, ph) {
  const noiBo = khoaCaNhanNoiBo_(khoa), ten = ph && ph.ten ? String(ph.ten) : '';
  if (noiBo === KHOA_TEN_NHO_ && ten) return;
  if (noiBo === KHOA_GHI_NHO_ && ten) {
    await db.prepare("DELETE FROM KhoKV WHERE khoa IN (?, ?)").bind(khoaGhiNhoTaiKhoan_(ten), khoaGhiNhoTaiKhoanCuD1_(ten)).run();
    return;
  }
  await db.prepare("DELETE FROM KhoKV WHERE khoa = ?").bind(noiBo).run();
}

function thongDiepLoi_(e) {
  return e && e.message ? e.message : e;
}

/**
 * kvGet(pt, khoa, dungChung)
 */
export async function kvGet(db, pt, khoa, dungChung, _xemLuuTru, env) {
  const ph = await canhCuaKv(db, pt, 'kvGet', khoa);
  try {
    if (kyChamDiemMay(khoa)) return { value: JSON.stringify(await mayDocChamDiem(db, khoa)) };
    if (khoa === 'qcapp-entries') return { value: await docBaoCaoAll(db) };
    if (khoa === 'qcapp-settings') return await docCaiDat(db);
    if (khoa === 'qc-may-settings') {
      const s = await mayDocSettings(db);
      return s ? { value: JSON.stringify(s) } : null;
    }
    if (khoaCaNhanNoiBo_(khoa)) {
      const v = await docCaNhanTheoPhien_(db, khoa, ph);
      return v === null ? null : { value: v };
    }
    if (laTapTinNvl(khoa)) {
      const v = await docChuoi(env, db, khoa, { khoaCu: [khoa] });
      return v == null ? null : { value: v };
    }
    return null;
  } catch (e) {
    throw new Error('Lỗi đọc "' + khoa + '": ' + thongDiepLoi_(e));
  }
}

/**
 * kvSet(pt, khoa, giaTri, dungChung)
 */
export async function kvSet(db, pt, khoa, giaTri, dungChung, env) {
  const ph = await canhCuaKv(db, pt, 'kvSet', khoa);
  try {
    if (kyChamDiemMay(khoa)) {
      await mayGhiChamDiem(db, khoa, giaTri, ph.ten);
      return true;
    }
    if (khoa === 'qcapp-entries') {
      throw new Error('Đường ghi CẢ bảng BaoCao đã đóng để không ghi đè mất phiếu của người khác. Lưu một phiếu: luuPhieu.');
    }
    if (khoa === 'qcapp-settings') {
      const cleaned = String(chChuanCaiDatNvl_(giaTri));
      await db.prepare("INSERT OR REPLACE INTO CaiDat (khoa, giaTri) VALUES (?, ?)")
        .bind('qcapp-settings', cleaned).run();
      // Đồng bộ danh sách nhân viên QC chung sang cấu hình May nếu có
      try {
        const parsedNvl = JSON.parse(cleaned);
        if (parsedNvl && Array.isArray(parsedNvl.qcList)) {
          const maySet = (await mayDocSettings(db)) || {};
          maySet.qcUsers = parsedNvl.qcList;
          await mayLuuSettingsNoiBo(db, maySet);
        }
      } catch (eSync) {}
      return true;
    }
    if (khoa === 'qc-may-settings') {
      await mayLuuSettingsNoiBo(db, giaTri);
      return true;
    }
    if (khoaCaNhanNoiBo_(khoa)) {
      await ghiCaNhanTheoPhien_(db, khoa, ph, giaTri);
      return true;
    }
    if (laTapTinNvl(khoa)) {
      await ghiChuoi(env, db, khoa, String(giaTri), { khoaCu: [khoa] });
      return true;
    }
    return false;
  } catch (e) {
    throw new Error('Lỗi ghi "' + khoa + '": ' + thongDiepLoi_(e));
  }
}

/**
 * kvDelete(pt, khoa, dungChung)
 */
export async function kvDelete(db, pt, khoa, dungChung, env) {
  const ph = await canhCuaKv(db, pt, 'kvDelete', khoa);
  try {
    if (khoaCaNhanNoiBo_(khoa)) {
      await xoaCaNhanTheoPhien_(db, khoa, ph);
      return true;
    }
    if (laTapTinNvl(khoa)) {
      await xoaTep(env, db, khoa, { khoaCu: [khoa] });
      return true;
    }
    return false;
  } catch (e) {
    throw new Error('Lỗi xóa "' + khoa + '": ' + thongDiepLoi_(e));
  }
}

export function entryToBaoCaoParams(e, existing = null) {
  const toNum = (v) => (v === '' || v === null || v === undefined) ? null : Number(v);
  const toStr = (v) => (v === null || v === undefined) ? '' : String(v);

  return {
    id: String(e.id),
    createdAt: toNum(e.createdAt) || (existing ? existing.createdAt : Date.now()),
    createdBy: toStr(e.createdBy || (existing ? existing.createdBy : '')),
    module: toStr(e.module),
    tieuChuanId: toStr(e.tieuChuanId),
    tieuChuanTen: toStr(e.tieuChuanTen),
    bieuMauId: toStr(e.bieuMauId),
    bieuMauMa: toStr(e.bieuMauMa),
    nccId: toStr(e.nccId),
    nccTen: toStr(e.nccTen),
    nvlId: toStr(e.nvlId),
    nvlMa: toStr(e.nvlMa),
    nvlTen: toStr(e.nvlTen),
    congDoanId: toStr(e.congDoanId),
    congDoanTen: toStr(e.congDoanTen),
    may: toStr(e.may),
    ca: toStr(e.ca),
    nguoiThucHien: toStr(e.nguoiThucHien),
    maHangId: toStr(e.maHangId),
    maHangMa: toStr(e.maHangMa),
    maHangTen: toStr(e.maHangTen),
    ngayKiem: toStr(e.ngayKiem),
    qc: toStr(e.qc),
    poSo: toStr(e.poSo),
    soLot: toStr(e.soLot),
    slLo: toNum(e.slLo),
    mauKiem: toNum(e.mauKiem),
    soLoi: toNum(e.soLoi),
    soMauLoi: toNum(e.soMauLoi),
    choPhep: toNum(e.choPhep),
    danhGia: toStr(e.danhGia),
    ketQuaTuDong: toStr(e.ketQuaTuDong),
    lyDoDanhGia: toStr(e.lyDoDanhGia),
    lyDoDoiKetQua: toStr(e.lyDoDoiKetQua),
    ghiChu: toStr(e.ghiChu),
    photoCount: toNum(e.photoCount) || 0,
    deletedAt: toNum(e.deletedAt),
    deletedBy: toStr(e.deletedBy),
    thongTinThem_json: JSON.stringify(e.thongTinThem || {}),
    tieuChuan_json: JSON.stringify(e.tieuChuan || {}),
    rows_json: JSON.stringify(e.rows || []),
    chiTietLoi_json: JSON.stringify(e.chiTietLoi || []),
    binhQuan_json: JSON.stringify(e.binhQuan || []),
    nhomId: toStr(e.nhomId),
    tenHang: toStr(e.tenHang),
    trangThai: toStr(e.trangThai),
    ketQuaLoThuCong: toStr(e.ketQuaLoThuCong),
    lyDoKhacTuDong: toStr(e.lyDoKhacTuDong),
    tenMau: toStr(e.tenMau),
    _capNhat: Date.now()
  };
}

export function buildBaoCaoInsertOrUpdate(db, p) {
  const sql = `
    INSERT INTO BaoCao (
      id, createdAt, createdBy, module, tieuChuanId, tieuChuanTen, bieuMauId, bieuMauMa,
      nccId, nccTen, nvlId, nvlMa, nvlTen, congDoanId, congDoanTen, may, ca, nguoiThucHien,
      maHangId, maHangMa, maHangTen, ngayKiem, qc, poSo, soLot, slLo, mauKiem, soLoi, soMauLoi,
      choPhep, danhGia, ketQuaTuDong, lyDoDanhGia, lyDoDoiKetQua, ghiChu, photoCount, deletedAt,
      deletedBy, thongTinThem_json, tieuChuan_json, rows_json, chiTietLoi_json, binhQuan_json,
      nhomId, tenHang, trangThai, ketQuaLoThuCong, lyDoKhacTuDong, tenMau, _capNhat
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
    )
    ON CONFLICT(id) DO UPDATE SET
      createdAt = excluded.createdAt,
      createdBy = excluded.createdBy,
      module = excluded.module,
      tieuChuanId = excluded.tieuChuanId,
      tieuChuanTen = excluded.tieuChuanTen,
      bieuMauId = excluded.bieuMauId,
      bieuMauMa = excluded.bieuMauMa,
      nccId = excluded.nccId,
      nccTen = excluded.nccTen,
      nvlId = excluded.nvlId,
      nvlMa = excluded.nvlMa,
      nvlTen = excluded.nvlTen,
      congDoanId = excluded.congDoanId,
      congDoanTen = excluded.congDoanTen,
      may = excluded.may,
      ca = excluded.ca,
      nguoiThucHien = excluded.nguoiThucHien,
      maHangId = excluded.maHangId,
      maHangMa = excluded.maHangMa,
      maHangTen = excluded.maHangTen,
      ngayKiem = excluded.ngayKiem,
      qc = excluded.qc,
      poSo = excluded.poSo,
      soLot = excluded.soLot,
      slLo = excluded.slLo,
      mauKiem = excluded.mauKiem,
      soLoi = excluded.soLoi,
      soMauLoi = excluded.soMauLoi,
      choPhep = excluded.choPhep,
      danhGia = excluded.danhGia,
      ketQuaTuDong = excluded.ketQuaTuDong,
      lyDoDanhGia = excluded.lyDoDanhGia,
      lyDoDoiKetQua = excluded.lyDoDoiKetQua,
      ghiChu = excluded.ghiChu,
      photoCount = excluded.photoCount,
      deletedAt = excluded.deletedAt,
      deletedBy = excluded.deletedBy,
      thongTinThem_json = excluded.thongTinThem_json,
      tieuChuan_json = excluded.tieuChuan_json,
      rows_json = excluded.rows_json,
      chiTietLoi_json = excluded.chiTietLoi_json,
      binhQuan_json = excluded.binhQuan_json,
      nhomId = excluded.nhomId,
      tenHang = excluded.tenHang,
      trangThai = excluded.trangThai,
      ketQuaLoThuCong = excluded.ketQuaLoThuCong,
      lyDoKhacTuDong = excluded.lyDoKhacTuDong,
      tenMau = excluded.tenMau,
      _capNhat = excluded._capNhat
  `;

  return db.prepare(sql).bind(
    p.id, p.createdAt, p.createdBy, p.module, p.tieuChuanId, p.tieuChuanTen, p.bieuMauId, p.bieuMauMa,
    p.nccId, p.nccTen, p.nvlId, p.nvlMa, p.nvlTen, p.congDoanId, p.congDoanTen, p.may, p.ca, p.nguoiThucHien,
    p.maHangId, p.maHangMa, p.maHangTen, p.ngayKiem, p.qc, p.poSo, p.soLot, p.slLo, p.mauKiem, p.soLoi, p.soMauLoi,
    p.choPhep, p.danhGia, p.ketQuaTuDong, p.lyDoDanhGia, p.lyDoDoiKetQua, p.ghiChu, p.photoCount, p.deletedAt,
    p.deletedBy, p.thongTinThem_json, p.tieuChuan_json, p.rows_json, p.chiTietLoi_json, p.binhQuan_json,
    p.nhomId, p.tenHang, p.trangThai, p.ketQuaLoThuCong, p.lyDoKhacTuDong, p.tenMau, p._capNhat
  );
}

/**
 * luuPhieu(pt, chuoiJSON): Lưu 1 phiếu NVL hoặc Công đoạn, cấp Số Lot BTP nguyên tử qua db.batch()
 */
export async function luuPhieu(db, pt, chuoiJSON) {
  try {
    const ph = await canhCua(db, pt, 'luuPhieu');

    const e = typeof chuoiJSON === 'string' ? JSON.parse(chuoiJSON) : chuoiJSON;
    if (!e || !e.id) throw new Error('Phiếu thiếu id');

    chChuanPhieuNvl_(e);
    chKiemCa_(e);

    const existing = await db.prepare("SELECT * FROM BaoCao WHERE id = ?").bind(e.id).first();

    if (existing) {
      e.createdBy = existing.createdBy || ph.ten;
    } else {
      e.createdBy = ph.ten;
      if (!e.createdAt) e.createdAt = Date.now();
    }

    const laDuKienTuUi = e.__soLotBtpTuSinh === true;
    delete e.__soLotBtpTuSinh;

    const cd = await docCaiDat(db);
    const settings = cd && cd.value ? JSON.parse(cd.value) : null;
    const nhom = nhomSoLotBtpTheoId_(settings, e.nhomId);
    const laBtp = Boolean(nhom && e.module === 'congdoan' && !e.deletedAt && trangThaiTinhSoLotBtp_(e));

    let capCuoi = null;

    if (laBtp) {
      if (!laTrangThaiPhieuBiet_(e)) {
        throw new Error('Trạng thái phiếu không nhận dạng được nên không cấp Số Lot BTP: "' + String(e.trangThai) + '"');
      }

      const khoa = khoaDaySoLotBtp_(nhom.ma, e.ngayKiem, e.ca);
      if (!khoa) {
        throw new Error('Không xác định được mã nhóm/ngày làm việc/ca để cấp Số Lot BTP');
      }

      await baoDamBaselineSoLotBtp_(db, settings);

      const originalNhap = laDuKienTuUi ? '' : String(e.soLot == null ? '' : e.soLot).trim();
      const maxAttempts = 12;

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        const rowLot = await db.prepare("SELECT * FROM SoLotBTP WHERE phieuId = ?").bind(e.id).first();
        if (rowLot) {
          if (String(rowLot.khoa || '') !== khoa) {
            throw loiDoiKhoaSoLotBtp_(rowLot);
          }
          let giaTri = originalNhap;
          if (!giaTri) giaTri = String(rowLot.soLotTuDong || rowLot.soLotLuu || '');
          e.soLot = giaTri;
          capCuoi = { ...rowLot, soLotLuu: giaTri, capMoi: false };

          const updateLotStmt = db.prepare(
            "UPDATE SoLotBTP SET soLotLuu = ? WHERE phieuId = ?"
          ).bind(giaTri, e.id);

          const p = entryToBaoCaoParams(e, existing);
          const saveBaoCaoStmt = buildBaoCaoInsertOrUpdate(db, p);

          await db.batch([updateLotStmt, saveBaoCaoStmt]);
          break;
        } else {
          const rowMax = await db.prepare("SELECT MAX(soThuTu) as maxStt FROM SoLotBTP WHERE khoa = ?").bind(khoa).first();
          const stt = ((rowMax && rowMax.maxStt) ? Number(rowMax.maxStt) : 0) + 1;
          const soLotTuDong = dinhDangSoLotBtp_(e.ca, stt);
          const giaTriMoi = originalNhap || soLotTuDong;
          e.soLot = giaTriMoi;

          const recordLot = {
            phieuId: String(e.id),
            khoa: khoa,
            maNhom: nhom.ma,
            nhomId: String(e.nhomId || ''),
            ngayLamViec: String(e.ngayKiem || ''),
            ca: chuanHoaCaSoLotBtp_(e.ca),
            soThuTu: stt,
            soLotTuDong: soLotTuDong,
            soLotLuu: giaTriMoi,
            nguon: giaTriMoi === soLotTuDong ? 'tu_dong' : 'thu_cong',
            capLuc: Date.now()
          };
          capCuoi = { ...recordLot, capMoi: true };

          const insertLotStmt = db.prepare(`
            INSERT INTO SoLotBTP (
              phieuId, khoa, maNhom, nhomId, ngayLamViec, ca,
              soThuTu, soLotTuDong, soLotLuu, nguon, capLuc
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).bind(
            recordLot.phieuId, recordLot.khoa, recordLot.maNhom, recordLot.nhomId,
            recordLot.ngayLamViec, recordLot.ca, recordLot.soThuTu, recordLot.soLotTuDong,
            recordLot.soLotLuu, recordLot.nguon, recordLot.capLuc
          );

          const p = entryToBaoCaoParams(e, existing);
          const saveBaoCaoStmt = buildBaoCaoInsertOrUpdate(db, p);

          try {
            await db.batch([insertLotStmt, saveBaoCaoStmt]);
            break;
          } catch (batchErr) {
            const msg = String(batchErr && batchErr.message ? batchErr.message : batchErr);
            if (msg.includes('UNIQUE constraint failed') && attempt < maxAttempts) {
              const delay = Math.floor(Math.random() * 40) + 15 * attempt;
              await new Promise(r => setTimeout(r, delay));
              continue;
            }
            throw batchErr;
          }
        }
      }
    } else {
      const p = entryToBaoCaoParams(e, existing);
      const saveBaoCaoStmt = buildBaoCaoInsertOrUpdate(db, p);
      await saveBaoCaoStmt.run();
    }

    if (!e.deletedAt) {
      delete e.deletedAt;
      delete e.deletedBy;
    }

    return {
      ok: true,
      dong: 1,
      entry: e,
      soLotBtp: capCuoi
    };
  } catch (err) {
    return loiRa(err);
  }
}

/**
 * xoaPhieuHan(pt, id): Xóa hẳn một phiếu khỏi bảng BaoCao
 */
export async function xoaPhieuHan(db, pt, id) {
  try {
    await canhCua(db, pt, 'xoaPhieuHan');

    const cleanId = String(id || '').trim();
    if (!cleanId) return { ok: true, daXoa: false };

    const row = await db.prepare("SELECT id FROM BaoCao WHERE id = ?").bind(cleanId).first();
    if (!row) return { ok: true, daXoa: false };

    await db.prepare("DELETE FROM BaoCao WHERE id = ?").bind(cleanId).run();
    return { ok: true, daXoa: true };
  } catch (err) {
    return loiRa(err);
  }
}

/**
 * xoaPhieuHangLoat(pt, dsIdJson): Xóa vĩnh viễn nhiều phiếu theo ID (chỉ phiếu trong thùng rác)
 */
export async function xoaPhieuHangLoat(db, pt, dsIdJson) {
  try {
    await canhCua(db, pt, 'xoaPhieuHangLoat');

    const ids = typeof dsIdJson === 'string' ? JSON.parse(dsIdJson || '[]') : dsIdJson;
    if (!Array.isArray(ids)) throw new Error('Danh sách id phải là mảng');

    const can = new Set();
    for (const raw of ids) {
      const s = String(raw == null ? '' : raw).trim();
      if (s) can.add(s);
    }

    if (can.size === 0) {
      return { ok: true, daXoa: [], boQua: [], conSong: [] };
    }

    const idList = Array.from(can);
    const placeholders = idList.map(() => '?').join(',');
    const rows = await db.prepare(
      `SELECT id, deletedAt FROM BaoCao WHERE id IN (${placeholders})`
    ).bind(...idList).all();

    const daXoa = [];
    const conSong = [];
    const deleteStmts = [];
    const foundSet = new Set();

    for (const row of (rows.results || [])) {
      foundSet.add(row.id);
      if (!row.deletedAt) {
        conSong.push(row.id);
        continue;
      }
      daXoa.push(row.id);
      deleteStmts.push(db.prepare("DELETE FROM BaoCao WHERE id = ?").bind(row.id));
    }

    const boQua = [];
    for (const id of idList) {
      if (!foundSet.has(id) || !daXoa.includes(id)) {
        boQua.push(id);
      }
    }

    if (deleteStmts.length > 0) {
      const CHUNK = 50;
      for (let i = 0; i < deleteStmts.length; i += CHUNK) {
        await db.batch(deleteStmts.slice(i, i + CHUNK));
      }
    }

    return { ok: true, daXoa, boQua, conSong };
  } catch (err) {
    return loiRa(err);
  }
}

/**
 * moChotPhieu(pt, yeuCauJson): Mở lại phiếu đã chốt về trạng thái tạm ('tam')
 */
export async function moChotPhieu(db, pt, yeuCauJson) {
  try {
    const ph = await canhCua(db, pt, 'moChotPhieu');

    const y = typeof yeuCauJson === 'string' ? JSON.parse(yeuCauJson || '{}') : (yeuCauJson || {});
    const lyDo = String(y.lyDo || '').replace(/\s+/g, ' ').trim();
    if (!y.id) throw new Error('Thiếu mã phiếu');
    if (lyDo.length < 3) throw new Error('Phải ghi lý do mở chốt');

    const row = await db.prepare("SELECT * FROM BaoCao WHERE id = ?").bind(y.id).first();
    if (!row) throw new Error('Không tìm thấy phiếu ' + y.id);
    if (row.deletedAt) throw new Error('Phiếu đang ở Thùng rác');

    const tt = String(row.trangThai || '').trim() || 'chot';
    if (tt !== 'chot') return { ok: true, trangThai: tt, daMo: false };

    const thoiGian = formatVnDateTime(new Date());
    const tenCapStr = tenCap(ph.cap);

    const insertNkStmt = db.prepare(`
      INSERT INTO NhatKyMoChot (
        thoiGian, nguoiMo, capNguoiMo, phieuId, ngayKiem, congDoan, poSo, soLot,
        lyDo, trangThaiCu, ketQuaLoCu, lyDoKhacTuDongCu, rows_json_cu
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).bind(
      thoiGian,
      String(ph.ten || ''),
      tenCapStr,
      String(y.id),
      String(row.ngayKiem || ''),
      String(row.congDoanTen || (row.module === 'nvl' ? 'NVL' : '')),
      String(row.poSo || ''),
      String(row.soLot || ''),
      lyDo,
      tt,
      String(row.ketQuaLoThuCong || ''),
      String(row.lyDoKhacTuDong || ''),
      String(row.rows_json || '').slice(0, 45000)
    );

    const updateBcStmt = db.prepare(
      "UPDATE BaoCao SET trangThai = 'tam', _capNhat = ? WHERE id = ?"
    ).bind(Date.now(), y.id);

    await db.batch([insertNkStmt, updateBcStmt]);
    return { ok: true, trangThai: 'tam', daMo: true };
  } catch (err) {
    return loiRa(err);
  }
}

/**
 * gopPoBaoCao(pt, mapJson): Gộp mã PO theo bảng ánh xạ
 */
export async function gopPoBaoCao(db, pt, mapJson) {
  try {
    await canhCua(db, pt, 'gopPoBaoCao');

    const bang = typeof mapJson === 'string' ? JSON.parse(mapJson || '{}') : (mapJson || {});
    const res = await db.prepare("SELECT id, poSo FROM BaoCao WHERE poSo IS NOT NULL AND poSo != ''").all();
    const rows = res.results || [];
    let soPhieuDoi = 0;
    const stmts = [];

    for (const r of rows) {
      const cu = String(r.poSo || '');
      const moi = poTheoBangGop_(cu, bang);
      if (moi !== cu) {
        soPhieuDoi++;
        stmts.push(db.prepare("UPDATE BaoCao SET poSo = ?, _capNhat = ? WHERE id = ?").bind(moi, Date.now(), r.id));
      }
    }

    if (stmts.length > 0) {
      const CHUNK = 50;
      for (let i = 0; i < stmts.length; i += CHUNK) {
        await db.batch(stmts.slice(i, i + CHUNK));
      }
    }

    return {
      ok: true,
      soPhieuDoi,
      soPhieu: rows.length,
      soPhieuDoiLuuTru: 0
    };
  } catch (err) {
    return loiRa(err);
  }
}

/**
 * doiTenMayNguoi(pt, yeuCauJson): Đổi tên máy hoặc người đứng máy
 */
export async function doiTenMayNguoi(db, pt, yeuCauJson) {
  try {
    const ph = await canhCua(db, pt, 'doiTenMayNguoi');

    const yc = typeof yeuCauJson === 'string' ? JSON.parse(yeuCauJson || '{}') : (yeuCauJson || {});
    const loai = yc.loai === 'may' ? 'may' : yc.loai === 'nguoi' ? 'nguoi' : '';
    const k = khoaTenMayNguoi_(yc.cu);
    const moi = String(yc.moi == null ? '' : yc.moi).normalize('NFC').replace(/\s+/g, ' ').trim();
    const cdId = String(yc.congDoanId == null ? '' : yc.congDoanId);

    if (!loai) throw new Error('Thiếu loại đổi tên (máy hay người)');
    if (!k) throw new Error('Thiếu tên cũ');
    if (!moi) throw new Error('Tên mới không được để trống');
    if (loai === 'may' && !cdId) throw new Error('Đổi tên máy phải kèm công đoạn');
    const truong = loai === 'may' ? 'may' : 'nguoiThucHien';

    const res = await db.prepare("SELECT id, may, nguoiThucHien, congDoanId, rows_json FROM BaoCao").all();
    const rows = res.results || [];
    const trung = (v) => v !== '' && v != null && khoaTenMayNguoi_(v) === k && String(v) !== moi;
    const nhatKy = [];
    const updateItems = [];
    const luc = formatVnIso(new Date());
    let soMauDoi = 0;
    let loiDoc = 0;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (loai === 'may' && String(row.congDoanId || '') !== cdId) continue;
      let co = false;
      const oCu = row[truong];
      let oMoi = oCu;
      if (trung(oCu)) {
        oMoi = moi;
        co = true;
      }

      const rowsCu = String(row.rows_json || '');
      let rowsMoi = rowsCu;
      if (rowsCu) {
        let arr = null;
        try { arr = JSON.parse(rowsCu); } catch (e) { loiDoc++; }
        if (Array.isArray(arr)) {
          let coDong = false;
          for (let j = 0; j < arr.length; j++) {
            if (arr[j] && trung(arr[j][truong])) {
              arr[j][truong] = moi;
              coDong = true;
              soMauDoi++;
            }
          }
          if (coDong) {
            rowsMoi = JSON.stringify(arr);
            co = true;
          }
        }
      }

      if (co) {
        nhatKy.push([
          luc, ph.ten, loai, cdId, String(yc.cu), moi, row.id, String(row.id),
          oCu == null ? '' : String(oCu), rowsCu
        ]);
        updateItems.push({ id: row.id, oMoi, rowsMoi });
      }
    }

    if (rows.length < 1) return { ok: true, soPhieuDoi: 0, soMauDoi: 0, soPhieu: 0 };
    if (!nhatKy.length) return { ok: true, soPhieuDoi: 0, soMauDoi: 0, soPhieu: rows.length, loiDoc };

    const batchStmts = [];
    for (const nk of nhatKy) {
      batchStmts.push(
        db.prepare(`
          INSERT INTO NhatKyDoiTen (luc, nguoi, loai, congDoanId, tenCu, tenMoi, phieuId, dong, oPhieuCu, rows_json_cu)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(...nk)
      );
    }
    for (const item of updateItems) {
      batchStmts.push(
        db.prepare(`UPDATE BaoCao SET ${truong} = ?, rows_json = ?, _capNhat = ? WHERE id = ?`).bind(
          item.oMoi, item.rowsMoi, Date.now(), item.id
        )
      );
    }

    const CHUNK = 50;
    for (let i = 0; i < batchStmts.length; i += CHUNK) {
      await db.batch(batchStmts.slice(i, i + CHUNK));
    }

    return {
      ok: true,
      soPhieuDoi: nhatKy.length,
      soMauDoi,
      soPhieu: rows.length,
      loiDoc
    };
  } catch (err) {
    return loiRa(err);
  }
}

async function baoDamBaselineSoLotBtp_(db, settings) {
  const marker = await db.prepare("SELECT phieuId FROM SoLotBTP WHERE phieuId = ?").bind(PHIEU_DANH_DAU_SOLOT_BTP).first();
  if (marker) return;
  const [resLot, resBc] = await Promise.all([
    db.prepare("SELECT * FROM SoLotBTP").all(),
    db.prepare("SELECT * FROM BaoCao").all()
  ]);
  const dsCap = resLot.results || [];
  const dsPhieu = (resBc.results || []).map(rowToEntry);
  const kh = keHoachDoiChieuSoLotBtp_(dsPhieu, settings, dsCap);
  const stmts = kh.them.map(r => db.prepare(`
    INSERT OR IGNORE INTO SoLotBTP (
      phieuId, khoa, maNhom, nhomId, ngayLamViec, ca,
      soThuTu, soLotTuDong, soLotLuu, nguon, capLuc
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'lich_su', ?)
  `).bind(
    r.phieuId, r.khoa, r.maNhom, r.nhomId, r.ngayLamViec, r.ca,
    r.soThuTu, r.soLotTuDong, r.soLotLuu, r.capLuc
  ));
  stmts.push(db.prepare(`
    INSERT OR IGNORE INTO SoLotBTP (
      phieuId, khoa, maNhom, nhomId, ngayLamViec, ca,
      soThuTu, soLotTuDong, soLotLuu, nguon, capLuc
    ) VALUES (?, '__MARKER__', '', '', '', '', 0, '', '', 'marker', ?)
  `).bind(PHIEU_DANH_DAU_SOLOT_BTP, Date.now()));
  const CHUNK = 50;
  for (let i = 0; i < stmts.length; i += CHUNK) {
    await db.batch(stmts.slice(i, i + CHUNK));
  }
}

/**
 * duKienSoLotBtp(pt, chuoiJSON): Xem trước số Lot BTP tiếp theo
 */
export async function duKienSoLotBtp(db, pt, chuoiJSON) {
  try {
    await canhCua(db, pt, 'duKienSoLotBtp');
    const y = typeof chuoiJSON === 'string' ? JSON.parse(chuoiJSON || '{}') : (chuoiJSON || {});
    const cd = await docCaiDat(db);
    const settings = cd && cd.value ? JSON.parse(cd.value) : null;
    if (!settings) throw new Error('Chưa có CaiDat để nhận diện mã nhóm BTP');

    const nhom = nhomSoLotBtpTheoId_(settings, y.nhomId);
    if (!nhom) return { ok: true, apDung: false };

    const khoa = khoaDaySoLotBtp_(nhom.ma, y.ngayKiem, y.ca);
    if (!khoa) throw new Error('Thiếu ngày làm việc hoặc ca hợp lệ');

    await baoDamBaselineSoLotBtp_(db, settings);

    if (y.phieuId) {
      const cu = await db.prepare("SELECT * FROM SoLotBTP WHERE phieuId = ?").bind(y.phieuId).first();
      if (cu) {
        return { ok: true, apDung: true, soLot: giaTriSoLotBtpHienHanh_(cu), khoa: cu.khoa, capMoi: false };
      }
    }

    const rowMax = await db.prepare("SELECT MAX(soThuTu) as maxStt FROM SoLotBTP WHERE khoa = ?").bind(khoa).first();
    const max = (rowMax && rowMax.maxStt) ? Number(rowMax.maxStt) : 0;
    const stt = max + 1;
    const soLot = dinhDangSoLotBtp_(y.ca, stt);
    return { ok: true, apDung: true, soLot: soLot, khoa: khoa, capMoi: false };
  } catch (err) {
    return loiRa(err);
  }
}

/**
 * xuatSoLotBtp(pt): Xuất toàn bộ sổ cấp số Lot BTP
 */
export async function xuatSoLotBtp(db, pt) {
  try {
    await canhCua(db, pt, 'xuatSoLotBtp');
    const cd = await docCaiDat(db);
    const settings = cd && cd.value ? JSON.parse(cd.value) : null;
    if (settings) await baoDamBaselineSoLotBtp_(db, settings);
    const rows = await db.prepare("SELECT * FROM SoLotBTP ORDER BY khoa ASC, soThuTu ASC").all();
    return { ok: true, ds: rows.results || [] };
  } catch (err) {
    return loiRa(err);
  }
}

/**
 * doiChieuSoLotBtp(pt, chuoiJSON): Đối chiếu phiếu trong BaoCao với sổ SoLotBTP
 */
export async function doiChieuSoLotBtp(db, pt, chuoiJSON) {
  try {
    await canhCua(db, pt, 'doiChieuSoLotBtp');
    const y = typeof chuoiJSON === 'string' ? JSON.parse(chuoiJSON || '{}') : (chuoiJSON || {});
    const apDung = y.apDung === true;

    const cd = await docCaiDat(db);
    const settings = cd && cd.value ? JSON.parse(cd.value) : null;
    if (!settings) throw new Error('Chưa có CaiDat để nhận diện mã nhóm BTP');

    const resLot = await db.prepare("SELECT * FROM SoLotBTP").all();
    const dsCap = resLot.results || [];

    const resBc = await db.prepare("SELECT * FROM BaoCao").all();
    const dsPhieu = (resBc.results || []).map(rowToEntry);

    const kh = keHoachDoiChieuSoLotBtp_(dsPhieu, settings, dsCap);
    const bc = tomTatDoiChieuSoLotBtp_(kh);

    if (!apDung) return { ok: true, apDung: false, baoCao: bc };

    chanKhiKhongDoiChieuDuoc_(kh);

    if (kh.them.length > 0) {
      const stmts = kh.them.map(r => db.prepare(`
        INSERT INTO SoLotBTP (
          phieuId, khoa, maNhom, nhomId, ngayLamViec, ca,
          soThuTu, soLotTuDong, soLotLuu, nguon, capLuc
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        r.phieuId, r.khoa, r.maNhom, r.nhomId, r.ngayLamViec, r.ca,
        r.soThuTu, r.soLotTuDong, r.soLotLuu, r.nguon, r.capLuc
      ));

      const CHUNK = 50;
      for (let i = 0; i < stmts.length; i += CHUNK) {
        await db.batch(stmts.slice(i, i + CHUNK));
      }
    }

    return { ok: true, apDung: true, daGhiSo: kh.them.length, baoCao: bc };
  } catch (err) {
    return loiRa(err);
  }
}
