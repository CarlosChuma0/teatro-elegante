// =====================
// UTILIDADES / TRACKING (con GA4 si está disponible)
// =====================
function trackEvent(name, params = {}) {
  if (window.gtag) {
    gtag('event', name, params);
  } else {
    // Fallback en local o si GA4 todavía no cargó
    console.log('[trackEvent]', name, params);
  }
}
// Delegación global para cualquier elemento con data-track
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-track]');
  if (!el) return;
  const name = el.getAttribute('data-track');
  const show = el.getAttribute('data-show');
  trackEvent(name, show ? { item_id: show } : {});
});

// =====================
// NAV PRINCIPAL
// =====================
const navigationToggle = document.getElementById('navigationToggle');
const navigationMenu = document.getElementById('navigationMenu');
const navigation = document.getElementById('mainNavigation');
const htmlEl = document.documentElement;

// Helpers
const lockScroll = () => htmlEl.classList.add('is-nav-open');       // en CSS: .is-nav-open{overflow:hidden}
const unlockScroll = () => htmlEl.classList.remove('is-nav-open');

function closeMobileMenu() {
  if (!navigationToggle || !navigationMenu) return;
  navigationToggle.setAttribute('aria-expanded', 'false');
  navigationMenu.classList.remove('navigation__menu--active');
  navigationToggle.setAttribute('aria-label', 'Abrir menú de navegación');
  unlockScroll();
}

function openMobileMenu() {
  if (!navigationToggle || !navigationMenu) return;
  navigationToggle.setAttribute('aria-expanded', 'true');
  navigationMenu.classList.add('navigation__menu--active');
  navigationToggle.setAttribute('aria-label', 'Cerrar menú de navegación');
  lockScroll();
}

// Toggle mobile menu
if (navigationToggle && navigationMenu) {
  navigationToggle.addEventListener('click', function () {
    const isExpanded = this.getAttribute('aria-expanded') === 'true';
    isExpanded ? closeMobileMenu() : openMobileMenu();
  });
}

// Close mobile menu when clicking outside
document.addEventListener('click', function (event) {
  const isClickInsideNav = navigation?.contains(event.target);
  const isMenuActive = navigationMenu?.classList.contains('navigation__menu--active');
  if (!isClickInsideNav && isMenuActive && window.innerWidth <= 767) {
    closeMobileMenu();
  }
});

// Close mobile menu when resizing to desktop
let resizeTimer;
window.addEventListener('resize', function () {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(function () {
    if (window.innerWidth > 767) {
      closeMobileMenu();
    }
  }, 200);
});

// Add scrolled state for elevated navigation (throttled)
let lastY = 0;
window.addEventListener('scroll', function () {
  const y = window.pageYOffset || document.documentElement.scrollTop;
  if (Math.abs(y - lastY) < 8) return; // throttle simple
  lastY = y;
  if (y > 20) {
    navigation?.classList.add('navigation--scrolled');
  } else {
    navigation?.classList.remove('navigation--scrolled');
  }
}, { passive: true });

// Close mobile menu with Escape key
document.addEventListener('keydown', function (event) {
  if (event.key === 'Escape' && navigationMenu?.classList.contains('navigation__menu--active')) {
    closeMobileMenu();
    navigationToggle?.focus();
  }
});

// Marcar link activo (header + footer) según página
(function markActiveLinks() {
  const current = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  const allLinks = document.querySelectorAll('.navigation__link, .footer-nav-link, .navigation__cta');
  allLinks.forEach(a => {
    const href = (a.getAttribute('href') || '').toLowerCase();
    if (!href || href === '#') return;
    if (href === current || (current === '' && href === 'index.html')) {
      a.classList.add('is-active');
    }
  });
})();

// =====================
// CALENDARIO (si existe) + accesibilidad
// =====================
const calendarDays = document.querySelectorAll('.calendar-day');
if (calendarDays.length) {
  calendarDays.forEach(day => {
    day.setAttribute('tabindex', '0');
    day.addEventListener('click', () => {
      calendarDays.forEach(d => d.classList.remove('active'));
      day.classList.add('active');
      trackEvent('calendar_select_day', { day: day.querySelector('.day-number')?.textContent?.trim() });
    });
    day.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        day.click();
      }
    });
  });
}

// =====================
// GALERÍA (parallax simple, respeta reduced-motion)
// =====================
const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const galleryHero = document.querySelector('.gallery-hero img');
if (galleryHero && !reduceMotion) {
  window.addEventListener('scroll', () => {
    const scrolled = window.pageYOffset || document.documentElement.scrollTop;
    const rect = galleryHero.getBoundingClientRect();
    const top = rect.top + scrolled;
    const translateY = (scrolled - top) * 0.3;
    if (scrolled > top - window.innerHeight && scrolled < top + galleryHero.offsetHeight) {
      galleryHero.style.transform = `translateY(${Math.min(translateY, 50)}px)`;
    }
  }, { passive: true });
}

// =====================
// BENTO CARDS Y BOTONES CTA (sin estilos inline)
// =====================
const bentoCards = document.querySelectorAll('.bento-card');
bentoCards.forEach(card => {
  card.addEventListener('mouseenter', () => card.classList.add('is-hover'));
  card.addEventListener('mouseleave', () => card.classList.remove('is-hover'));
});

const ctaButtons = document.querySelectorAll('.btn-primary');
ctaButtons.forEach(button => {
  button.addEventListener('mousedown', () => button.classList.add('is-press'));
  button.addEventListener('mouseup',   () => button.classList.remove('is-press'));
  button.addEventListener('mouseleave',() => button.classList.remove('is-press'));
});

// =====================
// FOOTER ANIMADO
// =====================
(function () {
  const footerSection = document.getElementById('footer-main');
  if (!footerSection) return;

  const columns = footerSection.querySelectorAll('.footer-column');

  if (reduceMotion) {
    // sin animación si el usuario lo pidió
    columns.forEach((c) => {
      c.style.opacity = '1';
      c.style.transform = 'none';
    });
    return;
  }

  const footerObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
        footerObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

  columns.forEach((column, index) => {
    column.style.opacity = '0';
    column.style.transform = 'translateY(1.5rem)';
    column.style.transition = `opacity 0.6s cubic-bezier(0.4, 0, 0.2, 1) ${index * 0.1}s, transform 0.6s cubic-bezier(0.4, 0, 0.2, 1) ${index * 0.1}s`;
    footerObserver.observe(column);
  });

  // Social logs mínimos
  const socialLinks = footerSection.querySelectorAll('.footer-social-link');
  socialLinks.forEach(link => {
    link.addEventListener('click', () => {
      const platform = link.getAttribute('aria-label');
      trackEvent('social_click', { platform });
    });
  });
})();
