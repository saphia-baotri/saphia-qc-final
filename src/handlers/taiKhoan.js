/**
 * HANDLER TÀI KHOẢN VÀ ĐĂNG NHẬP (Port từ HeThong_TaiKhoan.js & HeThong_XacThuc.js)
 */

import {
  canhCua,
  docTaiKhoanTheoTen,
  docTatCaTaiKhoan,
  docDanhSachTaiKhoan,
  khoaTenTaiKhoan,
  phatPhien,
  phaiDoiPin,
  PIN_KHOA_MS,
  tangPinSai,
  xoaPinSai,
  ghiDauLuatPin,
  ghiTrangThaiPinMacDinh,
  daDatPinTheoLuatMoi,
  khoaGhiNhoTaiKhoan_,
  khoaGhiNhoTaiKhoanCuD1_
} from '../io/auth.js';
import {
  kiemPin,
  bamPin,
  laBamPinMoi,
  loiLuatPin,
  bamHex,
  PIN_MAC_DINH
} from '../core/pin.js';
import { loiRa } from '../core/loi.js';
import { MA_KHOA_TAM_THOI } from '../core/quyen.js';

export async function dangNhap(db, ten, pin) {
  try {
    const t = khoaTenTaiKhoan(ten);
    const tk = await docTaiKhoanTheoTen(db, t);

    // Không tìm thấy tài khoản: không tạo bản ghi khóa chống dò
    if (!tk) {
      return { ok: false, ma: 'SAI_THONG_TIN', loi: 'Tên tài khoản hoặc mã PIN không đúng' };
    }

    const khoaTen = khoaTenTaiKhoan(tk.ten);
    const bayGio = Date.now();

    /* Đếm lượt thử TRƯỚC khi so PIN, trong một câu nguyên tử: hai lượt dò song song
       không còn đọc cùng một bộ đếm cũ rồi cùng ghi đè. Đúng PIN thì xoá ngay bên dưới. */
    const kho = await tangPinSai(db, khoaTen, bayGio);

    // Đang bị khóa từ trước lượt này
    if (kho.dangKhoaTruoc) {
      const conLai = Math.ceil((kho.khoaDenLuc - bayGio) / 1000);
      return {
        ok: false,
        ma: MA_KHOA_TAM_THOI,
        conLaiGiay: conLai,
        loi: 'Tài khoản tạm khóa do nhập sai mã PIN nhiều lần. Thử lại sau ' + Math.ceil(conLai / 60) + ' phút.'
      };
    }

    const pinDung = await kiemPin(tk, pin);
    if (!pinDung) {
      if (kho.khoaLuotNay) {
        return {
          ok: false,
          ma: MA_KHOA_TAM_THOI,
          conLaiGiay: Math.ceil(PIN_KHOA_MS / 1000),
          loi: 'Tài khoản tạm khóa do nhập sai mã PIN nhiều lần. Thử lại sau ' + Math.ceil(PIN_KHOA_MS / 60000) + ' phút.'
        };
      }
      return { ok: false, ma: 'SAI_THONG_TIN', loi: 'Tên tài khoản hoặc mã PIN không đúng' };
    }

    /* Lazy migration (G HeThong_XacThuc.js dangNhap): chỉ đổi băm và đánh dấu PIN mặc định.
       GAS KHÔNG ghi dấu luật PIN lúc đăng nhập. */
    if (!laBamPinMoi(tk.pinBam)) {
      const bamMoi = await bamPin(tk.ten, pin);
      const capNhat = new Date().toISOString();
      await db.prepare("UPDATE TaiKhoan SET pinBam = ?, capNhat = ? WHERE rowid = ?").bind(bamMoi, capNhat, tk.dong).run();
      tk.pinBam = bamMoi;
      await ghiTrangThaiPinMacDinh(db, tk.ten, bamMoi, String(pin).trim() === PIN_MAC_DINH);
    }

    // Xóa theo dõi PIN sai khi đăng nhập đúng
    await xoaPinSai(db, khoaTen);

    const p = await phatPhien(db, tk);
    const canDoiPin = await phaiDoiPin(db, tk);

    return {
      ok: true,
      token: p.token,
      ten: tk.ten,
      cap: tk.cap,
      boPhan: tk.boPhan || 'QC',
      hetHanLuc: p.ban.hetHanLuc,
      phaiDoiPin: canDoiPin
    };
  } catch (err) {
    return loiRa(err);
  }
}

export async function lamMoiPhien(db, pt) {
  try {
    const ph = await canhCua(db, pt, 'lamMoiPhien');
    return {
      ok: true,
      ten: ph.ten,
      cap: ph.cap,
      boPhan: ph.boPhan,
      hetHanLuc: ph.hetHanLuc,
      phaiDoiPin: ph.phaiDoiPin
    };
  } catch (err) {
    return loiRa(err);
  }
}

export async function dangXuat(db, pt) {
  try {
    const token = String(pt == null ? '' : pt).trim();
    if (token) {
      const digest = await bamHex(token);
      await db.prepare("DELETE FROM Phien WHERE digest = ?").bind(digest).run();
    }
  } catch (e) {}
  return { ok: true };
}

