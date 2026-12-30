/**
 * HANDLER MAY GIA CÔNG (V2 — TINH GỌN & HỢP NHẤT)
 * Đã lược bỏ: _luuTru, mayDongPO, mayMoPhieu, MayNhatKyPO, mayLayAnh, mayLuuAnh, mayXoaAnh.
 * Gộp cài đặt May vào chung bảng CaiDat (khoa = 'qc-may-settings', fallback 'qc-settings').
 */

import { kyChamDiemMay, TIEN_TO_CHAM_DIEM_MAY, tinhDiemMay } from '../core/chamDiemMay.js';
import { canhCua } from '../io/auth.js';
import { loiRa } from '../core/loi.js';
import { chChuanPhieuMay_, chChuanCaiDatMay_, chApDanhMucLoi_ } from '../core/chuanHoa/maLoi.js';
import { chTraLoiHienHanh_, chGhiDeXuatLoi_ } from '../core/chuanHoa/khiLuu.js';

function mayNum_(v) { const n = Number(v); return isNaN(n) ? 0 : n; }

function thangVn_(d) {
  const vn = new Date(d.getTime() + 7 * 3600 * 1000);
  return vn.getUTCFullYear() + '-' + String(vn.getUTCMonth() + 1).padStart(2, '0');
}

export function mayToDateStr_(v) {
  if (!v && v !== 0) return '';
  return String(v).trim();
}

export function mayToPeriodStr_(v) {
  if (!v && v !== 0) return '';
  const s = String(v).trim();
  if (/^\d{4}-\d{2}$/.test(s)) return s;
  const d = new Date(s);
  if (!isNaN(d.getTime())) return thangVn_(d);
  return s;
}

export function ltKyMay_(ky, ngay) {
  const k = mayToPeriodStr_(ky);
  if (/^\d{4}-\d{2}$/.test(k)) return k;
  const d = mayToDateStr_(ngay);
  return /^\d{4}-\d{2}-\d{2}/.test(d) ? d.slice(0, 7) : '';
}

export function mayEntryToRowMap(e) {
  const acc = Array.isArray(e.aqlAccept) ? e.aqlAccept : [0, 0, 0];
  const txt = function (list) {
    return (list || []).filter(function (d) {
      return d && (d.ten || d.soLuong);
    }).map(function (d) {
      return d.ten + (d.soLuong ? ' (' + d.soLuong + ')' : '');
    }).join('; ');
  };

  const toNum = (v) => (v === '' || v === null || v === undefined) ? 0 : Number(v);
  const toStr = (v) => (v === null || v === undefined) ? '' : String(v);

  return {
    id: String(e.id),
    ngayKiemTra: toStr(e.ngayKiemTra),
    ky: toStr(e.ky),
    qcKiem: toStr(e.qcKiem),
    tenGiaCong: toStr(e.tenGiaCong),
    poSo: toStr(e.poSo),
    tenHang: toStr(e.tenHang),
    slGiaoHang: toNum(e.slGiaoHang),
    slMauKiem: toNum(e.slMauKiem),
    aqlLevel: toStr(e.aqlLevel || '1.5 / 2.5 / 4'),
    acceptNT: toNum(acc[0]),
    acceptNang: toNum(acc[1]),
    acceptNhe: toNum(acc[2]),
    loiNghiemTrongText: txt(e.loiNghiemTrong),
    tongNT: toNum(e.tongNT),
    loiNangText: txt(e.loiNang),
    tongN: toNum(e.tongN),
    loiNheText: txt(e.loiNhe),
    tongNhe: toNum(e.tongNhe),
    tongLoi: toNum(e.tongLoi),
    tyLeLoi: Math.round(toNum(e.tyLeLoi) * 10) / 10,
    canhBaoMau: toStr(e.canhBaoMau || ''),
    ketQua: toStr(e.ketQua),
    xepLoai: toStr(e.xepLoai),
    isRecheck: (e.isRecheck === true || String(e.isRecheck).toUpperCase() === 'X' || String(e.isRecheck) === 'true' || e.isRecheck === 1) ? 1 : 0,
    recheckOfId: toStr(e.recheckOfId || ''),
    ghiChu: toStr(e.ghiChu || ''),
    photoCount: 0,
    creatorUserId: toStr(e.creatorUserId || ''),
    createdAt: mayNum_(e.createdAt),
    aqlOverride: e.aqlOverride ? JSON.stringify(e.aqlOverride) : '',
    trangThai: '1',
    lyDoDoiKetQua: toStr(e.lyDoDoiKetQua || ''),
    _capNhat: Date.now()
  };
}

