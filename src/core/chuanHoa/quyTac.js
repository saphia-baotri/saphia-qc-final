/**
 * QUY TẮC CHUẨN HOÁ DỮ LIỆU (Port từ ChuanHoa_QuyTac.js)
 */

export const CH_CONGTAC = {
  quyCachVaiNgan: true,
  boTaiKhoanKhoiQC: true
};

export const CH_THU_TU_QC = [
  'SANG', 'LAN', 'TUYỀN', 'NGÂN', 'LỆ', 'VY', 'THỨC', 'MỘNG', 'PHƯƠNG',
  'PHƯƠNG CM', 'THÚY', 'NGUYỆT', 'DUNG', 'KIỀU'
];

export const CH_KHONG_PHAI_QC = {
  'ADMIN': 1, 'QUANTRI': 1, 'KÊ HOẠCH': 1, 'KẾ HOẠCH': 1, 'QC1': 1
};

export const CH_NCC = {
  'HỒNG MẢ': 'HỒNG MÃ',
  'HỒNG MẢ HƯNG': 'HỒNG MÃ HƯNG',
  'THANH PHAT': 'THÀNH PHÁT',
  'TPM': 'THIÊN PHÚC MINH',
  'CÔNG TY ĐỨC MINH': 'ĐỨC MINH',
  'OUYUE VINA': 'OUYUE VIỆT NAM',
  'OUYUE': 'OUYUE VIỆT NAM',
  'ĐÔNG Á': 'ĐÔNG Á VINA',
  'DÂY KHÓA KÉO THIÊN VŨ': 'THIÊN VŨ'
};

export const CH_LOI_GO = [
  ['ĐÚT', 'ĐỨT'], ['SUP', 'SỤP'], ['SỤO', 'SỤP'], ['CHỦ THỪA', 'CHỈ THỪA'], ['CHI THỪA', 'CHỈ THỪA'],
  ['ĐỨT CHI', 'ĐỨT CHỈ'], ['ĐỨT CHỦ', 'ĐỨT CHỈ'], ['BỄ', 'BỂ'], ['LÒNG CHỈ', 'LỎNG CHỈ'], ['LỌ KIM', 'LỖ KIM'],
  ['CUỐM', 'CUỐN'], ['CQUAI', 'QUAI'], ['QUQI', 'QUAI'], ['NHAN', 'NHĂN'], ['NHẰN', 'NHĂN'],
  ['VIÊN NHĂN', 'VIỀN NHĂN'], ['VIE NHĂN', 'VIỀN NHĂN'], ['LŨNG', 'LỦNG'], ['LÒI ĐỊNH', 'LỒI ĐỊNH'],
  ['ĐỊNH VI', 'ĐỊNH VỊ'], ['XẾP LE', 'XẾP LỆCH'], ['LÊCH', 'LỆCH'], ['KHOÁ', 'KHÓA'], ['ĐAY', 'ĐÁY'],
  ['MĂT', 'MẶT'], ['ẶT', 'MẶT'], ['ROI CHỈ', 'RỐI CHỈ'], ['MIENG', 'MIỆNG'], ['2HÔNG', '2 HÔNG'],
  ['KO', 'KHÔNG'], ['K', 'KHÔNG'], ['QUI CÁCH', 'QUY CÁCH'], ['BÉ MIỆNG', 'BẺ MIỆNG'], ['BẼ', 'BẺ'],
  ['CHIEU CAO', 'CHIỀU CAO'], ['TỤI', 'TÚI']
];

export const CH_LOI_DONG_NGHIA = {
  'DƠ BÊN NGOÀI TÚI': 'DƠ BÊN NGOÀI',
  'DƠ BÊN TRONG TÚI': 'DƠ BÊN TRONG',
  'GÃY MẶT TÚI': 'GÃY MẶT',
  'XẾP GÃY MẶT TÚI': 'XẾP GÃY MẶT',
  'VÔ LỆCH ĐÁY': 'VÔ ĐÁY LỆCH',
  'THIẾU QUAI': 'THIẾU QUAI XÁCH',
  'MAY THIẾU QUAI': 'THIẾU QUAI XÁCH',
  'NHĂN MẶT TÚI': 'NHĂN MẶT',
  'XẾP NHĂN MẶT TÚI': 'XẾP NHĂN MẶT'
};

export const CH_TEN_GO = [
  ['ĐAY', 'ĐÁY'], ['VÃI', 'VẢI'], ['KIẾNG1', 'KIẾNG 1'], ['THÁP TRĂNG', 'THÁP TRẮNG'], ['CHỬ', 'CHỮ']
];

export function chChu_(s) {
  if (s === null || s === undefined) return '';
  return String(s).normalize('NFC').replace(/[   ]/g, ' ')
    .replace(/\s+/g, ' ').trim().toUpperCase();
}

