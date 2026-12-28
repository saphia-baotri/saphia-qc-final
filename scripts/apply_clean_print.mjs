import fs from 'fs';
import path from 'path';

const indexPath = 'D:/SAPHIA/qc-cloudflare/public/index.html';
const modernizerPath = 'D:/SAPHIA/qc-cloudflare/public/assets/qc-modernizer.js';
const cssPath = 'D:/SAPHIA/qc-cloudflare/public/assets/saphia-industrial.css';

console.log('--- 1. Cập nhật public/index.html ---');
const html = fs.readFileSync(indexPath, 'utf8');
const m = html.match(/var b64\s*=\s*"([^"]+)"/);
if (!m) {
  console.error('Không tìm thấy var b64');
  process.exit(1);
}

let js = Buffer.from(m[1], 'base64').toString('utf8');

// A. Đổi tiêu đề hiển thị trên màn hình: thêm Version Tag
const oldSubTitle = 'bn==="ky"&&"Báo cáo tổng kết kỳ báo cáo"';
const newSubTitle = 'bn==="ky"&&"Báo cáo tổng kết kỳ báo cáo (Bản chuẩn A4 - v2)"';
if (!js.includes(oldSubTitle)) {
  console.error('Không tìm thấy oldSubTitle');
  process.exit(1);
}
js = js.replace(oldSubTitle, newSubTitle);
console.log('✓ Đã cập nhật Version Tag trên giao diện: Báo cáo tổng kết kỳ báo cáo (Bản chuẩn A4 - v2)');

// B. Thêm bộ hàm in độc lập (inDocLap, inDocLapTuElement)
const helperCode = `
window.inDocLap=function(h){var f=document.getElementById("iframe-in-doc-lap");if(f)try{f.remove()}catch(e){}f=document.createElement("iframe");f.id="iframe-in-doc-lap";f.style.position="fixed";f.style.right="0";f.style.bottom="0";f.style.width="0";f.style.height="0";f.style.border="0";f.style.visibility="hidden";document.body.appendChild(f);var d=f.contentWindow.document;d.open();d.write(h);d.close();var p=function(){try{f.contentWindow.focus();f.contentWindow.print()}catch(e){try{var w=window.open("","_blank");if(w){w.document.write(h);w.document.close();w.focus();w.print()}}catch(e2){window.print()}}};var im=d.images;if(!im||!im.length){setTimeout(p,250)}else{var l=0,t=im.length,dn=!1,cd=function(){if(!dn){dn=!0;p()}};for(var i=0;i<t;i++){if(im[i].complete)l++;else im[i].onload=im[i].onerror=function(){l++;if(l>=t)cd()}}if(l>=t)setTimeout(cd,200);else setTimeout(cd,1500)}};
window.inDocLapTuElement=function(el,title){if(!el){window.print();return}var c=el.cloneNode(!0);var np=c.querySelectorAll(".no-print");for(var i=0;i<np.length;i++)np[i].remove();var css="@page{size:A4 portrait;margin:10mm;}*{box-sizing:border-box;}body{font-family:Arial,sans-serif;color:#000;background:#fff;margin:0;padding:0;font-size:9.5pt;line-height:1.35;}table{width:100%;border-collapse:collapse;table-layout:fixed;margin-top:10px;}th,td{border:1px solid #000!important;padding:5px 4px!important;word-wrap:break-word;overflow-wrap:break-word;height:auto;}th{background-color:#f2f2f2!important;font-weight:bold;text-align:center;font-size:8.5pt;-webkit-print-color-adjust:exact;print-color-adjust:exact;}thead{display:table-header-group;}tr{page-break-inside:avoid;break-inside:avoid;}.text-center{text-align:center!important;}.text-left{text-align:left!important;}.text-right{text-align:right!important;}.font-bold{font-weight:bold!important;}.font-mono{font-family:monospace!important;}.flex{display:flex!important;}.justify-end{justify-content:flex-end!important;}.gap-10{gap:40px!important;}img{max-width:100%;}";window.inDocLap("<!DOCTYPE html><html><head><meta charset=\\"utf-8\\"><title>"+(title||"Báo cáo")+"</title><style>"+css+"</style></head><body>"+c.innerHTML+"</body></html>")};
`;