export function buildMayBaoCaoUpsert(db, p) {
  const sql = `
    INSERT INTO MayBaoCao (
      id, ngayKiemTra, ky, qcKiem, tenGiaCong, poSo, tenHang, slGiaoHang, slMauKiem, aqlLevel,
      acceptNT, acceptNang, acceptNhe, loiNghiemTrongText, tongNT, loiNangText, tongN,
      loiNheText, tongNhe, tongLoi, tyLeLoi, canhBaoMau, ketQua, xepLoai, isRecheck,
      recheckOfId, ghiChu, photoCount, creatorUserId, createdAt, aqlOverride, trangThai,
      lyDoDoiKetQua, _capNhat
    ) VALUES (
      ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?
    )
    ON CONFLICT(id) DO UPDATE SET
      ngayKiemTra = excluded.ngayKiemTra,
      ky = excluded.ky,
      qcKiem = excluded.qcKiem,
      tenGiaCong = excluded.tenGiaCong,
      poSo = excluded.poSo,
      tenHang = excluded.tenHang,
      slGiaoHang = excluded.slGiaoHang,
      slMauKiem = excluded.slMauKiem,
      aqlLevel = excluded.aqlLevel,
      acceptNT = excluded.acceptNT,
      acceptNang = excluded.acceptNang,
      acceptNhe = excluded.acceptNhe,
      loiNghiemTrongText = excluded.loiNghiemTrongText,
      tongNT = excluded.tongNT,
      loiNangText = excluded.loiNangText,
      tongN = excluded.tongN,
      loiNheText = excluded.loiNheText,
      tongNhe = excluded.tongNhe,
      tongLoi = excluded.tongLoi,
      tyLeLoi = excluded.tyLeLoi,
      canhBaoMau = excluded.canhBaoMau,
      ketQua = excluded.ketQua,
      xepLoai = excluded.xepLoai,
      isRecheck = excluded.isRecheck,
      recheckOfId = excluded.recheckOfId,
      ghiChu = excluded.ghiChu,
      photoCount = excluded.photoCount,
      creatorUserId = excluded.creatorUserId,
      createdAt = excluded.createdAt,
      aqlOverride = excluded.aqlOverride,
      trangThai = excluded.trangThai,
      lyDoDoiKetQua = excluded.lyDoDoiKetQua,
      _capNhat = excluded._capNhat
  `;

  return db.prepare(sql).bind(
    p.id, p.ngayKiemTra, p.ky, p.qcKiem, p.tenGiaCong, p.poSo, p.tenHang, p.slGiaoHang, p.slMauKiem, p.aqlLevel,
    p.acceptNT, p.acceptNang, p.acceptNhe, p.loiNghiemTrongText, p.tongNT, p.loiNangText, p.tongN,
    p.loiNheText, p.tongNhe, p.tongLoi, p.tyLeLoi, p.canhBaoMau, p.ketQua, p.xepLoai, p.isRecheck,
    p.recheckOfId, p.ghiChu, p.photoCount, p.creatorUserId, p.createdAt, p.aqlOverride, p.trangThai,
    p.lyDoDoiKetQua, p._capNhat
  );
}

