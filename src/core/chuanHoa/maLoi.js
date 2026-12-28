/**
 * MÃ LỖI MAY & CHUẨN HOÁ PHIẾU MAY (Port từ ChuanHoa_MaLoi.js & ChuanHoa_KhiLuu.js)
 */

import { chChu_, chTen, chTenHang, chQC, chNcr, chTenLoi } from './quyTac.js';

export const CH_VI_TRI_LOI = {
  Q: 'QUAI', M: 'MIỆNG', D: 'ĐÁY', H: 'HÔNG', T: 'THÂN / MẶT', V: 'VIỀN', X: 'XẾP / GẤP',
  S: 'VỆ SINH', P: 'PHỤ KIỆN', C: 'CHUNG'
};

export const CH_MA_LOI = [
  ["Q01", "CUỐN QUAI", "Q", "Nặng"],
  ["Q02", "ĐỨT CHỈ QUAI", "Q", "Nặng"],
  ["Q03", "LỖ KIM QUAI", "Q", "Nặng"],
  ["Q04", "SỤP QUAI", "Q", "Nặng"],
  ["Q05", "NHĂN QUAI", "Q", "Nặng"],
  ["Q06", "MAY CUỐN QUAI", "Q", "Nặng"],
  ["Q07", "MAY NHĂN QUAI", "Q", "Nặng"],
  ["Q08", "LỎNG CHỈ QUAI", "Q", "Nặng"],
  ["Q09", "LỒI ĐỊNH VỊ QUAI", "Q", "Nặng"],
  ["Q10", "RỐI CHỈ QUAI", "Q", "Nặng"],
  ["Q11", "LEM MÀU CHỈ QUAI", "Q", "Nặng"],
  ["Q12", "RỐI QUAI", "Q", "Nặng"],
  ["Q13", "LỦNG LỖ QUAI", "Q", "Nặng"],
  ["Q14", "THIẾU QUAI XÁCH", "Q", "Nghiêm trọng"],
  ["Q15", "LỒI ĐỊNH VỊ QUAI CON", "Q", "Nặng"],
  ["Q16", "MAY CHÉO QUAI", "Q", "Nặng"],
  ["Q17", "BỂ LỖ KIM QUAI", "Q", "Nặng"],
  ["Q18", "LỎNG CHỈ SUỐT QUAI", "Q", "Nặng"],
  ["Q19", "LỒI LỖ ĐỊNH VỊ QUAI", "Q", "Nặng"],
  ["Q20", "SAI MÀU CHỈ SUỐT QUAI", "Q", "Nặng"],
  ["Q99", "KHÁC", "Q", ""],
  ["M01", "ĐỨT CHỈ MIỆNG", "M", "Nặng"],
  ["M02", "LỎNG CHỈ MIỆNG", "M", "Nặng"],
  ["M03", "LỖ KIM MIỆNG", "M", "Nặng"],
  ["M04", "MAY NHĂN MIỆNG", "M", "Nặng"],
  ["M05", "CÀ MANH MIỆNG", "M", "Nặng"],
  ["M06", "BỂ LỖ KIM MIỆNG", "M", "Nặng"],
  ["M07", "ĐỨT CHỈ MIỆNG HÔNG", "M", "Nặng"],
  ["M08", "LEM MÀU CHỈ MIỆNG", "M", "Nặng"],
  ["M09", "RỐI CHỈ MIỆNG", "M", "Nặng"],
  ["M10", "NHĂN MIỆNG", "M", "Nặng"],
  ["M11", "BẺ MIỆNG TO => THIẾU CHIỀU CAO TÚI", "M", "Nặng"],
  ["M12", "BẺ MIỆNG - ĐÁY TO => THIẾU KÍCH THƯỚC TÚI", "M", "Nặng"],
  ["M13", "LẬP TRÌNH KHÔNG TRÙNG MAY MIỆNG", "M", "Nặng"],
  ["M14", "BẺ MIỆNG TO, ĐÁY TO => THIẾU CHIỀU CAO TÚI", "M", "Nặng"],
  ["M15", "BẺ MIỆNG TO", "M", "Nặng"],
  ["M16", "SỤP MIỆNG", "M", "Nặng"],
  ["M99", "KHÁC", "M", ""],
  ["D01", "NHĂN ĐÁY", "D", "Nhẹ"],
  ["D02", "LỖ KIM ĐÁY", "D", "Nặng"],
  ["D03", "LỎNG CHỈ ĐÁY", "D", "Nặng"],
  ["D04", "CÀ MANH ĐÁY", "D", "Nặng"],
  ["D05", "CÀ MANH GÓC ĐÁY", "D", "Nặng"],
  ["D06", "BỂ LỖ KIM ĐÁY", "D", "Nặng"],
  ["D07", "ĐỨT CHỈ ĐÁY", "D", "Nặng"],
  ["D08", "SỤP ĐÁY", "D", "Nghiêm trọng"],
  ["D09", "VÔ ĐÁY LỆCH", "D", "Nặng"],
  ["D10", "BỂ LỖ GÓC ĐÁY", "D", "Nặng"],
  ["D11", "RỐI CHỈ ĐÁY", "D", "Nặng"],
  ["D12", "RỐI CHỈ GÓC ĐÁY", "D", "Nặng"],
  ["D13", "XÌ GÓC", "D", "Nặng"],
  ["D14", "BẺ ĐÁY TO => THIẾU CHIỀU CAO TÚI", "D", "Nặng"],
  ["D15", "MAY LỆCH ĐÁY", "D", "Nặng"],
  ["D16", "NỔI CHỈ ĐÁY", "D", "Nặng"],
  ["D17", "THIẾU MŨI ĐẦU VÀO GÓC ĐÁY", "D", "Nặng"],
  ["D99", "KHÁC", "D", ""],
  ["H01", "NHĂN HÔNG", "H", "Nhẹ"],
  ["H02", "2 HÔNG GIỐNG NHAU", "H", "Nặng"],
  ["H03", "ĐỨT CHỈ HÔNG", "H", "Nặng"],
  ["H04", "LỎNG CHỈ HÔNG", "H", "Nặng"],
  ["H05", "SAI MÀU CHỈ HÔNG (XANH)", "H", "Nặng"],
  ["H99", "KHÁC", "H", ""],
  ["T01", "NHĂN MẶT", "T", "Nhẹ"],
  ["T02", "GÃY MẶT", "T", "Nhẹ"],
  ["T03", "NHĂN NẮP", "T", "Nhẹ"],
  ["T04", "MAY 2 MẶT GIỐNG NHAU", "T", "Nặng"],
  ["T05", "MAY NHĂN MẶT", "T", "Nặng"],
  ["T99", "KHÁC", "T", ""],
  ["V01", "VIỀN NHĂN THÂN", "V", "Nặng"],
  ["V02", "CÀ MANH VIỀN", "V", "Nặng"],
  ["V03", "RÁCH TÚI ĐƯỜNG VIỀN", "V", "Nghiêm trọng"],
  ["V04", "MAY VIỀN NHĂN MẶT", "V", "Nặng"],
  ["V05", "MAY VIỀN NHĂN THÂN", "V", "Nặng"],
  ["V06", "LỎNG CHỈ VIỀN", "V", "Nặng"],
  ["V07", "SỤP VIỀN", "V", "Nặng"],
  ["V08", "LẬT VIỀN", "V", "Nặng"],
  ["V09", "ĐỨT CHỈ VIỀN", "V", "Nặng"],
  ["V99", "KHÁC", "V", ""],
  ["X01", "XẾP LỆCH", "X", "Nhẹ"],
  ["X02", "XẾP NHĂN MẶT", "X", "Nhẹ"],
  ["X03", "XẾP NHĂN ĐÁY", "X", "Nhẹ"],
  ["X04", "XẾP NHĂN", "X", "Nhẹ"],
  ["X05", "XẾP NHĂN GÃY", "X", "Nhẹ"],
  ["X06", "XẾP TÚM MIỆNG", "X", "Nhẹ"],
  ["X07", "TÚM MIỆNG", "X", "Nhẹ"],
  ["X08", "XẾP NHĂN HÔNG", "X", "Nhẹ"],
  ["X09", "XẾP NHĂN MẶT NHĂN ĐÁY", "X", "Nhẹ"],
  ["X10", "XẾP GÃY MẶT", "X", "Nhẹ"],
  ["X11", "XẾP GÓC CAO THẤP", "X", "Nhẹ"],
  ["X12", "XẾP NHĂN MẶT NHĂN ĐÁY GÃY MẶT", "X", "Nhẹ"],
  ["X13", "GÓC CAO THẤP", "X", "Nhẹ"],
  ["X14", "LE MIỆNG", "X", "Nhẹ"],
  ["X99", "KHÁC", "X", ""],
  ["S01", "CHỈ THỪA", "S", "Nhẹ"],
  ["S02", "DƠ BÊN TRONG", "S", "Nhẹ"],
  ["S03", "CHỈ THỪA QUAI", "S", "Nhẹ"],
  ["S04", "TÓC TRÊN MẶT TÚI", "S", "Nghiêm trọng"],
  ["S05", "DƠ BÊN NGOÀI", "S", "Nhẹ"],
  ["S06", "TÓC TRÊN TÚI", "S", "Nghiêm trọng"],
  ["S07", "DƠ QUAI", "S", "Nặng"],
  ["S08", "CHỈ THỪA GÓC ĐÁY", "S", "Nhẹ"],
  ["S09", "TÓC DÍNH TRÊN TÚI", "S", "Nghiêm trọng"],
  ["S10", "CHỈ THỪA MIỆNG HÔNG", "S", "Nhẹ"],
  ["S11", "TÓC DƯỚI ĐÁY TÚI", "S", "Nghiêm trọng"],
  ["S12", "CÔN TRÙNG TRÊN TÚI", "S", "Nghiêm trọng"],
  ["S13", "CHỈ THỪA KHÓA ĐẦU", "S", "Nhẹ"],
  ["S99", "KHÁC", "S", ""],
  ["P01", "ĐỨT CHỈ KHÓA ĐẦU", "P", "Nặng"],
  ["P02", "MẤT NÚT", "P", "Nặng"],
  ["P03", "RỚT NÚT", "P", "Nặng"],
  ["P04", "RỐI CHỈ KHÓA ĐẦU", "P", "Nặng"],
  ["P05", "ĐỨT CHỈ NHÁM", "P", "Nặng"],
  ["P99", "KHÁC", "P", ""],
  ["C01", "LỖ KIM", "C", "Nặng"],
  ["C02", "ĐỨT CHỈ", "C", "Nặng"],
  ["C03", "LỒI ĐỊNH VỊ", "C", "Nặng"],
  ["C04", "SỤP", "C", "Nặng"],
  ["C05", "CÀ MANH", "C", "Nặng"],
  ["C06", "ĐỨT", "C", "Nặng"],
  ["C07", "MAY Ô LẬP TRÌNH SAI QUY CÁCH", "C", "Nặng"],
  ["C99", "KHÁC", "C", ""]
];