js = helperCode + js;

// C. Thay thế Ld trong phân hệ May
const oldLd = 'async function Ld(){if(ia.current){Fc(!0);try{await ia.current}catch{}Fc(!1)}window.print()}';
const newLd = `async function Ld(){
  if(ia.current){Fc(!0);try{await ia.current}catch{}Fc(!1)}
  if(bn==="ky"){
    var cN=(u.company&&u.company.name)?u.company.name:"CÔNG TY TNHH BAO BÌ SAPHIA";
    var cA=(u.company&&u.company.address)?u.company.address:"";
    var cH=(u.company&&u.company.hotline)?u.company.hotline:"";
    var cE=(u.company&&u.company.email)?u.company.email:"";
    var cW=(u.company&&u.company.website)?u.company.website:"";
    var cCt=[];
    if(cH)cCt.push("ĐT: "+cH);if(cE)cCt.push("Email: "+cE);if(cW)cCt.push(cW);
    var lg=_e?'<div style="display:table-cell;width:80px;vertical-align:middle;padding-right:12px;"><img src="'+_e+'" style="width:70px;height:70px;object-fit:contain;display:block;" alt="Logo" /></div>':'';
    var rH="";
    if(R&&R.length>0){
      for(var i=0;i<R.length;i++){
        var d=R[i];
        var dk=d.dangKy>0?Ct(d.dangKy):"—";
        var tS=Ct(d.tongSL);
        var pc=d.pctHoanThanh!=null?Qn(d.pctHoanThanh):"—";
        var fs=d.failCount>0?"color:#b91c1c;font-weight:bold;":"";
        var qR=d.qualityRank||"—";
        var dR=d.deliveryRank||"—";
        var xR=d.xepLoaiKy||"—";
        var th=Xu(d.xepLoaiKy,u.rewardAmounts);
        rH+='<tr>'+
          '<td style="text-align:left;font-weight:bold;word-break:keep-all;">'+d.ten+'</td>'+
          '<td style="text-align:right;font-family:monospace;white-space:nowrap;">'+dk+'</td>'+
          '<td style="text-align:right;font-family:monospace;white-space:nowrap;">'+tS+'</td>'+
          '<td style="text-align:center;font-family:monospace;white-space:nowrap;">'+pc+'</td>'+
          '<td style="text-align:center;font-family:monospace;white-space:nowrap;'+fs+'">'+d.failCount+'</td>'+
          '<td style="text-align:center;font-family:monospace;white-space:nowrap;">'+Qn(d.avgTyLe)+'</td>'+
          '<td style="text-align:center;font-weight:bold;font-size:10pt;">'+qR+'</td>'+
          '<td style="text-align:center;font-weight:bold;font-size:10pt;">'+dR+'</td>'+
          '<td style="text-align:center;font-weight:bold;font-size:10pt;">'+xR+'</td>'+
          '<td style="text-align:center;font-size:9pt;line-height:1.2;">'+th+'</td>'+
          '</tr>';
      }
    } else {
      rH='<tr><td colspan="10" style="text-align:center;padding:20px;color:#888;">Chưa có dữ liệu trong kỳ đã chọn.</td></tr>';
    }
    var fullH='<!DOCTYPE html><html><head><meta charset="utf-8"><title>Báo cáo tổng kết kỳ (Bản chuẩn A4 - v2) - '+$s(xs)+'</title><style>'+
      '@page { size: A4 portrait; margin: 10mm; }'+
      '*{box-sizing:border-box;}'+
      'body{font-family:Arial,sans-serif;color:#000;background:#fff;margin:0;padding:0;font-size:9.5pt;line-height:1.35;}'+
      'table{width:100%;border-collapse:collapse;table-layout:fixed;margin-top:10px;}'+
      'th,td{border:1px solid #000;padding:5px 4px;word-wrap:break-word;overflow-wrap:break-word;height:auto;}'+
      'th{background-color:#f2f2f2;font-weight:bold;text-align:center;font-size:8.5pt;-webkit-print-color-adjust:exact;print-color-adjust:exact;}'+
      'thead{display:table-header-group;}'+
      'tr{page-break-inside:avoid;break-inside:avoid;}'+
      '</style></head><body>'+
      '<div style="display:table;width:100%;border-bottom:2px solid #1E3A5F;padding-bottom:6px;">'+
        '<div style="display:table-row;">'+
          lg+
          '<div style="display:table-cell;vertical-align:middle;">'+
            '<div style="font-size:11pt;font-weight:bold;color:#1E3A5F;text-transform:uppercase;">'+cN+'</div>'+
            (cA?'<div style="font-size:8.5pt;color:#333;margin-top:2px;">'+cA+'</div>':'')+
            (cCt.length?'<div style="font-size:8.5pt;color:#555;margin-top:2px;">'+cCt.join(' · ')+'</div>':'')+
          '</div>'+
        '</div>'+
      '</div>'+
      '<div style="text-align:center;margin-top:12px;margin-bottom:10px;">'+
        '<div style="font-size:9pt;letter-spacing:0.5px;color:#555;font-weight:bold;text-transform:uppercase;">BÁO CÁO ĐÁNH GIÁ CHẤT LƯỢNG GIA CÔNG</div>'+
        '<div style="font-size:13.5pt;font-weight:bold;color:#1E3A5F;margin-top:3px;text-transform:uppercase;">BÁO CÁO TỔNG KẾT KỲ BÁO CÁO (BẢN CHUẨN A4 - V2)</div>'+
        '<div style="font-size:9.5pt;font-weight:bold;color:#333;margin-top:3px;">'+$s(xs)+'</div>'+
        (gi?'<div style="font-size:8.5pt;color:#555;margin-top:2px;">'+gi+'</div>':'')+
        '<div style="font-size:8pt;color:#666;margin-top:2px;">Ngày in: '+Ks(ed())+'</div>'+
      '</div>'+
      '<table>'+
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
        '</colgroup>'+
        '<thead>'+
          '<tr>'+
            '<th style="text-align:left;">ĐƠN VỊ SẢN XUẤT</th>'+
            '<th style="text-align:right;">SL ĐĂNG KÝ</th>'+
            '<th style="text-align:right;">SL THỰC NHẬP</th>'+
            '<th style="text-align:center;">% HOÀN THÀNH</th>'+
            '<th style="text-align:center;">SỐ LẦN FAIL</th>'+
            '<th style="text-align:center;">TỶ LỆ LỖI TB</th>'+
            '<th style="text-align:center;">CHẤT LƯỢNG</th>'+
            '<th style="text-align:center;">GIAO HÀNG</th>'+
            '<th style="text-align:center;">XẾP LOẠI CUỐI</th>'+
            '<th style="text-align:center;">MỨC THƯỞNG</th>'+
          '</tr>'+
        '</thead>'+
        '<tbody>'+
          rH+
        '</tbody>'+
      '</table>'+
      '<p style="font-size:8pt;color:#444;margin-top:8px;font-style:italic;line-height:1.35;">'+
        '* Xếp loại cuối = hạng thấp hơn (kém hơn) giữa Chất lượng (theo số lần FAIL) và Giao hàng (theo % SL đăng ký). Đơn vị chưa đăng ký sản lượng chỉ xét Chất lượng.'+
      '</p>'+
      '<div style="display:table;width:100%;margin-top:25px;page-break-inside:avoid;break-inside:avoid;">'+
        '<div style="display:table-row;">'+
          '<div style="display:table-cell;width:50%;text-align:center;">'+
            '<p style="font-weight:bold;margin:0 0 4px 0;font-size:9.5pt;">NGƯỜI LẬP PHIẾU</p>'+
            '<p style="font-size:8.5pt;font-style:italic;color:#666;margin:0;">(Ký, ghi rõ họ tên)</p>'+
            '<div style="height:60px;"></div>'+
          '</div>'+
          '<div style="display:table-cell;width:50%;text-align:center;">'+
            '<p style="font-weight:bold;margin:0 0 4px 0;font-size:9.5pt;">NGƯỜI PHÊ DUYỆT</p>'+
            '<p style="font-size:8.5pt;font-style:italic;color:#666;margin:0;">(Ký, ghi rõ họ tên)</p>'+
            '<div style="height:60px;"></div>'+
          '</div>'+
        '</div>'+
      '</div>'+
      '</body></html>';
    window.inDocLap(fullH);
  } else {
    var pEl=document.querySelector(".print-area");
    if(pEl)window.inDocLapTuElement(pEl,"BÁO CÁO GIA CÔNG");
    else window.print();
  }
}`;