export async function mayDocEntriesAll(db) {
  const rowsRes = await db.prepare("SELECT * FROM MayBaoCao ORDER BY ngayKiemTra DESC, createdAt DESC").all();
  const mainRows = rowsRes.results || [];
  if (mainRows.length === 0) return [];

  const loiRes = await db.prepare("SELECT id, mucDo, tenLoi, soLuong FROM MayLoi").all();
  const loiList = loiRes.results || [];
  const byId = {};
  for (let i = 0; i < loiList.length; i++) {
    const r = loiList[i];
    const key = String(r.id);
    if (!byId[key]) byId[key] = { NghiemTrong: [], Nang: [], Nhe: [] };
    const muc = String(r.mucDo || '').trim();
    if (!byId[key][muc]) continue;
    byId[key][muc].push({ ten: String(r.tenLoi || ''), soLuong: Number(r.soLuong) || 0 });
  }

  return mainRows.map(function (m) {
    const d = byId[String(m.id)] || { NghiemTrong: [], Nang: [], Nhe: [] };
    let override = null;
    if (m.aqlOverride) {
      try { override = JSON.parse(m.aqlOverride); } catch (e) {}
    }
    return {
      id: String(m.id),
      ngayKiemTra: mayToDateStr_(m.ngayKiemTra),
      ky: String(m.ky || ''),
      qcKiem: String(m.qcKiem || ''),
      tenGiaCong: String(m.tenGiaCong || ''),
      poSo: String(m.poSo || ''),
      tenHang: String(m.tenHang || ''),
      slGiaoHang: Number(m.slGiaoHang) || 0,
      slMauKiem: Number(m.slMauKiem) || 0,
      aqlLevel: String(m.aqlLevel || '1.5 / 2.5 / 4'),
      aqlAccept: [Number(m.acceptNT) || 0, Number(m.acceptNang) || 0, Number(m.acceptNhe) || 0],
      aqlOverride: override,
      loiNghiemTrong: d.NghiemTrong,
      loiNang: d.Nang,
      loiNhe: d.Nhe,
      tongNT: Number(m.tongNT) || 0,
      tongN: Number(m.tongN) || 0,
      tongNhe: Number(m.tongNhe) || 0,
      tongLoi: Number(m.tongLoi) || 0,
      tyLeLoi: Number(m.tyLeLoi) || 0,
      canhBaoMau: String(m.canhBaoMau || ''),
      ketQua: String(m.ketQua || ''),
      xepLoai: String(m.xepLoai || ''),
      isRecheck: m.isRecheck === 1 || m.isRecheck === true || String(m.isRecheck).toUpperCase() === 'X',
      recheckOfId: String(m.recheckOfId || ''),
      ghiChu: String(m.ghiChu || ''),
      photoCount: 0,
      creatorUserId: String(m.creatorUserId || ''),
      createdAt: Number(m.createdAt) || 0,
      trangThai: 1,
      lyDoDoiKetQua: String(m.lyDoDoiKetQua || '')
    };
  });
}

export async function mayDocPlan(db) {
  const rows = await db.prepare("SELECT id, tenGiaCong, ky, poSo, slDangKy, slDieuChinh, ghiChu FROM MayKeHoach").all();
  return (rows.results || []).map(p => ({
    id: String(p.id || ''),
    tenGiaCong: String(p.tenGiaCong || ''),
    ky: mayToPeriodStr_(p.ky),
    poSo: String(p.poSo || ''),
    slDangKy: Number(p.slDangKy) || 0,
    slDieuChinh: Number(p.slDieuChinh) || 0,
    ghiChu: String(p.ghiChu || '')
  }));
}

export async function mayDocSettings(db) {
  let row = await db.prepare("SELECT giaTri FROM CaiDat WHERE khoa IN ('qc-may-settings', 'qc-settings') ORDER BY khoa DESC LIMIT 1").first();
  if (!row || !row.giaTri) {
    try {
      const legacy = await db.prepare("SELECT giaTri FROM MayCaiDat WHERE khoa = 'qc-settings'").first();
      if (legacy && legacy.giaTri) {
        await db.prepare("INSERT OR REPLACE INTO CaiDat (khoa, giaTri) VALUES ('qc-may-settings', ?)").bind(legacy.giaTri).run();
        row = legacy;
      }
    } catch (e) {}
  }
  if (!row || !row.giaTri) return null;
  try {
    return JSON.parse(row.giaTri);
  } catch (e) {
    return null;
  }
}

