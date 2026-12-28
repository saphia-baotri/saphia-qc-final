import fs from 'fs';

const indexPath = 'D:/SAPHIA/qc-cloudflare/public/index.html';
const cssPath = 'D:/SAPHIA/qc-cloudflare/public/assets/saphia-industrial.css';

console.log('=== 1. Cập nhật public/index.html ===');
let html = fs.readFileSync(indexPath, 'utf8');
const m = html.match(/var b64\s*=\s*"([^"]+)"/);
if (!m) {
  console.error('Không tìm thấy var b64');
  process.exit(1);
}

let js = Buffer.from(m[1], 'base64').toString('utf8');

// 1.1 Gỡ bỏ version tag ở giao diện màn hình
const oldUiTitle = 'bn==="ky"&&"Báo cáo tổng kết kỳ báo cáo (Bản chuẩn A4 - v2)"';
const newUiTitle = 'bn==="ky"&&"Báo cáo tổng kết kỳ báo cáo"';
if (!js.includes(oldUiTitle)) {
  console.error('Lỗi: Không tìm thấy oldUiTitle');
  process.exit(1);
}
js = js.replace(oldUiTitle, newUiTitle);
console.log('✓ Đã gỡ bỏ version tag ở tiêu đề màn hình');

// 1.2 Gỡ bỏ version tag ở thẻ <title> và heading in trong Ld
const oldPrintTitle = '<title>Báo cáo tổng kết kỳ (Bản chuẩn A4 - v2) - ';
const newPrintTitle = '<title>Báo cáo tổng kết kỳ - ';
if (!js.includes(oldPrintTitle)) {
  console.error('Lỗi: Không tìm thấy oldPrintTitle');
  process.exit(1);
}
js = js.replace(oldPrintTitle, newPrintTitle);

const oldPrintHeading = 'BÁO CÁO TỔNG KẾT KỲ BÁO CÁO (BẢN CHUẨN A4 - V2)';
const newPrintHeading = 'BÁO CÁO TỔNG KẾT KỲ BÁO CÁO';
if (!js.includes(oldPrintHeading)) {
  console.error('Lỗi: Không tìm thấy oldPrintHeading');
  process.exit(1);
}
js = js.replace(oldPrintHeading, newPrintHeading);
console.log('✓ Đã gỡ bỏ version tag ở tiêu đề in ấn');

// 1.3 Cập nhật colgroup 10 cột trong Ld: Cột 7 từ 6% lên 8%, Cột 10 từ 25% xuống 23%
const oldColgroup = `      '<table>'+
        '<colgroup>'+
          '<col style="width:15%;">'+
          '<col style="width:10%;">'+
          '<col style="width:10%;">'+
          '<col style="width:8%;">'+
          '<col style="width:6%;">'+
          '<col style="width:8%;">'+
          '<col style="width:6%;">'+
          '<col style="width:6%;">'+
          '<col style="width:6%;">'+
          '<col style="width:25%;">'+
        '</colgroup>'+`;

const newColgroup = `      '<table>'+
        '<colgroup>'+
          '<col style="width:15%;">'+
          '<col style="width:10%;">'+
          '<col style="width:10%;">'+
          '<col style="width:8%;">'+
          '<col style="width:6%;">'+
          '<col style="width:8%;">'+
          '<col style="width:8%;">'+
          '<col style="width:6%;">'+
          '<col style="width:6%;">'+
          '<col style="width:23%;">'+
        '</colgroup>'+`;

if (!js.includes(oldColgroup)) {
  console.error('Lỗi: Không tìm thấy oldColgroup');
  process.exit(1);
}
js = js.replace(oldColgroup, newColgroup);
console.log('✓ Đã tinh chỉnh 10 cột Gia công: Cột 7 = 8%, Cột 10 = 23%');

