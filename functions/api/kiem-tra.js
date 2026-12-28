/**
 * GET /api/kiem-tra?ma=<KIEM_TRA_MA>[&kiemTra=khoidong]
 *
 * Thay nhánh `?kiemTra=…&ma=…` của doGet (HeThong_VaoApp.js). Trả về đúng các trường
 * của bản GAS — CHỈ SỐ ĐẾM + tên tài khoản, không nội dung phiếu, không cấp, không PIN.
 *
 * - Mã so với secret `KIEM_TRA_MA` (wrangler pages secret put KIEM_TRA_MA). Chưa đặt secret
 *   = nhánh TẮT HẲN, giống GAS khi chưa đặt Script Property. Sai mã → loiRa_('Không có nhánh này').
 * - Như GAS: luôn HTTP 200, thân JSON; lỗi bất ngờ → { ok:false, ma, loi, error }.
 * - Khác GAS (do hạ tầng): `tenBangTinh` là tên CSDL D1; `soKhucCaiDat` quy đổi theo khúc
 *   40.000 ký tự của Sheet; nhánh khoidong không có "người dùng nhớ chung" nên `user` = null.
 */
import * as nvl from '../../src/handlers/nvl.js';

const CAT_KHUC = 40000;

function loiRa(e) {
  const tin = String(e && e.message ? e.message : e);
  const m = tin.match(/^([A-Z_]+):/);
  return { ok: false, ma: m ? m[1] : '', loi: tin, error: tin };
}

function json(o) {
  return new Response(JSON.stringify(o), {
    status: 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' },
  });
}

/* So hai chuỗi không lộ thời gian theo vị trí ký tự sai đầu tiên. */
function bangNhau(a, b) {
  const x = new TextEncoder().encode(String(a)), y = new TextEncoder().encode(String(b));
  let khac = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) khac |= (x[i] || 0) ^ (y[i] || 0);
  return khac === 0;
}

function gioVN(d = new Date()) {
  const v = new Date(d.getTime() + 7 * 3600 * 1000), p = n => String(n).padStart(2, '0');
  return `${v.getUTCFullYear()}-${p(v.getUTCMonth() + 1)}-${p(v.getUTCDate())} ${p(v.getUTCHours())}:${p(v.getUTCMinutes())}:${p(v.getUTCSeconds())}`;
}

const dem = async (db, sql, ...thamSo) => Number((await db.prepare(sql).bind(...thamSo).first('n')) || 0);
const kv = async (db, khoa) => {
  const r = await db.prepare('SELECT giaTri FROM KhoKV WHERE khoa = ?').bind(khoa).first();
  return r ? r.giaTri : null;
};

/* Như demMaHangConNguong_ (HeThong_TaiKhoan.js). */
function demMaHangConNguong(chuoiCaiDat) {
  try {
    if (!chuoiCaiDat) return 0;
    const ds = (JSON.parse(chuoiCaiDat) || {}).maHangList || [];
    let n = 0;
    for (const mh of ds) {
      const theoStd = mh.nguong || {};
      let co = false;
      for (const s in theoStd) {
        for (const ct in theoStd[s]) {
          const v = theoStd[s][ct] || {};
          if ((v.min !== '' && v.min != null) || (v.max !== '' && v.max != null) || (v.choPhep !== '' && v.choPhep != null)) { co = true; break; }
        }
        if (co) break;
      }
      if (co) n++;
    }
    return n;
  } catch { return -1; }
}

/* Như demKhaiBaoPO_. */
async function demKhaiBaoPO(db) {
  try {
    const rows = (await db.prepare('SELECT loaiDong, nguong_json FROM KhaiBaoPO').all()).results || [];
    let soPO = 0, soNutCoNguong = 0;
    for (const r of rows) {
      if (r.loaiDong === 'po') soPO++;
      if (r.loaiDong === 'nut') {
        let ng = {};
        try { ng = r.nguong_json ? JSON.parse(r.nguong_json) : {}; } catch { ng = {}; }
        if (ng && typeof ng === 'object' && Object.keys(ng).length > 0) soNutCoNguong++;
      }
    }
    return { soPO, soNutCoNguong };
  } catch { return { soPO: -1, soNutCoNguong: -1 }; }
}