export async function mayLuuSettingsNoiBo(db, settingsObjOrStr) {
  const str = typeof settingsObjOrStr === 'string' ? settingsObjOrStr : JSON.stringify(settingsObjOrStr);
  const cleaned = chChuanCaiDatMay_(str);
  await db.prepare("INSERT OR REPLACE INTO CaiDat (khoa, giaTri) VALUES ('qc-may-settings', ?)").bind(cleaned).run();
  return cleaned;
}

export async function mayDuLieuKhoiDong(db) {
  const entries = await mayDocEntriesAll(db);
  const plan = await mayDocPlan(db);
  const settings = chApDanhMucLoi_(await mayDocSettings(db), await chTraLoiHienHanh_(db));
  return {
    entries,
    plan,
    settings,
    poLog: []
  };
}

/**
 * 1. mayKhoiDong(pt)
 */
export async function mayKhoiDong(db, pt) {
  try {
    await canhCua(db, pt, 'mayKhoiDong');
    const data = await mayDuLieuKhoiDong(db);
    return {
      ok: true,
      ...data
    };
  } catch (err) {
    return loiRa(err);
  }
}

/**
 * 2. mayDocEntries(pt)
 */
export async function mayDocEntries(db, pt) {
  try {
    await canhCua(db, pt, 'mayDocEntries');
    return await mayDocEntriesAll(db);
  } catch (err) {
    return loiRa(err);
  }
}

/**
 * 3. mayLuuPhieu(pt, entryJson)
 */
export async function mayLuuPhieu(db, pt, entryJson) {
  try {
    await canhCua(db, pt, 'mayLuuPhieu');
    const raw = typeof entryJson === 'string' ? JSON.parse(entryJson) : entryJson;
    const entry = chChuanPhieuMay_(raw, await chTraLoiHienHanh_(db));
    if (!entry.id) throw new Error('Phiếu May thiếu mã phiếu id');

    const p = mayEntryToRowMap(entry);
    const saveMainStmt = buildMayBaoCaoUpsert(db, p);
    const deleteLoiStmt = db.prepare("DELETE FROM MayLoi WHERE id = ?").bind(entry.id);

    const batch = [saveMainStmt, deleteLoiStmt];

    const pushLoi = (mucDo, list) => {
      (list || []).forEach(d => {
        if (!d || (!d.ten && !d.soLuong)) return;
        batch.push(
          db.prepare("INSERT INTO MayLoi (id, mucDo, tenLoi, soLuong) VALUES (?, ?, ?, ?)").bind(
            entry.id, mucDo, String(d.ten || ''), Number(d.soLuong) || 0
          )
        );
      });
    };

    pushLoi('NghiemTrong', entry.loiNghiemTrong);
    pushLoi('Nang', entry.loiNang);
    pushLoi('Nhe', entry.loiNhe);

    await db.batch(batch);

    try { await chGhiDeXuatLoi_(db, entry); } catch (eDx) { console.log('DeXuatLoi: ' + eDx); }

    return { ok: true, id: entry.id, entry };
  } catch (err) {
    return loiRa(err);
  }
}

/**
 * 4. mayLuuPhieuHangLoat(pt, danhSachJSON)
 */
