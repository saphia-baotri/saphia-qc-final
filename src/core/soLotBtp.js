/**
 * LOGIC THUẦN SỐ LOT BTP (Port từ NVL_SoLotBtp.js — Đã lược bỏ cơ chế chờ *Cho)
 */

export const PHIEU_DANH_DAU_SOLOT_BTP = '__BASELINE_V1__';

export const MA_NHOM_SO_LOT_BTP = {
  'BTP-SOI': true,
  'BTP-VAICUỘNPP': true,
  'BTP-VAITRANGGHEP': true,
  'BTP-CATMANH': true,
  'BTP-CATQUAI': true,
  'BTP-TESTLUC': true,
  'BTP-MAYTUI': true
};

export function chuanHoaMaSoLotBtp_(ma) {
  return String(ma == null ? '' : ma).replace(/\s+/g, ' ').trim().toUpperCase();
}

export function laMaNhomSoLotBtp_(ma) {
  return MA_NHOM_SO_LOT_BTP[chuanHoaMaSoLotBtp_(ma)] === true;
}

export function nhomSoLotBtpTheoId_(settings, nhomId) {
  const ds = settings && Array.isArray(settings.nhomKiemList) ? settings.nhomKiemList : [];
  for (let i = 0; i < ds.length; i++) {
    if (String(ds[i].id || '') !== String(nhomId || '')) continue;
    const ma = chuanHoaMaSoLotBtp_(ds[i].ma);
    return laMaNhomSoLotBtp_(ma) ? { id: String(ds[i].id), ma: ma } : null;
  }
  return null;
}

export function chuanHoaCaSoLotBtp_(ca) {
  const v = String(ca == null ? '' : ca).replace(/\s+/g, ' ').trim().toUpperCase();
  if (v === 'NGÀY') return 'NGÀY';
  if (v === 'ĐÊM') return 'ĐÊM';
  return '';
}

export function kyHieuCaSoLotBtp_(ca) {
  const v = chuanHoaCaSoLotBtp_(ca);
  return v === 'NGÀY' ? 'N' : (v === 'ĐÊM' ? 'Đ' : '');
}

export function khoaDaySoLotBtp_(maNhom, ngayLamViec, ca) {
  const ma = chuanHoaMaSoLotBtp_(maNhom);
  const ngay = String(ngayLamViec == null ? '' : ngayLamViec).trim();
  const caChuan = chuanHoaCaSoLotBtp_(ca);
  if (!laMaNhomSoLotBtp_(ma) || !/^\d{4}-\d{2}-\d{2}$/.test(ngay) || !caChuan) return '';
  return ma + '|' + ngay + '|' + caChuan;
}

export function dinhDangSoLotBtp_(ca, soThuTu) {
  const kyHieu = kyHieuCaSoLotBtp_(ca);
  const stt = Number(soThuTu);
  if (!kyHieu || !isFinite(stt) || stt < 1 || Math.floor(stt) !== stt) return '';
  return kyHieu + '/' + stt;
}

export function deXuatCapSoLotBtp_(dsDaCap, yeuCau) {
  const ds = Array.isArray(dsDaCap) ? dsDaCap : [];
  const y = yeuCau || {};
  const phieuId = String(y.phieuId || '').trim();
  if (!phieuId) throw new Error('Thiếu phieuId khi cấp Số Lot BTP');

  for (let i = 0; i < ds.length; i++) {
    if (String(ds[i].phieuId || '') === phieuId) {
      return { ...ds[i], capMoi: false };
    }
  }

  const khoa = khoaDaySoLotBtp_(y.maNhom, y.ngayLamViec, y.ca);
  if (!khoa) throw new Error('Thiếu hoặc sai mã nhóm/ngày làm việc/ca của Số Lot BTP');

  let max = 0;
  for (let j = 0; j < ds.length; j++) {
    if (String(ds[j].khoa || '') !== khoa) continue;
    const n = Number(ds[j].soThuTu);
    if (isFinite(n) && n > max && Math.floor(n) === n) max = n;
  }

  let stt;
  if (max > 0) {
    stt = max + 1;
  } else {
    stt = Number(y.soThuTuDauTien);
    if (!isFinite(stt) || stt < 1 || Math.floor(stt) !== stt) {
      throw new Error('Chưa có baseline đã xác nhận cho khóa Số Lot BTP');
    }
  }

  return {
    phieuId: phieuId,
    khoa: khoa,
    maNhom: chuanHoaMaSoLotBtp_(y.maNhom),
    ngayLamViec: String(y.ngayLamViec).trim(),
    ca: chuanHoaCaSoLotBtp_(y.ca),
    soThuTu: stt,
    soLot: dinhDangSoLotBtp_(y.ca, stt),
    capMoi: true
  };
}