if (!js.includes(oldLd)) {
  console.error('Không tìm thấy oldLd');
  process.exit(1);
}
js = js.replace(oldLd, newLd);
console.log('✓ Đã cập nhật Ld (hỗ trợ in độc lập A4)');

// D. Thay thế mi trong phân hệ NVL
const oldMi = 'async function mi(){try{await Gn(),setTimeout(()=>window.print(),80)}catch(s){R("Không thể in: "+((s==null?void 0:s.message)||s),"error")}}';
const newMi = `async function mi(){
  try{
    await Gn();
    var pEl=document.querySelector(".print-area");
    if(pEl)window.inDocLapTuElement(pEl,"BÁO CÁO QC");
    else setTimeout(()=>window.print(),80);
  }catch(s){
    R("Không thể in: "+((s==null?void 0:s.message)||s),"error");
  }
}`;

if (!js.includes(oldMi)) {
  console.error('Không tìm thấy oldMi');
  process.exit(1);
}
js = js.replace(oldMi, newMi);
console.log('✓ Đã cập nhật mi (hỗ trợ in độc lập A4)');

// Kiểm tra cú pháp JS
try {
  new Function(js);
  console.log('✓ Cú pháp JS hợp lệ 100%!');
} catch (e) {
  console.error('Lỗi cú pháp JS:', e);
  process.exit(1);
}