export async function mayLuuPhieuHangLoat(db, pt, danhSachJSON) {
  try {
    await canhCua(db, pt, 'mayLuuPhieuHangLoat');
    const ds = typeof danhSachJSON === 'string' ? JSON.parse(danhSachJSON) : danhSachJSON;
    if (!Array.isArray(ds)) throw new Error('Danh sách phiếu phải là mảng');

    const tra = await chTraLoiHienHanh_(db);
    for (const item of ds) {
      const entry = chChuanPhieuMay_(item, tra);
      const p = mayEntryToRowMap(entry);
      const saveMainStmt = buildMayBaoCaoUpsert(db, p);
      const deleteLoiStmt = db.prepare("DELETE FROM MayLoi WHERE id = ?").bind(entry.id);

      const batch = [saveMainStmt, deleteLoiStmt];
      const pushLoi = (mucDo, list) => {
        (list || []).forEach(d => {
          if (!d || (!d.ten && !d.soLuong)) return;
          batch.push(
            db.prepare("INSERT INTO MayLoi (id, mucDo, tenLoi, soLuong) VALUES (?, ?, ?, ?)").bind(
              entry.id, mucDo, String(d.ten || ''), Number(d.soLuong) || 0
            )
          );
        });
      };

      pushLoi('NghiemTrong', entry.loiNghiemTrong);
      pushLoi('Nang', entry.loiNang);
      pushLoi('Nhe', entry.loiNhe);

      await db.batch(batch);
    }

    return { ok: true, count: ds.length, soLuuTru: 0 };
  } catch (err) {
    return loiRa(err);
  }
}

/**
 * 5. mayGopCachViet(pt, mapJson)
 */
export async function mayGopCachViet(db, pt, mapJson) {
  try {
    await canhCua(db, pt, 'mayGopCachViet');
    const m = typeof mapJson === 'string' ? JSON.parse(mapJson) : mapJson;
    const mPO = (m && m.po) || {};
    const mGC = (m && m.giaCong) || {};
    const stmtsChamDiem = await mayGopChamDiem_(db, mGC);

    let oPO = 0, oGiaCong = 0, keHoach = 0, danhMuc = 0;

    // 1. Quét MayBaoCao
    const rows = await db.prepare("SELECT id, tenGiaCong, poSo FROM MayBaoCao").all();
    const stmtsMay = [];

    const doiTheoMap = (giaTri, map) => {
      const cu = (giaTri === null || giaTri === undefined) ? '' : String(giaTri);
      if (!Object.prototype.hasOwnProperty.call(map, cu)) return null;
      const moi = String(map[cu]);
      return moi === cu ? null : moi;
    };

    for (const r of (rows.results || [])) {
      let doiGC = false, doiPO = false;
      let newGC = r.tenGiaCong, newPO = r.poSo;

      const gcMoi = doiTheoMap(r.tenGiaCong, mGC);
      if (gcMoi !== null) {
        newGC = gcMoi;
        doiGC = true;
        oGiaCong++;
      }

      const poMoi = doiTheoMap(r.poSo, mPO);
      if (poMoi !== null) {
        newPO = poMoi;
        doiPO = true;
        oPO++;
      }

      if (doiGC || doiPO) {
        stmtsMay.push(
          db.prepare("UPDATE MayBaoCao SET tenGiaCong = ?, poSo = ?, _capNhat = ? WHERE id = ?").bind(
            newGC, newPO, Date.now(), r.id
          )
        );
      }
    }

    // 2. Quét MayKeHoach
    const planRows = await db.prepare("SELECT id, tenGiaCong, poSo FROM MayKeHoach").all();
    const stmtsPlan = [];

    for (const p of (planRows.results || [])) {
      let doiGC = false, doiPO = false;
      let newGC = p.tenGiaCong, newPO = p.poSo;

      const gcMoi = doiTheoMap(p.tenGiaCong, mGC);
      if (gcMoi !== null) {
        newGC = gcMoi;
        doiGC = true;
        keHoach++;
      }

      const poMoi = doiTheoMap(p.poSo, mPO);
      if (poMoi !== null) {
        newPO = poMoi;
        doiPO = true;
        keHoach++;
      }

      if (doiGC || doiPO) {
        stmtsPlan.push(
          db.prepare("UPDATE MayKeHoach SET tenGiaCong = ?, poSo = ? WHERE id = ?").bind(
            newGC, newPO, p.id
          )
        );
      }
    }

    // 3. Quét Danh mục cài đặt
    const stmtsCaiDat = [];
    const s = await mayDocSettings(db);
    if (s && Array.isArray(s.contractors) && s.contractors.length) {
      const moi = [], daCo = Object.create(null);
      for (let i = 0; i < s.contractors.length; i++) {
        const ten = String(s.contractors[i]);
        const sau = Object.prototype.hasOwnProperty.call(mGC, ten) ? String(mGC[ten]) : ten;
        if (sau !== ten) danhMuc++;
        if (!daCo[sau]) {
          daCo[sau] = true;
          moi.push(sau);
        }
      }
      if (danhMuc) {
        moi.sort();
        s.contractors = moi;
        stmtsCaiDat.push(db.prepare("INSERT OR REPLACE INTO CaiDat (khoa, giaTri) VALUES ('qc-may-settings', ?)")
          .bind(chChuanCaiDatMay_(JSON.stringify(s))));
      }
    }

    const allStmts = [...stmtsMay, ...stmtsPlan];
    const CHUNK = 50;
    let i = 0;
    for (; i + CHUNK < allStmts.length; i += CHUNK) {
      await db.batch(allStmts.slice(i, i + CHUNK));
    }
    const batchCuoi = [...allStmts.slice(i), ...stmtsCaiDat, ...stmtsChamDiem];
    if (batchCuoi.length) await db.batch(batchCuoi);

    return {
      ok: true,
      oPO,
      oGiaCong,
      keHoach,
      danhMuc,
      oLuuTru: 0
    };
  } catch (err) {
    return loiRa(err);
  }
}

