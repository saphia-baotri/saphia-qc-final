/**
 * SAPPHIRE PACKAGING CO., LTD — QC ENTERPRISE UI MODERNIZER
 * Tối ưu Header thương hiệu, Thanh cuộn Tab bar, Mobile Bottom Bar, Table Colors & Trung tâm Cài đặt Hợp nhất
 */
(function () {
  'use strict';

  function initModernizer() {
    enhanceHeader();
    enhanceLogin();
    setupMobileBottomNav();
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

  // Các biểu tượng SVG chuẩn công nghiệp
  const ICONS = {
    user: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>`,
    phanHe: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>`,
    dangXuat: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path><polyline points="16 17 21 12 16 7"></polyline><line x1="21" y1="12" x2="9" y2="12"></line></svg>`,
    capNhat: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"></polyline><polyline points="1 20 1 14 7 14"></polyline><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path></svg>`,
    switcher: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="4" height="4" rx="1"></rect><rect x="10" y="3" width="4" height="4" rx="1"></rect><rect x="17" y="3" width="4" height="4" rx="1"></rect><rect x="3" y="10" width="4" height="4" rx="1"></rect><rect x="10" y="10" width="4" height="4" rx="1"></rect><rect x="17" y="10" width="4" height="4" rx="1"></rect><rect x="3" y="17" width="4" height="4" rx="1"></rect><rect x="10" y="17" width="4" height="4" rx="1"></rect><rect x="17" y="17" width="4" height="4" rx="1"></rect></svg>`
  };

  // Xác định phân hệ hiện tại: 'may' | 'nvl' | 'congdoan' | 'portal'
  function getCurrentModule() {
    const mainText = (document.querySelector('main')?.textContent || '').toLowerCase();
    if (mainText.includes('chọn phân hệ làm việc')) return 'portal';

    const text = (document.title + ' ' + (document.querySelector('header')?.textContent || '')).toLowerCase();
    if (text.includes('may túi') || text.includes('chất lượng may') || text.includes('qc may')) return 'may';

    const activeHeaderBtn = document.querySelector('header nav button.border-white, header nav button.active');
    const activeNavText = (activeHeaderBtn?.textContent || '').toLowerCase();
    if (
      activeNavText.includes('công đoạn') ||
      activeNavText.includes('sợi') ||
      activeNavText.includes('dệt') ||
      activeNavText.includes('tráng ghép') ||
      activeNavText.includes('cắt manh') ||
      activeNavText.includes('cắt quai') ||
      activeNavText.includes('container')
    ) {
      return 'congdoan';
    }

    return 'nvl';
  }

  // Trích xuất thông tin người dùng và phân quyền
  function extractUserInfo(header) {
    let name = '';
    let role = 'Nhân viên QC';

    try {
      const phien = sessionStorage.getItem('qcapp-phien');
      if (phien) {
        const p = JSON.parse(phien);
        if (p.ten) name = p.ten;
        if (p.cap !== undefined) {
          const c = Number(p.cap);
          role = c === 0 ? 'Trưởng phòng QC' : c === 1 ? 'Tổ trưởng QC' : 'Nhân viên QC';
        }
      }
    } catch (e) {}

    if (!name) {
      const candidates = header.querySelectorAll('.ml-auto .font-semibold, .ml-auto span.flex, .ml-auto > div');
      for (const el of candidates) {
        const t = (el.textContent || '').trim();
        if (t && !t.includes('Dữ liệu') && !t.includes('Phân hệ') && !t.includes('Đăng xuất') && !t.includes('Cập nhật')) {
          const firstWord = t.split(/[\s·\n]/)[0];
          if (firstWord && firstWord.length >= 2 && firstWord.length <= 15) {
            name = firstWord;
            break;
          }
        }
      }
    }
    if (!name) name = 'QUANTRI';

    const roleCandidate = header.querySelector('.ml-auto span.rounded-full, .ml-auto .text-white\\/60, .ml-auto .saphia-user-badge');
    if (roleCandidate) {
      const r = roleCandidate.textContent.trim();
      if (r && (r.includes('QC') || r.includes('Quản lý') || r.includes('Trưởng phòng') || r.includes('Tổ trưởng') || r.includes('Gia công'))) {
        role = r;
      }
    }

    return { name, role };
  }

  // 2. Tối ưu & Đồng nhất Header thương hiệu SAPHIA ở cả 3 phân hệ
  function enhanceHeader() {
    const header = document.querySelector('header');
    if (!header) return;

    const currentMod = getCurrentModule();

    // A. Đồng nhất Brand Lockup (bên trái)
    unifyBrandLockup(header, currentMod);

    // B. Đồng nhất Thanh tác vụ người dùng & Nút điều khiển (bên phải)
    unifyRightActions(header, currentMod);

    // C. Cài đặt thanh cuộn ngang menu tab
    setupNavScroll(header);
  }

  // Đồng nhất thương hiệu bên trái
  function unifyBrandLockup(header, currentMod) {
    const rowContainer = header.querySelector('.max-w-6xl') || header.querySelector('.max-w-5xl');
    if (!rowContainer) return;

    let moduleBadge = 'QA / QC';
    if (currentMod === 'may') moduleBadge = 'QC MAY';
    else if (currentMod === 'congdoan') moduleBadge = 'QC CÔNG ĐOẠN';
    else if (currentMod === 'nvl') moduleBadge = 'QC NVL';
    else if (currentMod === 'portal') moduleBadge = 'QA / QC';

    // Ẩn tất cả các khối thương hiệu gốc bên trái
    const oldCircles = rowContainer.querySelectorAll('div.w-9.h-9, div.w-10.h-10');
    oldCircles.forEach(el => {
      el.style.setProperty('display', 'none', 'important');
      const leftBox = el.closest('.min-w-0') || el.parentElement;
      if (leftBox && !leftBox.classList.contains('saphia-brand-wrapper') && !leftBox.classList.contains('ml-auto')) {
        leftBox.style.setProperty('display', 'none', 'important');
        leftBox.classList.add('saphia-hidden-orig');
      }
    });

    let brandLockup = rowContainer.querySelector('.saphia-brand-lockup');
    if (!brandLockup) {
      const brandWrapper = document.createElement('div');
      brandWrapper.className = 'saphia-brand-wrapper flex items-center min-w-0';
      brandWrapper.innerHTML = `
        <div class="saphia-brand-lockup" onclick="window.toggleAppSwitcher && window.toggleAppSwitcher(event)" style="cursor: pointer;" title="Bấm để đổi phân hệ SAPHIA">
          <img src="/assets/saphia-logo.jpg" alt="Saphia Logo" class="saphia-brand-logo" onerror="this.style.display='none'" />
          <div class="saphia-brand-text">
            <div class="saphia-brand-title">
              <span>SAPPHIRE PACKAGING</span>
              <span class="saphia-badge-tag">${moduleBadge}</span>
            </div>
            <div class="saphia-brand-sub">Hệ thống Quản lý Chất lượng Toàn diện ▾</div>
          </div>
        </div>
      `;
      rowContainer.insertBefore(brandWrapper, rowContainer.firstChild);
    } else {
      const tag = brandLockup.querySelector('.saphia-badge-tag');
      if (tag && tag.textContent !== moduleBadge) {
        tag.textContent = moduleBadge;
      }
    }
  }

  // Đồng nhất thanh công cụ và danh tính bên phải
  function unifyRightActions(header, currentMod) {
    const rightActions = header.querySelector('.ml-auto');
    if (!rightActions) return;

    // Luôn luôn ẩn triệt để mọi phần tử con gốc của rightActions (tránh trùng lặp khi React render lại)
    Array.from(rightActions.children).forEach(ch => {
      if (!ch.classList.contains('saphia-custom-ui')) {
        ch.style.setProperty('display', 'none', 'important');
        ch.classList.add('saphia-hidden-orig');
      }
    });

    // Làm sạch mọi raw text node thừa trực tiếp trong rightActions (như chuỗi 'Dữ liệu dùng chung' ở NVL & Công Đoạn)
    Array.from(rightActions.childNodes).forEach(node => {
      if (node.nodeType === Node.TEXT_NODE && node.nodeValue && node.nodeValue.trim().length > 0) {
        node.nodeValue = '';
      }
    });

    const { name, role } = extractUserInfo(header);
    const stateKey = `${currentMod}:${name}:${role}`;

    let customWrap = rightActions.querySelector('.saphia-custom-ui');
    if (!customWrap) {
      customWrap = document.createElement('div');
      customWrap.className = 'saphia-custom-ui flex flex-wrap justify-end items-center gap-2 text-xs';
      rightActions.appendChild(customWrap);
    }

    if (rightActions.dataset.saphiaUnified === stateKey && customWrap.children.length > 0) {
      return;
    }

    customWrap.innerHTML = `
      <div class="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-semibold">
        <button type="button" onclick="window.switchAppModule('nvl')" class="px-2.5 py-1 rounded-md transition ${currentMod === 'nvl' ? 'bg-[#1E3A5F] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}" title="Chuyển sang QC Nguyên vật liệu đầu vào">1. NVL</button>
        <button type="button" onclick="window.switchAppModule('congdoan')" class="px-2.5 py-1 rounded-md transition ${currentMod === 'congdoan' ? 'bg-[#1E3A5F] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}" title="Chuyển sang QC Bán thành phẩm Công đoạn">2. Công đoạn</button>
        <button type="button" onclick="window.switchAppModule('may')" class="px-2.5 py-1 rounded-md transition ${currentMod === 'may' ? 'bg-[#1E3A5F] text-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}" title="Chuyển sang QC Hàng May gia công">3. May</button>
      </div>

      <span class="saphia-user-identity flex items-center gap-1.5 text-xs text-slate-700 font-medium">
        ${ICONS.user}
        <span class="font-bold text-slate-800">${name}</span>
        <span class="saphia-user-badge">${role}</span>
      </span>

      <button type="button" class="saphia-custom-btn btn-phan-he flex items-center gap-1" title="Chuyển đổi phân hệ làm việc">
        ${ICONS.phanHe} <span>Phân hệ</span>
      </button>

      <button type="button" class="saphia-custom-btn btn-thoat flex items-center gap-1" title="Đăng xuất khỏi hệ thống">
        ${ICONS.dangXuat} <span>Đăng xuất</span>
      </button>

      <button type="button" class="saphia-custom-btn btn-cap-nhat flex items-center gap-1" title="Tải lại dữ liệu mới nhất">
        ${ICONS.capNhat} <span>Cập nhật</span>
      </button>

      <span class="saphia-telemetry-status">
        <span class="telemetry-sync-dot"></span>
        <span>Dữ liệu dùng chung</span>
      </span>

      <button type="button" class="saphia-custom-btn app-switcher-trigger flex items-center justify-center w-7 h-7 rounded-lg transition ml-0.5" title="Chuyển phân hệ SAPHIA">
        ${ICONS.switcher}
      </button>
    `;

    const btnPhanHe = customWrap.querySelector('.btn-phan-he');
    const btnThoat = customWrap.querySelector('.btn-thoat');
    const btnCapNhat = customWrap.querySelector('.btn-cap-nhat');
    const btnSwitcher = customWrap.querySelector('.app-switcher-trigger');

    btnPhanHe.onclick = (e) => {
      e.preventDefault();
      const orig = Array.from(rightActions.querySelectorAll('button:not(.saphia-custom-btn)'))
        .find(b => (b.textContent || '').includes('Phân hệ') || (b.textContent || '').includes('Đổi phân hệ'));
      if (orig) {
        orig.click();
      } else if (currentMod === 'portal') {
        toggleAppSwitcher(e);
      } else {
        window.switchAppModule('portal');
      }
    };

    btnThoat.onclick = (e) => {
      e.preventDefault();
      const orig = Array.from(rightActions.querySelectorAll('button:not(.saphia-custom-btn)'))
        .find(b => (b.textContent || '').includes('Đăng xuất') || b.classList.contains('btn-thoat'));
      if (orig) {
        orig.click();
      } else {
        if (confirm('Bạn có chắc chắn muốn đăng xuất khỏi hệ thống?')) {
          try { if (window.storage && window.storage.dangXuat) window.storage.dangXuat(); } catch (err) {}
          try {
            sessionStorage.removeItem('qcapp-phien');
            sessionStorage.removeItem('qcapp-phan-he');
          } catch (err) {}
          window.location.reload();
        }
      }
    };

    btnCapNhat.onclick = (e) => {
      e.preventDefault();
      const svg = btnCapNhat.querySelector('svg');
      if (svg) svg.classList.add('animate-spin');
      const orig = Array.from(rightActions.querySelectorAll('button:not(.saphia-custom-btn)'))
        .find(b => (b.textContent || '').includes('Cập nhật'));
      if (orig) {
        orig.click();
        setTimeout(() => { if (svg) svg.classList.remove('animate-spin'); }, 1200);
      } else {
        setTimeout(() => window.location.reload(), 300);
      }
    };

    btnSwitcher.onclick = toggleAppSwitcher;

    rightActions.dataset.saphiaUnified = stateKey;
  }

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
          <button type="button" class="nav-scroll-btn nav-scroll-left is-hidden pointer-events-auto" title="Cuộn sang trái">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"></polyline></svg>
          </button>
          <button type="button" class="nav-scroll-btn nav-scroll-right is-hidden pointer-events-auto" title="Cuộn sang phải">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"></polyline></svg>
          </button>
        </div>
      `;
      header.appendChild(overlay);

      const btnLeft = overlay.querySelector('.nav-scroll-left');
      const btnRight = overlay.querySelector('.nav-scroll-right');

      btnLeft.addEventListener('click', (e) => {
        e.preventDefault();
        nav.scrollBy({ left: -280, behavior: 'smooth' });
        setTimeout(updateNavArrows, 150);
      });

      btnRight.addEventListener('click', (e) => {
        e.preventDefault();
        nav.scrollBy({ left: 280, behavior: 'smooth' });
        setTimeout(updateNavArrows, 150);
      });
    }

    function updateNavArrows() {
      if (!overlay) return;
      const btnLeft = overlay.querySelector('.nav-scroll-left');
      const btnRight = overlay.querySelector('.nav-scroll-right');
      if (!btnLeft || !btnRight) return;

      const maxScroll = nav.scrollWidth - nav.clientWidth;
      if (maxScroll <= 5) {
        btnLeft.classList.add('is-hidden');
        btnRight.classList.add('is-hidden');
        return;
      }

      btnLeft.classList.toggle('is-hidden', nav.scrollLeft <= 8);
      btnRight.classList.toggle('is-hidden', nav.scrollLeft >= maxScroll - 8);
    }

    if (!nav.dataset.scrollBound) {
      nav.dataset.scrollBound = 'true';

      nav.addEventListener('scroll', updateNavArrows, { passive: true });
      window.addEventListener('resize', updateNavArrows);

      // Cuộn bằng lăn chuột ngang
      nav.addEventListener('wheel', (e) => {
        if (e.deltaY !== 0 && nav.scrollWidth > nav.clientWidth) {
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
      window.addEventListener('mouseup', () => { isDown = false; });
      nav.addEventListener('mousemove', (e) => {
        if (!isDown) return;
        e.preventDefault();
        const x = e.pageX - nav.offsetLeft;
        const walk = (x - startX) * 1.5;
        nav.scrollLeft = scrollLeftVal - walk;
        updateNavArrows();
      });
    }

    // Tự động cuộn tab Active vào tầm mắt khi mở trang
    const activeTab = nav.querySelector('button.border-white, button.active');
    if (activeTab && !nav.dataset.scrolledOnce) {
      nav.dataset.scrolledOnce = 'true';
      setTimeout(() => {
        activeTab.scrollIntoView({ inline: 'center', behavior: 'smooth' });
        updateNavArrows();
      }, 120);
    } else {
      updateNavArrows();
    }
  }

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

  // 3. Hệ thống Chuyển đổi Phân hệ (App Switcher Router)
  window.switchAppModule = function (target) {
    const overlay = document.getElementById('app-switcher-modal');
    if (overlay) overlay.remove();

    const currentMod = getCurrentModule();

    if (target === 'portal') {
      if (currentMod === 'portal') {
        showToast('Bạn đang ở màn hình Chọn phân hệ');
        return;
      }
      const phanHeBtn = Array.from(document.querySelectorAll('header button')).find(b => (b.textContent || '').includes('Phân hệ') || (b.textContent || '').includes('Đổi phân hệ'));
      if (phanHeBtn) {
        phanHeBtn.click();
      } else {
        try { sessionStorage.setItem('qcapp-phan-he', 'chon'); } catch (e) {}
        window.location.reload();
      }
      return;
    }

    if (target === 'may') {
      if (currentMod === 'may') {
        showToast('Bạn đang ở phân hệ QC May');
        return;
      }
      if (currentMod === 'portal') {
        const mayCard = Array.from(document.querySelectorAll('main button, .grid button')).find(b => (b.textContent || '').includes('May'));
        if (mayCard) mayCard.click();
        return;
      }
      const phanHeBtn = Array.from(document.querySelectorAll('header button')).find(b => (b.textContent || '').includes('Phân hệ') || (b.textContent || '').includes('Đổi phân hệ'));
      if (phanHeBtn) {
        phanHeBtn.click();
        waitForElement(() => {
          return Array.from(document.querySelectorAll('main button, .grid button')).find(b => (b.textContent || '').includes('May'));
        }, (mayCard) => {
          mayCard.click();
        });
      }
    } else if (target === 'nvl') {
      if (currentMod === 'nvl') {
        window.triggerNavTab('dashboard');
        return;
      }
      if (currentMod === 'portal') {
        const nvlCard = Array.from(document.querySelectorAll('main button, .grid button')).find(b => (b.textContent || '').includes('Nguyên vật liệu'));
        if (nvlCard) nvlCard.click();
        return;
      }
      const doiBtn = Array.from(document.querySelectorAll('header button')).find(b => (b.textContent || '').includes('Phân hệ') || (b.textContent || '').includes('Đổi phân hệ'));
      if (doiBtn) {
        doiBtn.click();
        waitForElement(() => {
          return Array.from(document.querySelectorAll('main button, .grid button')).find(b => (b.textContent || '').includes('Nguyên vật liệu'));
        }, (nvlCard) => {
          nvlCard.click();
        });
      }
    } else if (target === 'congdoan') {
      if (currentMod === 'congdoan') {
        showToast('Bạn đang ở phân hệ QC Công đoạn');
        return;
      }
      if (currentMod === 'portal') {
        const cdCard = Array.from(document.querySelectorAll('main button, .grid button')).find(b => (b.textContent || '').includes('Công đoạn'));
        if (cdCard) cdCard.click();
        return;
      }
      if (currentMod === 'nvl') {
        const cdNav = Array.from(document.querySelectorAll('header nav button')).find(b => {
          const t = (b.textContent || '').toLowerCase();
          return t.includes('công đoạn') || t.includes('sợi') || t.includes('dệt');
        });
        if (cdNav) {
          cdNav.click();
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
      }
      const doiBtn = Array.from(document.querySelectorAll('header button')).find(b => (b.textContent || '').includes('Phân hệ') || (b.textContent || '').includes('Đổi phân hệ'));
      if (doiBtn) {
        doiBtn.click();
        waitForElement(() => {
          return Array.from(document.querySelectorAll('main button, .grid button')).find(b => (b.textContent || '').includes('Công đoạn'));
        }, (cdCard) => {
          cdCard.click();
        });
      }
    }
  };

  // Hiển thị Popup App Switcher
  function toggleAppSwitcher(e) {
    if (e) e.stopPropagation();
    let overlay = document.getElementById('app-switcher-modal');
    if (overlay) {
      overlay.remove();
      return;
    }

    const currentMod = getCurrentModule();
    const isMayActive = currentMod === 'may';
    const isCongDoanActive = currentMod === 'congdoan';
    const isNvlActive = currentMod === 'nvl';
    const isPortalActive = currentMod === 'portal';

    overlay = document.createElement('div');
    overlay.id = 'app-switcher-modal';
    overlay.className = 'app-switcher-overlay';
    overlay.innerHTML = `
      <div class="app-switcher-panel" onclick="event.stopPropagation()">
        <div class="app-switcher-header">
          <span>Hệ thống Nhà máy SAPHIA</span>
          <button type="button" class="text-slate-400 hover:text-slate-700 text-lg leading-none" onclick="document.getElementById('app-switcher-modal').remove()">&times;</button>
        </div>
        <div class="app-switcher-grid">
          <a href="#" class="app-switcher-item ${isNvlActive ? 'active' : ''}" onclick="window.switchAppModule('nvl'); return false;">
            <div class="app-switcher-icon">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"></path><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>
            </div>
            <span>QC Nguyên Vật Liệu</span>
          </a>
          <a href="#" class="app-switcher-item ${isCongDoanActive ? 'active' : ''}" onclick="window.switchAppModule('congdoan'); return false;">
            <div class="app-switcher-icon" style="background: #15803D; color: #fff;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"></rect><rect x="14" y="3" width="7" height="7"></rect><rect x="14" y="14" width="7" height="7"></rect><rect x="3" y="14" width="7" height="7"></rect></svg>
            </div>
            <span>QC Công Đoạn</span>
          </a>
          <a href="#" class="app-switcher-item ${isMayActive ? 'active' : ''}" onclick="window.switchAppModule('may'); return false;">
            <div class="app-switcher-icon" style="background: #7C3AED; color: #fff;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path></svg>
            </div>
            <span>QC May Gia Công</span>
          </a>
          <a href="#" class="app-switcher-item ${isPortalActive ? 'active' : ''}" onclick="window.switchAppModule('portal'); return false;">
            <div class="app-switcher-icon" style="background: #0095D9; color: #fff;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path><polyline points="9 22 9 12 15 12 15 22"></polyline></svg>
            </div>
            <span>Chọn Phân Hệ (Portal)</span>
          </a>
          <a href="https://saphia-bao-tri-v2.pages.dev" target="_blank" class="app-switcher-item" style="grid-column: span 2; border-color: #BAE6FD; background: #F0F9FF;">
            <div class="app-switcher-icon" style="background: #23265A; color: #FFF;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"></path></svg>
            </div>
            <span>Hệ Thống Quản Lý Bảo Trì (CMMS) &rarr;</span>
          </a>
        </div>
      </div>
    `;
    overlay.addEventListener('click', () => overlay.remove());
    document.body.appendChild(overlay);
  }
  window.toggleAppSwitcher = toggleAppSwitcher;

  // 4. Mobile Bottom Navigation Bar (Cố định đáy điện thoại)
  function setupMobileBottomNav() {
    if (document.getElementById('qc-bottom-nav')) return;

    const nav = document.createElement('nav');
    nav.id = 'qc-bottom-nav';
    nav.className = 'qc-mobile-bottom-nav no-print';
    nav.innerHTML = `
      <button type="button" class="qc-bottom-tab-btn" data-target="dashboard" onclick="triggerNavTab('dashboard')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
        <span>Tổng quan</span>
      </button>
      <button type="button" class="qc-bottom-tab-btn" data-target="nhap" onclick="triggerNavTab('nhap')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
        <span>Tạo phiếu</span>
      </button>
      <button type="button" class="qc-bottom-tab-btn" data-target="ds" onclick="triggerNavTab('ds')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"></line><line x1="8" y1="12" x2="21" y2="12"></line><line x1="8" y1="18" x2="21" y2="18"></line><line x1="3" y1="6" x2="3.01" y2="6"></line><line x1="3" y1="12" x2="3.01" y2="12"></line><line x1="3" y1="18" x2="3.01" y2="18"></line></svg>
        <span>DS Phiếu</span>
      </button>
      <button type="button" class="qc-bottom-tab-btn" data-target="caidat" onclick="triggerNavTab('caidat')">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>
        <span>Cài đặt</span>
      </button>
    `;
    document.body.appendChild(nav);
    updateBottomNavActiveState();
  }

  // Nhận diện chính xác mục nào đang active trên thanh taskbar
  function getBottomNavTarget() {
    const activeHeaderBtn = document.querySelector('header nav button.border-white, header nav button.active');
    if (!activeHeaderBtn) return null;
    const txt = (activeHeaderBtn.textContent || '').toLowerCase().trim();

    // 1. KIỂM TRA "DANH SÁCH" ĐẦU TIÊN
    if (txt.includes('danh sách')) {
      return 'ds';
    }

    // 2. KIỂM TRA "TẠO PHIẾU" / "NHẬP LIỆU"
    if (txt.includes('tạo phiếu') || txt.includes('nhập liệu') || (txt.includes('nhập') && !txt.includes('danh sách'))) {
      return 'nhap';
    }

    // 3. KIỂM TRA "CÀI ĐẶT"
    if (txt.includes('cài đặt')) {
      return 'caidat';
    }

    // 4. KIỂM TRA "TỔNG QUAN" / "DASHBOARD" / "TỔNG KẾT" / "TỔNG HỢP"
    if (txt.includes('dashboard') || txt.includes('tổng quan') || txt.includes('tổng kết') || txt.includes('tổng hợp')) {
      return 'dashboard';
    }

    return null;
  }

  function updateBottomNavActiveState(explicitTarget) {
    const target = typeof explicitTarget === 'string' ? explicitTarget : getBottomNavTarget();
    document.querySelectorAll('.qc-bottom-tab-btn').forEach(btn => {
      btn.classList.toggle('active', !!target && btn.dataset.target === target);
    });
  }

  // Điều hướng khi người dùng chạm tab ở thanh taskbar phía dưới
  window.triggerNavTab = function (tabKey) {
    updateBottomNavActiveState(tabKey);

    const navButtons = document.querySelectorAll('header nav button');
    let matchedBtn = null;

    for (const btn of navButtons) {
      const text = (btn.textContent || '').toLowerCase().trim();

      if (tabKey === 'ds' && text.includes('danh sách')) {
        matchedBtn = btn;
        break;
      }
      if (tabKey === 'nhap' && (text.includes('tạo phiếu') || text.includes('nhập liệu') || (text.includes('nhập') && !text.includes('danh sách')))) {
        matchedBtn = btn;
        break;
      }
      if (tabKey === 'caidat' && text.includes('cài đặt')) {
        matchedBtn = btn;
        break;
      }
      if (tabKey === 'dashboard' && (text.includes('dashboard') || text.includes('tổng quan') || text.includes('tổng kết') || text.includes('tổng hợp'))) {
        matchedBtn = btn;
        break;
      }
    }

    if (matchedBtn) {
      matchedBtn.click();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(updateBottomNavActiveState, 80);
      setTimeout(updateBottomNavActiveState, 220);
    } else {
      if (tabKey === 'caidat') {
        showToast('Mục Cài đặt chỉ dành cho Quản lý / Admin');
      } else if (tabKey === 'dashboard') {
        showToast('Chức năng Tổng quan không khả dụng ở màn hình này');
      }
      setTimeout(updateBottomNavActiveState, 100);
    }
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
        if (logo) unifiedCompanyLogo = logo;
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
        await window.storage.set('qcapp-settings', JSON.stringify(cd), true);

        if (logoBase64) {
          await window.storage.set('qcapp-logo', logoBase64);
          unifiedCompanyLogo = logoBase64;
        } else if (logoBase64 === '') {
          await window.storage.delete('qcapp-logo');
          unifiedCompanyLogo = null;
        }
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
          <button type="button" class="saphia-subtab-btn" data-may="xeploai">Quy tắc xếp loại A/B/C/D</button>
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
        (key === 'xeploai' && text.includes('xếp hạng theo fail')) ||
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
      updateBottomNavActiveState();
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
