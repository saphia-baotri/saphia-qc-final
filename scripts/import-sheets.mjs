/**
 * SAPHIA QC — IMPORT GOOGLE SHEETS DATA INTO CLOUDFLARE D1 (V2 UNIFIED SCHEMA)
 * Bóc tách dữ liệu từ file Excel xuất từ 2 Google Sheets:
 * 1. "QC NVL & CÔNG ĐOẠN — DỮ LIỆU THẬT"
 * 2. "QC MAY — DỮ LIỆU THẬT"
 */
import fs from 'fs';
import path from 'path';
import xlsx from 'xlsx';

function escapeSql(val) {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') return isNaN(val) ? 'NULL' : String(val);
  if (typeof val === 'boolean') return val ? '1' : '0';
  const str = String(val).replace(/'/g, "''");
  return `'${str}'`;
}

export function importFromFiles(
  nvlFilePath = 'D:/SAPHIA/QC/QC NVL & CÔNG ĐOẠN — DỮ LIỆU THẬT.xlsx',
  mayFilePath = 'D:/SAPHIA/QC/QC MAY — DỮ LIỆU THẬT.xlsx',
  outputDir = 'D:/SAPHIA/qc-cloudflare/migrations_data'
) {
  console.log('=== BẮT ĐẦU CHUYỂN ĐỔI DỮ LIỆU THẬT TỪ EXCEL SANG SQL D1 (V2) ===');
  if (fs.existsSync(outputDir)) {
    fs.rmSync(outputDir, { recursive: true, force: true });
  }
  fs.mkdirSync(outputDir, { recursive: true });

  const sqlStatements = [];

  // =========================================================================
  // 1. XỬ LÝ WORKBOOK NVL & CÔNG ĐOẠN
  // =========================================================================
  if (nvlFilePath && fs.existsSync(nvlFilePath)) {
    console.log(`Đang đọc file NVL: ${nvlFilePath}`);
    const wb = xlsx.readFile(nvlFilePath);

    // 1.1 Sheet BaoCao (3,980 phiếu)
    if (wb.Sheets['BaoCao']) {
      const rows = xlsx.utils.sheet_to_json(wb.Sheets['BaoCao'], { defval: '' });
      console.log(`- NVL BaoCao: ${rows.length} phiếu`);
      for (const r of rows) {
        if (!r.id) continue;
        sqlStatements.push(`INSERT OR REPLACE INTO BaoCao (
          id, createdAt, createdBy, module, tieuChuanId, tieuChuanTen, bieuMauId, bieuMauMa,
          nccId, nccTen, nvlId, nvlMa, nvlTen, congDoanId, congDoanTen, may, ca, nguoiThucHien,
          maHangId, maHangMa, maHangTen, ngayKiem, qc, poSo, soLot, slLo, mauKiem,
          soLoi, soMauLoi, choPhep, danhGia, ketQuaTuDong, lyDoDanhGia, lyDoDoiKetQua,
          ghiChu, photoCount, deletedAt, deletedBy,
          thongTinThem_json, tieuChuan_json, rows_json, chiTietLoi_json, binhQuan_json,
          nhomId, tenHang, trangThai, ketQuaLoThuCong, lyDoKhacTuDong, tenMau,
          _capNhat
        ) VALUES (
          ${escapeSql(r.id)}, ${escapeSql(Number(r.createdAt) || Date.now())}, ${escapeSql(r.createdBy || '')},
          ${escapeSql(r.module || '')}, ${escapeSql(r.tieuChuanId || '')}, ${escapeSql(r.tieuChuanTen || '')},
          ${escapeSql(r.bieuMauId || '')}, ${escapeSql(r.bieuMauMa || '')}, ${escapeSql(r.nccId || '')},
          ${escapeSql(r.nccTen || '')}, ${escapeSql(r.nvlId || '')}, ${escapeSql(r.nvlMa || '')},
          ${escapeSql(r.nvlTen || '')}, ${escapeSql(r.congDoanId || '')}, ${escapeSql(r.congDoanTen || '')},
          ${escapeSql(r.may || '')}, ${escapeSql(r.ca || '')}, ${escapeSql(r.nguoiThucHien || '')},
          ${escapeSql(r.maHangId || '')}, ${escapeSql(r.maHangMa || '')}, ${escapeSql(r.maHangTen || '')},
          ${escapeSql(r.ngayKiem || '')}, ${escapeSql(r.qc || '')}, ${escapeSql(r.poSo || '')},
          ${escapeSql(r.soLot || '')}, ${escapeSql(Number(r.slLo) || 0)}, ${escapeSql(Number(r.mauKiem) || 0)},
          ${escapeSql(Number(r.soLoi) || 0)}, ${escapeSql(Number(r.soMauLoi) || 0)}, ${escapeSql(Number(r.choPhep) || 0)},
          ${escapeSql(r.danhGia || '')}, ${escapeSql(r.ketQuaTuDong || '')}, ${escapeSql(r.lyDoDanhGia || '')},
          ${escapeSql(r.lyDoDoiKetQua || '')}, ${escapeSql(r.ghiChu || '')}, ${escapeSql(Number(r.photoCount) || 0)},
          ${escapeSql(Number(r.deletedAt) || 0)}, ${escapeSql(r.deletedBy || '')},
          ${escapeSql(r.thongTinThem_json || '{}')}, ${escapeSql(r.tieuChuan_json || '{}')},
          ${escapeSql(r.rows_json || '[]')}, ${escapeSql(r.chiTietLoi_json || '[]')},
          ${escapeSql(r.binhQuan_json || '[]')}, ${escapeSql(r.nhomId || '')},
          ${escapeSql(r.tenHang || '')}, ${escapeSql(r.trangThai || 'chot')},
          ${escapeSql(r.ketQuaLoThuCong || '')}, ${escapeSql(r.lyDoKhacTuDong || '')},
          ${escapeSql(r.tenMau || '')}, ${Date.now()}
        );`);
      }
    }

    // 1.2 Sheet SoLotBTP (1,743 dòng — đã bỏ các cột *Cho)
    if (wb.Sheets['SoLotBTP']) {
      const rows = xlsx.utils.sheet_to_json(wb.Sheets['SoLotBTP'], { defval: '' });
      console.log(`- NVL SoLotBTP: ${rows.length} dòng`);
      for (const r of rows) {
        if (!r.phieuId || !r.khoa) continue;
        sqlStatements.push(`INSERT OR REPLACE INTO SoLotBTP (
          phieuId, khoa, maNhom, nhomId, ngayLamViec, ca, soThuTu,
          soLotTuDong, soLotLuu, nguon, capLuc
        ) VALUES (
          ${escapeSql(r.phieuId)}, ${escapeSql(r.khoa)}, ${escapeSql(r.maNhom || '')},
          ${escapeSql(r.nhomId || '')}, ${escapeSql(r.ngayLamViec || '')}, ${escapeSql(r.ca || '')},
          ${escapeSql(Number(r.soThuTu) || 0)}, ${escapeSql(r.soLotTuDong || '')}, ${escapeSql(r.soLotLuu || '')},
          ${escapeSql(r.nguon || '')}, ${escapeSql(Number(r.capLuc) || 0)}
        );`);
      }
    }

    // 1.3 Sheet TaiKhoan (17 tài khoản)
    if (wb.Sheets['TaiKhoan']) {
      const rows = xlsx.utils.sheet_to_json(wb.Sheets['TaiKhoan'], { defval: '' });
      console.log(`- NVL TaiKhoan: ${rows.length} tài khoản`);
      for (const r of rows) {
        if (!r.ten) continue;
        sqlStatements.push(`INSERT OR REPLACE INTO TaiKhoan (ten, cap, pinBam, capNhat, boPhan) VALUES (
          ${escapeSql(r.ten)}, ${escapeSql(r.cap ?? 2)}, ${escapeSql(r.pinBam || '')},
          ${escapeSql(String(r.capNhat || ''))}, ${escapeSql(r.boPhan || 'QC')}
        );`);
      }
    }

    // 1.4 Sheet CaiDat (ghép chunk cấu hình NVL)
    if (wb.Sheets['CaiDat']) {
      const rows = xlsx.utils.sheet_to_json(wb.Sheets['CaiDat'], { defval: '' });
      if (rows.length > 0) {
        rows.sort((a, b) => Number(a.stt || 0) - Number(b.stt || 0));
        const fullSettings = rows.map(r => r.khuc || '').join('');
        if (fullSettings) {
          console.log(`- NVL CaiDat: đã ghép ${rows.length} khúc settings (${fullSettings.length} bytes)`);
          sqlStatements.push(`INSERT OR REPLACE INTO CaiDat (khoa, giaTri) VALUES ('qcapp-settings', ${escapeSql(fullSettings)});`);
        }
      }
    }

    // 1.5 Sheet HoSoChungNhan (61 hồ sơ)
    if (wb.Sheets['HoSoChungNhan']) {
      const rows = xlsx.utils.sheet_to_json(wb.Sheets['HoSoChungNhan'], { defval: '' });
      console.log(`- NVL HoSoChungNhan: ${rows.length} hồ sơ`);
      for (const r of rows) {
        if (!r.id) continue;
        sqlStatements.push(`INSERT OR REPLACE INTO HoSo (
          id, maNhom, loai, ten, soHoSo, toChucCap, ngayCapDau, ngayHetHan,
          chuKy, nguoiPhuTrach, trangThaiTay, ghiChu, nguoiTao, capNhat, xoaLuc, xoaBoi
        ) VALUES (
          ${escapeSql(r.id)}, ${escapeSql(r.maNhom || '')}, ${escapeSql(r.loai || '')},
          ${escapeSql(r.ten || '')}, ${escapeSql(r.soHoSo || '')}, ${escapeSql(r.toChucCap || '')},
          ${escapeSql(r.ngayCapDau || '')}, ${escapeSql(r.ngayHetHan || '')}, ${escapeSql(r.chuKy || '')},
          ${escapeSql(r.nguoiPhuTrach || '')}, ${escapeSql(r.trangThaiTay || '')}, ${escapeSql(r.ghiChu || '')},
          ${escapeSql(r.nguoiTao || '')}, ${escapeSql(String(r.capNhat || ''))}, ${escapeSql(String(r.xoaLuc || ''))},
          ${escapeSql(r.xoaBoi || '')}
        );`);
      }
    }

    // 1.6 Sheet TaiLieu (10 tài liệu đính kèm)
    if (wb.Sheets['TaiLieu']) {
      const rows = xlsx.utils.sheet_to_json(wb.Sheets['TaiLieu'], { defval: '' });
      console.log(`- NVL TaiLieu: ${rows.length} tài liệu`);
      for (const r of rows) {
        if (!r.id) continue;
        sqlStatements.push(`INSERT OR REPLACE INTO TaiLieu (
          id, soTL, ten, loai, fileId, coChu, nguoiDang, ngayDang, ghiChu, xoaLuc, xoaBoi, hoSoId
        ) VALUES (
          ${escapeSql(r.id)}, ${escapeSql(r.soTL || '')}, ${escapeSql(r.ten || '')},
          ${escapeSql(r.loai || '')}, ${escapeSql(r.fileId || '')}, ${escapeSql(String(r.coChu || ''))},
          ${escapeSql(r.nguoiDang || '')}, ${escapeSql(String(r.ngayDang || ''))}, ${escapeSql(r.ghiChu || '')},
          ${escapeSql(String(r.xoaLuc || ''))}, ${escapeSql(r.xoaBoi || '')}, ${escapeSql(r.hoSoId || '')}
        );`);
      }
    }

    // 1.7 Sheet TapTin (bỏ qua chữ ký điện tử qcapp-chuky-*)
    if (wb.Sheets['TapTin']) {
      const rows = xlsx.utils.sheet_to_json(wb.Sheets['TapTin'], { defval: '' });
      let count = 0;
      for (const r of rows) {
        if (!r.khoa || String(r.khoa).startsWith('qcapp-chuky-')) continue;
        count++;
        sqlStatements.push(`INSERT OR REPLACE INTO TapTin (khoa, r2Key, tenTep, kieu, kichThuoc, ngayTao) VALUES (
          ${escapeSql(r.khoa)}, ${escapeSql(r.fileId || '')}, '', '', 0, ${escapeSql(String(r.capNhat || ''))}
        );`);
      }
      console.log(`- NVL TapTin: ${count} tệp (đã lọc bỏ chữ ký điện tử)`);
    }
  }

  // =========================================================================
  // 2. XỬ LÝ WORKBOOK MAY GIA CÔNG
  // =========================================================================
  if (mayFilePath && fs.existsSync(mayFilePath)) {
    console.log(`Đang đọc file May: ${mayFilePath}`);
    const wb = xlsx.readFile(mayFilePath);

    // 2.1 Sheet May CaiDat -> Gộp chung vào bảng CaiDat với khóa 'qc-may-settings'
    if (wb.Sheets['CaiDat']) {
      const rows = xlsx.utils.sheet_to_json(wb.Sheets['CaiDat'], { defval: '' });
      console.log(`- May CaiDat: ${rows.length} bản ghi (gộp vào bảng CaiDat chung)`);
      for (const r of rows) {
        const k = r['Khoá'] || r.Khoa || r.khoa;
        const v = r['Giá trị (JSON)'] || r.GiaTri || r.giaTri;
        if (k && v) {
          const targetKey = k === 'qc-settings' ? 'qc-may-settings' : k;
          sqlStatements.push(`INSERT OR REPLACE INTO CaiDat (khoa, giaTri) VALUES (${escapeSql(targetKey)}, ${escapeSql(v)});`);
        }
      }
    }

    // 2.2 Sheet May DangKySanLuong -> MayKeHoach (34 dòng)
    if (wb.Sheets['DangKySanLuong']) {
      const rows = xlsx.utils.sheet_to_json(wb.Sheets['DangKySanLuong'], { defval: '' });
      console.log(`- May DangKySanLuong: ${rows.length} dòng kế hoạch`);
      for (const r of rows) {
        const id = r['Mã'] || r.Ma || r.id;
        if (!id) continue;
        sqlStatements.push(`INSERT OR REPLACE INTO MayKeHoach (id, tenGiaCong, ky, poSo, slDangKy, ghiChu) VALUES (
          ${escapeSql(id)}, ${escapeSql(r['Tên gia công'] || '')}, ${escapeSql(r['Kỳ báo cáo'] || '')},
          ${escapeSql(r['PO số'] || '')}, ${escapeSql(Number(r['SL đăng ký']) || 0)}, ${escapeSql(r['Ghi chú'] || '')}
        );`);
      }
    }

    // 2.3 Sheet May DanhMucLoi -> MayDanhMucLoi (121 lỗi)
    if (wb.Sheets['DanhMucLoi']) {
      const rows = xlsx.utils.sheet_to_json(wb.Sheets['DanhMucLoi'], { defval: '' });
      console.log(`- May DanhMucLoi: ${rows.length} lỗi danh mục`);
      for (const r of rows) {
        const ma = r['Mã'] || r.Ma || r.ma;
        if (!ma) continue;
        sqlStatements.push(`INSERT OR REPLACE INTO MayDanhMucLoi (ma, tenLoi, viTri, mucThuongGap, trangThai) VALUES (
          ${escapeSql(ma)}, ${escapeSql(r['Tên lỗi'] || '')}, ${escapeSql(r['Vị trí'] || '')},
          ${escapeSql(r['Mức thường gặp (gợi ý)'] || '')},
          ${escapeSql(r['Trạng thái (để trống = đang dùng, NGƯNG = thôi dùng)'] || '')}
        );`);
      }
    }

    // 2.4 Sheet May DeXuatLoi -> MayDeXuatLoi (194 đề xuất)
    if (wb.Sheets['DeXuatLoi']) {
      const rows = xlsx.utils.sheet_to_json(wb.Sheets['DeXuatLoi'], { defval: '' });
      console.log(`- May DeXuatLoi: ${rows.length} dòng đề xuất`);
      sqlStatements.push('DELETE FROM MayDeXuatLoi;');
      for (const r of rows) {
        sqlStatements.push(`INSERT INTO MayDeXuatLoi (
          thoiGian, nguon, phieuId, ngayKiem, qc, xuong, maKhac, moTa, muc, soLuong, soLan, trangThai
        ) VALUES (
          ${escapeSql(r['Thời gian'] || '')}, ${escapeSql(r['Nguồn'] || '')}, ${escapeSql(r['Mã phiếu'] || '')},
          ${escapeSql(r['Ngày kiểm'] || '')}, ${escapeSql(r['QC'] || '')}, ${escapeSql(r['Xưởng'] || '')},
          ${escapeSql(r['Mã KHÁC'] || '')}, ${escapeSql(r['Mô tả QC ghi'] || '')}, ${escapeSql(r['Mức QC chọn'] || '')},
          ${escapeSql(Number(r['Số lượng']) || 0)}, ${escapeSql(Number(r['Số lần (dữ liệu cũ)']) || 0)},
          ${escapeSql(r['Trưởng phòng: mã cấp mới / gộp vào mã'] || '')}
        );`);
      }
    }

    // 2.5 Sheet May BaoCao (3,404 phiếu)
    if (wb.Sheets['BaoCao']) {
      const rows = xlsx.utils.sheet_to_json(wb.Sheets['BaoCao'], { defval: '' });
      console.log(`- May BaoCao: ${rows.length} phiếu`);
      for (const r of rows) {
        const id = r['Mã phiếu'] || r.id;
        if (!id) continue;
        const isRecheckVal = r['Kiểm lại'];
        const isRecheck = (isRecheckVal === 1 || String(isRecheckVal).toUpperCase() === 'X' || String(isRecheckVal) === 'true') ? 1 : 0;

        sqlStatements.push(`INSERT OR REPLACE INTO MayBaoCao (
          id, ngayKiemTra, ky, qcKiem, tenGiaCong, poSo, tenHang, slGiaoHang, slMauKiem, aqlLevel,
          acceptNT, acceptNang, acceptNhe, loiNghiemTrongText, tongNT, loiNangText, tongN,
          loiNheText, tongNhe, tongLoi, tyLeLoi, canhBaoMau, ketQua, xepLoai, isRecheck,
          recheckOfId, ghiChu, photoCount, creatorUserId, createdAt, aqlOverride, trangThai,
          lyDoDoiKetQua, _capNhat
        ) VALUES (
          ${escapeSql(id)}, ${escapeSql(r['Ngày kiểm tra'] || '')}, ${escapeSql(r['Kỳ báo cáo'] || '')},
          ${escapeSql(r['QC kiểm'] || '')}, ${escapeSql(r['Tên gia công'] || '')}, ${escapeSql(r['PO số'] || '')},
          ${escapeSql(r['Tên túi'] || '')}, ${escapeSql(Number(r['SL giao hàng']) || 0)},
          ${escapeSql(Number(r['SL mẫu kiểm']) || 0)}, ${escapeSql(r['Mức AQL'] || '1.5 / 2.5 / 4')},
          ${escapeSql(Number(r['Chấp nhận NT']) || 0)}, ${escapeSql(Number(r['Chấp nhận Nặng']) || 0)},
          ${escapeSql(Number(r['Chấp nhận Nhẹ']) || 0)}, ${escapeSql(r['Lỗi nghiêm trọng'] || '')},
          ${escapeSql(Number(r['Tổng NT']) || 0)}, ${escapeSql(r['Lỗi nặng'] || '')},
          ${escapeSql(Number(r['Tổng nặng']) || 0)}, ${escapeSql(r['Lỗi nhẹ'] || '')},
          ${escapeSql(Number(r['Tổng nhẹ']) || 0)}, ${escapeSql(Number(r['Tổng lỗi']) || 0)},
          ${escapeSql(Number(r['Tỉ lệ lỗi (%)']) || 0)}, ${escapeSql(r['Cảnh báo'] || '')},
          ${escapeSql(r['Kết quả'] || '')}, ${escapeSql(r['Xếp loại'] || '')}, ${isRecheck},
          ${escapeSql(r['Kiểm lại của phiếu'] || '')}, ${escapeSql(r['Ghi chú'] || '')},
          0, ${escapeSql(r['Người tạo'] || '')},
          ${escapeSql(Number(r['Thời điểm tạo']) || Date.now())}, ${escapeSql(r['AQL siết riêng'] || '')},
          '1', ${escapeSql(r['Lý do đổi kết quả'] || '')}, ${Date.now()}
        );`);
      }
    }

    // 2.6 Sheet May BaoCao_Loi (15,824 dòng lỗi)
    if (wb.Sheets['BaoCao_Loi']) {
      const rows = xlsx.utils.sheet_to_json(wb.Sheets['BaoCao_Loi'], { defval: '' });
      console.log(`- May BaoCao_Loi: ${rows.length} dòng lỗi`);

      sqlStatements.push('DELETE FROM MayLoi;');

      const GROUP_SIZE = 50;
      for (let i = 0; i < rows.length; i += GROUP_SIZE) {
        const chunk = rows.slice(i, i + GROUP_SIZE);
        const valueTuples = chunk.map(r => {
          const id = r['Mã phiếu'] || r.id;
          const mucDo = r['Mức độ'] || r.mucDo || '';
          const tenLoi = r['Tên lỗi'] || r.tenLoi || '';
          const soLuong = Number(r['Số lỗi'] || r.soLuong) || 0;
          return `(${escapeSql(id)}, ${escapeSql(mucDo)}, ${escapeSql(tenLoi)}, ${escapeSql(soLuong)})`;
        });
        sqlStatements.push(`INSERT INTO MayLoi (id, mucDo, tenLoi, soLuong) VALUES \n  ${valueTuples.join(',\n  ')};`);
      }
    }
  }

  console.log(`\n=> TỔNG CỘNG ĐÃ TẠO: ${sqlStatements.length} câu lệnh SQL.`);

  // =========================================================================
  // 3. CHIA THÀNH CÁC FILE BATCH AN TOÀN ĐỂ THỰC THI QUA WRANGLER D1
  // =========================================================================
  const CHUNK_SIZE = 150;
  let fileIndex = 1;
  const chunkFiles = [];
  for (let i = 0; i < sqlStatements.length; i += CHUNK_SIZE) {
    const chunk = sqlStatements.slice(i, i + CHUNK_SIZE);
    const chunkPath = path.join(outputDir, `batch-${String(fileIndex).padStart(3, '0')}.sql`);
    fs.writeFileSync(chunkPath, chunk.join('\n'), 'utf8');
    chunkFiles.push(chunkPath);
    fileIndex++;
  }

  console.log(`=> Đã tạo ${chunkFiles.length} file SQL batch trong thư mục: ${outputDir}`);
  return chunkFiles;
}

if (process.argv[1] && process.argv[1].endsWith('import-sheets.mjs')) {
  importFromFiles();
}