/**
 * 6. mayXoaPhieu(pt, id)
 */
export async function mayXoaPhieu(db, pt, id) {
  try {
    await canhCua(db, pt, 'mayXoaPhieu');
    const cleanId = String(id || '').trim();
    if (!cleanId) return { ok: true, id: cleanId };

    await db.batch([
      db.prepare("DELETE FROM MayBaoCao WHERE id = ?").bind(cleanId),
      db.prepare("DELETE FROM MayLoi WHERE id = ?").bind(cleanId)
    ]);
    return { ok: true, id: cleanId };
  } catch (err) {
    return loiRa(err);
  }
}

/**
 * 7. mayLuuKeHoach(pt, planJson)
 */
export async function mayLuuKeHoach(db, pt, planJson) {
  try {
    await canhCua(db, pt, 'mayLuuKeHoach');
    const plan = Array.isArray(planJson) ? planJson : JSON.parse(planJson);

    const batch = [db.prepare("DELETE FROM MayKeHoach")];
    if (Array.isArray(plan) && plan.length) {
      for (const p of plan) {
        batch.push(
          db.prepare("INSERT OR REPLACE INTO MayKeHoach (id, tenGiaCong, ky, poSo, slDangKy, slDieuChinh, ghiChu) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(
            String(p.id || ''),
            String(p.tenGiaCong || ''),
            String(p.ky || ''),
            String(p.poSo || ''),
            Number(p.slDangKy) || 0,
            Number(p.slDieuChinh) || 0,
            String(p.ghiChu || '')
          )
        );
      }
    }

    await db.batch(batch);
    return { ok: true };
  } catch (err) {
    return loiRa(err);
  }
}

function maXuongChamDiem_(ten) {
  return encodeURIComponent(ten.trim().normalize('NFC').toUpperCase());
}

