/**
 * XỬ LÝ MÃ PIN VÀ BĂM BẢO MẬT (Port từ HeThong_TaiKhoan.js & HeThong_XacThuc.js)
 * Tương thích 100% với hàm Apps Script:
 * - SHA-256 lặp 1.200 vòng: v2$1200$<salt>$<hash>
 * - Nhánh băm cũ (qcapp:<TEN>:<PIN>) để lazy-migrate
 */

export const PIN_MAC_DINH = '1234';
export const PIN_BAM_PHIEN_BAN = 'v2';
export const PIN_BAM_SO_VONG = 1200;

export async function bamHex(chuoi) {
  const buf = new TextEncoder().encode(String(chuoi));
  const hashBuf = await globalThis.crypto.subtle.digest('SHA-256', buf);
  const arr = new Uint8Array(hashBuf);
  let hex = '';
  for (let i = 0; i < arr.length; i++) {
    hex += arr[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export function bangNhauKhongLoThoiGian(a, b) {
  const x = String(a || ''), y = String(b || '');
  if (x.length !== y.length) return false;
  let khac = 0;
  for (let i = 0; i < x.length; i++) {
    khac |= (x.charCodeAt(i) ^ y.charCodeAt(i));
  }
  return khac === 0;
}

export function bamPinCu(ten, pin) {
  const vatLieu = 'qcapp:' + String(ten).trim().toUpperCase() + ':' + String(pin).trim();
  return bamHex(vatLieu);
}

export function laBamPinMoi(pinBam) {
  return String(pinBam || '').indexOf(PIN_BAM_PHIEN_BAN + '$') === 0;
}

export async function danXuatPin(ten, pin, salt, soVong) {
  const t = String(ten).trim().toUpperCase();
  const p = String(pin).trim();
  const vong = Number(soVong) || PIN_BAM_SO_VONG;
  const vatLieu = 'qcapp-pin|' + t + '|' + String(salt) + '|' + p;
  let h = await bamHex(vatLieu);
  for (let i = 1; i < vong; i++) {
    h = await bamHex(h + '|' + vatLieu + '|' + i);
  }
  return h;
}

export async function bamPin(ten, pin) {
  const salt = globalThis.crypto.randomUUID().replace(/-/g, '').toLowerCase();
  const h = await danXuatPin(ten, pin, salt, PIN_BAM_SO_VONG);
  return PIN_BAM_PHIEN_BAN + '$' + PIN_BAM_SO_VONG + '$' + salt + '$' + h;
}

export async function kiemPin(tk, pin) {
  const raw = String(tk && tk.pinBam || '');
  if (!laBamPinMoi(raw)) {
    const hashCu = await bamPinCu(tk.ten, pin);
    return bangNhauKhongLoThoiGian(raw, hashCu);
  }
  const p = raw.split('$');
  const vong = Number(p[1]);
  if (p.length !== 4 || !isFinite(vong) || vong < 500 || vong > 10000
      || !/^[a-f0-9]{16,128}$/i.test(p[2]) || !/^[a-f0-9]{64}$/i.test(p[3])) {
    return false;
  }
  const hashTinh = await danXuatPin(tk.ten, pin, p[2], vong);
  return bangNhauKhongLoThoiGian(p[3], hashTinh);
}

export function loiLuatPin(cap, pin) {
  const p = String(pin == null ? '' : pin).trim();
  if (Number(cap) === 0) {
    if (!/^\d{6,8}$/.test(p)) return 'Tài khoản Trưởng phòng QC phải đặt mã PIN từ 6 đến 8 chữ số';
    return '';
  }
  if (!/^\d{4,8}$/.test(p)) return 'Mã PIN phải là 4–8 chữ số';
  return '';
}

export async function vanTayTaiKhoan(tk) {
  if (!tk) return '';
  return await bamHex(String(tk.pinBam || '') + '|' + (Number(tk.cap) || 0) + '|' + String(tk.boPhan || 'QC'));
}
