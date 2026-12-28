/**
 * ROUTER RPC CHO CLOUDFLARE PAGES FUNCTIONS (V2 — TINH GỌN & HỢP NHẤT)
 * Nhận POST /api/rpc { fn: string, args: array }
 * Trả về { v: result } hoặc { __nem: true, thongDiep: message }
 */

import {
  dangNhap,
  lamMoiPhien,
  dangXuat,
  doiPinCuaToi,
  luuTaiKhoan,
  xoaTaiKhoan
} from '../../src/handlers/taiKhoan.js';

import {
  khoiDong,
  kvGet,
  kvSet,
  kvDelete,
  luuPhieu,
  xoaPhieuHan,
  xoaPhieuHangLoat,
  moChotPhieu,
  gopPoBaoCao,
  doiTenMayNguoi,
  duKienSoLotBtp,
  xuatSoLotBtp,
  doiChieuSoLotBtp
} from '../../src/handlers/nvl.js';

import {
  mayKhoiDong,
  mayLuuPhieu,
  mayLuuPhieuHangLoat,
  mayGopCachViet,
  mayXoaPhieu,
  mayLuuKeHoach,
  mayCaiDat
} from '../../src/handlers/may.js';

import {
  danhSachTaiLieu,
  batDauTaiTaiLieu,
  themKhucTaiLieu,
  ketThucTaiTaiLieu,
  docKhucTaiLieu,
  xoaTaiLieu
} from '../../src/handlers/taiLieu.js';

import {
  layHoSo,
  luuHoSo,
  xoaHoSo,
  danhSachTapTinHoSo
} from '../../src/handlers/hoSo.js';

const HANDLERS = {
  // --- Phân hệ Xác thực & Tài khoản (6 RPC) ---
  dangNhap: (db, args) => dangNhap(db, args[0], args[1]),
  lamMoiPhien: (db, args) => lamMoiPhien(db, args[0]),
  dangXuat: (db, args) => dangXuat(db, args[0]),
  doiPinCuaToi: (db, args) => doiPinCuaToi(db, args[0], args[1], args[2]),
  luuTaiKhoan: (db, args) => luuTaiKhoan(db, args[0], args[1], args[2], args[3], args[4]),
  xoaTaiKhoan: (db, args) => xoaTaiKhoan(db, args[0], args[1]),

  // --- Khởi động & Key-Value cơ sở (4 RPC) ---
  khoiDong: (db, args) => khoiDong(db, args[0]),
  kvGet: (db, args, env) => kvGet(db, args[0], args[1], args[2], args[3], env),
  kvSet: (db, args, env) => kvSet(db, args[0], args[1], args[2], args[3], env),
  kvDelete: (db, args, env) => kvDelete(db, args[0], args[1], args[2], env),

  // --- NVL, Công đoạn & Phiếu kiểm (6 RPC) ---
  luuPhieu: (db, args) => luuPhieu(db, args[0], args[1]),
  xoaPhieuHan: (db, args) => xoaPhieuHan(db, args[0], args[1]),
  xoaPhieuHangLoat: (db, args) => xoaPhieuHangLoat(db, args[0], args[1]),
  moChotPhieu: (db, args) => moChotPhieu(db, args[0], args[1]),
  gopPoBaoCao: (db, args) => gopPoBaoCao(db, args[0], args[1]),
  doiTenMayNguoi: (db, args) => doiTenMayNguoi(db, args[0], args[1]),

  // --- Số Lot BTP (3 RPC) ---
  duKienSoLotBtp: (db, args) => duKienSoLotBtp(db, args[0], args[1]),
  xuatSoLotBtp: (db, args) => xuatSoLotBtp(db, args[0]),
  doiChieuSoLotBtp: (db, args) => doiChieuSoLotBtp(db, args[0], args[1]),

  // --- May Gia công (7 RPC) ---
  mayKhoiDong: (db, args) => mayKhoiDong(db, args[0]),
  mayLuuPhieu: (db, args) => mayLuuPhieu(db, args[0], args[1]),
  mayLuuPhieuHangLoat: (db, args) => mayLuuPhieuHangLoat(db, args[0], args[1]),
  mayGopCachViet: (db, args) => mayGopCachViet(db, args[0], args[1]),
  mayXoaPhieu: (db, args) => mayXoaPhieu(db, args[0], args[1]),
  mayLuuKeHoach: (db, args) => mayLuuKeHoach(db, args[0], args[1]),
  mayCaiDat: (db, args) => mayCaiDat(db, args[0], args[1]),

  // --- Danh mục Tài liệu (6 RPC) ---
  danhSachTaiLieu: (db, args) => danhSachTaiLieu(db, args[0]),
  batDauTaiTaiLieu: (db, args) => batDauTaiTaiLieu(db, args[0]),
  themKhucTaiLieu: (db, args, env) => themKhucTaiLieu(db, args[0], args[1], args[2], args[3], env),
  ketThucTaiTaiLieu: (db, args, env) => ketThucTaiTaiLieu(db, args[0], args[1], args[2], args[3], env),
  docKhucTaiLieu: (db, args, env) => docKhucTaiLieu(db, args[0], args[1], args[2], args[3], env),
  xoaTaiLieu: (db, args) => xoaTaiLieu(db, args[0], args[1]),

  // --- Hồ sơ Chứng nhận (4 RPC) ---
  layHoSo: (db, args) => layHoSo(db, args[0]),
  luuHoSo: (db, args) => luuHoSo(db, args[0], args[1]),
  xoaHoSo: (db, args) => xoaHoSo(db, args[0], args[1]),
  danhSachTapTinHoSo: (db, args) => danhSachTapTinHoSo(db, args[0], args[1])
};

export async function onRequestPost({ request, env }) {
  try {
    let body;
    try {
      body = await request.json();
    } catch (e) {
      return jsonResp({ __nem: true, thongDiep: 'Dữ liệu yêu cầu không phải JSON hợp lệ' }, 400);
    }

    const { fn, args } = body || {};
    if (!fn || typeof fn !== 'string') {
      return jsonResp({ __nem: true, thongDiep: 'Thiếu tên hàm RPC (fn)' }, 400);
    }

    const handler = HANDLERS[fn];
    if (!handler) {
      return jsonResp({
        v: {
          ok: false,
          ma: 'RPC_KHONG_TON_TAI',
          loi: `RPC [${fn}] đã được lược bỏ trong bản V2 tinh gọn.`
        }
      });
    }

    const cleanArgs = Array.isArray(args) ? args : [];
    const result = await handler(env.DB, cleanArgs, env);

    return jsonResp({ v: result });
  } catch (err) {
    const msg = err && err.message ? err.message : String(err);
    return jsonResp({ __nem: true, thongDiep: msg });
  }
}

export async function onRequestOptions() {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}

function jsonResp(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*'
    }
  });
}
