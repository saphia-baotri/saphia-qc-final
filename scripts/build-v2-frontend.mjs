/**
 * BUILD & TRANSFORM @63 BUNDLE TO CLOUDFLARE STATIC ASSET (public/assets/app.js)
 * Tái cấu trúc giao diện theo 4 yêu cầu cốt lõi:
 * 1. Lược bỏ hoàn toàn: Final Inspection, Lịch giao nhận, Lưu trữ tháng, Số Lot BTP chờ, Bảo trì/Phục hồi, Chữ ký QC, Đóng/Mở PO May, Tải ảnh May.
 * 2. Hợp nhất quản lý QC May vào luồng chung (chung khoiDong, chung CaiDat, chung nhân viên QC, thanh chuyển đổi nhanh 3 nghiệp vụ).
 * 3. Gộp các Báo cáo & Đánh giá lại thành 2 trung tâm duy nhất:
 *    - Báo cáo Tổng hợp & Truy xuất PO (xuyên suốt NVL · Công đoạn · May, truy ngược ra phiếu gốc + nút Quay lại).
 *    - Đánh giá & Xếp hạng Chất lượng (gộp Đánh giá Nhà cung cấp NVL, Máy & Người đứng máy Công đoạn, Xưởng May gia công + Bảng Tổng kết kỳ tính thưởng A/B/C/D vào 1 màn hình duy nhất, hỗ trợ Xuất Excel .xlsx và In A4 độc lập sắc nét).
 * 4. Tách khỏi Base64 ra public/assets/app.js chuẩn UTF-8.
 */

import fs from 'fs';

const srcHtmlPath = 'D:/SAPHIA/QC/qc-nvl-tu-apps-script-20261003/Index.html';
const outAppJsPath = 'D:/SAPHIA/qc-cloudflare/public/assets/app.js';
const outIndexHtmlPath = 'D:/SAPHIA/qc-cloudflare/public/index.html';

const html = fs.readFileSync(srcHtmlPath, 'utf8');
const m = html.match(/var b64\s*=\s*"([^"]+)"/);
if (!m) throw new Error('Không tìm thấy chuỗi Base64 trong Index.html @63');

let js = Buffer.from(m[1], 'base64').toString('utf8');

function replaceExact(target, replacement, label) {
  const count = js.split(target).length - 1;
  if (count !== 1) {
    throw new Error(`[${label}] Kỳ vọng 1 lần nhưng thấy ${count} lần:\n${target.slice(0, 120)}`);
  }
  js = js.split(target).join(replacement);
  console.log(`✓ Đã cập nhật: ${label}`);
}

// =============================================================================
// 1. NÂNG CẤP IN ĐỘC LẬP A4 SẮC NÉT (window.inDocLapTuElement)
// =============================================================================
const oldHelperEnd = js.indexOf('function aC(e)');
if (oldHelperEnd > 0) {
  const cleanPrintHelpers = `
window.inDocLap=function(h){var f=document.getElementById("iframe-in-doc-lap");if(f)try{f.remove()}catch(e){}f=document.createElement("iframe");f.id="iframe-in-doc-lap";f.style.position="fixed";f.style.right="0";f.style.bottom="0";f.style.width="0";f.style.height="0";f.style.border="0";f.style.visibility="hidden";document.body.appendChild(f);var d=f.contentWindow.document;d.open();d.write(h);d.close();var p=function(){try{f.contentWindow.focus();f.contentWindow.print()}catch(e){try{var w=window.open("","_blank");if(w){w.document.write(h);w.document.close();w.focus();w.print()}}catch(e2){window.print()}}};var im=d.images;if(!im||!im.length){setTimeout(p,250)}else{var l=0,t=im.length,dn=!1,cd=function(){if(!dn){dn=!0;p()}};for(var i=0;i<t;i++){if(im[i].complete)l++;else im[i].onload=im[i].onerror=function(){l++;if(l>=t)cd()}}if(l>=t)setTimeout(cd,200);else setTimeout(cd,1500)}};
window.inDocLapTuElement=function(el,title){
  if(!el){window.print();return}
  var c=el.cloneNode(!0);
  var np=c.querySelectorAll(".no-print");
  for(var i=0;i<np.length;i++)np[i].remove();
  var tbls=c.querySelectorAll("table");
  for(var i=0;i<tbls.length;i++){
    var tbl=tbls[i];
    if(tbl.querySelectorAll("th").length===7){
      if(i===0)tbl.className+=" saphia-report-table-detail";
      else if(i===1)tbl.className+=" saphia-report-table-summary";
    }
  }
  var css="@page{size:A4 portrait;margin:8mm 10mm;}*{box-sizing:border-box;}body{font-family:Arial,sans-serif;color:#000;background:#fff;margin:0;padding:0;font-size:9pt;line-height:1.3;}table{width:100%;border-collapse:collapse;table-layout:fixed;margin-top:8px;}th,td{border:1px solid #000!important;padding:4px 5px!important;word-wrap:break-word;overflow-wrap:break-word;height:auto;font-size:8pt;}th{background-color:#f2f2f2!important;font-weight:bold;text-align:center;font-size:8pt;-webkit-print-color-adjust:exact;print-color-adjust:exact;}thead{display:table-header-group;}tr{page-break-inside:avoid;break-inside:avoid;}.text-center{text-align:center!important;}.text-left{text-align:left!important;}.text-right{text-align:right!important;}.font-bold{font-weight:bold!important;}.font-mono{font-family:monospace!important;}.flex{display:flex!important;}.justify-end{justify-content:flex-end!important;}.gap-10{gap:40px!important;}img{max-width:100%;}"+
  ".saphia-report-table-detail th:nth-child(1),.saphia-report-table-detail td:nth-child(1){width:5%!important;text-align:center!important;}"+
  ".saphia-report-table-detail th:nth-child(2),.saphia-report-table-detail td:nth-child(2){width:41%!important;text-align:left!important;word-break:keep-all!important;}"+
  ".saphia-report-table-detail th:nth-child(3),.saphia-report-table-detail td:nth-child(3){width:14%!important;text-align:center!important;}"+
  ".saphia-report-table-detail th:nth-child(4),.saphia-report-table-detail td:nth-child(4){width:10%!important;text-align:center!important;}"+
  ".saphia-report-table-detail th:nth-child(5),.saphia-report-table-detail td:nth-child(5){width:10%!important;text-align:center!important;font-family:monospace!important;}"+
  ".saphia-report-table-detail th:nth-child(6),.saphia-report-table-detail td:nth-child(6){width:10%!important;text-align:center!important;font-family:monospace!important;}"+
  ".saphia-report-table-detail th:nth-child(7),.saphia-report-table-detail td:nth-child(7){width:10%!important;text-align:center!important;font-family:monospace!important;}"+
  ".saphia-report-table-summary th:nth-child(1),.saphia-report-table-summary td:nth-child(1){width:22%!important;text-align:left!important;}"+
  ".saphia-report-table-summary th:nth-child(2),.saphia-report-table-summary td:nth-child(2){width:26%!important;text-align:left!important;}"+
  ".saphia-report-table-summary th:nth-child(3),.saphia-report-table-summary td:nth-child(3){width:10%!important;text-align:center!important;font-family:monospace!important;}"+
  ".saphia-report-table-summary th:nth-child(4),.saphia-report-table-summary td:nth-child(4){width:10%!important;text-align:center!important;font-family:monospace!important;}"+
  ".saphia-report-table-summary th:nth-child(5),.saphia-report-table-summary td:nth-child(5){width:10%!important;text-align:center!important;font-family:monospace!important;}"+
  ".saphia-report-table-summary th:nth-child(6),.saphia-report-table-summary td:nth-child(6){width:11%!important;text-align:center!important;font-family:monospace!important;}"+
  ".saphia-report-table-summary th:nth-child(7),.saphia-report-table-summary td:nth-child(7){width:11%!important;text-align:center!important;font-family:monospace!important;}";
  window.inDocLap("<!DOCTYPE html><html><head><meta charset=\\"utf-8\\"><title>"+(title||"Báo cáo")+"</title><style>"+css+"</style></head><body>"+c.innerHTML+"</body></html>");
};
`;
  js = cleanPrintHelpers + js.slice(oldHelperEnd);
  console.log('✓ Đã chuẩn hóa window.inDocLap và window.inDocLapTuElement');
}

// =============================================================================
// 2. NÂNG CẤP TRUNG TÂM ĐÁNH GIÁ & XẾP HẠNG CHẤT LƯỢNG (HỢP NHẤT 3 PHÂN HỆ + TỔNG KẾT KỲ MAY)
// =============================================================================
const dgStart = js.indexOf('/* =====================================================================================\n   QC — ĐÁNH GIÁ ĐỐI TƯỢNG (18/11/2026)');
const dgEndMarker = '/* ============================ hết phần Đánh giá đối tượng ============================ */';
const dgEnd = js.indexOf(dgEndMarker);
if (dgStart < 0 || dgEnd < 0) throw new Error('Không tìm thấy khối QcDanhGia trong gói build');