const CH_TU_VI_TRI = [
  'GÓC ĐÁY', 'MIỆNG HÔNG', 'KHÓA ĐẦU', 'QUAI CON', 'QUAI', 'MIỆNG',
  'ĐÁY', 'HÔNG', 'MẶT TÚI', 'MẶT', 'THÂN', 'VIỀN', 'NẮP', 'TÚI'
];

const CH_LOI_DONG_NGHIA_DON = {
  'GÃY MẶT TÚI': 'GÃY MẶT', 'LỆCH': 'XẾP LỆCH', 'NHĂN': 'XẾP NHĂN',
  'NHĂN MẶT TÚI': 'NHĂN MẶT', 'XẾP GÃY MẶT TÚI': 'XẾP GÃY MẶT',
  'NHĂN MẶT ĐÁY': 'NHĂN ĐÁY', 'NHĂN MẶT HÔNG': 'NHĂN HÔNG'
};

export function chTachLoi(ten) {
  if (!ten || ten.indexOf('=>') >= 0) return [ten];
  const vt = CH_TU_VI_TRI;
  let ra = [];
  let loai = '';
  ten.split(', ').forEach(function (p) {
    p = p.trim();
    if (!p) return;
    let v = '';
    for (let i = 0; i < vt.length; i++) {
      if (p.endsWith(' ' + vt[i])) { v = vt[i]; break; }
    }
    if (v) {
      loai = p.slice(0, p.length - v.length - 1).trim();
      ra.push(p);
    } else if (loai) {
      ra.push(loai + ' ' + p);
    } else {
      ra.push(p);
    }
    loai = v ? p.slice(0, p.length - v.length - 1) : p;
  });

  const reTach = new RegExp('(^|\\s)(' + vt.join('|') + ') (?=(NHĂN|GÃY|XẾP|LỆCH|TÚM))', 'g');
  ra = ra.reduce(function (a, x) {
    const m = x.match(/^(XẾP LỆCH|XẾP NHĂN|GÃY MẶT|XẾP TÚM MIỆNG)\s+(NHĂN .+|XẾP .+|GÃY .+|LỆCH)$/);
    const ds = m ? [m[1], m[2] === 'LỆCH' ? 'XẾP LỆCH' : m[2]] : x.replace(reTach, '$1$2|').split('|');
    return a.concat(ds);
  }, []);

  ra = ra.reduce(function (a, x) {
    const m = x.match(/^(.+) (QUAI|MIỆNG|ĐÁY) (QUAI|MIỆNG|ĐÁY)$/);
    return a.concat(m ? [m[1] + ' ' + m[2], m[1] + ' ' + m[3]] : [x]);
  }, []);

  return ra.map(function (x) {
    x = x.trim();
    return CH_LOI_DONG_NGHIA_DON[x] || x;
  }).filter(Boolean);
}