const newB64 = Buffer.from(js, 'utf8').toString('base64');
const newHtml = html.replace(/var b64\s*=\s*"[^"]+"/, 'var b64 = "' + newB64 + '"');
fs.writeFileSync(indexPath, newHtml, 'utf8');
console.log('✓ Đã ghi public/index.html (Dung lượng:', newHtml.length, ')');

console.log('\n--- 2. Cập nhật public/assets/qc-modernizer.js ---');
let modernizer = fs.readFileSync(modernizerPath, 'utf8');
const oldTblEach = `    reportTables.forEach((tbl, idx) => {
      tbl.classList.remove('sticky-first-col');
      tbl.classList.add('saphia-unified-report-table');

      if (idx === 0) {
        tbl.classList.add('saphia-report-table-detail');
      } else if (idx === 1) {
        tbl.classList.add('saphia-report-table-summary');
      }
    });`;

const newTblEach = `    reportTables.forEach((tbl, idx) => {
      tbl.classList.remove('sticky-first-col');
      // Bỏ qua bảng 10 cột của phân hệ May (không áp đặt layout 7 cột)
      if (tbl.querySelectorAll('th').length >= 8) {
        tbl.classList.remove('saphia-report-table-detail');
        tbl.classList.remove('saphia-report-table-summary');
        return;
      }
      tbl.classList.add('saphia-unified-report-table');

      if (idx === 0) {
        tbl.classList.add('saphia-report-table-detail');
      } else if (idx === 1) {
        tbl.classList.add('saphia-report-table-summary');
      }
    });`;