const unifiedDanhGiaCode = `
/* =====================================================================================
   TRUNG TÂM ĐÁNH GIÁ & XẾP HẠNG CHẤT LƯỢNG HỢP NHẤT (V2 CLOUDFLARE)
   Tích hợp cả 3 góc nhìn vào chung 1 màn hình duy nhất:
     1. Nhà cung cấp (NVL đầu vào)
     2. Máy & Người đứng máy (Công đoạn SX)
     3. Xưởng May gia công & Bảng Tổng kết kỳ tính thưởng A/B/C/D
   ===================================================================================== */

var QCDG_NGUONG = { A: 95, B: 85, tuNgay: "2026-10-07" };
function qcDgChuanNguong(ng) {
  var a = Number(ng && ng.A), b = Number(ng && ng.B);
  if (!isFinite(a) || a <= 0 || a > 100) a = QCDG_NGUONG.A;
  if (!isFinite(b) || b < 0 || b >= a) b = Math.min(QCDG_NGUONG.B, Math.max(0, a - 1));
  var tu = ng && typeof ng.tuNgay === "string" && /^\\d{4}-\\d{2}-\\d{2}$/.test(ng.tuNgay) ? ng.tuNgay : QCDG_NGUONG.tuNgay;
  return { A: a, B: b, tuNgay: tu };
}
function qcDgDauThang() {
  var d = new Date(), m = d.getMonth() + 1;
  return d.getFullYear() + "-" + (m < 10 ? "0" + m : String(m)) + "-01";
}
function qcDgTuMacDinh(cheDo, nguong) {
  return cheDo && cheDo.module === "congdoan" ? nguong.tuNgay : qcDgDauThang();
}
var QCDG_MUC = { nt: "Nghiêm trọng", nang: "Nặng", nhe: "Nhẹ" };
var QCDG_HANG_MUC = { nt: 3, nang: 2, nhe: 1 };
var QCDG_TAT_CA_CHE_DO = [
  { id: "ncc", ten: "1. Nhà cung cấp (NVL đầu vào)", module: "nvl", theoMau: false, nhan: "Nhà cung cấp" },
  { id: "may_nguoi", ten: "2. Máy & Người đứng máy (Công đoạn SX)", module: "congdoan", theoMau: true, nhan: "Máy & Người đứng máy", nhanMay: "Máy", nhanNguoi: "Người đứng máy" },
  { id: "xuong", ten: "3. Xưởng May gia công & Tính thưởng kỳ", module: "may", theoMau: false, nhan: "Xưởng gia công" }
];
var QCDG_CHE_DO = {
  nvlcd: QCDG_TAT_CA_CHE_DO,
  may: [QCDG_TAT_CA_CHE_DO[2], QCDG_TAT_CA_CHE_DO[0], QCDG_TAT_CA_CHE_DO[1]]
};
var QCDG_CHUA_MAY = "— chưa khai máy —", QCDG_CHUA_NGUOI = "— chưa khai người —";

function qcDgTachNguoi(s) {
  var t0 = String(s || "").trim();
  if (!t0 || t0.indexOf("+") >= 0) return [];
  return [t0];
}
function qcDgMucNang(a, b) { return (QCDG_HANG_MUC[a] || 0) >= (QCDG_HANG_MUC[b] || 0) ? a : b; }
function qcDgThemLoi(m, ten, muc, so) {
  var o = m.get(ten);
  if (!o) { o = { ten: ten, muc: muc, soLan: 0 }; m.set(ten, o); }
  o.muc = qcDgMucNang(o.muc, muc); o.soLan += so;
}

function qcDgLoTuPhieu(ds, tcList, pt, xet, module, nhomMa) {
  var nhom = new Map();
  (ds || []).forEach(function (e) {
    if (!e || e.module !== module || e.deletedAt) return;
    if (e.danhGia !== "PASS" && e.danhGia !== "FAIL") return;
    var s = (tcList || []).find(function (a) { return a.id === e.tieuChuanId; }) || null;
    var refs = (s && s.chiTieuRefs) || [], tc = e.tieuChuan || {};
    var muc = function (id) {
      var b = tc[id], c = refs.find(function (r) { return r.chiTieuId === id; });
      return (b && b.mucLoi) || (c && c.mucLoi) || "nang";
    };
    var dangDemLoi = (e.rows || []).some(function (r) { return r && r.values && typeof r.values.ten === "string"; })
      || (Array.isArray(e.chiTietLoi) && e.chiTietLoi.some(function (c) { return c && c.ten && !c.chiTieuId; }));
    var dongLoi = !dangDemLoi ? [] : (e.chiTietLoi || []).map(function (c) {
      var ten = String((c && c.ten) || "").replace(/\\s+/g, " ").trim().toUpperCase();
      var md = String((c && c.mucDo) || "").toLowerCase();
      return { ten: ten, muc: /nghi/.test(md) ? "nt" : /nh[eẹ]/.test(md) ? "nhe" : "nang", so: Math.max(Number(c && c.soLuong) || 0, 1) };
    }).filter(function (c) { return c.ten; });
    var mau = dangDemLoi ? [] : (e.rows || []).map(function (r) {
      var loi = [];
      refs.forEach(function (g) {
        var y = pt && pt.get ? pt.get(g.chiTieuId) : null; if (!y) return;
        var v = r.values ? r.values[g.chiTieuId] : undefined;
        if (typeof xet === "function" && xet(y, v, tc[g.chiTieuId] || g)) loi.push({ ten: y.ten || g.chiTieuId, muc: muc(g.chiTieuId) });
      });
      var ngRaw = String(r.nguoiThucHien || e.nguoiThucHien || "");
      return { phieuId: e.id, may: String(r.may || e.may || "").trim(), nguoi: qcDgTachNguoi(ngRaw), boNguoi: ngRaw.indexOf("+") >= 0, loi: loi };
    });
    var doiTuong = module === "nvl" ? (String(e.nccTen || "").trim() || "— chưa ghi NCC —") : (e.congDoanTen || "— chưa rõ công đoạn —");
    var lot = String(e.soLot || "").trim();
    var key = lot ? (module === "nvl" ? [doiTuong, lot] : [doiTuong, e.ngayKiem, e.ca, lot]).join("|") : "id|" + e.id;
    var lo = nhom.get(key);
    if (!lo) {
      lo = { key: key, ngay: e.ngayKiem || "", ca: e.ca || "", doiTuong: doiTuong, soLot: lot, tenHang: [], po: [], nhom: [],
        sl: 0, ketQua: "PASS", ncr: false, phieu: [], phieuLoi: new Set(), mau: [], loi: new Map(), xepLoaiMay: "" };
      nhom.set(key, lo);
    }
    if ((e.ngayKiem || "") > lo.ngay) lo.ngay = e.ngayKiem;
    var th = String(e.tenHang || e.nvlTen || "").trim();
    if (th && lo.tenHang.indexOf(th) < 0) lo.tenHang.push(th);
    var po = String(e.poSo || "").trim();
    if (po && lo.po.indexOf(po) < 0) lo.po.push(po);
    var nm = (nhomMa && nhomMa.get(e.nhomId)) || "";
    if (nm && lo.nhom.indexOf(nm) < 0) lo.nhom.push(nm);
    lo.sl = Math.max(lo.sl, Number(e.slLo) || 0);
    if (e.danhGia === "FAIL") lo.ketQua = "FAIL";
    if (/\\bNCR\\b/i.test(e.ghiChu || "")) lo.ncr = true;
    lo.phieu.push(e);
    if (e.danhGia === "FAIL" || dongLoi.length || mau.some(function (m) { return m.loi.length > 0; })) lo.phieuLoi.add(e.id);
    mau.forEach(function (m) { lo.mau.push(m); m.loi.forEach(function (l) { qcDgThemLoi(lo.loi, l.ten, l.muc, 1); }); });
    dongLoi.forEach(function (l) { qcDgThemLoi(lo.loi, l.ten, l.muc, l.so); });
    lo.soDongLoi = (lo.soDongLoi || 0) + dongLoi.length;
  });
  return Array.from(nhom.values());
}

function qcDgLoTuMay(ds) {
  var kq = [];
  (ds || []).forEach(function (e) {
    if (!e || e.deletedAt) return;
    var loi = new Map();
    [["loiNghiemTrong", "nt"], ["loiNang", "nang"], ["loiNhe", "nhe"]].forEach(function (p) {
      (e[p[0]] || []).forEach(function (l) {
        var ten = String((l && l.ten) || "").trim(); if (!ten) return;
        qcDgThemLoi(loi, ten, p[1], Math.max(Number(l.soLuong) || 0, 1));
      });
    });
    kq.push({ key: "may|" + e.id, ngay: e.ngayKiemTra || "", ca: "", doiTuong: String(e.tenGiaCong || "").trim() || "— chưa ghi xưởng —",
      soLot: e.isRecheck ? "Tái kiểm" : "", tenHang: e.tenHang ? [e.tenHang] : [], po: e.poSo ? [e.poSo] : [], nhom: [],
      sl: Number(e.slGiaoHang) || 0, ketQua: e.ketQua === "FAIL" ? "FAIL" : "PASS", ncr: false, phieu: [e], mau: [], loi: loi,
      xepLoaiMay: e.xepLoai || "" });
  });
  return kq;
}

function qcDgLoc(los, loc) {
  var tim = String(loc.tim || "").trim().toUpperCase();
  return los.filter(function (lo) {
    if (loc.tu && lo.ngay < loc.tu) return false;
    if (loc.den && lo.ngay > loc.den) return false;
    if (loc.congDoan && lo.doiTuong !== loc.congDoan) return false;
    if (loc.nhom && lo.nhom.indexOf(loc.nhom) < 0) return false;
    if (tim && !lo.tenHang.some(function (a) { return a.toUpperCase().indexOf(tim) >= 0; })
      && !lo.po.some(function (a) { return a.toUpperCase().indexOf(tim) >= 0; })
      && lo.soLot.toUpperCase().indexOf(tim) < 0) return false;
    return true;
  });
}

function qcDgXepLoai(o, theoMau, nguong) {
  if (!o.soDonVi) return "";
  var ng = qcDgChuanNguong(nguong);
  if (o.tyLeDat >= ng.A && (theoMau || !o.loFailNang)) return "A";
  if (o.tyLeDat >= ng.B) return "B";
  return "C";
}

function qcDgTongHop(los, cheDo, nguong) {
  var ng = qcDgChuanNguong(nguong);
  var m = new Map();
  function lay(ten) {
    var o = m.get(ten);
    if (!o) {
      var p0 = cheDo.id === "may_nguoi" ? ten.split(" · ") : [ten, ""];
      o = { ten: ten, may: p0[0] || "", nguoi: p0[1] || "", los: [], soLo: 0, loDat: 0, loFail: 0, loNcr: 0, loFailNang: 0, sl: 0, soMau: 0, soMauLoi: 0,
        loi: new Map(), thang: new Map(), lienKet: new Map(), hangMay: { A: 0, B: 0, C: 0, D: 0 } };
      m.set(ten, o);
    }
    return o;
  }
  function gopLo(o, lo, loiCuaLo, loHien) {
    o.los.push(loHien || lo); o.soLo++; o.sl += lo.sl;
    if (lo.ketQua === "FAIL") o.loFail++; else o.loDat++;
    if (lo.ncr) o.loNcr++;
    var nang = false;
    loiCuaLo.forEach(function (l) { if (l.muc !== "nhe") nang = true; });
    if (lo.ketQua === "FAIL" && nang) o.loFailNang++;
    if (o.hangMay[lo.xepLoaiMay] !== undefined) o.hangMay[lo.xepLoaiMay]++;
    var th = lo.ngay.slice(0, 7);
    if (th) { var t0 = o.thang.get(th) || { thang: th, lo: 0, fail: 0, mau: 0, mauLoi: 0 }; t0.lo++; if (lo.ketQua === "FAIL") t0.fail++; o.thang.set(th, t0); }
    return th;
  }
  los.forEach(function (lo) {
    if (!cheDo.theoMau) {
      var o = lay(lo.doiTuong), ds = Array.from(lo.loi.values());
      gopLo(o, lo, ds);
      ds.forEach(function (l) { qcDgThemLoi(o.loi, l.ten, l.muc, l.soLan); var x0 = o.loi.get(l.ten); x0.soLo = (x0.soLo || 0) + 1; });
      lo.mau.forEach(function (mm) { o.soMau++; if (mm.loi.length) o.soMauLoi++; });
      return;
    }
    var theoTen = new Map();
    lo.mau.forEach(function (mm) {
      if ((cheDo.id === "nguoi" || cheDo.id === "may_nguoi") && mm.boNguoi) return;
      var mTen = mm.may || QCDG_CHUA_MAY, nTen = mm.nguoi.length ? mm.nguoi[0] : QCDG_CHUA_NGUOI;
      var tens = cheDo.id === "may" ? [mTen] : cheDo.id === "may_nguoi" ? [mTen + " · " + nTen] : (mm.nguoi.length ? mm.nguoi : [QCDG_CHUA_NGUOI]);
      tens.forEach(function (ten) { var a = theoTen.get(ten) || []; a.push(mm); theoTen.set(ten, a); });
    });
    theoTen.forEach(function (maus, ten) {
      var o = lay(ten), loiLo = new Map(), phieuCuaTen = new Set(), phieuLoiCuaTen = new Set();
      maus.forEach(function (mm) {
        o.soMau++;
        if (mm.phieuId) phieuCuaTen.add(mm.phieuId);
        if (mm.loi.length) { o.soMauLoi++; if (mm.phieuId) phieuLoiCuaTen.add(mm.phieuId); }
        mm.loi.forEach(function (l) { qcDgThemLoi(loiLo, l.ten, l.muc, 1); });
        if (cheDo.id === "may" && !mm.boNguoi) {
          var nt = mm.nguoi.length ? mm.nguoi[0] : QCDG_CHUA_NGUOI;
          var lk = o.lienKet.get(nt) || { ten: nt, soMau: 0, soMauLoi: 0 };
          lk.soMau++; if (mm.loi.length) lk.soMauLoi++; o.lienKet.set(nt, lk);
        } else if (cheDo.id === "nguoi") {
          var mt = mm.may || QCDG_CHUA_MAY;
          var lk2 = o.lienKet.get(mt) || { ten: mt, soMau: 0, soMauLoi: 0 };
          lk2.soMau++; if (mm.loi.length) lk2.soMauLoi++; o.lienKet.set(mt, lk2);
        }
      });
      var dsPhieuRieng = phieuCuaTen.size ? lo.phieu.filter(function (ph) { return phieuCuaTen.has(ph.id); }) : lo.phieu;
      var loRieng = Object.assign({}, lo, { loi: loiLo, phieu: dsPhieuRieng.length ? dsPhieuRieng : lo.phieu, phieuLoi: phieuLoiCuaTen });
      var th = gopLo(o, lo, Array.from(loiLo.values()), loRieng);
      if (th) { var t0 = o.thang.get(th); t0.mau += maus.length; t0.mauLoi += maus.filter(function (mm) { return mm.loi.length; }).length; }
      loiLo.forEach(function (l) { qcDgThemLoi(o.loi, l.ten, l.muc, l.soLan); var x0 = o.loi.get(l.ten); x0.soLo = (x0.soLo || 0) + 1; });
    });
  });
  var kq = Array.from(m.values()).map(function (o) {
    o.soDonVi = cheDo.theoMau ? o.soMau : o.soLo;
    var dat = cheDo.theoMau ? o.soMau - o.soMauLoi : o.loDat;
    o.tyLeDat = o.soDonVi ? dat / o.soDonVi * 100 : 0;
    o.dsLoi = Array.from(o.loi.values()).sort(function (a, b) { return (b.soLo || 0) - (a.soLo || 0) || b.soLan - a.soLan || a.ten.localeCompare(b.ten, "vi"); });
    o.dsThang = Array.from(o.thang.values()).sort(function (a, b) { return a.thang.localeCompare(b.thang); });
    o.dsLienKet = Array.from(o.lienKet.values()).map(function (lk) {
      lk.tyLeDat = lk.soMau ? (lk.soMau - lk.soMauLoi) / lk.soMau * 100 : 0;
      return lk;
    }).sort(function (a, b) { return b.soMau - a.soMau || a.tyLeDat - b.tyLeDat; });
    o.los.sort(function (a, b) { return b.ngay.localeCompare(a.ngay) || a.soLot.localeCompare(b.soLot, "vi", { numeric: true }); });
    o.demMuc = { nt: 0, nang: 0, nhe: 0 };
    o.dsLoi.forEach(function (l) { o.demMuc[l.muc] += l.soLan; });
    o.xepLoai = cheDo.module === "may" ? "" : qcDgXepLoai(o, cheDo.theoMau, ng);
    return o;
  });
  kq.sort(function (a, b) { return a.tyLeDat - b.tyLeDat || b.soDonVi - a.soDonVi || a.ten.localeCompare(b.ten, "vi"); });
  return kq;
}

function qcDgH(ty, p) {
  var c = Array.prototype.slice.call(arguments, 2), props = Object.assign({}, p || {}), key = props.key;
  delete props.key;
  var ds = [];
  (function phang(a) { a.forEach(function (z) { if (Array.isArray(z)) phang(z); else if (z !== null && z !== undefined && z !== false && z !== "") ds.push(z); }); })(c);
  if (ds.length) props.children = ds.length === 1 ? ds[0] : ds;
  return key === undefined ? t.jsx(ty, props) : t.jsx(ty, props, key);
}
function qcDgNgay(s) { if (!s) return ""; var p = s.split("-"); return p.length === 3 ? p[2] + "/" + p[1] + "/" + p[0] : s; }
function qcDgPt(n) { return (Math.round(n * 10) / 10).toLocaleString("vi-VN") + "%"; }
function qcDgSo(n) { return (Number(n) || 0).toLocaleString("vi-VN"); }
var QCDG_MAU_HANG = { A: "#15803D", B: "#B45309", C: "#B91C1C", D: "#7F1D1D" };
var QCDG_MAU_MUC = { nt: "#7F1D1D", nang: "#B91C1C", nhe: "#B45309" };

function QcDgThe(p) {
  return qcDgH("div", { className: "bg-white rounded-xl border border-slate-200 p-4" },
    qcDgH("p", { className: "text-xs text-slate-500" }, p.nhan),
    qcDgH("p", { className: "text-xl font-bold font-mono", style: { color: p.mau || "#1E3A5F" } }, p.giaTri),
    p.phu ? qcDgH("p", { className: "text-[11px] text-slate-400" }, p.phu) : null);
}

function QcDgMucChip(p) {
  return qcDgH("span", { className: "rounded px-1.5 py-0.5 text-[11px] font-semibold mb-1",
    style: { display: "inline-block", marginRight: 4, background: p.muc === "nhe" ? "#FEF3C7" : "#FEE2E2", color: QCDG_MAU_MUC[p.muc] || "#334155" }, title: "Mức " + (QCDG_MUC[p.muc] || "") },
    p.ten, p.so > 1 ? " ×" + p.so : null);
}

function qcDgXuatExcel(o, cheDo, xuatExcel) {
  var sheetLo = [["ĐÁNH GIÁ " + cheDo.nhan.toUpperCase() + ": " + o.ten], [],
    ["Ngày", "Số Lot", "Tên hàng", "PO", "SL lô", "Kết quả", "NCR", "Lỗi (mức · số lần)"]];
  o.los.forEach(function (lo) {
    sheetLo.push([qcDgNgay(lo.ngay), lo.soLot, lo.tenHang.join("; "), lo.po.join("; "), lo.sl || "", lo.ketQua, lo.ncr ? "NCR" : "",
      Array.from(lo.loi.values()).map(function (l) { return l.ten + " (" + QCDG_MUC[l.muc] + " · " + l.soLan + ")"; }).join("; ")]);
  });
  var sheetLoi = [["Lỗi thường gặp", "Mức", "Số lô mắc", "Số lần"]];
  o.dsLoi.forEach(function (l) { sheetLoi.push([l.ten, QCDG_MUC[l.muc], l.soLo || 0, l.soLan]); });
  var tenFile = "Danh-gia-" + o.ten.replace(/[^A-Za-z0-9À-ỹ]+/g, "-");
  if (typeof xuatExcel === "function") {
    xuatExcel([{ ten: "Danh sach lo", dong: sheetLo }, { ten: "Loi thuong gap", dong: sheetLoi }], tenFile + ".xlsx");
    return;
  }
}

/* Tính Tổng kết kỳ May gia công (xếp hạng Chất lượng + Giao hàng = Xếp loại cuối A/B/C/D & Mức thưởng) */
function qcDgTinhTongKetKyMay(dsMay, planMay, maySettings, kyChon) {
  var entriesKy = (dsMay || []).filter(function (d) { return d && d.ky === kyChon; });
  var byGc = new Map();
  entriesKy.forEach(function (d) {
    var ten = String(d.tenGiaCong || "").trim() || "—";
    if (!byGc.has(ten)) byGc.set(ten, []);
    byGc.get(ten).push(d);
  });
  var rules = (maySettings && Array.isArray(maySettings.rankFailRules) && maySettings.rankFailRules.length) ? maySettings.rankFailRules : rp;
  var rewards = (maySettings && maySettings.rewardAmounts) || c2;
  var rows = Array.from(byGc.entries()).map(function (pair) {
    var ten = pair[0], list = pair[1];
    var soLan = list.length;
    var tongSL = list.reduce(function (s, x) { return s + (Number(x.slGiaoHang) || 0); }, 0);
    var failCount = list.filter(function (x) { return x.ketQua === "FAIL"; }).length;
    var avgTyLe = soLan ? list.reduce(function (s, x) { return s + (Number(x.tyLeLoi) || 0); }, 0) / soLan : 0;
    var dangKy = (planMay || []).filter(function (p) { return p && p.tenGiaCong === ten && (!p.ky || p.ky === kyChon); })
      .reduce(function (s, p) { return s + (Number(p.slDangKy) || 0) + (Number(p.slDieuChinh) || 0); }, 0);
    var qRank = m2(failCount, avgTyLe, tongSL, rules);
    var pct = dangKy > 0 ? tongSL / dangKy * 100 : null;
    var dRank = pct != null ? p2(pct) : null;
    var finalRank = (dRank && qu[dRank] > qu[qRank]) ? dRank : qRank;
    return {
      ten: ten,
      soLan: soLan,
      dangKy: dangKy,
      tongSL: tongSL,
      pctHoanThanh: pct,
      failCount: failCount,
      avgTyLe: avgTyLe,
      qualityRank: qRank,
      deliveryRank: dRank,
      xepLoaiKy: finalRank,
      mucThuong: Xu(finalRank, rewards)
    };
  });
  rows.sort(function (a, b) { return (qu[a.xepLoaiKy] || 0) - (qu[b.xepLoaiKy] || 0) || b.tongSL - a.tongSL; });
  return rows;
}

function QcDgCaiDat(p) {
  var ng0 = qcDgChuanNguong(p.settings && p.settings.danhGiaNguong);
  var sA = x.useState(String(ng0.A)), mucA = sA[0], setMucA = sA[1];
  var sB = x.useState(String(ng0.B)), mucB = sB[0], setMucB = sB[1];
  var sTu = x.useState(ng0.tuNgay), tuNgay = sTu[0], setTuNgay = sTu[1];
  var sLoi = x.useState(""), baoLoi = sLoi[0], setBaoLoi = sLoi[1];
  var oChu = "rounded-lg border border-slate-300 px-3 py-2 text-sm";

  function luu() {
    var a = Number(mucA), b = Number(mucB);
    if (!isFinite(a) || a <= 0 || a > 100) { setBaoLoi("Ngưỡng Loại A phải trong khoảng 1–100%."); return; }
    if (!isFinite(b) || b < 0 || b >= a) { setBaoLoi("Ngưỡng Loại B phải nhỏ hơn ngưỡng Loại A và ≥ 0%."); return; }
    if (tuNgay && !/^\\d{4}-\\d{2}-\\d{2}$/.test(tuNgay)) { setBaoLoi("Ngày bắt đầu không hợp lệ."); return; }
    setBaoLoi("");
    var moi = Object.assign({}, p.settings || {}, { danhGiaNguong: { A: a, B: b, tuNgay: tuNgay || QCDG_NGUONG.tuNgay } });
    if (typeof p.onLuu === "function") p.onLuu(moi);
  }
  function macDinh() {
    setMucA(String(QCDG_NGUONG.A)); setMucB(String(QCDG_NGUONG.B)); setTuNgay(QCDG_NGUONG.tuNgay); setBaoLoi("");
  }

  return qcDgH("div", { className: "bg-white rounded-xl border border-slate-200 p-5 space-y-4" },
    qcDgH("div", null,
      qcDgH("h3", { className: "text-base font-bold text-[#1E3A5F]" }, "Ngưỡng xếp loại Đánh giá (NVL & Công đoạn)"),
      qcDgH("p", { className: "text-xs text-slate-500 mt-1" }, "Áp dụng cho màn Đánh giá. Phân hệ May áp dụng bảng ngưỡng FAIL & Giao hàng A–D tính thưởng.")),
    qcDgH("div", { className: "grid sm:grid-cols-3 gap-4" },
      qcDgH("label", { className: "block" },
        qcDgH("span", { className: "block text-xs font-medium text-slate-500 mb-1" }, "Loại A — Tỷ lệ đạt tối thiểu (%)"),
        qcDgH("input", { type: "number", min: 1, max: 100, step: "0.5", className: oChu + " w-full", value: mucA, onChange: function (e) { setMucA(e.target.value); } }),
        qcDgH("span", { className: "block text-[11px] text-slate-400 mt-1" }, "Và không có lô FAIL do lỗi Nghiêm trọng/Nặng (chế độ Lô).")),
      qcDgH("label", { className: "block" },
        qcDgH("span", { className: "block text-xs font-medium text-slate-500 mb-1" }, "Loại B — Tỷ lệ đạt tối thiểu (%)"),
        qcDgH("input", { type: "number", min: 0, max: 99, step: "0.5", className: oChu + " w-full", value: mucB, onChange: function (e) { setMucB(e.target.value); } }),
        qcDgH("span", { className: "block text-[11px] text-slate-400 mt-1" }, "Dưới mức này xếp Loại C.")),
      qcDgH("label", { className: "block" },
        qcDgH("span", { className: "block text-xs font-medium text-slate-500 mb-1" }, "Ngày bắt đầu tính (Công đoạn SX)"),
        qcDgH("input", { type: "date", className: oChu + " w-full", value: tuNgay, onChange: function (e) { setTuNgay(e.target.value); } }),
        qcDgH("span", { className: "block text-[11px] text-slate-400 mt-1" }, "Mặc định 07/10/2026 (sau chuẩn hoá). NVL & May mặc định từ đầu tháng."))),
    baoLoi ? qcDgH("p", { className: "text-xs font-medium", style: { color: "#B91C1C" } }, baoLoi) : null,
    qcDgH("div", { className: "flex flex-wrap gap-2 pt-2" },
      qcDgH("button", { type: "button", onClick: luu, className: "rounded-lg bg-[#1E3A5F] text-white px-4 py-2 text-sm font-semibold hover:bg-[#16304F]" }, "Lưu ngưỡng đánh giá"),
      qcDgH("button", { type: "button", onClick: macDinh, className: "rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50" }, "Khôi phục mặc định (95 / 85)")));
}

var QCDG_NHO = {};
function QcDanhGia(p) {
  var nguong = qcDgChuanNguong(p.nguong);
  var cacCheDo = QCDG_CHE_DO[p.phanHe] || QCDG_TAT_CA_CHE_DO;
  var nho = QCDG_NHO.chung || (QCDG_NHO.chung = {});
  function giu(ten, macDinh) {
    var s = x.useState(nho[ten] !== undefined ? nho[ten] : macDinh);
    return [s[0], function (v) { nho[ten] = v; s[1](v); }];
  }
  var macDinhId = p.phanHe === "may" ? "xuong" : cacCheDo[0].id;
  var s1 = giu("cheDo", macDinhId), cheDoId = s1[0], datCheDo = s1[1];
  var cheDo = QCDG_TAT_CA_CHE_DO.find(function (c) { return c.id === cheDoId; }) || cacCheDo[0];
  var tuMacDinh = qcDgTuMacDinh(cheDo, nguong);
  var s2 = giu("tu", tuMacDinh), tu = s2[0], datTu = s2[1];
  var s3 = giu("den", ""), den = s3[0], datDen = s3[1];
  var s4 = giu("nhom", ""), nhomLoc = s4[0], datNhom = s4[1];
  var s5 = giu("tim", ""), tim = s5[0], datTim = s5[1];
  var s6 = giu("chon", ""), chon = s6[0], datChon = s6[1];
  var s7 = giu("toiThieu", ""), toiThieuGo = s7[0], datToiThieu = s7[1];
  var s8 = giu("sapXep", "tyle"), sapXep = s8[0], datSapXep = s8[1];
  var s9 = giu("congDoan", ""), cdLoc = s9[0], datCdLoc = s9[1];
  var s10 = giu("mayLoc", ""), mayLoc = s10[0], datMayLoc = s10[1];
  var s11 = giu("nguoiLoc", ""), nguoiLoc = s11[0], datNguoiLoc = s11[1];
  var vungIn = x.useRef(null);
  var vungInKy = x.useRef(null);

  var dsMayData = (p.dsMay && p.dsMay.length) ? p.dsMay : ((window.__qcMayBoot && window.__qcMayBoot.entries) || []);
  var planMayData = (p.planMay && p.planMay.length) ? p.planMay : ((window.__qcMayBoot && window.__qcMayBoot.plan) || []);
  var maySettingsData = p.maySettings || (window.__qcMayBoot && window.__qcMayBoot.settings) || {};
  var dsNvlData = (p.ds && p.ds.length) ? p.ds : (window.__qcNvlEntries || []);

  var dsKyMay = x.useMemo(function () {
    var s = new Set();
    dsMayData.forEach(function (d) { if (d && d.ky) s.add(d.ky); });
    var cur = typeof wi === "function" ? wi() : "2026-10";
    s.add(cur);
    return Array.from(s).sort().reverse();
  }, [dsMayData]);

  var sKy = giu("kyMay", dsKyMay[0] || "2026-10"), kyMay = sKy[0], datKyMay = sKy[1];

  var bangTongKetKy = x.useMemo(function () {
    if (cheDo.module !== "may") return [];
    return qcDgTinhTongKetKyMay(dsMayData, planMayData, maySettingsData, kyMay);
  }, [cheDo.module, dsMayData, planMayData, maySettingsData, kyMay]);

  var toiThieu = toiThieuGo === "" ? (cheDo.id === "may_nguoi" ? 5 : cheDo.theoMau ? 10 : 1) : Math.max(1, Number(toiThieuGo) || 1);

  var nhomMa = x.useMemo(function () { return new Map((p.nhomList || []).map(function (n) { return [n.id, n.ma || n.ten || ""]; })); }, [p.nhomList]);
  var losNvl = x.useMemo(function () { return qcDgLoTuPhieu(dsNvlData, p.tcList, p.pt, p.xet, "nvl", nhomMa); }, [dsNvlData, p.tcList, p.pt, nhomMa]);
  var losCd = x.useMemo(function () { return qcDgLoTuPhieu(dsNvlData, p.tcList, p.pt, p.xet, "congdoan", nhomMa); }, [dsNvlData, p.tcList, p.pt, nhomMa]);
  var losMay = x.useMemo(function () { return qcDgLoTuMay(dsMayData); }, [dsMayData]);
  var losGoc = cheDo.module === "nvl" ? losNvl : cheDo.module === "may" ? losMay : losCd;
  var dsCongDoan = x.useMemo(function () {
    if (!cheDo.theoMau) return [];
    var s = new Set(); losCd.forEach(function (lo) { if (lo.mau.length && lo.doiTuong) s.add(lo.doiTuong); });
    return Array.from(s).sort(function (a, b) { return a.localeCompare(b, "vi"); });
  }, [losCd, cheDo.theoMau]);
  var dsNhom = x.useMemo(function () {
    var s = new Set(); losGoc.forEach(function (lo) {
      if (cheDo.theoMau && cdLoc && lo.doiTuong !== cdLoc) return;
      lo.nhom.forEach(function (a) { s.add(a); });
    });
    return Array.from(s).sort();
  }, [losGoc, cheDo.theoMau, cdLoc]);
  var bang = x.useMemo(function () { return qcDgTongHop(qcDgLoc(losGoc, { tu: tu, den: den, congDoan: cheDo.theoMau ? cdLoc : "", nhom: nhomLoc, tim: tim }), cheDo, nguong); }, [losGoc, tu, den, cdLoc, nhomLoc, tim, cheDo, nguong.A, nguong.B]);
  var dsMayCap = x.useMemo(function () {
    if (cheDo.id !== "may_nguoi") return [];
    var s = new Set(); bang.forEach(function (o) { if (o.may) s.add(o.may); });
    return Array.from(s).sort(function (a, b) { return a.localeCompare(b, "vi", { numeric: true }); });
  }, [bang, cheDo.id]);
  var dsNguoiCap = x.useMemo(function () {
    if (cheDo.id !== "may_nguoi") return [];
    var s = new Set(); bang.forEach(function (o) { if (o.nguoi && (!mayLoc || o.may === mayLoc)) s.add(o.nguoi); });
    return Array.from(s).sort(function (a, b) { return a.localeCompare(b, "vi"); });
  }, [bang, cheDo.id, mayLoc]);
  var dt = chon ? bang.find(function (o) { return o.ten === chon; }) : null;
  var donVi = cheDo.theoMau ? "mẫu" : cheDo.module === "may" ? "lần nhập" : "lô";
  var coNcr = !cheDo.theoMau && cheDo.module !== "may";
  var soLoiCua = function (o) { return cheDo.theoMau ? o.soMauLoi : o.loFail; };
  var bangLocCap = cheDo.id === "may_nguoi" ? bang.filter(function (o) {
    if (mayLoc && o.may !== mayLoc) return false;
    if (nguoiLoc && o.nguoi !== nguoiLoc) return false;
    return true;
  }) : bang;
  var bangHien = bangLocCap.filter(function (o) { return o.soDonVi >= toiThieu; }).slice().sort(function (a, b) {
    if (sapXep === "loi") return soLoiCua(b) - soLoiCua(a) || a.tyLeDat - b.tyLeDat;
    if (sapXep === "so") return b.soDonVi - a.soDonVi || a.tyLeDat - b.tyLeDat;
    return a.tyLeDat - b.tyLeDat || b.soDonVi - a.soDonVi;
  });
  var soAn = bangLocCap.length - bangHien.length;
  var oChu = "rounded-lg border border-slate-300 px-3 py-2 text-sm";

  function doiCheDo(v) {
    var moi = QCDG_TAT_CA_CHE_DO.find(function (c) { return c.id === v; }) || QCDG_TAT_CA_CHE_DO[0];
    datTu(qcDgTuMacDinh(moi, nguong));
    if (!moi.theoMau) datCdLoc("");
    datMayLoc(""); datNguoiLoc("");
    datCheDo(v); datChon(""); datNhom(""); datToiThieu("");
  }
  function inBaoCao() {
    var el = vungIn.current;
    if (window.inDocLapTuElement) window.inDocLapTuElement(el, "ĐÁNH GIÁ " + cheDo.nhan.toUpperCase());
    else window.print();
  }
  function xuatExcelTongKetKy() {
    var dong = [
      ["BÁO CÁO TỔNG KẾT KỲ & TÍNH THƯỞNG GIA CÔNG MAY (" + (typeof $s === "function" ? $s(kyMay) : kyMay) + ")"],
      [],
      ["Đơn vị sản xuất", "SL đăng ký", "SL thực nhập", "% hoàn thành", "Số lần nhập", "Số lần FAIL", "Tỷ lệ lỗi TB (%)", "Hạng Chất lượng", "Hạng Giao hàng", "Xếp loại cuối", "Mức thưởng"]
    ];
    bangTongKetKy.forEach(function (d) {
      dong.push([
        d.ten, d.dangKy || 0, d.tongSL || 0, d.pctHoanThanh != null ? Number(d.pctHoanThanh.toFixed(1)) : "—",
        d.soLan, d.failCount, Number(d.avgTyLe.toFixed(1)), d.qualityRank, d.deliveryRank || "—", d.xepLoaiKy, d.mucThuong
      ]);
    });
    if (typeof p.xuatExcel === "function") {
      p.xuatExcel([{ ten: "Tong ket ky " + kyMay, dong: dong }], "Tong-ket-ky-May-" + kyMay + ".xlsx");
    }
  }
  function inTongKetKyA4() {
    var el = vungInKy.current;
    if (window.inDocLapTuElement) window.inDocLapTuElement(el, "BÁO CÁO TỔNG KẾT KỲ GIA CÔNG MAY - " + kyMay);
    else window.print();
  }

  /* ---- Thanh chuyển góc nhìn 3 phân hệ ---- */
  var thanhGocNhin = qcDgH("div", { className: "no-print bg-white rounded-xl border border-slate-200 p-3 flex flex-wrap items-center gap-2" },
    qcDgH("span", { className: "text-xs font-bold text-slate-500 uppercase px-2" }, "Góc nhìn đánh giá:"),
    QCDG_TAT_CA_CHE_DO.map(function (c) {
      var active = c.id === cheDo.id;
      return qcDgH("button", {
        key: c.id,
        type: "button",
        onClick: function () { doiCheDo(c.id); },
        className: "rounded-lg px-3.5 py-2 text-sm font-semibold transition " + (active ? "bg-[#1E3A5F] text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200")
      }, c.ten);
    })
  );

  /* ---- Bảng Tổng kết kỳ tính thưởng May (khi ở góc nhìn Xưởng May gia công) ---- */
  var khoiTongKetKyMay = cheDo.module === "may" ? qcDgH("div", { ref: vungInKy, className: "bg-white rounded-xl border border-slate-200 p-4 space-y-3" },
    qcDgH("div", { className: "flex flex-wrap items-center gap-3" },
      qcDgH("div", null,
        qcDgH("h3", { className: "text-base font-bold text-[#1E3A5F]" }, "Bảng Tổng kết kỳ & Xếp loại tính thưởng A/B/C/D (Chốt ngày 20)"),
        qcDgH("p", { className: "text-xs text-slate-500" }, "Xếp loại cuối = hạng thấp hơn giữa Chất lượng (theo số lần FAIL) và Giao hàng (theo % SL đăng ký). Bấm vào tên xưởng để xem phân tích lỗi chi tiết bên dưới.")),
      qcDgH("div", { className: "no-print ml-auto flex flex-wrap items-center gap-2" },
        qcDgH("select", { className: oChu, value: kyMay, onChange: function (e) { datKyMay(e.target.value); } },
          dsKyMay.map(function (k0) { return qcDgH("option", { key: k0, value: k0 }, typeof $s === "function" ? $s(k0) : k0); })),
        qcDgH("button", { type: "button", onClick: xuatExcelTongKetKy, className: "rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50" }, "Xuất Excel (.xlsx)"),
        qcDgH("button", { type: "button", onClick: inTongKetKyA4, className: "rounded-lg bg-[#1E3A5F] text-white px-3.5 py-2 text-sm font-semibold hover:bg-[#16304F]" }, "In A4 Tổng kết kỳ"))),
    bangTongKetKy.length ? qcDgH("div", { className: "overflow-x-auto overflow-y-auto max-h-[60vh]" },
      qcDgH("table", { className: "w-full text-sm border-collapse" },
        qcDgH("thead", null, qcDgH("tr", { className: "bg-[#1E3A5F] text-white text-left sticky top-0 z-10" },
          qcDgH("th", { className: "px-3 py-2 font-semibold" }, "Đơn vị sản xuất"),
          qcDgH("th", { className: "px-3 py-2 font-semibold text-right" }, "SL đăng ký"),
          qcDgH("th", { className: "px-3 py-2 font-semibold text-right" }, "SL thực nhập"),
          qcDgH("th", { className: "px-3 py-2 font-semibold text-right" }, "% hoàn thành"),
          qcDgH("th", { className: "px-3 py-2 font-semibold text-right" }, "Số lần FAIL"),
          qcDgH("th", { className: "px-3 py-2 font-semibold text-right" }, "Tỷ lệ lỗi TB"),
          qcDgH("th", { className: "px-3 py-2 font-semibold text-center" }, "Chất lượng"),
          qcDgH("th", { className: "px-3 py-2 font-semibold text-center" }, "Giao hàng"),
          qcDgH("th", { className: "px-3 py-2 font-semibold text-center" }, "Xếp loại cuối"),
          qcDgH("th", { className: "px-3 py-2 font-semibold" }, "Mức thưởng"))),
        qcDgH("tbody", null, bangTongKetKy.map(function (d, idx) {
          var dangChon = chon === d.ten;
          return qcDgH("tr", {
            key: d.ten,
            onClick: function () { datChon(dangChon ? "" : d.ten); },
            className: "cursor-pointer border-t border-slate-100 " + (dangChon ? "bg-[#1E3A5F]/5" : idx % 2 === 1 ? "bg-[#F8F9FA] hover:bg-slate-50" : "hover:bg-slate-50")
          },
            qcDgH("td", { className: "px-3 py-2 font-semibold text-[#1E3A5F]" }, d.ten),
            qcDgH("td", { className: "px-3 py-2 text-right font-mono" }, d.dangKy > 0 ? qcDgSo(d.dangKy) : "—"),
            qcDgH("td", { className: "px-3 py-2 text-right font-mono" }, qcDgSo(d.tongSL)),
            qcDgH("td", { className: "px-3 py-2 text-right font-mono" }, d.pctHoanThanh != null ? qcDgPt(d.pctHoanThanh) : "—"),
            qcDgH("td", { className: "px-3 py-2 text-right font-mono font-bold", style: { color: d.failCount > 0 ? "#B91C1C" : undefined } }, d.failCount),
            qcDgH("td", { className: "px-3 py-2 text-right font-mono" }, qcDgPt(d.avgTyLe)),
            qcDgH("td", { className: "px-3 py-2 text-center font-bold", style: { color: QCDG_MAU_HANG[d.qualityRank] } }, d.qualityRank),
            qcDgH("td", { className: "px-3 py-2 text-center font-bold", style: { color: d.deliveryRank ? QCDG_MAU_HANG[d.deliveryRank] : "#94A3B8" } }, d.deliveryRank || "—"),
            qcDgH("td", { className: "px-3 py-2 text-center font-extrabold", style: { color: QCDG_MAU_HANG[d.xepLoaiKy] } }, d.xepLoaiKy),
            qcDgH("td", { className: "px-3 py-2 text-xs text-slate-600" }, d.mucThuong));
        })))) : qcDgH("p", { className: "text-sm text-slate-400 py-4 text-center" }, "Chưa có dữ liệu kiểm tra trong kỳ đã chọn.")
  ) : null;

  /* ---- Bộ lọc phân tích chi tiết ---- */
  var boLoc = qcDgH("div", { className: "no-print bg-white rounded-xl border border-slate-200 p-4 space-y-3" },
    qcDgH("div", { className: "flex flex-wrap items-end gap-3" },
      (cheDo.theoMau && dsCongDoan.length) ? qcDgH("label", { className: "block" }, qcDgH("span", { className: "block text-xs font-medium text-slate-500 mb-1" }, "Công đoạn SX"),
        qcDgH("select", { className: oChu, value: cdLoc, onChange: function (e) { datCdLoc(e.target.value); datMayLoc(""); datNguoiLoc(""); datChon(""); datNhom(""); } },
          qcDgH("option", { value: "" }, "Tất cả công đoạn"),
          dsCongDoan.map(function (a) { return qcDgH("option", { key: a, value: a }, a); }))) : null,
      (cheDo.id === "may_nguoi" && dsMayCap.length) ? qcDgH("label", { className: "block" }, qcDgH("span", { className: "block text-xs font-medium text-slate-500 mb-1" }, "Lọc máy"),
        qcDgH("select", { className: oChu, value: mayLoc, onChange: function (e) { datMayLoc(e.target.value); datChon(""); } },
          qcDgH("option", { value: "" }, "Tất cả máy (" + dsMayCap.length + ")"),
          dsMayCap.map(function (a) { return qcDgH("option", { key: a, value: a }, a); }))) : null,
      (cheDo.id === "may_nguoi" && dsNguoiCap.length) ? qcDgH("label", { className: "block" }, qcDgH("span", { className: "block text-xs font-medium text-slate-500 mb-1" }, "Lọc người đứng máy"),
        qcDgH("select", { className: oChu, value: nguoiLoc, onChange: function (e) { datNguoiLoc(e.target.value); datChon(""); } },
          qcDgH("option", { value: "" }, "Tất cả người (" + dsNguoiCap.length + ")"),
          dsNguoiCap.map(function (a) { return qcDgH("option", { key: a, value: a }, a); }))) : null,
      qcDgH("label", { className: "block" }, qcDgH("span", { className: "block text-xs font-medium text-slate-500 mb-1" }, "Từ ngày"),
        qcDgH("input", { type: "date", className: oChu, value: tu, onChange: function (e) { datTu(e.target.value); } })),
      qcDgH("label", { className: "block" }, qcDgH("span", { className: "block text-xs font-medium text-slate-500 mb-1" }, "Đến ngày"),
        qcDgH("input", { type: "date", className: oChu, value: den, onChange: function (e) { datDen(e.target.value); } })),
      dsNhom.length ? qcDgH("label", { className: "block" }, qcDgH("span", { className: "block text-xs font-medium text-slate-500 mb-1" }, "Mã nhóm"),
        qcDgH("select", { className: oChu, value: nhomLoc, onChange: function (e) { datNhom(e.target.value); } },
          qcDgH("option", { value: "" }, "Tất cả"),
          dsNhom.map(function (a) { return qcDgH("option", { key: a, value: a }, a); }))) : null,
      qcDgH("label", { className: "block" }, qcDgH("span", { className: "block text-xs font-medium text-slate-500 mb-1" }, "Tìm tên hàng / PO / Số Lot"),
        qcDgH("input", { className: oChu, value: tim, placeholder: "Gõ để lọc…", onChange: function (e) { datTim(e.target.value); } })),
      (tu !== tuMacDinh || den || cdLoc || mayLoc || nguoiLoc || nhomLoc || tim) ? qcDgH("button", { type: "button", className: "text-xs text-slate-500 hover:text-[#1E3A5F] pb-2",
        onClick: function () { datTu(tuMacDinh); datDen(""); datCdLoc(""); datMayLoc(""); datNguoiLoc(""); datNhom(""); datTim(""); } }, "Mặc định") : null),
    qcDgH("p", { className: "text-[11px] text-slate-400" },
      cheDo.module === "may"
        ? "Phân tích lỗi chi tiết từng xưởng gia công theo khoảng ngày (mặc định từ đầu tháng). Bấm vào bất kỳ xưởng nào để xem Top mã lỗi, diễn biến tháng, ma trận Lô × Lỗi và danh sách từng lần kiểm."
        : cheDo.theoMau
          ? "Đơn vị là MẪU (Công đoạn SX mặc định từ " + qcDgNgay(nguong.tuNgay) + "): tỷ lệ đạt = mẫu không lỗi / số mẫu của máy hoặc người đó."
          : "Đơn vị là LÔ: các phiếu cùng Số Lot gộp thành một lô; lô FAIL nếu có phiếu FAIL. Xếp loại: A ≥ " + nguong.A + "% và không có lô FAIL do lỗi nặng · B ≥ " + nguong.B + "% · C còn lại."));

  /* ---- Bảng xếp hạng ---- */
  var th = function (s, phai) { return qcDgH("th", { className: "px-3 py-2 font-semibold " + (phai ? "text-right" : "text-left") }, s); };
  var xepHang = qcDgH("div", { className: "bg-white rounded-xl border border-slate-200 overflow-hidden" },
    qcDgH("div", { className: "px-4 pt-4 pb-2 flex flex-wrap items-end gap-3" },
      qcDgH("div", null,
        qcDgH("p", { className: "text-sm font-semibold text-slate-700" }, "Xếp hạng & Phân tích lỗi " + cheDo.nhan.toLowerCase() + " (" + bangHien.length + ")"),
        qcDgH("p", { className: "text-[11px] text-slate-400" }, "Bấm một dòng để xem chi tiết lỗi, biểu đồ diễn biến và ma trận Lô × Lỗi.",
          soAn ? " Đang ẩn " + soAn + " " + cheDo.nhan.toLowerCase() + " có dưới " + toiThieu + " " + donVi + "." : "")),
      qcDgH("div", { className: "no-print ml-auto flex flex-wrap items-end gap-3" },
        qcDgH("label", { className: "block" }, qcDgH("span", { className: "block text-xs font-medium text-slate-500 mb-1" }, "Ít nhất (" + donVi + ")"),
          qcDgH("input", { type: "number", min: 1, className: oChu + " w-24", value: toiThieuGo === "" ? String(toiThieu) : toiThieuGo,
            onChange: function (e) { datToiThieu(e.target.value); } })),
        qcDgH("label", { className: "block" }, qcDgH("span", { className: "block text-xs font-medium text-slate-500 mb-1" }, "Sắp xếp"),
          qcDgH("select", { className: oChu, value: sapXep, onChange: function (e) { datSapXep(e.target.value); } },
            qcDgH("option", { value: "tyle" }, "Tỷ lệ đạt thấp nhất"),
            qcDgH("option", { value: "loi" }, cheDo.theoMau ? "Nhiều mẫu lỗi nhất" : "Nhiều lô FAIL nhất"),
            qcDgH("option", { value: "so" }, "Nhiều " + donVi + " nhất"))))),
    bangHien.length ? qcDgH("div", { className: "overflow-x-auto overflow-y-auto max-h-[70vh]" },
      qcDgH("table", { className: "w-full text-sm" },
        qcDgH("thead", null, qcDgH("tr", { className: "bg-[#1E3A5F] text-white text-left sticky top-0 z-10" },
          th("#"), cheDo.id === "may_nguoi" ? th("Máy") : th(cheDo.nhan),
          cheDo.id === "may_nguoi" ? th("Người đứng máy") : null,
          (cheDo.id === "may" || cheDo.id === "nguoi") ? th(cheDo.id === "may" ? "Người đã đứng" : "Máy đã đứng") : null,
          th("Số " + donVi, true), cheDo.theoMau ? th("Mẫu lỗi", true) : th("FAIL", true),
          coNcr ? th("NCR", true) : null, th("Tỷ lệ đạt", true), th("Lỗi thường gặp nhất"),
          cheDo.module === "may" ? th("Hạng các lần nhập") : th("Xếp loại"))),
        qcDgH("tbody", null, bangHien.map(function (o, i) {
          var dangChon = o.ten === chon;
          return qcDgH("tr", { key: o.ten, onClick: function () { datChon(dangChon ? "" : o.ten); },
            className: "cursor-pointer border-t border-slate-100 " + (dangChon ? "bg-[#1E3A5F]/5" : "hover:bg-slate-50") },
            qcDgH("td", { className: "px-3 py-2 text-slate-400" }, i + 1),
            qcDgH("td", { className: "px-3 py-2 font-medium text-slate-700" }, cheDo.id === "may_nguoi" ? o.may : o.ten),
            cheDo.id === "may_nguoi" ? qcDgH("td", { className: "px-3 py-2 font-medium text-slate-700" }, o.nguoi) : null,
            (cheDo.id === "may" || cheDo.id === "nguoi") ? qcDgH("td", { className: "px-3 py-2 text-xs text-slate-600" },
              o.dsLienKet && o.dsLienKet.length ? o.dsLienKet.slice(0, 4).map(function (lk) { return lk.ten + " (" + lk.soMau + (lk.soMauLoi ? "·" + lk.soMauLoi + " lỗi" : "") + ")"; }).join(", ") + (o.dsLienKet.length > 4 ? " (+" + (o.dsLienKet.length - 4) + ")" : "") : "—") : null,
            qcDgH("td", { className: "px-3 py-2 text-right font-mono" }, qcDgSo(o.soDonVi)),
            qcDgH("td", { className: "px-3 py-2 text-right font-mono", style: { color: (cheDo.theoMau ? o.soMauLoi : o.loFail) ? "#B91C1C" : undefined } },
              qcDgSo(cheDo.theoMau ? o.soMauLoi : o.loFail)),
            coNcr ? qcDgH("td", { className: "px-3 py-2 text-right font-mono" }, o.loNcr || "") : null,
            qcDgH("td", { className: "px-3 py-2 text-right font-mono font-semibold", style: { color: o.tyLeDat < nguong.B ? "#B91C1C" : o.tyLeDat < nguong.A ? "#B45309" : "#15803D" } }, qcDgPt(o.tyLeDat)),
            qcDgH("td", { className: "px-3 py-2 text-xs text-slate-600" }, o.dsLoi.length ? o.dsLoi[0].ten + " (" + (o.dsLoi[0].soLo || 0) + " " + donVi.replace("mẫu", "lô") + ")" : "—"),
            cheDo.module === "may"
              ? qcDgH("td", { className: "px-3 py-2 text-xs font-mono" }, ["A", "B", "C", "D"].map(function (h) { return o.hangMay[h] ? h + ":" + o.hangMay[h] + " " : ""; }).join("") || "—")
              : qcDgH("td", { className: "px-3 py-2 font-bold", style: { color: QCDG_MAU_HANG[o.xepLoai] } }, o.xepLoai));
        })))) : qcDgH("p", { className: "p-4 text-sm text-slate-400" }, "Không có lô nào trong khoảng lọc."));

  if (!dt) return qcDgH("div", { className: "space-y-4" }, thanhGocNhin, khoiTongKetKyMay, boLoc, xepHang);

  /* ---- Chi tiết một đối tượng ---- */
  var maxLoi = dt.dsLoi.length ? (dt.dsLoi[0].soLo || 1) : 1;
  var topLoi = dt.dsLoi.slice(0, 10);
  var cotLoi = dt.dsLoi.slice(0, 8);
  var losGanDay = dt.los.slice(0, 40);
  var oBang = "border border-slate-300 px-2 py-1";

  var chiTiet = qcDgH("div", { ref: vungIn, className: "print-area space-y-4" },
    qcDgH("div", { className: "bg-white rounded-xl border border-slate-200 p-4 flex flex-wrap items-center gap-3" },
      qcDgH("div", null,
        qcDgH("p", { className: "text-xs text-slate-500" }, "Đánh giá " + cheDo.nhan.toLowerCase()),
        qcDgH("h3", { className: "text-lg font-bold text-[#1E3A5F]" }, dt.ten,
          dt.xepLoai ? qcDgH("span", { className: "ml-2 text-base", style: { color: QCDG_MAU_HANG[dt.xepLoai] } }, "· Loại " + dt.xepLoai) : null),
        qcDgH("p", { className: "text-xs text-slate-500" }, (tu || den) ? "Từ " + (tu ? qcDgNgay(tu) : "đầu") + " đến " + (den ? qcDgNgay(den) : "nay") : "Toàn bộ dữ liệu đang tải",
          (cheDo.theoMau && cdLoc) ? " · Công đoạn " + cdLoc : "", nhomLoc ? " · Mã nhóm " + nhomLoc : "", tim ? " · Lọc: " + tim : "")),
      qcDgH("div", { className: "no-print ml-auto flex flex-wrap gap-2" },
        cheDo.id === "may_nguoi" && dt.may ? qcDgH("button", { type: "button", onClick: function () { datMayLoc(dt.may); datNguoiLoc(""); datChon(""); },
          className: "rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50" }, "Lọc máy " + dt.may) : null,
        cheDo.id === "may_nguoi" && dt.nguoi ? qcDgH("button", { type: "button", onClick: function () { datNguoiLoc(dt.nguoi); datMayLoc(""); datChon(""); },
          className: "rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50" }, "Lọc người " + dt.nguoi) : null,
        qcDgH("button", { type: "button", onClick: function () { datChon(""); }, className: "rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50" }, "← Bảng xếp hạng"),
        qcDgH("button", { type: "button", onClick: function () { qcDgXuatExcel(dt, cheDo, p.xuatExcel); }, className: "rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50" }, "Xuất Excel (.xlsx)"),
        qcDgH("button", { type: "button", onClick: inBaoCao, className: "rounded-lg bg-[#1E3A5F] text-white px-3 py-2 text-sm font-semibold hover:bg-[#16304F]" }, "In A4 / PDF"))),

    qcDgH("div", { className: "grid grid-cols-2 sm:grid-cols-4 gap-3" },
      qcDgH(QcDgThe, { nhan: "Số " + donVi, giaTri: qcDgSo(dt.soDonVi), phu: cheDo.theoMau ? "trong " + qcDgSo(dt.soLo) + " lô" : (dt.sl ? "Tổng SL " + qcDgSo(dt.sl) : null) }),
      qcDgH(QcDgThe, { nhan: "Tỷ lệ đạt", giaTri: qcDgPt(dt.tyLeDat), mau: dt.tyLeDat < nguong.B ? "#B91C1C" : dt.tyLeDat < nguong.A ? "#B45309" : "#15803D",
        phu: cheDo.theoMau ? qcDgSo(dt.soMauLoi) + " mẫu có lỗi" : qcDgSo(dt.loDat) + " PASS · " + qcDgSo(dt.loFail) + " FAIL" + (dt.loNcr ? " · " + dt.loNcr + " NCR" : "") }),
      qcDgH(QcDgThe, { nhan: "Lỗi theo mức (số lần)", giaTri: qcDgSo(dt.demMuc.nt + dt.demMuc.nang + dt.demMuc.nhe), mau: "#B91C1C",
        phu: "NT " + qcDgSo(dt.demMuc.nt) + " · Nặng " + qcDgSo(dt.demMuc.nang) + " · Nhẹ " + qcDgSo(dt.demMuc.nhe) }),
      cheDo.module === "may"
        ? qcDgH(QcDgThe, { nhan: "Hạng các lần nhập", giaTri: ["A", "B", "C", "D"].map(function (h) { return h + ":" + dt.hangMay[h]; }).join(" "), phu: "Xếp loại tính thưởng ở bảng Tổng kết kỳ phía trên" })
        : qcDgH(QcDgThe, { nhan: "Xếp loại", giaTri: dt.xepLoai || "—", mau: QCDG_MAU_HANG[dt.xepLoai], phu: cheDo.theoMau ? "Theo tỷ lệ mẫu đạt" : dt.loFailNang ? dt.loFailNang + " lô FAIL do lỗi nặng" : "Không có lô FAIL do lỗi nặng" })),

    qcDgH("div", { className: "grid md:grid-cols-2 gap-4" },
      qcDgH("div", { className: "bg-white rounded-xl border border-slate-200 p-4" },
        qcDgH("p", { className: "text-sm font-semibold text-slate-700 mb-1" }, "Lỗi thường gặp"),
        qcDgH("p", { className: "text-[11px] text-slate-400 mb-3" }, "Xếp theo số lô mắc lỗi; số lần = tổng " + (cheDo.module === "may" ? "số lượng lỗi QC ghi" : "số mẫu vượt chuẩn") + "."),
        topLoi.length ? qcDgH("div", { className: "space-y-2" }, topLoi.map(function (l) {
          return qcDgH("div", { key: l.ten },
            qcDgH("div", { className: "flex items-center justify-between text-xs" },
              qcDgH("span", { className: "text-slate-700" }, l.ten, qcDgH("span", { className: "ml-1 text-[11px]", style: { color: QCDG_MAU_MUC[l.muc] } }, "· " + QCDG_MUC[l.muc])),
              qcDgH("span", { className: "font-mono text-slate-500" }, (l.soLo || 0) + " lô · " + qcDgSo(l.soLan) + " lần")),
            qcDgH("div", { className: "h-2 rounded bg-slate-100 overflow-hidden" },
              qcDgH("div", { className: "h-2 rounded", style: { width: Math.max(4, (l.soLo || 0) / maxLoi * 100) + "%", background: QCDG_MAU_MUC[l.muc] } })));
        })) : qcDgH("p", { className: "text-sm text-slate-400" }, "Không có lỗi nào trong khoảng lọc.")),
      qcDgH("div", { className: "bg-white rounded-xl border border-slate-200 p-4" },
        qcDgH("p", { className: "text-sm font-semibold text-slate-700 mb-3" }, "Diễn biến theo tháng"),
        dt.dsThang.length ? qcDgH("table", { className: "w-full text-xs" },
          qcDgH("thead", null, qcDgH("tr", { className: "text-left text-slate-500" },
            qcDgH("th", { className: "pb-2" }, "Tháng"), qcDgH("th", { className: "pb-2 text-right" }, "Số lô"),
            qcDgH("th", { className: "pb-2 text-right" }, cheDo.theoMau ? "Mẫu lỗi / mẫu" : "FAIL"), qcDgH("th", { className: "pb-2 pl-3" }, "Tỷ lệ không đạt"))),
          qcDgH("tbody", null, dt.dsThang.map(function (t0) {
            var tl = cheDo.theoMau ? (t0.mau ? t0.mauLoi / t0.mau * 100 : 0) : (t0.lo ? t0.fail / t0.lo * 100 : 0);
            return qcDgH("tr", { key: t0.thang, className: "border-t border-slate-100" },
              qcDgH("td", { className: "py-1.5" }, t0.thang.slice(5) + "/" + t0.thang.slice(0, 4)),
              qcDgH("td", { className: "py-1.5 text-right font-mono" }, t0.lo),
              qcDgH("td", { className: "py-1.5 text-right font-mono" }, cheDo.theoMau ? t0.mauLoi + "/" + t0.mau : t0.fail),
              qcDgH("td", { className: "py-1.5 pl-3" }, qcDgH("div", { className: "flex items-center gap-2" },
                qcDgH("div", { className: "h-2 rounded bg-slate-100 overflow-hidden flex-1" },
                  qcDgH("div", { className: "h-2 rounded", style: { width: Math.min(100, tl) + "%", background: tl > 100 - nguong.B ? "#B91C1C" : tl > 100 - nguong.A ? "#B45309" : "#15803D" } })),
                qcDgH("span", { className: "font-mono w-12 text-right" }, qcDgPt(tl)))));
          }))) : qcDgH("p", { className: "text-sm text-slate-400" }, "Chưa có dữ liệu."))),

    cotLoi.length ? qcDgH("div", { className: "bg-white rounded-xl border border-slate-200 p-4" },
      qcDgH("p", { className: "text-sm font-semibold text-slate-700" }, "Bảng lô × lỗi"),
      qcDgH("p", { className: "text-[11px] text-slate-400 mb-3" }, "Mỗi hàng là một lô (" + losGanDay.length + " lô gần nhất), mỗi cột là một lỗi thường gặp. Ô tô màu là lô mắc lỗi đó; cột tô nhiều ô là lỗi lặp lại."),
      qcDgH("div", { className: "overflow-x-auto overflow-y-auto max-h-[70vh]" },
        qcDgH("table", { className: "text-xs border-collapse" },
          qcDgH("thead", null, qcDgH("tr", { className: "bg-white sticky top-0 z-10" },
            qcDgH("th", { className: oBang + " text-left" }, "Ngày"), qcDgH("th", { className: oBang + " text-left" }, "Số Lot / Tên hàng"),
            cotLoi.map(function (l) { return qcDgH("th", { key: l.ten, className: oBang + " text-center", style: { minWidth: 70 } }, l.ten); }))),
          qcDgH("tbody", null, losGanDay.map(function (lo) {
            return qcDgH("tr", { key: lo.key },
              qcDgH("td", { className: oBang + " whitespace-nowrap" }, qcDgNgay(lo.ngay)),
              qcDgH("td", { className: oBang }, lo.soLot || "—", qcDgH("span", { className: "text-slate-400" }, " · " + (lo.tenHang[0] || ""))),
              cotLoi.map(function (l) {
                var c = lo.loi.get(l.ten);
                return qcDgH("td", { key: l.ten, className: oBang + " text-center font-mono", style: c ? { background: c.muc === "nhe" ? "#FDE68A" : "#FCA5A5", color: "#7F1D1D" } : undefined }, c ? c.soLan : "");
              }));
          }))))) : null,

    qcDgH("div", { className: "bg-white rounded-xl border border-slate-200 overflow-hidden" },
      qcDgH("div", { className: "px-4 pt-4 pb-2" },
        qcDgH("p", { className: "text-sm font-semibold text-slate-700" }, "Danh sách từng lô (" + dt.los.length + ")"),
        p.onMo ? qcDgH("p", { className: "no-print text-[11px] text-slate-400" }, "Bấm 'Mở' để xem phiếu gốc (ảnh, số đo từng mẫu).") : null),
      qcDgH("div", { className: "overflow-x-auto overflow-y-auto max-h-[70vh]" },
        qcDgH("table", { className: "w-full text-sm" },
          qcDgH("thead", null, qcDgH("tr", { className: "bg-[#1E3A5F] text-white text-left sticky top-0 z-10" },
            th("Ngày"), th(cheDo.module === "may" ? "Lần nhập" : "Số Lot"), th("Tên hàng"), th("PO"), th("SL", true), th("Kết quả"), th("Lỗi"),
            (p.onMo && cheDo.module !== "may") ? qcDgH("th", { className: "no-print px-3 py-2" }) : null)),
          qcDgH("tbody", null, dt.los.map(function (lo) {
            var loiLo = Array.from(lo.loi.values()).sort(function (a, b) { return b.soLan - a.soLan; });
            return qcDgH("tr", { key: lo.key, className: "border-t border-slate-100 align-top" },
              qcDgH("td", { className: "px-3 py-2 whitespace-nowrap" }, qcDgNgay(lo.ngay), lo.ca ? qcDgH("span", { className: "block text-[11px] text-slate-400" }, lo.ca) : null),
              qcDgH("td", { className: "px-3 py-2 font-mono text-xs" }, lo.soLot || (cheDo.module === "may" ? "Lần đầu" : "—"), lo.phieu.length > 1 ? qcDgH("span", { className: "block text-[11px] text-slate-400" }, lo.phieu.length + " phiếu") : null),
              qcDgH("td", { className: "px-3 py-2 text-xs" }, lo.tenHang.join(", ") || "—"),
              qcDgH("td", { className: "px-3 py-2 text-xs" }, lo.po.join(", ") || "—"),
              qcDgH("td", { className: "px-3 py-2 text-right font-mono text-xs" }, lo.sl ? qcDgSo(lo.sl) : "—"),
              qcDgH("td", { className: "px-3 py-2 text-xs font-semibold", style: { color: lo.ketQua === "FAIL" ? "#B91C1C" : "#15803D" } }, lo.ketQua, lo.ncr ? " · NCR" : "", lo.xepLoaiMay ? " · " + lo.xepLoaiMay : ""),
              qcDgH("td", { className: "px-3 py-2" }, loiLo.length ? loiLo.map(function (l) { return qcDgH(QcDgMucChip, { key: l.ten, ten: l.ten, muc: l.muc, so: l.soLan }); }) : qcDgH("span", { className: "text-xs text-slate-400" }, "—")),
              (p.onMo && cheDo.module !== "may") ? qcDgH("td", { className: "no-print px-3 py-2 text-right whitespace-nowrap" }, lo.phieu.map(function (ph, i) {
                var laFail = ph.danhGia === "FAIL";
                var coMauLoi = (lo.phieuLoi && lo.phieuLoi.has(ph.id)) || (!cheDo.theoMau && Array.isArray(ph.chiTietLoi) && ph.chiTietLoi.length > 0);
                var coLoi = cheDo.theoMau ? coMauLoi : (laFail || coMauLoi);
                var duoi = !coLoi ? "" : laFail ? " (FAIL)" : " (có lỗi)";
                var nhanMo = (lo.phieu.length > 1 ? "Mở " + (i + 1) : "Mở") + duoi;
                return qcDgH("button", { key: ph.id || i, type: "button", onClick: function () { p.onMo(ph); },
                  className: "rounded-md border px-2 py-1 text-xs ml-1 " + (coLoi ? "bg-red-600 text-white border-red-300 font-bold hover:bg-red-700" : "border-slate-300 hover:bg-slate-50"),
                  style: coLoi ? (laFail ? { backgroundColor: "#DC2626", color: "#FFFFFF", borderColor: "#B91C1C" } : { backgroundColor: "#FEE2E2", color: "#B91C1C", borderColor: "#FCA5A5" }) : undefined,
                  title: (ph.tieuChuanTen || "Mở phiếu") + (ph.tenHang ? " · " + ph.tenHang : "") }, nhanMo);
              })) : null);
          }))))));

  return qcDgH("div", { className: "space-y-4" }, thanhGocNhin, khoiTongKetKyMay, boLoc, chiTiet, xepHang);
}
/* ============================ hết phần Đánh giá đối tượng ============================ */`;

