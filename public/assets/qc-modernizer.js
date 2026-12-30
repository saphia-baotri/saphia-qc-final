/**
 * SAPPHIRE PACKAGING CO., LTD — QC ENTERPRISE UI MODERNIZER
 * Tối ưu Header thương hiệu, Thanh cuộn Tab bar, Table Colors & Trung tâm Cài đặt Hợp nhất
 */
(function () {
  'use strict';

  function initModernizer() {
    enhanceHeader();
    enhanceLogin();
    setupTableSticky();
    enhanceUnifiedSettings();
  }

  // Toast thông báo người dùng gọn nhẹ
  function showToast(msg) {
    let toast = document.getElementById('saphia-toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.id = 'saphia-toast';
      toast.className = 'saphia-toast';
      document.body.appendChild(toast);
    }
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => {
      toast.classList.remove('show');
    }, 2400);
  }
  window.saphiaToast = showToast;

  // 1. Tối ưu Màn hình Đăng nhập
  function enhanceLogin() {
    const loginForm = document.querySelector('form.max-w-md');
    if (!loginForm || loginForm.dataset.saphiaEnhanced) return;

    const titleEl = loginForm.querySelector('h1');
    if (titleEl && !loginForm.querySelector('.login-brand-header')) {
      const brandHeader = document.createElement('div');
      brandHeader.className = 'login-brand-header text-center mb-6';
      brandHeader.innerHTML = `
        <img src="/assets/saphia-logo.jpg" alt="Saphia Logo" style="width: 52px; height: 52px; margin: 0 auto 12px; border-radius: 8px; border: 1px solid #E2E8F0; object-fit: cover;" onerror="this.style.display='none'" />
        <div style="font-size: 11px; font-weight: 700; letter-spacing: 0.05em; color: #0095D9; text-transform: uppercase;">SAPPHIRE PACKAGING CO., LTD</div>
        <div style="font-size: 18px; font-weight: 700; color: #23265A; margin: 4px 0 2px;">HỆ THỐNG QUẢN LÝ CHẤT LƯỢNG</div>
        <div style="font-size: 12px; color: #64748B;">Hợp nhất: NVL đầu vào · BTP Công đoạn · May gia công</div>
      `;
      titleEl.parentNode.insertBefore(brandHeader, titleEl);
      titleEl.style.display = 'none';
    }

    loginForm.dataset.saphiaEnhanced = 'true';
  }

  function getCurrentModule() {
    return document.querySelector(".qc-header-row")?.dataset.qcModule || "nvl";
  }

  function enhanceHeader() {
    const header = document.querySelector("#root header");
    if (header) setupNavScroll(header);
  }

  const activeNavTabs = new WeakMap();

  // Cài đặt thanh cuộn ngang & nút trượt trái/phải cho thanh menu tab bar
  function setupNavScroll(header) {
    const nav = header.querySelector('nav');
    if (!nav) return;

    // Đảm bảo header có position relative để căn nút cuộn
    if (window.getComputedStyle(header).position === 'static') {
      header.style.position = 'relative';
    }

    // Thêm overlay chứa 2 nút cuộn trái / phải nếu chưa có
    let overlay = header.querySelector('.nav-scroll-overlay');
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.className = 'nav-scroll-overlay pointer-events-none absolute left-0 right-0 bottom-0 h-[36px]';
      overlay.innerHTML = `
        <div class="max-w-6xl mx-auto relative h-full">
          <button type="button" class="nav-scroll-btn nav-scroll-left is-hidden pointer-events-auto" title="Cuộn sang trái" aria-label="Cuộn menu sang trái">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
          </button>
          <button type="button" class="nav-scroll-btn nav-scroll-right is-hidden pointer-events-auto" title="Cuộn sang phải" aria-label="Cuộn menu sang phải">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
          </button>
        </div>
      `;
      header.appendChild(overlay);

      overlay.addEventListener('click', (e) => {
        const button = e.target.closest('.nav-scroll-btn');
        const currentNav = header.querySelector('nav');
        if (!button || !currentNav) return;
        const goLeft = button.classList.contains('nav-scroll-left');
        const bounds = currentNav.getBoundingClientRect();
        const tabs = Array.from(currentNav.children, tab => tab.getBoundingClientRect());
        const nextTab = goLeft
          ? tabs.reverse().find(tab => tab.left < bounds.left - 1)
          : tabs.find(tab => tab.right > bounds.right + 1);
        const offset = nextTab ? (goLeft ? nextTab.right - bounds.right : nextTab.left - bounds.left) : 0;
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        currentNav.scrollBy({
          left: Math.abs(offset) > 1 ? offset : (goLeft ? -1 : 1) * currentNav.clientWidth,
          behavior: reduceMotion ? 'auto' : 'smooth'
        });
      });
    }

    const btnLeft = overlay.querySelector('.nav-scroll-left');
    const btnRight = overlay.querySelector('.nav-scroll-right');

    function updateNavArrows() {
      const maxScroll = nav.scrollWidth - nav.clientWidth;
      btnLeft.classList.toggle('is-hidden', maxScroll <= 1 || nav.scrollLeft <= 1);
      btnRight.classList.toggle('is-hidden', maxScroll <= 1 || nav.scrollLeft >= maxScroll - 1);
    }

    if (!nav.dataset.scrollBound) {
      nav.dataset.scrollBound = 'true';

      nav.addEventListener('scroll', updateNavArrows, { passive: true });

      // Cuộn bằng lăn chuột ngang
      nav.addEventListener('wheel', (e) => {
        if (e.deltaX === 0 && e.deltaY !== 0 && nav.scrollWidth > nav.clientWidth && !e.ctrlKey) {
          e.preventDefault();
          nav.scrollLeft += e.deltaY;
          updateNavArrows();
        }
      }, { passive: false });

      // Nhấp và giữ chuột để kéo (drag to scroll)
      let isDown = false;
      let startX, scrollLeftVal;
      nav.addEventListener('mousedown', (e) => {
        if (e.target.closest('button')) return;
        isDown = true;
        startX = e.pageX - nav.offsetLeft;
        scrollLeftVal = nav.scrollLeft;
      });
      const stopDrag = () => { isDown = false; };
      nav.addEventListener('mouseup', stopDrag);
      nav.addEventListener('mouseleave', stopDrag);
      nav.addEventListener('mousemove', (e) => {
        if (!isDown) return;
        e.preventDefault();
        const x = e.pageX - nav.offsetLeft;
        const walk = (x - startX) * 1.5;
        nav.scrollLeft = scrollLeftVal - walk;
        updateNavArrows();
      });
    }

    // Hiện trọn tab vừa chọn, kể cả khi chuyển từ thanh điều hướng dưới.
    const activeTab = nav.querySelector('button.border-white, button.active');
    if (activeTab && activeNavTabs.get(nav) !== activeTab) {
      activeNavTabs.set(nav, activeTab);
      const tabBounds = activeTab.getBoundingClientRect();
      const navBounds = nav.getBoundingClientRect();
      if (tabBounds.left < navBounds.left) nav.scrollLeft += tabBounds.left - navBounds.left;
      else if (tabBounds.right > navBounds.right) nav.scrollLeft += tabBounds.right - navBounds.right;
    }
    updateNavArrows();
  }

  window.addEventListener('resize', () => {
    const header = document.querySelector('#root header');
    if (header) setupNavScroll(header);
  });

  // Helper chờ element xuất hiện trong React DOM (tối đa 2.5s)
  function waitForElement(finder, callback, maxTries) {
    let tries = 0;
    maxTries = maxTries || 40;
    const timer = setInterval(() => {
      tries++;
      const el = finder();
      if (el) {
        clearInterval(timer);
        callback(el);
      } else if (tries >= maxTries) {
        clearInterval(timer);
      }
    }, 40);
  }

  // Chuyển phân hệ từ các mục Cài đặt.
  window.switchAppModule = function (target) {
    if (target !== "may" && target !== "nvl") return;
    const currentModule = getCurrentModule();
    if (target === currentModule) return;

    const findModule = () => document.querySelector(`button[data-qc-choose-module="${target}"]`);
    if (currentModule === "portal") {
      findModule()?.click();
      return;
    }

    document.querySelector("header .btn-phan-he")?.click();
    waitForElement(findModule, button => button.click());
  };

  // 5. Đồng bộ màu sắc, thanh cuộn ngang công nghiệp & Nút trượt cho bảng dữ liệu
  function setupTableSticky() {
    const tables = document.querySelectorAll('.overflow-x-auto table');
    tables.forEach(tbl => {
      // Không áp dụng sticky cột cho bảng in báo cáo
      if (tbl.closest('.print-area')) {
        tbl.classList.remove('sticky-first-col');
        return;
      }

      if (!tbl.classList.contains('sticky-first-col')) {
        tbl.classList.add('sticky-first-col');
      }

      const headerRow = tbl.querySelector('thead tr');
      if (headerRow) {
        const firstTh = headerRow.querySelector('th:first-child');
        const secondTh = headerRow.querySelector('th:nth-child(2)');
        if (firstTh && secondTh) {
          const secondStyle = window.getComputedStyle(secondTh);
          const bg = secondStyle.backgroundColor;
          const color = secondStyle.color;
          if (bg && bg !== 'rgba(0, 0, 0, 0)' && bg !== 'transparent') {
            firstTh.style.backgroundColor = bg;
            firstTh.style.color = color;
          }
        }
      }
    });

    document.querySelectorAll('.saphia-table-scroll-btn').forEach(btn => btn.remove());
    removePerMachineEvaluation();
    enhanceReportTables();
  }

  // Chuẩn hóa khung và bảng báo cáo tổng hợp chất lượng
  function enhanceReportTables() {
    const printArea = document.querySelector('.print-area');
    if (!printArea) return;

    const reportTables = printArea.querySelectorAll('table');
    if (!reportTables.length) return;

    reportTables.forEach((tbl, idx) => {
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
    });
  }

  // Lắng nghe sự kiện trước khi in để đảm bảo toàn bộ bảng đã chuẩn hóa A4
  window.addEventListener('beforeprint', enhanceReportTables);

  // 6. Gỡ bỏ mục Đánh giá Đạt / Fail theo từng máy theo yêu cầu người dùng
  function removePerMachineEvaluation() {
    const existingCard = document.getElementById('saphia-machine-eval-summary');
    if (existingCard) existingCard.remove();
    document.querySelectorAll('.saphia-machine-eval-card, .saphia-print-machine-row').forEach(el => el.remove());
  }

  // =========================================================================
  // 6. TRUNG TÂM CÀI ĐẶT HỢP NHẤT (UNIFIED ENTERPRISE SETTINGS HUB)
  // =========================================================================

  let activeSettingsMasterGroup = 'chung'; // 'chung' | 'nvl' | 'may'
  let activeChungSubtab = 'congty'; // 'congty' | 'qc' | 'taikhoan'
  let unifiedCompanyData = null;
  let unifiedCompanyLogo = null;

  // Tải dữ liệu công ty và logo để dùng chung
  async function loadUnifiedCompanyData() {
    try {
      if (window.storage && window.storage.get) {
        const raw = await window.storage.get('qcapp-settings');
        if (raw) {
          let cd = typeof raw === 'string' ? JSON.parse(raw) : raw;
          if (cd && cd.value) {
            cd = typeof cd.value === 'string' ? JSON.parse(cd.value) : cd.value;
          }
          if (cd && cd.congTy) {
            unifiedCompanyData = {
              name: cd.congTy.ten || 'CÔNG TY TNHH BAO BÌ SAPHIA',
              nameEn: cd.congTy.tenEn || 'SAPHIA PACKAGING CO., LTD',
              address: cd.congTy.diaChi || '379 Tỉnh lộ 835, Ấp 7, Xã Rạch Kiến, Tỉnh Long An, Việt Nam',
              hotline: cd.congTy.hotline || '(+84) 272 372 3799',
              email: cd.congTy.email || 'export@sapphirevn.com',
              website: cd.congTy.website || 'www.sapphirevn.com',
              mst: cd.congTy.mst || '1101303845',
              hasLogo: !!cd.congTy.coLogo
            };
          }
        }
        const logo = await window.storage.get('qcapp-logo');
        unifiedCompanyLogo = typeof logo === 'string' ? logo : logo?.value || null;
      }
    } catch (e) {
      console.warn('loadUnifiedCompanyData error:', e);
    }
  }

  // Lưu thông tin công ty và đồng bộ đồng thời sang cả NVL lẫn May
  async function saveUnifiedCompanyInfo(data, logoBase64) {
    try {
      showToast('Đang lưu thông tin công ty…');

      // 1. Đồng bộ sang NVL & Công Đoạn
      if (window.storage && window.storage.get && window.storage.set) {
        const raw = await window.storage.get('qcapp-settings');
        let cd = {};
        if (raw) {
          cd = typeof raw === 'string' ? JSON.parse(raw) : raw;
          if (cd && cd.value) {
            cd = typeof cd.value === 'string' ? JSON.parse(cd.value) : cd.value;
          }
        }
        cd.congTy = {
          ten: data.name,
          tenEn: data.nameEn,
          diaChi: data.address,
          hotline: data.hotline,
          email: data.email,
          website: data.website,
          mst: data.mst,
          coLogo: typeof logoBase64 === 'string' ? (logoBase64 !== '') : (!!unifiedCompanyLogo)
        };
        if (logoBase64) {
          if (!(await window.storage.set('qcapp-logo', logoBase64))) {
            throw new Error('Máy chủ chưa xác nhận lưu logo.');
          }
          unifiedCompanyLogo = logoBase64;
        } else if (logoBase64 === '') {
          await window.storage.delete('qcapp-logo');
          unifiedCompanyLogo = null;
        }
        if (!(await window.storage.set('qcapp-settings', JSON.stringify(cd), true))) {
          throw new Error('Máy chủ chưa xác nhận lưu thông tin công ty.');
        }
        window.dispatchEvent(new CustomEvent('qc:thuong-hieu-da-luu', {
          detail: { congTy: cd.congTy, logo: unifiedCompanyLogo }
        }));
      }

      // 2. Đồng bộ sang phân hệ May
      if (window.mayApi && window.mayApi.saveSettings) {
        try {
          const mayBoot = await window.mayApi.bootstrap();
          let maySet = (mayBoot && mayBoot.settings) || {};
          maySet.company = {
            name: data.name,
            address: data.address,
            tel: data.hotline,
            email: data.email,
            website: data.website,
            hasLogo: typeof logoBase64 === 'string' ? (logoBase64 !== '') : (!!unifiedCompanyLogo)
          };
          await window.mayApi.saveSettings(maySet);
        } catch (me) {
          console.warn('Lưu sang May thất bại nhẹ:', me);
        }
      }

      unifiedCompanyData = data;
      showToast('Đã lưu và đồng bộ thông tin công ty thành công');
    } catch (err) {
      showToast('Lỗi lưu thông tin công ty: ' + (err.message || err));
    }
  }

  // Khởi dựng giao diện Trung tâm Cài đặt Hợp nhất
  function enhanceUnifiedSettings() {
    const activeHeaderBtn = document.querySelector('header nav button.border-white, header nav button.active');
    const isCaidatActive = (activeHeaderBtn?.textContent || '').toLowerCase().includes('cài đặt');
    if (!isCaidatActive) return;

    const mainEl = document.querySelector('main');
    if (!mainEl) return;

    // Tìm container cài đặt chính của NVL hoặc May
    const nvlContainer = mainEl.querySelector('.space-y-4');
    const mayContainer = mainEl.querySelector('.space-y-6');
    const container = nvlContainer || mayContainer;
    if (!container) return;

    // Nếu đã tiêm Hub và các phần tử đang còn trong DOM, không làm gì cả để tránh vòng lặp re-render
    let hubHeader = container.querySelector('.saphia-unified-settings-header');
    if (hubHeader && container.querySelector('.saphia-settings-subnav-container')?.children.length > 0) {
      return;
    }

    if (!hubHeader) {
      hubHeader = document.createElement('div');
      hubHeader.className = 'saphia-unified-settings-header mb-5';
      hubHeader.innerHTML = `
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
          <div>
            <h2 class="text-lg font-bold text-slate-800 tracking-tight">Cài đặt hệ thống</h2>
            <p class="text-xs text-slate-500 mt-0.5">Cấu hình dùng chung toàn nhà máy và tiêu chuẩn riêng cho từng phân hệ</p>
          </div>
        </div>

        <!-- 3 Master Groups Segmented Control -->
        <div class="saphia-settings-groups-bar mt-4">
          <button type="button" class="saphia-group-tab-btn ${activeSettingsMasterGroup === 'chung' ? 'active' : ''}" data-group="chung">
            <span class="group-title">1. Dùng chung toàn hệ thống</span>
            <span class="group-desc">Công ty, logo, nhân sự QC, mã PIN</span>
          </button>
          <button type="button" class="saphia-group-tab-btn ${activeSettingsMasterGroup === 'nvl' ? 'active' : ''}" data-group="nvl">
            <span class="group-title">2. QC Nguyên vật liệu & Công đoạn</span>
            <span class="group-desc">Chỉ tiêu, tiêu chuẩn, NCC, máy, ngưỡng A/B/C</span>
          </button>
          <button type="button" class="saphia-group-tab-btn ${activeSettingsMasterGroup === 'may' ? 'active' : ''}" data-group="may">
            <span class="group-title">3. QC May gia công</span>
            <span class="group-desc">Xưởng may, AQL 3 cấp, mã lỗi, xếp loại</span>
          </button>
        </div>

        <!-- Subnav container for active group -->
        <div class="saphia-settings-subnav-container"></div>
      `;

      container.prepend(hubHeader);

      // Bắt sự kiện chọn Master Group
      hubHeader.querySelectorAll('.saphia-group-tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          activeSettingsMasterGroup = btn.dataset.group;
          hubHeader.querySelectorAll('.saphia-group-tab-btn').forEach(b => b.classList.toggle('active', b === btn));
          renderActiveGroupContent(container);
        });
      });

      loadUnifiedCompanyData().then(() => {
        renderActiveGroupContent(container);
      });
    } else {
      renderActiveGroupContent(container);
    }
  }

  // Render nội dung tương ứng với Master Group đang chọn
  function renderActiveGroupContent(container) {
    const subnavContainer = container.querySelector('.saphia-settings-subnav-container');
    if (!subnavContainer) return;

    // Giấu thanh nút React gốc của NVL nếu có
    const originalNvlNav = container.querySelector('.bg-white.rounded-xl.border.p-3.flex.flex-wrap.gap-2');
    if (originalNvlNav) {
      originalNvlNav.style.display = 'none';
    }

    if (activeSettingsMasterGroup === 'chung') {
      // 1. Nhóm Dùng chung toàn hệ thống
      subnavContainer.innerHTML = `
        <div class="saphia-settings-subnav">
          <button type="button" class="saphia-subtab-btn ${activeChungSubtab === 'congty' ? 'active' : ''}" data-sub="congty">
            Thông tin công ty & Logo bản in
          </button>
          <button type="button" class="saphia-subtab-btn ${activeChungSubtab === 'qc' ? 'active' : ''}" data-sub="qc">
            Nhân sự QC & Ca làm việc
          </button>
          <button type="button" class="saphia-subtab-btn ${activeChungSubtab === 'taikhoan' ? 'active' : ''}" data-sub="taikhoan">
            Tài khoản, Mã PIN & Phân quyền
          </button>
        </div>
        <div id="unified-company-card-host"></div>
      `;

      subnavContainer.querySelectorAll('.saphia-subtab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          activeChungSubtab = btn.dataset.sub;
          subnavContainer.querySelectorAll('.saphia-subtab-btn').forEach(b => b.classList.toggle('active', b === btn));
          handleChungSubtabAction(container);
        });
      });

      handleChungSubtabAction(container);

    } else if (activeSettingsMasterGroup === 'nvl') {
      // 2. Nhóm QC NVL & Công Đoạn
      const currentMod = getCurrentModule();
      if (currentMod !== 'nvl' && currentMod !== 'congdoan') {
        // Nếu đang ở May, gợi ý chuyển sang NVL
        subnavContainer.innerHTML = `
          <div class="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center justify-between">
            <span class="text-sm text-blue-900 font-medium">Bạn đang ở phân hệ May. Bấm nút bên phải để mở bộ cài đặt chi tiết cho NVL & Công đoạn.</span>
            <button type="button" onclick="window.switchAppModule('nvl')" class="px-4 py-2 bg-[#23265A] text-white text-xs font-semibold rounded-lg hover:bg-[#1A1C46] transition">Mở cài đặt NVL &rarr;</button>
          </div>
        `;
        return;
      }

      // Ở NVL, render menu các tab nghiệp vụ
      subnavContainer.innerHTML = `
        <div class="saphia-settings-subnav">
          <button type="button" class="saphia-subtab-btn" data-nvl="chitieu">Thư viện chỉ tiêu</button>
          <button type="button" class="saphia-subtab-btn" data-nvl="tieuchuan">Tiêu chuẩn kỹ thuật</button>
          <button type="button" class="saphia-subtab-btn" data-nvl="manhom">Mã nhóm kiểm</button>
          <button type="button" class="saphia-subtab-btn" data-nvl="aql">Quy tắc lấy mẫu & AQL</button>
          <button type="button" class="saphia-subtab-btn" data-nvl="bieumau">Biểu mẫu in ấn</button>
          <button type="button" class="saphia-subtab-btn" data-nvl="nvl">NVL & Nhà cung cấp</button>
          <button type="button" class="saphia-subtab-btn" data-nvl="congdoan">Công đoạn & Máy</button>
          <button type="button" class="saphia-subtab-btn" data-nvl="danhgia_cd">Ngưỡng đánh giá A/B/C</button>
          <button type="button" class="saphia-subtab-btn" data-nvl="goppo">Gộp mã PO</button>
          <button type="button" class="saphia-subtab-btn" data-nvl="mahang">Mã hàng</button>
        </div>
      `;

      const host = document.getElementById('unified-company-card-host');
      if (host) host.innerHTML = '';

      subnavContainer.querySelectorAll('button[data-nvl]').forEach(btn => {
        btn.addEventListener('click', () => {
          subnavContainer.querySelectorAll('button[data-nvl]').forEach(b => b.classList.toggle('active', b === btn));
          triggerNvlReactSubtab(btn.dataset.nvl);
        });
      });

      // Mặc định chọn chỉ tiêu nếu chưa chọn
      const firstBtn = subnavContainer.querySelector('button[data-nvl="chitieu"]');
      if (firstBtn && !subnavContainer.querySelector('button[data-nvl].active')) {
        firstBtn.classList.add('active');
        triggerNvlReactSubtab('chitieu');
      }

    } else if (activeSettingsMasterGroup === 'may') {
      // 3. Nhóm QC May Gia Công
      const currentMod = getCurrentModule();
      if (currentMod !== 'may') {
        subnavContainer.innerHTML = `
          <div class="bg-blue-50 border border-blue-200 rounded-xl p-4 flex items-center justify-between">
            <span class="text-sm text-blue-900 font-medium">Bạn đang ở phân hệ NVL & Công đoạn. Bấm nút bên phải để chuyển sang màn hình Cài đặt của May.</span>
            <button type="button" onclick="window.switchAppModule('may')" class="px-4 py-2 bg-[#23265A] text-white text-xs font-semibold rounded-lg hover:bg-[#1A1C46] transition">Mở cài đặt May &rarr;</button>
          </div>
        `;
        return;
      }

      // Ở May, render menu điều hướng nhanh đến từng phần
      subnavContainer.innerHTML = `
        <div class="saphia-settings-subnav">
          <button type="button" class="saphia-subtab-btn" data-may="donvi">Đơn vị gia công / Xưởng may</button>
          <button type="button" class="saphia-subtab-btn" data-may="aql">Bảng mức AQL 3 cấp</button>
          <button type="button" class="saphia-subtab-btn" data-may="loi">Danh mục mã lỗi May</button>
          <button type="button" class="saphia-subtab-btn" data-may="xeploai">Ngưỡng cảnh báo tỷ lệ lỗi</button>
          <button type="button" class="saphia-subtab-btn" data-may="banner">Ảnh nền thanh tiêu đề</button>
        </div>
      `;

      subnavContainer.querySelectorAll('button[data-may]').forEach(btn => {
        btn.addEventListener('click', () => {
          subnavContainer.querySelectorAll('button[data-may]').forEach(b => b.classList.toggle('active', b === btn));
          scrollMaySection(btn.dataset.may);
        });
      });
    }
  }

  // Xử lý khi chọn tab trong nhóm Dùng Chung
  function handleChungSubtabAction(container) {
    const host = document.getElementById('unified-company-card-host');
    if (activeChungSubtab === 'congty') {
      renderUnifiedCompanyCard();
      hideNvlReactForms(container);
    } else if (activeChungSubtab === 'qc') {
      if (host) host.innerHTML = '';
      triggerNvlReactSubtab('qc');
    } else if (activeChungSubtab === 'taikhoan') {
      if (host) host.innerHTML = '';
      triggerNvlReactSubtab('taikhoan');
    }
  }

  // Biến lưu tạm base64 của logo khi người dùng tải ảnh mới
  let tempPendingLogoBase64 = null;

  // Vẽ thẻ biên tập Thông tin Công ty & Logo dùng chung
  function renderUnifiedCompanyCard() {
    const host = document.getElementById('unified-company-card-host');
    if (!host) return;

    // Nếu form đã tồn tại, không ghi đè lại để giữ nguyên focus và input
    if (host.querySelector('.saphia-settings-hub-card')) return;

    const c = unifiedCompanyData || {
      name: 'CÔNG TY TNHH BAO BÌ SAPHIA',
      nameEn: 'SAPHIA PACKAGING CO., LTD',
      address: '379 Tỉnh lộ 835, Ấp 7, Xã Rạch Kiến, Tỉnh Long An, Việt Nam',
      hotline: '(+84) 272 372 3799',
      email: 'export@sapphirevn.com',
      website: 'www.sapphirevn.com',
      mst: '1101303845'
    };

    const hasLogo = !!unifiedCompanyLogo;

    host.innerHTML = `
      <div class="saphia-settings-hub-card">
        <div class="border-b border-slate-200 pb-3 mb-5">
          <h3 class="text-base font-bold text-slate-800">Thông tin Công ty & Logo in ấn dùng chung</h3>
          <p class="text-xs text-slate-500 mt-0.5">Áp dụng đồng bộ trên tất cả biểu mẫu in, biên bản kiểm tra và báo cáo của cả 3 phân hệ.</p>
        </div>

        <div class="flex flex-col lg:flex-row gap-6">
          <!-- Logo Uploader -->
          <div class="shrink-0 flex flex-col items-center">
            <span class="text-xs font-semibold text-slate-600 mb-2">Logo công ty</span>
            <div id="unified-logo-preview" class="w-32 h-32 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 flex items-center justify-center overflow-hidden p-2">
              ${hasLogo ? `<img src="${unifiedCompanyLogo}" alt="Logo" class="w-full h-full object-contain" />` : '<span class="text-xs text-slate-400 text-center">Chưa có logo</span>'}
            </div>
            <div class="flex flex-col gap-2 mt-3 w-32 items-center">
              <button type="button" id="unified-logo-choose-btn" class="w-full cursor-pointer text-center rounded-lg border border-slate-300 text-slate-700 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-50 hover:border-slate-400 transition">
                Tải logo lên
              </button>
              <input type="file" id="unified-logo-input" accept="image/*" style="display: none;" />
              <button type="button" id="unified-logo-remove-btn" class="text-xs text-red-600 hover:underline ${hasLogo ? '' : 'hidden'}">Gỡ logo</button>
            </div>
          </div>

          <!-- Form Fields -->
          <div class="flex-1 grid sm:grid-cols-2 gap-4">
            <div class="sm:col-span-2">
              <label class="block text-xs font-semibold text-slate-700 mb-1">Tên công ty (Tiếng Việt) *</label>
              <input type="text" id="uc-name" value="${c.name || ''}" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0095D9]" />
            </div>
            <div class="sm:col-span-2">
              <label class="block text-xs font-semibold text-slate-700 mb-1">Tên công ty (Tiếng Anh)</label>
              <input type="text" id="uc-name-en" value="${c.nameEn || ''}" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0095D9]" />
            </div>
            <div class="sm:col-span-2">
              <label class="block text-xs font-semibold text-slate-700 mb-1">Địa chỉ trụ sở / Nhà máy *</label>
              <input type="text" id="uc-address" value="${c.address || ''}" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0095D9]" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Hotline / Điện thoại</label>
              <input type="text" id="uc-hotline" value="${c.hotline || ''}" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0095D9]" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Mã số thuế (MST)</label>
              <input type="text" id="uc-mst" value="${c.mst || ''}" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0095D9]" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Email liên hệ</label>
              <input type="email" id="uc-email" value="${c.email || ''}" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0095D9]" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 mb-1">Website</label>
              <input type="text" id="uc-website" value="${c.website || ''}" class="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:border-[#0095D9]" />
            </div>

            <div class="sm:col-span-2 pt-3 border-t border-slate-200 flex items-center justify-between">
              <button type="button" id="save-unified-company-btn" class="px-6 py-2.5 bg-[#23265A] text-white text-sm font-bold rounded-lg hover:bg-[#1A1C46] shadow-sm transition">
                Lưu thay đổi
              </button>
              <span class="text-xs text-slate-400">Tự động áp dụng cho NVL, Công đoạn và May.</span>
            </div>
          </div>
        </div>
      </div>
    `;

    // Thiết lập xử lý tải ảnh Logo
    const chooseBtn = document.getElementById('unified-logo-choose-btn');
    const fileInput = document.getElementById('unified-logo-input');
    const removeBtn = document.getElementById('unified-logo-remove-btn');
    const preview = document.getElementById('unified-logo-preview');

    if (chooseBtn && fileInput) {
      chooseBtn.onclick = function (e) {
        e.preventDefault();
        e.stopPropagation();
        fileInput.value = '';
        fileInput.click();
      };
    }

    if (fileInput) {
      fileInput.onchange = function (e) {
        const file = e.target.files && e.target.files[0];
        if (!file) return;

        if (file.size > 2 * 1024 * 1024) {
          showToast('Dung lượng ảnh nên dưới 2MB để hệ thống xử lý mượt mà');
        }

        const reader = new FileReader();
        reader.onload = function (re) {
          tempPendingLogoBase64 = re.target.result;
          if (preview) {
            preview.innerHTML = `<img src="${tempPendingLogoBase64}" alt="Logo" class="w-full h-full object-contain" />`;
          }
          if (removeBtn) {
            removeBtn.classList.remove('hidden');
          }
        };
        reader.readAsDataURL(file);
      };
    }

    if (removeBtn) {
      removeBtn.onclick = function (e) {
        e.preventDefault();
        tempPendingLogoBase64 = '';
        if (preview) {
          preview.innerHTML = '<span class="text-xs text-slate-400 text-center">Chưa có logo</span>';
        }
        removeBtn.classList.add('hidden');
      };
    }

    // Bấm lưu thông tin công ty
    const saveBtn = document.getElementById('save-unified-company-btn');
    if (saveBtn) {
      saveBtn.onclick = function () {
        const data = {
          name: document.getElementById('uc-name')?.value?.trim() || '',
          nameEn: document.getElementById('uc-name-en')?.value?.trim() || '',
          address: document.getElementById('uc-address')?.value?.trim() || '',
          hotline: document.getElementById('uc-hotline')?.value?.trim() || '',
          mst: document.getElementById('uc-mst')?.value?.trim() || '',
          email: document.getElementById('uc-email')?.value?.trim() || '',
          website: document.getElementById('uc-website')?.value?.trim() || ''
        };

        if (!data.name) {
          alert('Vui lòng nhập Tên công ty');
          return;
        }

        saveUnifiedCompanyInfo(data, tempPendingLogoBase64);
      };
    }
  }

  // Ẩn form con React khi mở form Công ty
  function hideNvlReactForms(container) {
    if (!container) return;
    Array.from(container.children).forEach(child => {
      if (!child.classList.contains('saphia-unified-settings-header')) {
        child.style.display = 'none';
      }
    });
  }

  // Kích hoạt tab nghiệp vụ tương ứng của React NVL
  function triggerNvlReactSubtab(key) {
    const container = document.querySelector('main .space-y-4');
    if (!container) return;

    // Hiện lại các form của React
    Array.from(container.children).forEach(child => {
      if (!child.classList.contains('saphia-unified-settings-header')) {
        child.style.display = '';
      }
    });

    // Ẩn card công ty dùng chung
    const host = document.getElementById('unified-company-card-host');
    if (host) host.innerHTML = '';

    // Tìm nút React tương ứng trong thanh tab ẩn gốc
    const originalBtns = container.querySelectorAll('.bg-white.rounded-xl.border.p-3.flex.flex-wrap.gap-2 button');
    for (const btn of originalBtns) {
      const text = (btn.textContent || '').toLowerCase();
      if (
        (key === 'chitieu' && text.includes('chỉ tiêu')) ||
        (key === 'tieuchuan' && text.includes('tiêu chuẩn')) ||
        (key === 'manhom' && text.includes('mã nhóm')) ||
        (key === 'aql' && (text.includes('lấy mẫu') || text.includes('aql'))) ||
        (key === 'bieumau' && text.includes('biểu mẫu')) ||
        (key === 'nvl' && text.includes('nvl')) ||
        (key === 'congdoan' && text.includes('công đoạn')) ||
        (key === 'qc' && text.includes('nhân sự')) ||
        (key === 'danhgia_cd' && text.includes('ngưỡng đánh giá')) ||
        (key === 'goppo' && text.includes('gộp po')) ||
        (key === 'mahang' && text.includes('mã hàng')) ||
        (key === 'taikhoan' && (text.includes('tài khoản') || text.includes('pin')))
      ) {
        btn.click();
        return;
      }
    }
  }

  // Cuộn đến phần tương ứng trong May Cài đặt
  function scrollMaySection(key) {
    const cards = document.querySelectorAll('main .space-y-6 > div');
    for (const card of cards) {
      const text = (card.textContent || '').toLowerCase();
      if (
        (key === 'donvi' && text.includes('đơn vị sản xuất')) ||
        (key === 'aql' && text.includes('bảng mức aql')) ||
        (key === 'loi' && text.includes('lỗi nghiêm trọng')) ||
        (key === 'xeploai' && text.includes('cảnh báo màu theo tỷ lệ lỗi')) ||
        (key === 'banner' && text.includes('ảnh nền thanh tiêu đề'))
      ) {
        card.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
  }

  // Quan sát DOM để cập nhật liên tục khi React render lại
  let rafId = null;
  const observer = new MutationObserver(() => {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      enhanceHeader();
      enhanceLogin();
      setupTableSticky();
      enhanceUnifiedSettings();
    });
  });

  observer.observe(document.body, { childList: true, subtree: true });

  // Khởi chạy khi tài liệu sẵn sàng
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initModernizer);
  } else {
    initModernizer();
  }
})();
