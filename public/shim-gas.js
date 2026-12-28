/**
 * SHIM GOOGLE.SCRIPT.RUN CHO CLOUDFLARE PAGES (V2 — TINH GỌN & HỢP NHẤT)
 * Giả lập giao diện google.script.run của Google Apps Script
 */
(function () {
  function taoRunner(ok, fail) {
    return new Proxy({}, {
      get(_, ten) {
        if (ten === 'withSuccessHandler') return f => taoRunner(f, fail);
        if (ten === 'withFailureHandler') return f => taoRunner(ok, f);
        return (...args) => {
          fetch('/api/rpc', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fn: ten, args })
          })
            .then(async r => {
              if (!r.ok) {
                const txt = await r.text().catch(() => '');
                throw new Error(`Máy chủ báo lỗi HTTP ${r.status}: ${txt}`);
              }
              return r.json();
            })
            .then(kq => {
              if (kq && kq.__nem) {
                const err = new Error(kq.thongDiep || 'Lỗi máy chủ');
                if (fail) fail(err);
                else console.error('RPC Error:', err);
              } else {
                if (ok) ok(kq ? kq.v : undefined);
              }
            })
            .catch(e => {
              if (fail) fail(e);
              else console.error('RPC Network Error:', e);
            });
        };
      }
    });
  }

  window.google = window.google || {};
  window.google.script = window.google.script || {};
  window.google.script.run = taoRunner(null, null);

  console.info('[SAPHIA QC] Đã nạp shim google.script.run (Cloudflare Pages V2)');
})();