js = js.slice(0, dgStart) + unifiedDanhGiaCode + js.slice(dgEnd + dgEndMarker.length);
console.log('✓ Đã hợp nhất Trung tâm Đánh giá & Xếp hạng Chất lượng 3 phân hệ + Tổng kết kỳ May');

// =============================================================================
// 3. ĐỒNG BỘ DỮ LIỆU KHỞI ĐỘNG HỢP NHẤT (`khoiDong` & `window.mayApi.bootstrap`)
// =============================================================================
replaceExact(
  'const ke=await window.storage.khoiDong();Ka(""),T(ke.entries?JSON.parse(ke.entries):[]);',
  'const ke=await window.storage.khoiDong();if(ke.may)window.__qcMayBoot=ke.may;const _entriesParsed=ke.entries?JSON.parse(ke.entries):[];window.__qcNvlEntries=_entriesParsed;Ka(""),T(_entriesParsed);',
  'Lưu cache hợp nhất __qcMayBoot và __qcNvlEntries trong khoiDong'
);

replaceExact(
  'window.mayApi={async bootstrap(){return await Qe(()=>Ne("mayKhoiDong",35,window.__qcXemLuuTru||""),"tải dữ liệu May")}',
  'window.mayApi={async bootstrap(){if(window.__qcMayBoot)return{ok:!0,...window.__qcMayBoot};const r=await Qe(()=>Ne("mayKhoiDong",35),"tải dữ liệu May");if(r&&r.ok)window.__qcMayBoot=r;return r}',
  'Tận dụng dữ liệu May nạp sẵn từ khoiDong trong mayApi.bootstrap()'
);

