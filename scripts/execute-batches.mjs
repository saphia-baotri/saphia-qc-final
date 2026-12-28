/**
 * SAPHIA QC — EXECUTE BATCH SQL FILES TO D1
 * Nạp từng file SQL vào Cloudflare D1 (hỗ trợ cả --local và --remote)
 * Kèm theo tổng kết và đối soát số lượng bản ghi sau khi nạp.
 */
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const isRemote = process.argv.includes('--remote');
const dataDir = 'D:/SAPHIA/qc-cloudflare/migrations_data';

if (!fs.existsSync(dataDir)) {
  console.error(`Không tìm thấy thư mục: ${dataDir}`);
  process.exit(1);
}

const files = fs.readdirSync(dataDir).filter(f => f.startsWith('batch-') && f.endsWith('.sql')).sort();
console.log(`\n======================================================`);
console.log(`   NẠP DỮ LIỆU THẬT VÀO CLOUDFLARE D1 (${isRemote ? '🌐 PRODUCTION REMOTE' : '💻 LOCAL DEV'})`);
console.log(`   Tổng số file batch: ${files.length}`);
console.log(`======================================================\n`);

const startTime = Date.now();
let successCount = 0;

if (!isRemote && files.length > 4) {
  // Ở chế độ Local SQLite, gộp nhóm 17 file batch/lần để nạp cực nhanh (~5 giây)
  const GROUP = 17;
  const totalGroups = Math.ceil(files.length / GROUP);
  for (let g = 0; g < totalGroups; g++) {
    const slice = files.slice(g * GROUP, (g + 1) * GROUP);
    const combinedSql = slice.map(f => fs.readFileSync(path.join(dataDir, f), 'utf8')).join('\n');
    const tmpFile = path.join(dataDir, `_tmp_local_group_${g + 1}.sql`);
    fs.writeFileSync(tmpFile, combinedSql, 'utf8');
    const t0 = Date.now();
    process.stdout.write(`[Nhóm ${g + 1}/${totalGroups}] Nạp ${slice[0]} -> ${slice[slice.length - 1]} (${slice.length} batch)... `);
    try {
      const cmd = `npx wrangler d1 execute saphia-qc-db --local --file="${tmpFile}"`;
      execSync(cmd, { stdio: 'pipe', cwd: 'D:/SAPHIA/qc-cloudflare' });
      fs.unlinkSync(tmpFile);
      const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
      console.log(`✅ OK (${elapsed}s)`);
      successCount += slice.length;
    } catch (err) {
      try { fs.unlinkSync(tmpFile); } catch {}
      console.log(`❌ LỖI:`);
      console.error(err.stderr ? err.stderr.toString() : err.message);
      process.exit(1);
    }
  }
} else {
  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const filePath = path.join(dataDir, file);
    const t0 = Date.now();
    process.stdout.write(`[${String(i + 1).padStart(2, '0')}/${files.length}] Nạp ${file}... `);

    try {
      const cmd = `npx wrangler d1 execute saphia-qc-db ${isRemote ? '--remote' : '--local'} --file="${filePath}"`;
      execSync(cmd, { stdio: 'pipe', cwd: 'D:/SAPHIA/qc-cloudflare' });
      const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
      console.log(`✅ OK (${elapsed}s)`);
      successCount++;
    } catch (err) {
      console.log(`❌ LỖI:`);
      console.error(err.stderr ? err.stderr.toString() : err.message);
      process.exit(1);
    }
  }
}

const totalTime = ((Date.now() - startTime) / 1000).toFixed(1);
console.log(`\n🎉 ĐÃ NẠP THÀNH CÔNG ${successCount}/${files.length} FILE TRONG ${totalTime}s!`);

// =========================================================================
// KIỂM TRA ĐỐI SOÁT SỐ LIỆU SAU KHI NẠP
// =========================================================================
console.log('\n--- ĐANG ĐỐI SOÁT SỐ LƯỢNG BẢN GHI TRONG D1 ---');
try {
  const verifyFile = path.join(path.dirname(dataDir), 'scripts', 'verify-counts.sql');
  const cmd = `npx wrangler d1 execute saphia-qc-db ${isRemote ? '--remote' : '--local'} --file="${verifyFile}"`;
  const out = execSync(cmd, { cwd: 'D:/SAPHIA/qc-cloudflare' }).toString();
  console.log(out);
} catch (err) {
  console.error('Lỗi khi truy vấn đối soát:', err.message);
}
