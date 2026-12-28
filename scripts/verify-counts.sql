SELECT 'BaoCao (NVL & Công đoạn)' as tbl, count(*) as count FROM BaoCao
UNION ALL SELECT 'SoLotBTP', count(*) FROM SoLotBTP
UNION ALL SELECT 'TaiKhoan', count(*) FROM TaiKhoan
UNION ALL SELECT 'CaiDat', count(*) FROM CaiDat;

SELECT 'HoSo' as tbl, count(*) as count FROM HoSo
UNION ALL SELECT 'TaiLieu', count(*) FROM TaiLieu
UNION ALL SELECT 'TapTin', count(*) FROM TapTin
UNION ALL SELECT 'MayBaoCao', count(*) FROM MayBaoCao;

SELECT 'MayLoi' as tbl, count(*) as count FROM MayLoi
UNION ALL SELECT 'MayKeHoach', count(*) FROM MayKeHoach
UNION ALL SELECT 'MayDanhMucLoi', count(*) FROM MayDanhMucLoi
UNION ALL SELECT 'MayDeXuatLoi', count(*) FROM MayDeXuatLoi;