// Cập nhật cache __qcMayBoot khi thêm/sửa/xóa phiếu May, kế hoạch, cài đặt
replaceExact(
  'async function nl(d,C){return r(C),Gt(()=>window.mayApi.saveEntry(d),"Lỗi lưu phiếu")}',
  'async function nl(d,C){if(window.__qcMayBoot)window.__qcMayBoot.entries=C;return r(C),Gt(()=>window.mayApi.saveEntry(d),"Lỗi lưu phiếu")}',
  'Đồng bộ cache __qcMayBoot khi lưu phiếu May'
);
replaceExact(
  'async function ys(d,C){return r(C),d.length?Gt(()=>window.mayApi.saveEntriesBulk(d),"Lỗi cập nhật phiếu"):!0}',
  'async function ys(d,C){if(window.__qcMayBoot)window.__qcMayBoot.entries=C;return r(C),d.length?Gt(()=>window.mayApi.saveEntriesBulk(d),"Lỗi cập nhật phiếu"):!0}',
  'Đồng bộ cache __qcMayBoot khi lưu phiếu May hàng loạt'
);
replaceExact(
  'async function js(d,C){return r(C),Gt(()=>window.mayApi.deleteEntry(d),"Lỗi xoá phiếu")}',
  'async function js(d,C){if(window.__qcMayBoot)window.__qcMayBoot.entries=C;return r(C),Gt(()=>window.mayApi.deleteEntry(d),"Lỗi xoá phiếu")}',
  'Đồng bộ cache __qcMayBoot khi xóa phiếu May'
);
replaceExact(
  'async function Fe(d){g(d);const C=await Gt(()=>window.mayApi.saveSettings(d),"Lỗi lưu cài đặt");return C&&ze("Đã lưu cài đặt"),C}',
  'async function Fe(d){if(window.__qcMayBoot)window.__qcMayBoot.settings=d;g(d);const C=await Gt(()=>window.mayApi.saveSettings(d),"Lỗi lưu cài đặt");return C&&ze("Đã lưu cài đặt"),C}',
  'Đồng bộ cache __qcMayBoot khi lưu cài đặt May'
);
replaceExact(
  'async function oi(d){return m(d),Gt(()=>window.mayApi.savePlan(d),"Lỗi lưu đăng ký sản lượng")}',
  'async function oi(d){if(window.__qcMayBoot)window.__qcMayBoot.plan=d;return m(d),Gt(()=>window.mayApi.savePlan(d),"Lỗi lưu đăng ký sản lượng")}',
  'Đồng bộ cache __qcMayBoot khi lưu đăng ký sản lượng May'
);