async function mayGopChamDiem_(db, doiTen) {
  const tenMoiTheoMa = new Map(Object.entries(doiTen).map(([cu, moi]) =>
    [maXuongChamDiem_(cu), String(moi).trim()]));
  if (!tenMoiTheoMa.size) return [];

  const prefix = TIEN_TO_CHAM_DIEM_MAY;
  const { results: rows } = await db.prepare('SELECT khoa, giaTri FROM CaiDat WHERE khoa >= ? AND khoa < ? ORDER BY khoa')
    .bind(prefix, prefix.slice(0, -1) + ';').all();
  const banGhiTheoKhoaMoi = new Map();
  const khoaCu = new Set();
  const tenChuanTheoKhoa = new Map();

  for (const row of rows) {
    const tach = row.khoa.indexOf(':', prefix.length);
    if (tach === -1) continue;
    const khoaKy = row.khoa.slice(0, tach);
    if (!kyChamDiemMay(khoaKy)) continue;

    const maCu = row.khoa.slice(tach + 1);
    const diem = JSON.parse(row.giaTri);
    const tenMoi = tenMoiTheoMa.get(maCu) ?? diem.ten;
    const khoaMoi = khoaKy + ':' + maXuongChamDiem_(tenMoi);
    if (tenMoi !== diem.ten || khoaMoi !== row.khoa) {
      if (!tenMoi || tenMoi.length > 200 || /[\x00-\x1f\x7f]/.test(tenMoi)) {
        throw new Error('Tên đơn vị sản xuất không hợp lệ.');
      }
      khoaCu.add(row.khoa);
      tenChuanTheoKhoa.set(khoaMoi, tenMoi);
    }

    const moiNhat = banGhiTheoKhoaMoi.get(khoaMoi);
    const cungLuc = diem.capNhatLuc === moiNhat?.diem.capNhatLuc;
    if (!moiNhat || diem.capNhatLuc > moiNhat.diem.capNhatLuc || (cungLuc && khoaMoi === row.khoa)) {
      banGhiTheoKhoaMoi.set(khoaMoi, { diem });
    }
  }

  if (!tenChuanTheoKhoa.size) return [];
  const xoa = [...khoaCu].filter(khoa => !tenChuanTheoKhoa.has(khoa));
  const ghi = [...tenChuanTheoKhoa].map(([khoa, ten]) =>
    [khoa, JSON.stringify({ ...banGhiTheoKhoaMoi.get(khoa).diem, ten })]);
  return [
    db.prepare('DELETE FROM CaiDat WHERE khoa IN (SELECT value FROM json_each(?))').bind(JSON.stringify(xoa)),
    db.prepare(`INSERT OR REPLACE INTO CaiDat (khoa, giaTri)
      SELECT json_extract(value, '$[0]'), json_extract(value, '$[1]') FROM json_each(?)`).bind(JSON.stringify(ghi))
  ];
}

// Lưu mỗi xưởng theo kỳ bằng một khóa riêng để các lượt lưu độc lập không ghi đè nhau.
export async function mayDocChamDiem(db, khoa) {
  const prefix = khoa + ':';
  const rows = await db.prepare('SELECT giaTri FROM CaiDat WHERE khoa >= ? AND khoa < ? ORDER BY khoa')
    .bind(prefix, khoa + ';').all();
  return (rows.results || []).map(row => JSON.parse(row.giaTri));
}

export async function mayGhiChamDiem(db, khoa, giaTri, nguoi) {
  const duLieu = typeof giaTri === 'string' ? JSON.parse(giaTri) : giaTri;
  const ten = typeof duLieu?.ten === 'string' ? duLieu.ten.trim() : '';
  if (!ten || ten.length > 200 || /[\x00-\x1f\x7f]/.test(ten)) {
    throw new Error('Tên đơn vị sản xuất không hợp lệ.');
  }

  const ketQua = tinhDiemMay(duLieu);
  const banGhi = { ten, ...ketQua, capNhatLuc: Date.now(), capNhatBoi: nguoi };
  const khoaXuong = khoa + ':' + maXuongChamDiem_(ten);
  await db.prepare('INSERT OR REPLACE INTO CaiDat (khoa, giaTri) VALUES (?, ?)')
    .bind(khoaXuong, JSON.stringify(banGhi)).run();
}

/**
 * 8. mayCaiDat(pt, settingsJson)
 */
export async function mayCaiDat(db, pt, settingsJson) {
  try {
    await canhCua(db, pt, 'mayCaiDat');
    await mayLuuSettingsNoiBo(db, settingsJson);
    return { ok: true };
  } catch (err) {
    return loiRa(err);
  }
}