export function chViTriLoi(t) {
  if (/^XẾP|GÓC CAO THẤP|TÚM MIỆNG|LE MIỆNG/.test(t)) return 'X';
  if (/CHỈ THỪA|CHỈ RỚT|^DƠ|VẾT BẨN|TÓC|CÔN TRÙNG|ƯỚT|LÔNG|TÔ SƠN|LEM MỰC/.test(t)) return 'S';
  if (/NÚT|KHÓA|TEM|NHÁM|CÁCH NHIỆT/.test(t)) return 'P';
  if (/QUAI/.test(t)) return 'Q';
  if (/MIỆNG/.test(t)) return 'M';
  if (/ĐÁY|GÓC/.test(t)) return 'D';
  if (/HÔNG/.test(t)) return 'H';
  if (/VIỀN/.test(t)) return 'V';
  if (/MẶT|THÂN|TÚI|NẮP/.test(t)) return 'T';
  return 'C';
}

export function chTraLoi_(dm) {
  const r = { theoMa: {}, theoTen: {} };
  (dm || CH_MA_LOI).forEach(function (x) {
    const ma = chChu_(x[0]), ten = chChu_(x[1]);
    if (!/^[A-Z]\d{2}$/.test(ma)) return;
    r.theoMa[ma] = [ma, ten, chChu_(x[2]) || ma.charAt(0), x[3] || '', x[4] || ''];
    if (ten && ten !== 'KHÁC') r.theoTen[ten] = ma;
  });
  return r;
}