// =============================================================================
// 4. TINH GỌN THANH MENU ĐIỀU HƯỚNG & GỘP BÁO CÁO (NVL · CÔNG ĐOẠN · MAY)
// =============================================================================
// 4.1 Menu NVL & Công đoạn:
// - Bỏ Final Inspection ({id:"final"}), Lịch giao nhận ({id:"lich"}), Báo cáo trùng ({id:"baocao"})
// - Gộp Báo cáo tổng hợp ({id:"tonghop"}) và Hồ sơ theo PO ({id:"hosopo"})
// - Mở tab Đánh giá & Xếp hạng ({id:"danhgia"})
replaceExact(
  'const tC=[{id:"dashboard",label:"Dashboard",icon:zm},{id:"nhap",label:"Tạo phiếu kiểm",icon:hs},{id:"ds",label:"Danh sách phiếu",icon:hN},{id:"hosopo",label:"Hồ sơ theo PO",icon:ip},{id:"tonghop",label:"Báo cáo tổng hợp",icon:zm},...g===0?[{id:"danhgia",label:"Đánh giá",icon:zm}]:[],{id:"tailieu",label:"Tài liệu",icon:gr},{id:"kehoachcn",label:"Kế hoạch chứng nhận năm",icon:hs},{id:"quanlyhoso",label:"Quản lý hồ sơ",icon:gr},{id:"final",label:"Final Inspection",icon:hs},{id:"lich",label:"Lịch giao nhận",icon:rN},{id:"baocao",label:"Báo cáo",icon:hs},{id:"in",label:"In phiếu / Audit",icon:qn},{id:"caidat",label:"Cài đặt",icon:gN},{id:"help",label:"Hướng dẫn",icon:lN}]',
  'const tC=[{id:"dashboard",label:"Tổng quan",icon:zm},{id:"nhap",label:"Tạo phiếu kiểm",icon:hs},{id:"ds",label:"Danh sách phiếu",icon:hN},{id:"tonghop",label:"Báo cáo & Truy xuất PO",icon:zm},{id:"danhgia",label:"Đánh giá & Xếp hạng",icon:ip},{id:"in",label:"In phiếu / Audit",icon:qn},{id:"tailieu",label:"Tài liệu & Hồ sơ",icon:gr},{id:"caidat",label:"Cài đặt",icon:gN},{id:"help",label:"Hướng dẫn",icon:lN}]',
  'Tinh gọn thanh menu NVL & Công đoạn (gộp Báo cáo & Đánh giá, bỏ Final & Lịch giao nhận)'
);