export function loiDoiKhoaSoLotBtp_(cu) {
  const ngay = String(cu.ngayLamViec || '').split('-');
  const ngayVn = ngay.length === 3 ? ngay[2] + '/' + ngay[1] + '/' + ngay[0] : String(cu.ngayLamViec || '');
  const soLot = giaTriSoLotBtpHienHanh_(cu) || String(cu.soLotTuDong || '');
  return new Error('Không đổi được ngày/ca/nhóm của phiếu này: phiếu đã được cấp Số Lot'
    + (soLot ? ' ' + soLot : '') + ' theo ' + String(cu.maNhom || '') + ' · ngày ' + ngayVn
    + ' · ca ' + String(cu.ca || '') + '. Nếu nhập sai ngày hoặc ca, hãy tạo phiếu mới đúng ngày/ca '
    + 'rồi đưa phiếu này vào Thùng rác. Các nội dung khác vẫn sửa được bình thường.');
}

export function phieuThuocNhomBtp_(e, settings) {
  if (!e || !e.nhomId) return false;
  return Boolean(nhomSoLotBtpTheoId_(settings, e.nhomId));
}

export const TRANG_THAI_PHIEU_BIET = { 'moi': true, 'tam': true, 'chot': true };

export function trangThaiPhieuChuanHoa_(e) {
  const t = e && e.trangThai;
  return (t === null || t === undefined || t === '') ? 'chot' : String(t);
}

export function laTrangThaiPhieuBiet_(e) {
  return TRANG_THAI_PHIEU_BIET[trangThaiPhieuChuanHoa_(e)] === true;
}

export function trangThaiTinhSoLotBtp_(e) {
  const t = trangThaiPhieuChuanHoa_(e);
  return t === 'tam' || t === 'chot';
}

export function chuanHoaGiaTriSoLotBtp_(soLot) {
  let s = String(soLot == null ? '' : soLot);
  try { s = s.normalize('NFC'); } catch (e) {}
  return s.replace(/\s+/g, ' ').trim().toUpperCase();
}

export function giaTriSoLotBtpHienHanh_(r) {
  return String(r && r.soLotLuu == null ? '' : r.soLotLuu);
}

export function timSoLotBtpTheoPhieu_(dsCap, phieuId) {
  const pId = String(phieuId || '');
  for (let i = 0; i < dsCap.length; i++) {
    if (String(dsCap[i].phieuId || '') === pId) return dsCap[i];
  }
  return null;
}

export function soThuTuTuSoLotBtp_(ca, soLot) {
  const kyHieu = kyHieuCaSoLotBtp_(ca);
  const v = String(soLot == null ? '' : soLot).trim();
  if (!kyHieu || v.indexOf(kyHieu + '/') !== 0) return 0;
  const n = Number(v.slice(kyHieu.length + 1));
  if (!isFinite(n) || n < 1 || Math.floor(n) !== n) return 0;
  return dinhDangSoLotBtp_(ca, n) === v ? n : 0;
}

export function khoaTenMayNguoi_(s) {
  return String(s == null ? '' : s).normalize('NFC').replace(/\s+/g, ' ').trim().toUpperCase();
}

export function chuanHoaMaGopPo_(v) {
  return String(v == null ? '' : v).replace(/\s+/g, ' ').trim().toUpperCase();
}

export function poTheoBangGop_(poSo, bang) {
  let hienTai = chuanHoaMaGopPo_(poSo);
  const daQua = {};
  while (hienTai && Object.prototype.hasOwnProperty.call(bang, hienTai) && !daQua[hienTai]) {
    daQua[hienTai] = true;
    hienTai = chuanHoaMaGopPo_(bang[hienTai]);
  }
  return hienTai;
}