// 1.4 Nâng cấp window.inDocLapTuElement với tỷ lệ 7 cột chuẩn xác cho Bảng 1 và Bảng 2
const oldHelper = js.substring(js.indexOf('window.inDocLapTuElement='), js.indexOf('function aC(e)'));
const newHelper = `window.inDocLapTuElement=function(el,title){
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

js = js.replace(oldHelper, newHelper);
console.log('✓ Đã cập nhật window.inDocLapTuElement với chuẩn tỷ lệ 7 cột và padding 4px 5px');

// Kiểm tra cú pháp
try {
  new Function(js);
  console.log('✓ Cú pháp JavaScript hợp lệ 100%!');
} catch (e) {
  console.error('Lỗi cú pháp JS:', e);
  process.exit(1);
}

const newB64 = Buffer.from(js, 'utf8').toString('base64');
html = html.replace(/var b64\s*=\s*"[^"]+"/, 'var b64 = "' + newB64 + '"');
fs.writeFileSync(indexPath, html, 'utf8');
console.log('✓ Đã lưu public/index.html thành công!');

console.log('\n=== 2. Cập nhật public/assets/saphia-industrial.css ===');
let css = fs.readFileSync(cssPath, 'utf8');

// 2.1 Cập nhật bảng chi tiết (screen)
const oldCssDetailScreen = `.saphia-report-table-detail th:nth-child(2),
.saphia-report-table-detail td:nth-child(2) {
  width: 37% !important;
  min-width: 140px !important;
  text-align: left !important;
}

.saphia-report-table-detail th:nth-child(3),
.saphia-report-table-detail td:nth-child(3) {
  width: 18% !important;
  min-width: 95px !important;
  text-align: left !important;
}`;

const newCssDetailScreen = `.saphia-report-table-detail th:nth-child(2),
.saphia-report-table-detail td:nth-child(2) {
  width: 41% !important;
  min-width: 140px !important;
  text-align: left !important;
}

.saphia-report-table-detail th:nth-child(3),
.saphia-report-table-detail td:nth-child(3) {
  width: 14% !important;
  min-width: 95px !important;
  text-align: center !important;
}`;

if (css.includes(oldCssDetailScreen)) {
  css = css.replace(oldCssDetailScreen, newCssDetailScreen);
  console.log('✓ Đã cập nhật .saphia-report-table-detail màn hình');
}

// 2.2 Cập nhật bảng tổng kết (screen)
const oldCssSummaryScreen = `.saphia-report-table-summary th:nth-child(1),
.saphia-report-table-summary td:nth-child(1) {
  width: 24% !important;
  min-width: 110px !important;
  text-align: left !important;
}

.saphia-report-table-summary th:nth-child(2),
.saphia-report-table-summary td:nth-child(2) {
  width: 22% !important;
  min-width: 95px !important;
  text-align: left !important;
}`;

const newCssSummaryScreen = `.saphia-report-table-summary th:nth-child(1),
.saphia-report-table-summary td:nth-child(1) {
  width: 22% !important;
  min-width: 100px !important;
  text-align: left !important;
}