if (modernizer.includes(oldTblEach)) {
  modernizer = modernizer.replace(oldTblEach, newTblEach);
  fs.writeFileSync(modernizerPath, modernizer, 'utf8');
  console.log('✓ Đã cập nhật qc-modernizer.js: chặn áp đặt 7-cột lên bảng 10-cột của May');
} else {
  console.log('! Lưu ý: Không tìm thấy oldTblEach trong qc-modernizer.js');
}

console.log('\n--- 3. Cập nhật public/assets/saphia-industrial.css ---');
let css = fs.readFileSync(cssPath, 'utf8');
const extraPrintCss = `
/* Chuẩn hóa bảng 10 cột của Báo cáo Tổng kết kỳ Gia công (@media print) */
@media print {
  table.bang-tong-ket-ky,
  .print-area table:has(th:nth-child(8)) {
    table-layout: fixed !important;
    width: 100% !important;
    border-collapse: collapse !important;
  }
  .print-area table:has(th:nth-child(8)) th:nth-child(1),
  .print-area table:has(th:nth-child(8)) td:nth-child(1) { width: 15% !important; min-width: 0 !important; text-align: left !important; }
  .print-area table:has(th:nth-child(8)) th:nth-child(2),
  .print-area table:has(th:nth-child(8)) td:nth-child(2) { width: 10% !important; min-width: 0 !important; text-align: right !important; white-space: nowrap !important; }
  .print-area table:has(th:nth-child(8)) th:nth-child(3),
  .print-area table:has(th:nth-child(8)) td:nth-child(3) { width: 10% !important; min-width: 0 !important; text-align: right !important; white-space: nowrap !important; }
  .print-area table:has(th:nth-child(8)) th:nth-child(4),
  .print-area table:has(th:nth-child(8)) td:nth-child(4) { width: 8% !important; min-width: 0 !important; text-align: center !important; white-space: nowrap !important; }
  .print-area table:has(th:nth-child(8)) th:nth-child(5),
  .print-area table:has(th:nth-child(8)) td:nth-child(5) { width: 6% !important; min-width: 0 !important; text-align: center !important; white-space: nowrap !important; }
  .print-area table:has(th:nth-child(8)) th:nth-child(6),
  .print-area table:has(th:nth-child(8)) td:nth-child(6) { width: 8% !important; min-width: 0 !important; text-align: center !important; white-space: nowrap !important; }
  .print-area table:has(th:nth-child(8)) th:nth-child(7),
  .print-area table:has(th:nth-child(8)) td:nth-child(7) { width: 6% !important; min-width: 0 !important; text-align: center !important; }
  .print-area table:has(th:nth-child(8)) th:nth-child(8),
  .print-area table:has(th:nth-child(8)) td:nth-child(8) { width: 6% !important; min-width: 0 !important; text-align: center !important; }
  .print-area table:has(th:nth-child(8)) th:nth-child(9),
  .print-area table:has(th:nth-child(8)) td:nth-child(9) { width: 6% !important; min-width: 0 !important; text-align: center !important; }
  .print-area table:has(th:nth-child(8)) th:nth-child(10),
  .print-area table:has(th:nth-child(8)) td:nth-child(10) { width: 25% !important; min-width: 0 !important; text-align: center !important; }
}
`;
if (!css.includes('table:has(th:nth-child(8))')) {
  css += '\n' + extraPrintCss;
  fs.writeFileSync(cssPath, css, 'utf8');
  console.log('✓ Đã cập nhật saphia-industrial.css: bổ sung quy tắc fallback cho bảng 10-cột');
}

console.log('\n--- TẤT CẢ FILE TRONG qc-cloudflare ĐÃ SẴN SÀNG ĐỂ DEPLOY! ---');