export function chNhanLoi(ma, tra) {
  const x = tra.theoMa[ma];
  return x ? ma + ' ' + x[1] : ma;
}

export function chMaLoi(t, tra, giuGhep) {
  t = chChu_(t);
  if (!t) return { ten: t, ma: '', khac: false };
  const m = t.match(/^([A-Z])\s?(\d{1,2})\b\s*(.*)$/);
  if (m) {
    const ma = m[1] + (m[2].length === 1 ? '0' : '') + m[2];
    const du = m[3].replace(/^[-–:]\s*/, '');
    if (tra.theoMa[ma]) {
      if (/99$/.test(ma)) {
        const moTa = du.replace(/^KHÁC\b\s*(\([^)]*\))?\s*[-–:]?\s*/, '').trim();
        return { ten: ma + ' KHÁC' + (moTa ? ' - ' + moTa : ''), ma: ma, khac: true, moTa: moTa };
      }
      return { ten: chNhanLoi(ma, tra), ma: ma, khac: false };
    }
  }
  if (tra.theoTen[t]) return { ten: chNhanLoi(tra.theoTen[t], tra), ma: tra.theoTen[t], khac: false };
  const don = chTachLoi(t);
  if (don.length === 1 && tra.theoTen[don[0]]) {
    return { ten: chNhanLoi(tra.theoTen[don[0]], tra), ma: tra.theoTen[don[0]], khac: false };
  }
  if (don.length > 1 && giuGhep) return { ten: t, ma: '', khac: false, ghep: true };
  const v = chViTriLoi(don[0] || t);
  let maKhac = v + '99';
  if (!tra.theoMa[maKhac]) maKhac = 'C99';
  return { ten: maKhac + ' KHÁC - ' + t, ma: maKhac, khac: true, moTa: t };
}

