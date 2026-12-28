import fs from 'fs';
import xlsx from 'xlsx';

const nvlPath = 'd:/SAPHIA/QC/QC NVL & CÔNG ĐOẠN — DỮ LIỆU THẬT.xlsx';
const mayPath = 'd:/SAPHIA/QC/QC MAY — DỮ LIỆU THẬT.xlsx';

console.log('--- KIỂM TRA ĐỌC DỮ LIỆU THỰC TẾ ---');
const nvlWb = xlsx.readFile(nvlPath);
const mayWb = xlsx.readFile(mayPath);

console.log('1. NVL BaoCao:', xlsx.utils.sheet_to_json(nvlWb.Sheets['BaoCao']).length);
console.log('2. NVL SoLotBTP:', xlsx.utils.sheet_to_json(nvlWb.Sheets['SoLotBTP']).length);
console.log('3. NVL TaiKhoan:', xlsx.utils.sheet_to_json(nvlWb.Sheets['TaiKhoan']).length);
console.log('4. NVL LichGiaoNhan:', xlsx.utils.sheet_to_json(nvlWb.Sheets['LichGiaoNhan']).length);
console.log('5. NVL HoSoChungNhan:', xlsx.utils.sheet_to_json(nvlWb.Sheets['HoSoChungNhan']).length);
console.log('6. NVL TaiLieu:', xlsx.utils.sheet_to_json(nvlWb.Sheets['TaiLieu']).length);
console.log('7. NVL KhaiBaoPO:', xlsx.utils.sheet_to_json(nvlWb.Sheets['KhaiBaoPO']).length);
console.log('8. NVL TapTin:', xlsx.utils.sheet_to_json(nvlWb.Sheets['TapTin']).length);

console.log('9. May BaoCao:', xlsx.utils.sheet_to_json(mayWb.Sheets['BaoCao']).length);
console.log('10. May BaoCao_Loi:', xlsx.utils.sheet_to_json(mayWb.Sheets['BaoCao_Loi']).length);
console.log('11. May DangKySanLuong:', xlsx.utils.sheet_to_json(mayWb.Sheets['DangKySanLuong']).length);
console.log('12. May DanhMucLoi:', xlsx.utils.sheet_to_json(mayWb.Sheets['DanhMucLoi']).length);
console.log('13. May DeXuatLoi:', xlsx.utils.sheet_to_json(mayWb.Sheets['DeXuatLoi']).length);
console.log('14. May CaiDat:', xlsx.utils.sheet_to_json(mayWb.Sheets['CaiDat']).length);