export function keHoachDoiChieuSoLotBtp_(dsPhieu, settings, dsCap) {
  const luc = Date.now();
  const theoPhieu = {}, daDungSo = {}, maxTheoKhoa = {};
  for (let i = 0; i < dsCap.length; i++) {
    const r = dsCap[i];
    if (String(r.phieuId) === PHIEU_DANH_DAU_SOLOT_BTP) continue;
    const idSo = String(r.phieuId || '');
    theoPhieu[idSo] = r;
    const k = String(r.khoa || ''), so = Number(r.soThuTu) || 0;
    daDungSo[k + '#' + so] = idSo;
    if (so > (maxTheoKhoa[k] || 0)) maxTheoKhoa[k] = so;
  }

  const them = [], xungDot = [], laTrangThai = [], coTrongGoi = {};
  let daCoSo = 0, ngoaiPhamVi = 0;
  for (let p = 0; p < dsPhieu.length; p++) {
    const e = dsPhieu[p] || {};
    const id = String(e.id == null ? '' : e.id);
    if (!id) { xungDot.push({ loai: 'thieu_id', viTri: p + 1 }); continue; }
    if (coTrongGoi[id]) { xungDot.push({ loai: 'trung_id', phieuId: id }); continue; }
    coTrongGoi[id] = true;

    const nhom = nhomSoLotBtpTheoId_(settings, e.nhomId);
    if (!nhom) { ngoaiPhamVi++; continue; }
    const khoa = khoaDaySoLotBtp_(nhom.ma, e.ngayKiem, e.ca);
    if (!khoa) { ngoaiPhamVi++; continue; }
    if (!laTrangThaiPhieuBiet_(e)) { laTrangThai.push(id + '="' + String(e.trangThai) + '"'); continue; }
    if (!trangThaiTinhSoLotBtp_(e)) { ngoaiPhamVi++; continue; }

    const lot = String(e.soLot == null ? '' : e.soLot).trim();
    const vChuan = chuanHoaGiaTriSoLotBtp_(lot);
    const cu = theoPhieu[id];
    if (cu) {
      daCoSo++;
      if (String(cu.khoa || '') !== khoa) {
        xungDot.push({ loai: 'doi_khoa', phieuId: id, khoaSo: String(cu.khoa || ''), khoaPhieu: khoa });
      } else if (chuanHoaGiaTriSoLotBtp_(giaTriSoLotBtpHienHanh_(cu)) !== vChuan) {
        xungDot.push({ loai: 'lech_lot', phieuId: id, lotSo: giaTriSoLotBtpHienHanh_(cu), lotPhieu: lot });
      }
      continue;
    }

    let stt = soThuTuTuSoLotBtp_(e.ca, lot);
    if (stt && daDungSo[khoa + '#' + stt]) {
      stt = 0;
    }
    if (!stt) stt = (maxTheoKhoa[khoa] || 0) + 1;

    const tuDong = dinhDangSoLotBtp_(e.ca, stt);
    them.push({
      phieuId: id,
      khoa: khoa,
      maNhom: nhom.ma,
      nhomId: String(e.nhomId || ''),
      ngayLamViec: String(e.ngayKiem || ''),
      ca: chuanHoaCaSoLotBtp_(e.ca),
      soThuTu: stt,
      soLotTuDong: tuDong,
      soLotLuu: lot,
      nguon: lot ? (lot === tuDong ? 'tu_dong' : 'thu_cong') : 'lich_su',
      capLuc: luc
    });
    daDungSo[khoa + '#' + stt] = id;
    if (stt > (maxTheoKhoa[khoa] || 0)) maxTheoKhoa[khoa] = stt;
  }

  const bienMat = [];
  for (let q = 0; q < dsCap.length; q++) {
    const rr = dsCap[q];
    if (String(rr.phieuId) === PHIEU_DANH_DAU_SOLOT_BTP) continue;
    if (!coTrongGoi[String(rr.phieuId || '')]) bienMat.push(String(rr.phieuId || ''));
  }

  return {
    them,
    xungDot,
    laTrangThai,
    bienMat,
    daCoSo,
    ngoaiPhamVi
  };
}

export function moTaXungDotSoLotBtp_(ds) {
  const mo = [];
  for (let i = 0; i < ds.length && i < 5; i++) {
    const x = ds[i];
    if (x.loai === 'thieu_id') mo.push('phiếu thứ ' + x.viTri + ' thiếu id');
    else if (x.loai === 'trung_id') mo.push('id "' + x.phieuId + '" xuất hiện hai lần trong gói');
    else if (x.loai === 'doi_khoa') mo.push('phiếu ' + x.phieuId + ' đổi khóa cấp số (sổ "' + x.khoaSo + '", phiếu "' + x.khoaPhieu + '")');
    else if (x.loai === 'lech_lot') mo.push('phiếu ' + x.phieuId + ' mang Lot "' + x.lotPhieu + '" nhưng sổ đang giữ "' + x.lotSo + '"');
    else mo.push(JSON.stringify(x));
  }
  return mo.join('; ') + (ds.length > 5 ? '; … (tổng ' + ds.length + ' xung đột)' : '');
}

export function tomTatDoiChieuSoLotBtp_(kh) {
  return {
    soThemVaoSo: kh.them.length,
    soDaCoSo: kh.daCoSo,
    soNgoaiPhamVi: kh.ngoaiPhamVi,
    soXungDot: kh.xungDot.length,
    xungDot: kh.xungDot.slice(0, 20),
    moTaXungDot: kh.xungDot.length ? moTaXungDotSoLotBtp_(kh.xungDot) : '',
    soTrangThaiLa: kh.laTrangThai.length,
    trangThaiLa: kh.laTrangThai.slice(0, 5),
    soBanGhiMatPhieu: kh.bienMat.length,
    banGhiMatPhieu: kh.bienMat.slice(0, 20)
  };
}

export function chanKhiKhongDoiChieuDuoc_(kh) {
  if (kh.laTrangThai.length) {
    throw new Error('Dừng đối chiếu sổ Số Lot BTP: ' + kh.laTrangThai.length
      + ' phiếu trong phạm vi BTP mang trạng thái không nhận dạng được ('
      + kh.laTrangThai.slice(0, 3).join(', ') + ').');
  }
  if (kh.xungDot.length) {
    throw new Error('Dừng đối chiếu sổ Số Lot BTP: phát hiện ' + kh.xungDot.length
      + ' xung đột (' + moTaXungDotSoLotBtp_(kh.xungDot) + ').');
  }
}