export function chDsGoiYLoi(tra) {
  return Object.keys(tra.theoMa).filter(function (ma) {
    return tra.theoMa[ma][4] !== 'NGƯNG';
  }).sort().map(function (ma) {
    return chNhanLoi(ma, tra);
  });
}

function chDsChuan_(ds, f) {
  if (!Array.isArray(ds)) return ds;
  const ra = [], co = {};
  ds.forEach(function (x) {
    const t = typeof x === 'string' ? f(x) : x;
    const k = typeof t === 'string' ? t : JSON.stringify(t);
    if (t === '' || co[k]) return;
    co[k] = 1;
    ra.push(t);
  });
  return ra;
}

const TRA_LOI_CACHE = chTraLoi_(CH_MA_LOI);

/* `tra`: bảng tra mã lỗi hiện hành (chTraLoiHienHanh_ trong khiLuu.js đọc MayDanhMucLoi);
   bỏ trống thì dùng bảng gốc CH_MA_LOI như trước. */
export function chChuanPhieuMay_(e, tra) {
  if (!e) return e;
  const bangTra = tra || TRA_LOI_CACHE;
  if (e.qcKiem) e.qcKiem = chQC(e.qcKiem);
  if (e.tenGiaCong) e.tenGiaCong = chTen(e.tenGiaCong);
  if (e.tenHang) e.tenHang = chTenHang(e.tenHang);
  if (e.ghiChu) e.ghiChu = chNcr(e.ghiChu);
  if (e.lyDoDoiKetQua) e.lyDoDoiKetQua = chNcr(e.lyDoDoiKetQua);

  ['loiNghiemTrong', 'loiNang', 'loiNhe'].forEach(function (k) {
    if (Array.isArray(e[k])) {
      e[k].forEach(function (d) {
        if (d && typeof d.ten === 'string' && d.ten) {
          d.ten = chMaLoi(chTenLoi(d.ten), bangTra, false).ten;
        }
      });
    }
  });
  return e;
}

export function chChuanCaiDatMay_(chuoi) {
  let c;
  try { c = typeof chuoi === 'string' ? JSON.parse(chuoi) : chuoi; } catch (e) { return chuoi; }
  if (!c || typeof c !== 'object') return chuoi;
  c.qcUsers = chDsChuan_(c.qcUsers, chTen);
  c.contractors = chDsChuan_(c.contractors, chTen);
  c.defectList = chDsChuan_(c.defectList, chTenLoi);
  c.criticalDefects = chDsChuan_(c.criticalDefects, chTenLoi);
  return typeof chuoi === 'string' ? JSON.stringify(c) : c;
}

export function chApDanhMucLoi_(settings, tra) {
  const s = settings || {};
  const ds = chDsGoiYLoi(tra || TRA_LOI_CACHE);
  s.defectList = ds.slice();
  s.criticalDefects = ds.slice();
  return s;
}