// Cho phép mọi cấp xem tab Đánh giá & Xếp hạng (hoặc truyền đủ dữ liệu May)
replaceExact(
  'U==="danhgia"&&g===0&&t.jsx(QcDanhGia,{phanHe:"nvlcd",ds:ot,tcList:f.tieuChuanList,pt:pt,xet:_c,nhomList:f.nhomKiemList,nguong:f.danhGiaNguong,xuatExcel:qcDgXuatXlsx,onMo:s0=>{_e(s0.id),it(""),qcDi("in")}})',
  'U==="danhgia"&&t.jsx(QcDanhGia,{phanHe:"nvlcd",ds:ot,tcList:f.tieuChuanList,pt:pt,xet:_c,nhomList:f.nhomKiemList,nguong:f.danhGiaNguong,xuatExcel:qcDgXuatXlsx,onMo:s0=>{_e(s0.id),it(""),qcDi("in")}})',
  'Mở màn hình Đánh giá & Xếp hạng hợp nhất ở NVL & Công đoạn'
);

// Gộp cả Hồ sơ theo PO (truy xuất xuyên suốt NVL · Công đoạn · May) ngay trong màn hình Báo cáo & Truy xuất PO (U==="tonghop" || U==="hosopo")
replaceExact(
  'U==="hosopo"&&t.jsxs("div",{className:"grid lg:grid-cols-3 gap-4"',
  '(U==="hosopo"||U==="tonghop")&&t.jsxs("div",{className:"grid lg:grid-cols-3 gap-4 mt-4"',
  'Gộp Truy xuất Hồ sơ PO vào chung màn hình Báo cáo Tổng hợp & Truy xuất PO'
);

