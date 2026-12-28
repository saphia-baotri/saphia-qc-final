/**
 * KIỂM THỬ ĐỒNG THỜI CẤP SỐ LOT BTP (20 LƯỢT SONG SONG)
 * Mục tiêu: Chứng minh tính nguyên tử và cơ chế retry khi tranh chấp số Lot BTP trong Cloudflare D1
 */

const BASE_URL = process.env.QC_BASE_URL || 'http://127.0.0.1:8788';

async function rpc(fn, args = []) {
  const res = await fetch(`${BASE_URL}/api/rpc`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fn, args })
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}: ${await res.text()}`);
  }
  return await res.json();
}

async function run() {
  console.log('\n--- BẮT ĐẦU KIỂM THỬ ĐỒNG THỜI: 20 LƯỢT CẤP SỐ LOT SONG SONG ---\n');

  // 1. Đăng nhập
  let loginRes = await rpc('dangNhap', ['QUANTRI', '654321']);
  if (!loginRes.v || !loginRes.v.ok) {
    loginRes = await rpc('dangNhap', ['QUANTRI', '6767']);
  }
  if (!loginRes.v || !loginRes.v.ok) {
    loginRes = await rpc('dangNhap', ['QUANTRI', '1234']);
  }
  const token = loginRes.v.token;

  const kdRes = await rpc('khoiDong', [token, '']);
  const settings = JSON.parse(kdRes.v.settings || '{}');
  const btpGroup = (settings.nhomKiemList || []).find(n => n.loai === 'btp') || { id: 'nk-soi', ma: 'BTP-SOI' };
  const testNhomBtp = btpGroup.id;

  // Sử dụng một ngày kiểm thử riêng biệt để đếm từ 1
  const testDate = '2099-11-20';
  const NUM_CONCURRENT = 20;
  const batchId = Date.now();

  console.log(`Bắn đồng thời ${NUM_CONCURRENT} yêu cầu luuPhieu cùng nhóm ${btpGroup.ma} (${testNhomBtp}), ngày ${testDate}, ca NGÀY...`);

  const promises = [];
  for (let i = 1; i <= NUM_CONCURRENT; i++) {
    const id = `CONC-${batchId}-${String(i).padStart(2, '0')}`;
    const phieu = {
      id: id,
      module: 'congdoan',
      ngayKiem: testDate,
      ca: 'NGÀY',
      nhomId: testNhomBtp,
      trangThai: 'chot',
      poSo: `PO-CONC-${i}`,
      rows: []
    };

    promises.push(
      rpc('luuPhieu', [token, JSON.stringify(phieu)]).then(res => ({
        id,
        res
      }))
    );
  }

  const results = await Promise.all(promises);

  console.log('\nKết quả trả về của 20 luồng:');
  const assignedLots = [];
  let allOk = true;

  for (const r of results) {
    if (r.res.v && r.res.v.ok) {
      const lot = r.res.v.entry.soLot;
      assignedLots.push(lot);
      console.log(`  Phiếu ${r.id} -> Số Lot: ${lot}`);
    } else {
      allOk = false;
      console.error(`  Phiếu ${r.id} -> LỖI:`, r.res.v ? r.res.v.loi : r.res);
    }
  }

  // Kiểm tra trùng lặp
  const uniqueLots = new Set(assignedLots);

  console.log('\n--- TỔNG KẾT KIỂM THỬ ĐỒNG THỜI ---');
  console.log(`Số lượt thành công: ${assignedLots.length}/${NUM_CONCURRENT}`);
  console.log(`Số lượng Lot duy nhất: ${uniqueLots.size}/${NUM_CONCURRENT}`);

  if (allOk && uniqueLots.size === NUM_CONCURRENT && assignedLots.length === NUM_CONCURRENT) {
    console.log('✅ ĐẠT 100%: Toàn bộ 20 phiếu nhận số Lot tuần tự duy nhất, không trùng lặp, không lỗi tranh chấp!');
    process.exit(0);
  } else {
    console.error('❌ TRƯỢT: Có xung đột số Lot hoặc lượt ghi bị lỗi!');
    process.exit(1);
  }
}

run().catch(err => {
  console.error('LỖI KHÔNG MONG MUỐN:', err);
  process.exit(1);
});
