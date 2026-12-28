#!/usr/bin/env node
/**
 * CHẠY TOÀN BỘ BỘ KIỂM THỬ TRÊN D1 LOCAL SẠCH, RIÊNG CHO TEST
 *
 *   npm test                         → chạy hết
 *   node test/chay-tat-ca.mjs phase2 thu-may-chu   → chỉ chạy các bộ có tên chứa chuỗi đó
 *   QC_GIU_DB=1 npm test             → giữ lại .wrangler-test/ sau khi chạy để soi
 *
 * Các bước:
 *  1. Xoá và dựng lại D1 local trong thư mục riêng .wrangler-test/ (KHÔNG đụng .wrangler/ mặc định):
 *     schema.sql → seed-test.sql → test/fixture-*.sql (dữ liệu riêng của các bộ kiểm).
 *  2. Bật `wrangler pages dev public --persist-to .wrangler-test` ở cổng 8788 (cổng bận thì lấy cổng trống kế tiếp,
 *     truyền cho các bộ kiểm qua biến môi trường QC_BASE_URL).
 *  3. Chờ máy chủ trả lời, chạy lần lượt từng bộ, tắt máy chủ (cả cây tiến trình workerd).
 *  4. In bảng tổng kết; mã thoát ≠ 0 nếu có bộ trượt hoặc máy chủ không lên.
 * Không bao giờ dùng --remote.
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PERSIST = path.join(ROOT, '.wrangler-test');
const WRANGLER = path.join(ROOT, 'node_modules', 'wrangler', 'bin', 'wrangler.js');
const DB_NAME = 'saphia-qc-db';

/* Thứ tự quan trọng: test-all đổi PIN mặc định của QUANTRI sang 654321, các bộ sau dựa vào đó. */
const BO_KIEM = [
  'test/test-all.js',
  'test/test-phase2.js',
  'test/test-concurrent-lot.js',
  'test/test-phase3.js',
  'test/test-phase4.js',
  'test/thu-may-chu-d1.mjs',
  'test/thu-so-lot-btp.mjs',
  'test/thu-ma-tran-quyen.mjs'
];

const ENV = { ...process.env, WRANGLER_SEND_METRICS: 'false', NO_COLOR: '1', FORCE_COLOR: '0' };

function wranglerSync(args, nhan) {
  const r = spawnSync(process.execPath, [WRANGLER, ...args], { cwd: ROOT, env: ENV, encoding: 'utf8' });
  if (r.status !== 0) {
    console.error(`✖ ${nhan} thất bại (mã ${r.status}).\n${r.stdout || ''}\n${r.stderr || ''}`);
    throw new Error(nhan + ' thất bại');
  }
  console.log(`  ✓ ${nhan}`);
}

function congTrong(port) {
  return new Promise(resolve => {
    const s = net.createServer();
    s.once('error', () => resolve(false));
    s.once('listening', () => s.close(() => resolve(true)));
    s.listen(port, '127.0.0.1');
  });
}

async function timCong(batDau) {
  for (let p = batDau; p < batDau + 50; p++) if (await congTrong(p)) return p;
  throw new Error('Không tìm được cổng trống từ ' + batDau);
}

const ngu = ms => new Promise(r => setTimeout(r, ms));

async function choSanSang(base, server, giayToiDa = 120) {
  const het = Date.now() + giayToiDa * 1000;
  while (Date.now() < het) {
    if (server.exitCode !== null) throw new Error('wrangler pages dev đã thoát sớm (mã ' + server.exitCode + ')');
    try {
      const r = await fetch(base + '/api/rpc', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fn: 'khoiDong', args: [''] })
      });
      if (r.status === 200) {
        const j = await r.json().catch(() => null);
        if (j && (j.v !== undefined || j.__nem)) return;
      }
    } catch (e) { /* chưa lên */ }
    await ngu(500);
  }
  throw new Error('Máy chủ không sẵn sàng sau ' + giayToiDa + ' giây');
}

function tatCayTienTrinh(child) {
  if (!child || child.exitCode !== null) return;
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    try { process.kill(-child.pid, 'SIGTERM'); } catch (e) { try { child.kill('SIGTERM'); } catch (e2) {} }
  }
}