// Gộp Kế hoạch chứng nhận & Quản lý hồ sơ vào chung màn Tài liệu & Hồ sơ (U==="tailieu")
replaceExact(
  '(U==="kehoachcn"||U==="quanlyhoso")&&t.jsx("div",{className:"space-y-4"',
  '(U==="kehoachcn"||U==="quanlyhoso"||U==="tailieu")&&t.jsx("div",{className:"space-y-4 mt-4"',
  'Tích hợp Kế hoạch chứng nhận & Hồ sơ vào Tài liệu & Hồ sơ'
);

// 4.1b Mở rộng Hồ sơ Truy xuất PO xuyên suốt cả NVL · Công đoạn · May gia công (thay thế khối Lịch giao nhận cũ)
replaceExact(
  'bl=x.useMemo(()=>{const s=new Map;for(const l of ot){const h=(l.poSo||"").trim();if(!h)continue;const p=h.toUpperCase(),N=s.get(p)||{so:h,soPhieu:0,fail:0,ngayCuoi:""};N.soPhieu++,Bl(l)&&N.fail++,(l.ngayKiem||"")>N.ngayCuoi&&(N.ngayCuoi=l.ngayKiem||""),s.set(p,N)}return[...s.values()].sort((l,h)=>l.ngayCuoi<h.ngayCuoi?1:-1)},[ot])',
  'bl=x.useMemo(()=>{const s=new Map;for(const l of ot){const h=(l.poSo||"").trim();if(!h)continue;const p=h.toUpperCase(),N=s.get(p)||{so:h,soPhieu:0,fail:0,ngayCuoi:""};N.soPhieu++,Bl(l)&&N.fail++,(l.ngayKiem||"")>N.ngayCuoi&&(N.ngayCuoi=l.ngayKiem||""),s.set(p,N)}for(const l of(window.__qcMayBoot&&window.__qcMayBoot.entries)||[]){if(!l||l.deletedAt)continue;const h=(l.poSo||"").trim();if(!h)continue;const p=h.toUpperCase(),N=s.get(p)||{so:h,soPhieu:0,fail:0,ngayCuoi:""};N.soPhieu++,l.ketQua==="FAIL"&&N.fail++,(l.ngayKiemTra||"")>N.ngayCuoi&&(N.ngayCuoi=l.ngayKiemTra||""),s.set(p,N)}return[...s.values()].sort((l,h)=>l.ngayCuoi<h.ngayCuoi?1:-1)},[ot])',
  'Gộp danh sách PO từ cả NVL, Công đoạn và May gia công vào Hồ sơ Truy xuất PO'
);

replaceExact(
  'Mt=x.useMemo(()=>{var V,q;if(!Ni)return null;const s=Ni.trim().toUpperCase(),l=ot.filter(de=>(de.poSo||"").trim().toUpperCase()===s).sort((de,Te)=>de.ngayKiem===Te.ngayKiem?0:de.ngayKiem<Te.ngayKiem?-1:1),h=l.filter(de=>de.module==="nvl"),p=l.filter(de=>de.module==="congdoan"),N=(ss||[]).filter(de=>(de.soPO||"").trim().toUpperCase()===s),A=l.filter(Bl).length,I=de=>[...new Set(l.map(de).filter(Boolean))];return{phieu:l,nvl:h,congdoan:p,giaoNhan:N,tong:l.length,fail:A,pass:l.length-A,ncr:l.filter(Vs).length,tenHang:I(de=>de.tenHang||de.nvlTen),ncc:I(de=>de.nccTen),qc:I(de=>de.qc),soLot:I(de=>de.soLot),tuNgay:((V=l[0])==null?void 0:V.ngayKiem)||"",denNgay:((q=l[l.length-1])==null?void 0:q.ngayKiem)||""}},[Ni,ot,ss])',
  'Mt=x.useMemo(()=>{var V,q;if(!Ni)return null;const s=Ni.trim().toUpperCase(),l=ot.filter(de=>(de.poSo||"").trim().toUpperCase()===s).sort((de,Te)=>de.ngayKiem===Te.ngayKiem?0:de.ngayKiem<Te.ngayKiem?-1:1),h=l.filter(de=>de.module==="nvl"),p=l.filter(de=>de.module==="congdoan"),N=((window.__qcMayBoot&&window.__qcMayBoot.entries)||[]).filter(de=>de&&!de.deletedAt&&(de.poSo||"").trim().toUpperCase()===s),A=l.filter(Bl).length+N.filter(de=>de.ketQua==="FAIL").length,tot=l.length+N.length,allDates=[...l.map(de=>de.ngayKiem),...N.map(de=>de.ngayKiemTra)].filter(Boolean).sort();return{phieu:l,nvl:h,congdoan:p,giaoNhan:N,tong:tot,fail:A,pass:tot-A,ncr:l.filter(Vs).length,tenHang:[...new Set([...l.map(de=>de.tenHang||de.nvlTen),...N.map(de=>de.tenHang)].filter(Boolean))],ncc:[...new Set([...l.map(de=>de.nccTen),...N.map(de=>de.tenGiaCong)].filter(Boolean))],qc:[...new Set([...l.map(de=>de.qc),...N.map(de=>de.qcName)].filter(Boolean))],soLot:[...new Set(l.map(de=>de.soLot).filter(Boolean))],tuNgay:allDates[0]||"",denNgay:allDates[allDates.length-1]||""}},[Ni,ot,ss])',
  'Truy xuất PO xuyên suốt NVL · Công đoạn · May gia công trong Mt memo'
);

replaceExact(
  't.jsxs("div",{className:"bg-white rounded-xl border border-slate-200 p-4",children:[t.jsxs("h4",{className:"text-sm font-semibold text-slate-700 mb-2",children:["Lịch giao nhận có gắn PO này ",t.jsxs("span",{className:"text-xs font-normal text-slate-400",children:["(",Mt.giaoNhan.length,")"]})]}),ss===null?t.jsx("p",{className:"text-xs text-slate-400 py-2",children:"Đang đọc lịch giao nhận…"}):Mt.giaoNhan.length?t.jsx("div",{className:"overflow-x-auto overflow-y-auto max-h-[50vh]",children:t.jsxs("table",{className:"w-full text-sm",children:[t.jsx("thead",{children:t.jsxs("tr",{className:"text-left text-xs text-slate-500 sticky top-0 bg-white z-10",children:[t.jsx("th",{className:"pb-2",children:"Bảng"}),t.jsx("th",{className:"pb-2",children:"Ngày giao"}),t.jsx("th",{className:"pb-2",children:"Nội dung"}),t.jsx("th",{className:"pb-2",children:"Số lượng"}),t.jsx("th",{className:"pb-2",children:"Ghi chú"})]})}),t.jsx("tbody",{children:Mt.giaoNhan.map(h=>t.jsxs("tr",{className:"border-t border-slate-100",children:[t.jsx(se,{children:h.bang==="nvl"?"Giao NVL":"Hàng gia công"}),t.jsx(se,{children:h.ngayGiao?Me(h.ngayGiao):"—"}),t.jsx(se,{children:h.bang==="nvl"?`${h.nhaCungCap||""} · ${h.tenNVL||""}`:`${h.nhaGiaCong||""} · ${h.tenTui||""}`}),t.jsx(se,{children:h.bang==="nvl"?h.soLuong||"—":h.slThucTe||h.slDuKien||"—"}),t.jsx(se,{children:h.ghiChu||"—"})]},h.id))})]})}):t.jsx("p",{className:"text-xs text-slate-400 py-2",children:"Không có dòng giao nhận nào ghi số PO này."})]})',
  't.jsxs("div",{className:"bg-white rounded-xl border border-slate-200 p-4",children:[t.jsxs("h4",{className:"text-sm font-semibold text-slate-700 mb-2",children:["Phiếu kiểm Hàng May gia công ",t.jsxs("span",{className:"text-xs font-normal text-slate-400",children:["(",Mt.giaoNhan.length,")"]})]}),Mt.giaoNhan.length?t.jsx("div",{className:"overflow-x-auto overflow-y-auto max-h-[50vh]",children:t.jsxs("table",{className:"w-full text-sm",children:[t.jsx("thead",{children:t.jsxs("tr",{className:"text-left text-xs text-slate-500 sticky top-0 bg-white z-10",children:[t.jsx("th",{className:"pb-2",children:"Ngày kiểm"}),t.jsx("th",{className:"pb-2",children:"Xưởng gia công · Tên hàng"}),t.jsx("th",{className:"pb-2",children:"SL giao / kiểm"}),t.jsx("th",{className:"pb-2",children:"Kết quả"}),t.jsx("th",{className:"pb-2",children:"QC"})]})}),t.jsx("tbody",{children:Mt.giaoNhan.map(h=>t.jsxs("tr",{className:"border-t border-slate-100",children:[t.jsx(se,{children:h.ngayKiemTra?Me(h.ngayKiemTra):"—"}),t.jsx(se,{children:`${h.tenGiaCong||""} · ${h.tenHang||""}`}),t.jsx(se,{children:`${h.slGiaoHang||0} / ${h.slKiemTra||0}`}),t.jsx(se,{children:`${h.ketQua||"PASS"}${h.xepLoai?" · Hạng "+h.xepLoai:""} (${h.tongLoi||0} lỗi)`}),t.jsx(se,{children:h.qcName||"—"})]},h.id))})]})}):t.jsx("p",{className:"text-xs text-slate-400 py-2",children:"Chưa có phiếu kiểm May gia công nào gắn số PO này."})]})',
  'Hiển thị danh sách Phiếu kiểm Hàng May gia công trong Hồ sơ Truy xuất PO'
);