.saphia-report-table-summary th:nth-child(2),
.saphia-report-table-summary td:nth-child(2) {
  width: 26% !important;
  min-width: 100px !important;
  text-align: left !important;
}`;

if (css.includes(oldCssSummaryScreen)) {
  css = css.replace(oldCssSummaryScreen, newCssSummaryScreen);
  console.log('✓ Đã cập nhật .saphia-report-table-summary màn hình (Cột 1: 22%, Cột 2: 26%)');
}

const oldCssSummaryColsScreen = `.saphia-report-table-summary th:nth-child(6),
.saphia-report-table-summary td:nth-child(6),
.saphia-report-table-summary th:nth-child(7),
.saphia-report-table-summary td:nth-child(7) {
  width: 12% !important;
  min-width: 75px !important;
  text-align: right !important;
  font-family: var(--font-mono) !important;
  padding-right: 4px !important;
}`;

const newCssSummaryColsScreen = `.saphia-report-table-summary th:nth-child(6),
.saphia-report-table-summary td:nth-child(6),
.saphia-report-table-summary th:nth-child(7),
.saphia-report-table-summary td:nth-child(7) {
  width: 11% !important;
  min-width: 70px !important;
  text-align: center !important;
  font-family: var(--font-mono) !important;
}`;

if (css.includes(oldCssSummaryColsScreen)) {
  css = css.replace(oldCssSummaryColsScreen, newCssSummaryColsScreen);
  console.log('✓ Đã cập nhật .saphia-report-table-summary màn hình (Cột 6, 7: 11%, căn giữa)');
}

// 2.3 Cập nhật trong @media print
const oldCssPrintDetail = `  .saphia-report-table-detail th:nth-child(1),
  .saphia-report-table-detail td:nth-child(1) { width: 5% !important; text-align: center !important; }
  .saphia-report-table-detail th:nth-child(2),
  .saphia-report-table-detail td:nth-child(2) { width: 37% !important; text-align: left !important; }
  .saphia-report-table-detail th:nth-child(3),
  .saphia-report-table-detail td:nth-child(3) { width: 18% !important; text-align: left !important; }
  .saphia-report-table-detail th:nth-child(4),
  .saphia-report-table-detail td:nth-child(4) { width: 10% !important; text-align: center !important; }
  .saphia-report-table-detail th:nth-child(5),
  .saphia-report-table-detail td:nth-child(5) { width: 10% !important; text-align: center !important; font-family: var(--font-mono) !important; }
  .saphia-report-table-detail th:nth-child(6),
  .saphia-report-table-detail td:nth-child(6) { width: 10% !important; text-align: center !important; font-family: var(--font-mono) !important; }
  .saphia-report-table-detail th:nth-child(7),
  .saphia-report-table-detail td:nth-child(7) { width: 10% !important; text-align: center !important; font-family: var(--font-mono) !important; font-weight: 700 !important; }`;

const newCssPrintDetail = `  .saphia-report-table-detail th:nth-child(1),
  .saphia-report-table-detail td:nth-child(1) { width: 5% !important; text-align: center !important; }
  .saphia-report-table-detail th:nth-child(2),
  .saphia-report-table-detail td:nth-child(2) { width: 41% !important; text-align: left !important; }
  .saphia-report-table-detail th:nth-child(3),
  .saphia-report-table-detail td:nth-child(3) { width: 14% !important; text-align: center !important; }
  .saphia-report-table-detail th:nth-child(4),
  .saphia-report-table-detail td:nth-child(4) { width: 10% !important; text-align: center !important; }
  .saphia-report-table-detail th:nth-child(5),
  .saphia-report-table-detail td:nth-child(5) { width: 10% !important; text-align: center !important; font-family: var(--font-mono) !important; }
  .saphia-report-table-detail th:nth-child(6),
  .saphia-report-table-detail td:nth-child(6) { width: 10% !important; text-align: center !important; font-family: var(--font-mono) !important; }
  .saphia-report-table-detail th:nth-child(7),
  .saphia-report-table-detail td:nth-child(7) { width: 10% !important; text-align: center !important; font-family: var(--font-mono) !important; font-weight: 700 !important; }`;

if (css.includes(oldCssPrintDetail)) {
  css = css.replace(oldCssPrintDetail, newCssPrintDetail);
  console.log('✓ Đã cập nhật .saphia-report-table-detail trong @media print');
}

const oldCssPrintSummary = `  .saphia-report-table-summary th:nth-child(1),
  .saphia-report-table-summary td:nth-child(1) { width: 24% !important; text-align: left !important; }
  .saphia-report-table-summary th:nth-child(2),
  .saphia-report-table-summary td:nth-child(2) { width: 22% !important; text-align: left !important; }
  .saphia-report-table-summary th:nth-child(3),
  .saphia-report-table-summary td:nth-child(3) { width: 10% !important; text-align: center !important; font-family: var(--font-mono) !important; }
  .saphia-report-table-summary th:nth-child(4),
  .saphia-report-table-summary td:nth-child(4) { width: 10% !important; text-align: center !important; font-family: var(--font-mono) !important; }
  .saphia-report-table-summary th:nth-child(5),
  .saphia-report-table-summary td:nth-child(5) { width: 10% !important; text-align: center !important; font-family: var(--font-mono) !important; }
  .saphia-report-table-summary th:nth-child(6),
  .saphia-report-table-summary td:nth-child(6) { width: 12% !important; text-align: right !important; font-family: var(--font-mono) !important; padding-right: 4px !important; }
  .saphia-report-table-summary th:nth-child(7),
  .saphia-report-table-summary td:nth-child(7) { width: 12% !important; text-align: right !important; font-family: var(--font-mono) !important; padding-right: 4px !important; }`;

const newCssPrintSummary = `  .saphia-report-table-summary th:nth-child(1),
  .saphia-report-table-summary td:nth-child(1) { width: 22% !important; text-align: left !important; }
  .saphia-report-table-summary th:nth-child(2),
  .saphia-report-table-summary td:nth-child(2) { width: 26% !important; text-align: left !important; }
  .saphia-report-table-summary th:nth-child(3),
  .saphia-report-table-summary td:nth-child(3) { width: 10% !important; text-align: center !important; font-family: var(--font-mono) !important; }
  .saphia-report-table-summary th:nth-child(4),
  .saphia-report-table-summary td:nth-child(4) { width: 10% !important; text-align: center !important; font-family: var(--font-mono) !important; }
  .saphia-report-table-summary th:nth-child(5),
  .saphia-report-table-summary td:nth-child(5) { width: 10% !important; text-align: center !important; font-family: var(--font-mono) !important; }
  .saphia-report-table-summary th:nth-child(6),
  .saphia-report-table-summary td:nth-child(6) { width: 11% !important; text-align: center !important; font-family: var(--font-mono) !important; }
  .saphia-report-table-summary th:nth-child(7),
  .saphia-report-table-summary td:nth-child(7) { width: 11% !important; text-align: center !important; font-family: var(--font-mono) !important; }`;

if (css.includes(oldCssPrintSummary)) {
  css = css.replace(oldCssPrintSummary, newCssPrintSummary);
  console.log('✓ Đã cập nhật .saphia-report-table-summary trong @media print');
}

// 2.4 Cập nhật padding chung trong @media print
const oldCellPadding = `  table th,
  table td,
  .print-area table th,
  .print-area table td,
  .saphia-unified-report-table th,
  .saphia-unified-report-table td {
    border: 1px solid #000000 !important;
    padding: 3px 4px !important;`;

const newCellPadding = `  table th,
  table td,
  .print-area table th,
  .print-area table td,
  .saphia-unified-report-table th,
  .saphia-unified-report-table td {
    border: 1px solid #000000 !important;
    padding: 4px 5px !important;`;

if (css.includes(oldCellPadding)) {
  css = css.replace(oldCellPadding, newCellPadding);
  console.log('✓ Đã cập nhật padding: 4px 5px trong @media print');
}

// 2.5 Cập nhật fallback 10 cột trong saphia-industrial.css
const oldFallback10 = `  .print-area table:has(th:nth-child(8)) th:nth-child(7),
  .print-area table:has(th:nth-child(8)) td:nth-child(7) { width: 6% !important; min-width: 0 !important; text-align: center !important; }
  .print-area table:has(th:nth-child(8)) th:nth-child(8),
  .print-area table:has(th:nth-child(8)) td:nth-child(8) { width: 6% !important; min-width: 0 !important; text-align: center !important; }
  .print-area table:has(th:nth-child(8)) th:nth-child(9),
  .print-area table:has(th:nth-child(8)) td:nth-child(9) { width: 6% !important; min-width: 0 !important; text-align: center !important; }
  .print-area table:has(th:nth-child(8)) th:nth-child(10),
  .print-area table:has(th:nth-child(8)) td:nth-child(10) { width: 25% !important; min-width: 0 !important; text-align: center !important; }`;

const newFallback10 = `  .print-area table:has(th:nth-child(8)) th:nth-child(7),
  .print-area table:has(th:nth-child(8)) td:nth-child(7) { width: 8% !important; min-width: 0 !important; text-align: center !important; }
  .print-area table:has(th:nth-child(8)) th:nth-child(8),
  .print-area table:has(th:nth-child(8)) td:nth-child(8) { width: 6% !important; min-width: 0 !important; text-align: center !important; }
  .print-area table:has(th:nth-child(8)) th:nth-child(9),
  .print-area table:has(th:nth-child(8)) td:nth-child(9) { width: 6% !important; min-width: 0 !important; text-align: center !important; }
  .print-area table:has(th:nth-child(8)) th:nth-child(10),
  .print-area table:has(th:nth-child(8)) td:nth-child(10) { width: 23% !important; min-width: 0 !important; text-align: center !important; }`;

if (css.includes(oldFallback10)) {
  css = css.replace(oldFallback10, newFallback10);
  console.log('✓ Đã cập nhật fallback 10 cột trong saphia-industrial.css');
}

fs.writeFileSync(cssPath, css, 'utf8');
console.log('✓ Đã lưu public/assets/saphia-industrial.css thành công!');