/** Như G HeThong_TaiKhoan.js doiPinCuaToi: thứ tự kiểm và câu báo nguyên văn. */
export async function doiPinCuaToi(db, pt, pinCu, pinMoi) {
  let ph;
  try {
    ph = await canhCua(db, pt, 'doiPinCuaToi');
  } catch (err) {
    return loiRa(err);
  }
  try {
    const tk = await docTaiKhoanTheoTen(db, ph.ten);
    if (!tk) return loiRa('Không tìm thấy tài khoản');

    const loiPin = loiLuatPin(tk.cap, pinMoi);
    if (loiPin) return { ok: false, loi: loiPin.replace('Mã PIN', 'Mã PIN mới') };
    if (!(await kiemPin(tk, pinCu))) {
      return loiRa('Mã PIN cũ không đúng');
    }
    if (String(pinMoi).trim() === PIN_MAC_DINH) {
      return loiRa('Không dùng lại mã PIN mặc định 1234');
    }

    const bamMoi = await bamPin(tk.ten, pinMoi);
    const capNhat = new Date().toISOString();
    await db.prepare("UPDATE TaiKhoan SET pinBam = ?, capNhat = ? WHERE rowid = ?").bind(bamMoi, capNhat, tk.dong).run();
    await ghiDauLuatPin(db, tk.ten, bamMoi, tk.cap);
    await ghiTrangThaiPinMacDinh(db, tk.ten, bamMoi, false);

    /* Vân tay tài khoản đổi theo PIN nên mọi phiên cũ (kể cả phiên đang gọi) chết ngay. */
    return { ok: true, phaiDangNhapLai: true };
  } catch (err) {
    return loiRa(err);
  }
}

/** Như G HeThong_TaiKhoan.js luuTaiKhoan: giữ nguyên chữ người nhập, so khớp không phân biệt hoa thường. */
export async function luuTaiKhoan(db, pt, ten, cap, pinMoi, boPhan) {
  try {
    await canhCua(db, pt, 'luuTaiKhoan');
    const t = String(ten || '').trim();
    if (!t) return loiRa('Chưa nhập tên tài khoản');

    const capMoi = Number(cap) || 0;
    const pin = String(pinMoi == null ? '' : pinMoi).trim();
    if (pin) {
      const loiP = loiLuatPin(capMoi, pin);
      if (loiP) return loiRa(loiP);
    }

    // GAS duyệt hết danh sách, dòng khớp CUỐI CÙNG thắng (không break)
    const ds = await docTatCaTaiKhoan(db);
    let cu = null;
    for (const x of ds) if (khoaTenTaiKhoan(x.ten) === t.toUpperCase()) cu = x;

    if (capMoi === 0 && !pin && !(cu && (await daDatPinTheoLuatMoi(db, cu, 0)))) {
      return {
        ok: false,
        loi: 'Tài khoản Trưởng phòng QC phải đặt mã PIN từ 6 đến 8 chữ số. Nhập mã PIN mới ngay trong lượt này.'
      };
    }

    const pinBamMoi = pin ? await bamPin(t, pin) : (cu && cu.pinBam);
    const capNhat = new Date().toISOString();

    if (cu) {
      await db.prepare(
        "UPDATE TaiKhoan SET ten = ?, cap = ?, pinBam = ?, capNhat = ?, boPhan = ? WHERE rowid = ?"
      ).bind(t, capMoi, pinBamMoi, capNhat, String(boPhan || cu.boPhan || 'QC'), cu.dong).run();
    } else {
      if (!pin) return loiRa('Tài khoản mới phải đặt mã PIN');
      await db.prepare(
        "INSERT INTO TaiKhoan (ten, cap, pinBam, capNhat, boPhan) VALUES (?, ?, ?, ?, ?)"
      ).bind(t, capMoi, pinBamMoi, capNhat, String(boPhan || 'QC')).run();
    }

    if (pin) {
      await ghiDauLuatPin(db, t, pinBamMoi, capMoi);
      await ghiTrangThaiPinMacDinh(db, t, pinBamMoi, pin === PIN_MAC_DINH);
    }

    return { ok: true, danhSach: await docDanhSachTaiKhoan(db) };
  } catch (err) {
    return loiRa(err);
  }
}

/** Như G HeThong_TaiKhoan.js xoaTaiKhoan. */
export async function xoaTaiKhoan(db, pt, ten) {
  try {
    await canhCua(db, pt, 'xoaTaiKhoan');
    const ds = await docTatCaTaiKhoan(db);
    const t = String(ten || '').trim().toUpperCase();

    let conCap0 = 0;
    for (const x of ds) if (x.cap === 0 && khoaTenTaiKhoan(x.ten) !== t) conCap0++;
    if (!conCap0) return loiRa('Phải còn ít nhất một tài khoản Trưởng phòng QC');

    for (const x of ds) {
      if (khoaTenTaiKhoan(x.ten) !== t) continue;
      await db.batch([
        db.prepare("DELETE FROM TaiKhoan WHERE rowid = ?").bind(x.dong),
        db.prepare("DELETE FROM Phien WHERE ten = ?").bind(x.ten),
        /* Dọn dấu luật PIN, dấu PIN mặc định và ghi nhớ riêng: tài khoản trùng tên lập sau bắt đầu sạch. */
        db.prepare("DELETE FROM KhoKV WHERE khoa IN (?, ?, ?, ?)").bind(
          'pinLuat:' + t, 'pinMacDinh:' + t, khoaGhiNhoTaiKhoan_(t), khoaGhiNhoTaiKhoanCuD1_(t)
        ),
        db.prepare("DELETE FROM PinSai WHERE ten IN (?, ?)").bind(t, x.ten)
      ]);
      return { ok: true, danhSach: await docDanhSachTaiKhoan(db) };
    }
    return loiRa('Không tìm thấy tài khoản');
  } catch (err) {
    return loiRa(err);
  }
}