// 4.2 Menu Cài đặt NVL: Bỏ tab Số Lot chờ ({id:"solotcho"}) và vô hiệu hóa hàm di() gọi lietKeSoLotBtpCho/xemBaoTri
replaceExact(
  'async function di(){if(g===0){xs(!0);try{const[s,l]=await Promise.all([window.storage.lietKeSoLotBtpCho(),window.storage.xemBaoTri()]);ts(Array.isArray(s)?s:[]),Rt(l||{bat:!1})}catch(s){R("Không tải được Số Lot chờ: "+((s==null?void 0:s.message)||s),"error")}finally{xs(!1)}}}',
  'async function di(){return;}',
  'Vô hiệu hóa hàm di() gọi lietKeSoLotBtpCho và xemBaoTri'
);

replaceExact(
  '...g===0?[{id:"danhgia_cd",label:"Ngưỡng đánh giá"},{id:"solotcho",label:`Số Lot chờ${ii.length?` (${ii.length})`:""}`}]:[]',
  '...g===0?[{id:"danhgia_cd",label:"Ngưỡng đánh giá"}]:[]',
  'Xóa tab Số Lot chờ khỏi Cài đặt'
);

// 4.3 Menu May gia công:
// Gộp Tổng kết kỳ báo cáo ({id:"thang"}) vào chung Đánh giá & Xếp hạng ({id:"danhgia"})
replaceExact(
  'Zc=[{id:"nhap",label:"Nhập liệu QC",icon:hs},{id:"ds",label:"Danh sách lần nhập",icon:hN},{id:"giacong",label:"Tổng hợp đơn vị sản xuất",icon:zT},...n===0?[{id:"danhgia",label:"Đánh giá xưởng",icon:zm}]:[],{id:"dangky",label:"Đăng ký sản lượng",icon:uN},{id:"thang",label:"Tổng kết kỳ báo cáo",icon:GT},{id:"in",label:"In báo cáo",icon:qn},{id:"caidat",label:"Cài đặt",icon:gN},{id:"help",label:"Hướng dẫn",icon:lN}]',
  'Zc=[{id:"nhap",label:"Tạo phiếu kiểm",icon:hs},{id:"ds",label:"Danh sách phiếu",icon:hN},{id:"giacong",label:"Báo cáo & Truy xuất PO",icon:zT},{id:"danhgia",label:"Đánh giá & Xếp hạng",icon:zm},{id:"dangky",label:"Đăng ký sản lượng",icon:uN},{id:"in",label:"In phiếu / Audit",icon:qn},{id:"caidat",label:"Cài đặt",icon:gN},{id:"help",label:"Hướng dẫn",icon:lN}]',
  'Đồng nhất thanh điều hướng May với NVL & Công đoạn, gộp Tổng kết kỳ vào Đánh giá & Xếp hạng'
);

replaceExact(
  'k==="danhgia"&&n===0&&t.jsx(QcDanhGia,{phanHe:"may",dsMay:o,xuatExcel:qcDgXuatXlsx})',
  'k==="danhgia"&&t.jsx(QcDanhGia,{phanHe:"may",dsMay:o,planMay:c,maySettings:u,xuatExcel:qcDgXuatXlsx})',
  'Truyền đủ dữ liệu May + Kế hoạch + Cài đặt thưởng vào Trung tâm Đánh giá & Xếp hạng'
);

// =============================================================================
// 5. LƯỢC BỎ CHỮ KÝ ĐIỆN TỬ QC, ĐÓNG/MỞ PO MAY, TẢI ẢNH MAY, PHỤC HỒI BẢO TRÌ
// =============================================================================
// 5.1 Vô hiệu hóa hàm tải chữ ký Vd(s) để không gọi RPC layChuKy nữa
replaceExact(
  'async function Vd(s){const l=[...new Set((s||[]).flatMap(h=>String(h||"").split(",").map(p=>p.trim())).filter(Boolean).map(h=>h.toUpperCase()))].filter(h=>!(h in io));if(l.length)try{const h=await window.storage.layChuKy(l),p={};for(const N of l)p[N]=h[N]||"";Ud(N=>({...N,...p}))}catch(h){R("Không tải được chữ ký: "+((h==null?void 0:h.message)||h),"error")}}',
  'async function Vd(s){return;}',
  'Gỡ bỏ lệnh gọi RPC layChuKy'
);

// Ẩn khung "Chữ ký của tôi" trong tab Tài khoản
replaceExact(
  'Ce==="taikhoan"&&t.jsxs("div",{className:"space-y-4",children:[t.jsxs("div",{className:"bg-white rounded-xl border border-slate-200 p-5",children:[t.jsx("h3",{className:"text-sm font-semibold text-slate-700 mb-1",children:"Chữ ký của tôi"})',
  'Ce==="taikhoan"&&t.jsxs("div",{className:"space-y-4",children:[!1&&t.jsxs("div",{className:"bg-white rounded-xl border border-slate-200 p-5",children:[t.jsx("h3",{className:"text-sm font-semibold text-slate-700 mb-1",children:"Chữ ký của tôi"})',
  'Ẩn khung Chữ ký của tôi trong Cài đặt Tài khoản'
);

// 5.2 Ẩn nút "Phục hồi từ file" (ghi đè cả bảng qua cổng bảo trì)
replaceExact(
  't.jsxs("label",{className:"flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-600 hover:border-[#1E3A5F] cursor-pointer transition",children:[t.jsx(vh,{size:15})," Phục hồi từ file"',
  '!1&&t.jsxs("label",{className:"flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-600 hover:border-[#1E3A5F] cursor-pointer transition",children:[t.jsx(vh,{size:15})," Phục hồi từ file"',
  'Ẩn nút Phục hồi ghi đè cả bảng trong Danh sách phiếu'
);

// 5.3 Ẩn khung "Quản lý đóng/mở phiếu theo PO" bên May
replaceExact(
  'Vc&&t.jsxs("div",{className:"bg-white rounded-xl border border-slate-200 p-4",children:[t.jsxs("button",{type:"button",onClick:()=>zn(d=>!d),className:"flex items-center gap-2 text-sm font-semibold text-slate-700",children:[t.jsx(Z0,{size:15})," Quản lý đóng/mở phiếu theo PO"',
  '!1&&Vc&&t.jsxs("div",{className:"bg-white rounded-xl border border-slate-200 p-4",children:[t.jsxs("button",{type:"button",onClick:()=>zn(d=>!d),className:"flex items-center gap-2 text-sm font-semibold text-slate-700",children:[t.jsx(Z0,{size:15})," Quản lý đóng/mở phiếu theo PO"',
  'Gỡ bỏ khung Quản lý đóng/mở phiếu theo PO bên May'
);

// 5.4 Ẩn khung "Ảnh minh chứng lỗi (0/6)" bên May và chuyển mayApi.photoGet/Set của Logo sang kvGet/kvSet('qcapp-logo')
replaceExact(
  't.jsxs(an,{label:`Ảnh minh chứng lỗi (${L.photos.length}/6)`',
  '!1&&t.jsxs(an,{label:`Ảnh minh chứng lỗi (${L.photos.length}/6)`',
  'Gỡ bỏ khung Tải ảnh minh chứng lỗi bên May'
);

replaceExact(
  'async photoGet(a){return await Qe(()=>Ne("mayLayAnh",n,a),"đọc ảnh May")||null},async photoSet(a,i){return await Qe(()=>Ne("mayLuuAnh",n,a,String(i)),"lưu ảnh May")},async photoDelete(a){return await Qe(()=>Ne("mayXoaAnh",n,a),"xoá ảnh May")}',
  'async photoGet(a){return a==="qc-logo"?await window.storage.get("qcapp-logo",!0):null},async photoSet(a,i){return a==="qc-logo"?await window.storage.set("qcapp-logo",String(i),!0):!0},async photoDelete(a){return a==="qc-logo"?await window.storage.delete("qcapp-logo",!0):!0}',
  'Chuyển mayApi.photoGet/Set/Delete sang dùng chung logo hệ thống và bỏ RPC mayLayAnh/mayLuuAnh/mayXoaAnh'
);

// Kiểm tra cú pháp toàn bộ file app.js trước khi ghi
try {
  new Function(unifiedDanhGiaCode);
  console.log('✓ Cú pháp unifiedDanhGiaCode hợp lệ!');
} catch (err) {
  console.error('❌ Lỗi cú pháp trong unifiedDanhGiaCode:', err);
  process.exit(1);
}

try {
  new Function(js);
  console.log('✓ Kiểm tra cú pháp public/assets/app.js: HỢP LỆ 100%!');
} catch (err) {
  console.error('❌ Lỗi cú pháp sau khi biến đổi:', err);
  process.exit(1);
}

fs.writeFileSync(outAppJsPath, js, 'utf8');
console.log(`✓ Đã ghi file tĩnh UTF-8: ${outAppJsPath} (${(js.length / 1024).toFixed(1)} KB)`);

// =============================================================================
// 6. CẬP NHẬT public/index.html NẠP TRỰC TIẾP /assets/app.js (KHÔNG DÙNG BASE64)
// =============================================================================
const styleMatch = html.match(/<style>[\s\S]*?<\/style>/);
const tailwindCssBlock = styleMatch ? styleMatch[0] : '';

const cleanIndexHtml = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>SAPPHIRE PACKAGING — Hệ Thống Quản Lý Chất Lượng (QA/QC)</title>
  <link rel="icon" type="image/jpeg" href="/assets/saphia-logo.jpg">
  <link rel="apple-touch-icon" href="/assets/saphia-logo.jpg">
  <link rel="manifest" href="/manifest.webmanifest">
  <meta name="theme-color" content="#FFFFFF">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500;600;700&display=swap" rel="stylesheet">
  ${tailwindCssBlock}
  <link rel="stylesheet" href="/assets/saphia-industrial.css">
  <!-- Cloudflare Pages GAS Shim -->
  <script src="/shim-gas.js"></script>
</head>
<body>
  <div id="root"></div>
  <div id="dang-tai" style="position:fixed;inset:0;display:flex;align-items:center;justify-content:center;padding:16px;font-family:system-ui,sans-serif;color:#64748B;background:#F3F5F7">
    Đang tải dữ liệu…
  </div>
  <script>
  (function () {
    function hien(tieuDe, chiTiet) {
      var d = document.getElementById('dang-tai');
      if (!d) return;
      d.style.alignItems = 'flex-start';
      d.innerHTML =
        '<div style="max-width:640px;margin-top:40px;font:13px/1.5 system-ui,sans-serif;text-align:left">' +
        '<p style="color:#B91C1C;font-weight:700;font-size:15px;margin:0 0 8px">' + tieuDe + '</p>' +
        '<pre style="white-space:pre-wrap;word-break:break-word;background:#fff;border:1px solid #FCA5A5;border-radius:8px;padding:10px;color:#7F1D1D;margin:0">' +
        String(chiTiet).replace(/</g, '&lt;') + '</pre>' +
        '<p style="color:#64748B;margin:10px 0 0">Chụp màn hình này gửi bộ phận kỹ thuật.</p></div>';
    }
    window.addEventListener('error', function (e) {
      hien('App không khởi động được', (e.message || e) + '\\n' + (e.filename || '') + ' dòng ' + (e.lineno || '?'));
    });
    window.addEventListener('unhandledrejection', function (e) {
      var r = e.reason;
      hien('App gặp lỗi khi tải dữ liệu', (r && r.message ? r.message : String(r)) + (r && r.stack ? '\\n\\n' + r.stack : ''));
    });
  })();
  </script>
  <script src="/assets/app.js" onload="var d=document.getElementById('dang-tai');if(d)d.remove();"></script>
  <script src="/assets/qc-modernizer.js" defer></script>
</body>
</html>
`;

fs.writeFileSync(outIndexHtmlPath, cleanIndexHtml, 'utf8');
console.log(`✓ Đã ghi ${outIndexHtmlPath} (${(cleanIndexHtml.length / 1024).toFixed(1)} KB — không còn Base64!)`);