async function khoiDongChanDoan(db) {
  try {
    const entries = typeof nvl.docBaoCaoAll === 'function' ? await nvl.docBaoCaoAll(db) : null;
    const cd = await db.prepare("SELECT giaTri FROM CaiDat WHERE khoa = 'qcapp-settings'").first();
    const coLogo = typeof nvl.kiemTraCoLogo === 'function'
      ? await nvl.kiemTraCoLogo(db)
      : (await dem(db, "SELECT COUNT(*) AS n FROM TapTin WHERE khoa = 'qcapp-logo'")) > 0;
    return {
      ok: true, loi: null,
      doDaiEntries: typeof entries === 'string' ? entries.length : null,
      coSettings: !!(cd && cd.giaTri),
      coGhinho: (await dem(db, "SELECT COUNT(*) AS n FROM KhoKV WHERE khoa LIKE 'qcapp-ghinho@TK:%'")) > 0,
      user: null,
      coLogo,
    };
  } catch (e) {
    return { ok: false, vangLoi: String(e && e.message ? e.message : e) };
  }
}

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const maCan = String(env.KIEM_TRA_MA || '');
  if (!maCan || !bangNhau(url.searchParams.get('ma') || '', maCan)) return json(loiRa('Không có nhánh này'));

  const db = env.DB;
  if (String(url.searchParams.get('kiemTra') || '') === 'khoidong') return json(await khoiDongChanDoan(db));

  try {
    const cd = await db.prepare("SELECT giaTri FROM CaiDat WHERE khoa = 'qcapp-settings'").first();
    const chuoiCd = cd && cd.giaTri ? String(cd.giaTri) : '';
    let luuTru = {};
    try { luuTru = JSON.parse((await kv(db, 'luu-tru')) || '{}') || {}; } catch { luuTru = {}; }
    const cot = ((await db.prepare("SELECT name FROM pragma_table_info('BaoCao')").all()).results || []).filter(r => !String(r.name).startsWith('_'));
    const tk = ((await db.prepare('SELECT ten FROM TaiKhoan ORDER BY rowid').all()).results || []);
    const po = await demKhaiBaoPO(db);
    return json({
      ok: true,
      tenBangTinh: 'D1 ' + String(env.D1_TEN || 'saphia-qc-db'),
      soPhieu: await dem(db, 'SELECT COUNT(*) AS n FROM BaoCao WHERE COALESCE(_luuTru, 0) = 0'),
      soPhieuLuuTru: await dem(db, 'SELECT COUNT(*) AS n FROM BaoCao WHERE _luuTru = 1'),
      luuTru,
      soCotBaoCao: cot.length,
      soPhieuCoNgayDung: await dem(db, "SELECT COUNT(*) AS n FROM BaoCao WHERE COALESCE(_luuTru, 0) = 0 AND ngayKiem GLOB '[0-9][0-9][0-9][0-9]-[0-9][0-9]-[0-9][0-9]'"),
      soMaHangConNguong: demMaHangConNguong(chuoiCd),
      soPOKhai: po.soPO,
      soNutCoNguongRieng: po.soNutCoNguong,
      soKhucCaiDat: Math.ceil(chuoiCd.length / CAT_KHUC),
      soTapTin: await dem(db, 'SELECT COUNT(*) AS n FROM TapTin'),
      soTaiKhoan: tk.length,
      tenTaiKhoan: tk.map(t => t.ten).join(', '),
      lanKhoiDongCuoi: await kv(db, 'lan-khoi-dong-cuoi'),
      muiGio: 'Asia/Ho_Chi_Minh',
      lucKiem: gioVN(),
    });
  } catch (err) {
    return json(loiRa(err));
  }
}