export function chThayTu_(s, ds) {
  for (let i = 0; i < ds.length; i++) {
    const cu = ds[i][0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp('(^|[^0-9A-ZÀ-Ỹa-zà-ỹĐđ])' + cu + '(?=$|[^0-9A-ZÀ-Ỹa-zà-ỹĐđ])', 'g');
    s = s.replace(re, function (m, a) { return a + ds[i][1]; });
  }
  return s;
}

export function chTen(s) {
  return chChu_(s);
}

export function chNguoi(s) {
  const t = chChu_(s);
  if (!t) return t;
  return t.split(/\s*[+,&\/]\s*/).filter(function (x) { return x; }).join(' + ');
}

export function chQC(s) {
  const t = chChu_(s);
  if (!t) return t;
  let ds = [];
  const gap = {};
  const boRa = [];
  t.split(/\s*[,+&\/]\s*/).forEach(function (x) {
    if (!x || gap[x]) return;
    gap[x] = 1;
    if (CH_CONGTAC.boTaiKhoanKhoiQC && CH_KHONG_PHAI_QC[x]) { boRa.push(x); return; }
    ds.push(x);
  });
  if (!ds.length) ds = boRa;
  ds.sort(function (a, b) {
    let ia = CH_THU_TU_QC.indexOf(a), ib = CH_THU_TU_QC.indexOf(b);
    if (ia < 0) ia = 999; if (ib < 0) ib = 999;
    return ia !== ib ? ia - ib : (a < b ? -1 : a > b ? 1 : 0);
  });
  return ds.join(', ');
}

export function chNcc(s) {
  const t = chChu_(s);
  return Object.prototype.hasOwnProperty.call(CH_NCC, t) ? CH_NCC[t] : t;
}

export function chSo2_(n) {
  n = Number(n);
  return n < 10 ? '0' + n : String(n);
}

export function chMay(s, congDoanTen) {
  const t = chChu_(s).replace(/\s*-\s*/g, '-');
  if (!t) return t;
  const cd = chChu_(congDoanTen);
  let m;
  if (cd === 'KÉO SỢI') {
    if (/SIÊU TỐC/.test(t)) return 'ST01';
    if ((m = t.match(/ĐÀI LOAN\s*(?:SỐ\s*)?(\d+)$/))) return 'DL' + chSo2_(m[1]);
  }
  if (cd === 'DỆT VẢI CUỘN PP') {
    if ((m = t.match(/^(\d+)-([46])T$/))) return m[2] + 'T-' + chSo2_(m[1]);
    if ((m = t.match(/^([46])T-?(\d+)$/))) return m[1] + 'T-' + chSo2_(m[2]);
  }
  if (cd === 'TRÁNG GHÉP' && (m = t.match(/^(?:MÁY TRÁNG(?: GHÉP)?(?: SỐ)?\s*|MT)(\d+)$/))) return 'MT' + chSo2_(m[1]);
  if (cd === 'CẮT MANH TÚI XÁCH' && (m = t.match(/^(?:MC-?MANH-?|MC|M)(\d+)$/))) return 'MC' + chSo2_(m[1]);
  if (cd === 'CẮT QUAI TÚI XÁCH' && (m = t.match(/^(?:MCQ|M)?(\d+)$/))) return 'MCQ' + chSo2_(m[1]);
  if (cd === 'CẮT - MAY TỰ ĐỘNG TÚI XÁCH' && (m = t.match(/^CMTD?(\d+)$/))) return 'CMTD' + chSo2_(m[1]);
  return t;
}

export function chQuyCach_(t) {
  const m = t.match(/^K\s*\.?\s*(\d+(?:[.,]\s?\d+)?)\s*(CM)?\s*-?\s*(\d+(?:[.,]\d+)?)\s*(G)?$/);
  if (!m) return null;
  const kho = m[1].replace(/,\s?/, '.'), tl = m[3].replace(',', '.');
  if (CH_CONGTAC.quyCachVaiNgan || (!m[2] && !m[4])) return 'K' + kho + '-' + tl;
  return 'K' + kho + 'CM-' + tl + 'G';
}

export function chTenHang(s) {
  let t = chChu_(s);
  if (!t) return t;
  const qc = chQuyCach_(t);
  if (qc) return qc;
  t = t.replace(/_/g, ' ')
    .replace(/(\d)\s*,\s*(\d)/g, '$1.$2')
    .replace(/\bK\.(\d)/g, 'K$1')
    .replace(/\.{2,}/g, ' ')
    .replace(/\(\s+/g, '(').replace(/\s+\)/g, ')')
    .replace(/([^\s(])\(/g, '$1 (')
    .replace(/\)([^\s)])/g, ') $1')
    .replace(/(\S) -(\S)/g, '$1 - $2')
    .replace(/\s*\+\s*/g, ' + ')
    .replace(/\s+/g, ' ').trim()
    .replace(/[\s.]+$/, '');
  t = chThayTu_(t, CH_TEN_GO);
  return t;
}

export function chTenLoi(s) {
  let t = chChu_(s);
  if (!t) return t;
  t = chThayTu_(t, CH_LOI_GO);
  t = t.replace(/\s*=>\s*/g, ' => ')
    .replace(/\s*[\/,+]\s*/g, ', ')
    .replace(/(,\s*){2,}/g, ', ')
    .replace(/(\S)\.\s+/g, '$1, ')
    .replace(/\(\s+/g, '(').replace(/\s+\)/g, ')')
    .replace(/([^\s(])\(/g, '$1 (')
    .replace(/(,\s*)+$/, '').replace(/^(,\s*)+/, '')
    .replace(/\s+\d+$/, '')
    .replace(/\s+/g, ' ').trim();
  return Object.prototype.hasOwnProperty.call(CH_LOI_DONG_NGHIA, t) ? CH_LOI_DONG_NGHIA[t] : t;
}

export function chNcr(s) {
  if (s === null || s === undefined || s === '') return s;
  return String(s).replace(/(^|[^A-Za-z])(ncr|nrc)(?=$|[^A-Za-z])/gi, '$1NCR');
}

export function chKhoaCum(s) {
  return chChu_(s).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/Đ/g, 'D')
    .replace(/[^A-Z0-9]/g, '');
}