function chayBo(file, env) {
  return new Promise(resolve => {
    const batDau = Date.now();
    const c = spawn(process.execPath, [path.join(ROOT, file)], { cwd: ROOT, env, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    const ghi = (chunk, dich) => { const s = chunk.toString(); out += s; dich.write(s); };
    c.stdout.on('data', d => ghi(d, process.stdout));
    c.stderr.on('data', d => ghi(d, process.stderr));
    const hetGio = setTimeout(() => { out += '\n[QUÁ GIỜ 600 s — buộc dừng]\n'; tatCayTienTrinh(c); }, 600000);
    c.on('close', code => {
      clearTimeout(hetGio);
      const dat = (out.match(/✅ ĐẠT|^\s*ĐẠT\s/gm) || []).length;
      const truot = (out.match(/❌ TRƯỢT|^\s*TRƯỢT\s/gm) || []).length;
      resolve({ file, code, dat, truot, giay: ((Date.now() - batDau) / 1000).toFixed(1) });
    });
  });
}

async function main() {
  const loc = process.argv.slice(2);
  const ds = loc.length ? BO_KIEM.filter(f => loc.some(l => f.includes(l))) : BO_KIEM;
  if (!ds.length) { console.error('Không có bộ kiểm nào khớp: ' + loc.join(', ')); process.exit(2); }
  if (!fs.existsSync(WRANGLER)) { console.error('Chưa cài wrangler (npm install).'); process.exit(2); }

  console.log('\n=== 1. DỰNG D1 LOCAL SẠCH: ' + path.relative(ROOT, PERSIST) + '/ ===');
  fs.rmSync(PERSIST, { recursive: true, force: true });
  const base = ['d1', 'execute', DB_NAME, '--local', '--persist-to', PERSIST, '--yes'];
  wranglerSync([...base, '--file=schema.sql'], 'áp schema.sql');
  wranglerSync([...base, '--file=seed-test.sql'], 'áp seed-test.sql');
  for (const f of fs.readdirSync(path.join(ROOT, 'test')).filter(f => /^fixture-.*\.sql$/.test(f)).sort()) {
    wranglerSync([...base, '--file=' + path.join('test', f)], 'áp test/' + f);
  }

  const port = await timCong(Number(process.env.QC_TEST_PORT) || 8788);
  const inspector = await timCong(port + 1000);
  const BASE_URL = 'http://127.0.0.1:' + port;
  console.log('\n=== 2. BẬT wrangler pages dev ở ' + BASE_URL + ' ===');
  const server = spawn(process.execPath, [WRANGLER, 'pages', 'dev', 'public', '--port', String(port), '--ip', '127.0.0.1',
    '--inspector-port', String(inspector), '--persist-to', PERSIST, '--show-interactive-dev-session=false', '--log-level', 'warn'],
  { cwd: ROOT, env: ENV, stdio: ['ignore', 'pipe', 'pipe'], detached: process.platform !== 'win32' });
  let logServer = '';
  server.stdout.on('data', d => { logServer += d; });
  server.stderr.on('data', d => { logServer += d; });
  const donDep = () => tatCayTienTrinh(server);
  process.on('exit', donDep);
  for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { donDep(); process.exit(130); });

  const ketQua = [];
  let loiChung = null;
  try {
    await choSanSang(BASE_URL, server);
    console.log('  ✓ máy chủ sẵn sàng');
    const envTest = { ...process.env, QC_BASE_URL: BASE_URL, QC_TEST_PERSIST: PERSIST };
    for (const f of ds) {
      console.log('\n\n##################### ' + f + ' #####################');
      ketQua.push(await chayBo(f, envTest));
    }
  } catch (e) {
    loiChung = e;
    console.error('\n✖ ' + e.message + '\n--- log wrangler ---\n' + logServer.slice(-4000));
  } finally {
    donDep();
    await ngu(800);
    if (!process.env.QC_GIU_DB) {
      try { fs.rmSync(PERSIST, { recursive: true, force: true }); } catch (e) { /* workerd có thể còn giữ file vài trăm ms */ }
    }
  }

  const logLoi = logServer.split('\n').filter(l => /error|exception|✘/i.test(l)).slice(-20);
  if (logLoi.length) console.log('\n--- dòng lỗi trong log wrangler (20 dòng cuối) ---\n' + logLoi.join('\n'));

  console.log('\n\n=================== TỔNG KẾT ===================');
  for (const k of ketQua) {
    console.log(`${k.code === 0 ? 'ĐẠT  ' : 'TRƯỢT'}  ${k.file.padEnd(30)} ${String(k.dat).padStart(4)} đạt ${String(k.truot).padStart(4)} trượt  (mã ${k.code}, ${k.giay}s)`);
  }
  const hong = loiChung || ketQua.some(k => k.code !== 0) || ketQua.length < ds.length;
  console.log('================================================');
  console.log(hong ? 'CÓ LỖI — xem chi tiết ở trên.' : 'TẤT CẢ ĐẠT.');
  process.exit(hong ? 1 : 0);
}

main().catch(e => { console.error(e); process.exit(1); });
