/**
 * Navegación responsive, resaltado de sección activa y visibilidad progresiva
 * del botón flotante de WhatsApp (en móvil aparece solo tras hacer scroll fuera de la portada).
 */

export function initNavigation() {
  const menuToggle = document.getElementById('menu-toggle');
  const mobileNav = document.getElementById('mobile-nav');
  const fab = document.getElementById('fab-wa-btn');
  const hero = document.getElementById('inicio');
  const navLinks = [...document.querySelectorAll('[data-nav-link]')];
  const mobileQuery = window.matchMedia('(max-width: 767px)');

  let isHeroInView = true;
  let isModalHidden = false;

  function setMenuOpen(open) {
    mobileNav.setAttribute('data-open', String(open));
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.textContent = open ? 'Cerrar' : 'Menú';
  }

  function updateFabVisibility() {
    const scrolledPastHero = !isHeroInView || window.scrollY > 240;
    const shouldShow = mobileQuery.matches ? scrolledPastHero : true;
    const effectiveVisible = shouldShow && !isModalHidden;

    fab.setAttribute('data-visible', String(shouldShow));
    fab.setAttribute('data-modal-hidden', String(isModalHidden));
    fab.setAttribute('aria-hidden', String(!effectiveVisible));
    fab.tabIndex = effectiveVisible ? 0 : -1;
  }

  menuToggle.addEventListener('click', () => {
    setMenuOpen(mobileNav.getAttribute('data-open') !== 'true');
  });

  mobileNav.querySelectorAll('a, button').forEach((el) => {
    el.addEventListener('click', () => setMenuOpen(false));
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mobileNav.getAttribute('data-open') === 'true') {
      setMenuOpen(false);
      menuToggle.focus();
    }
  });

  // Observa la portada para activar el botón flotante al bajar en móvil
  if (typeof IntersectionObserver === 'function' && hero) {
    const heroObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          isHeroInView = entry.isIntersecting;
        }
        updateFabVisibility();
      },
      { threshold: 0.12 }
    );
    heroObserver.observe(hero);
  }

  window.addEventListener(
    'scroll',
    () => {
      if (hero) {
        const rect = hero.getBoundingClientRect();
        isHeroInView = rect.bottom > 100;
      }
      updateFabVisibility();
    },
    { passive: true }
  );

  if (typeof mobileQuery.addEventListener === 'function') {
    mobileQuery.addEventListener('change', updateFabVisibility);
  } else {
    window.addEventListener('resize', updateFabVisibility, { passive: true });
  }

  // Resaltado discreto de la sección activa en navegación
  const sectionIds = [
    'colecciones',
    'catalogo',
    'armar-ramo',
    'cuidar-flores',
    'nosotros',
    'politicas-faq',
    'sucursales',
    'contacto',
  ];
  if (typeof IntersectionObserver === 'function') {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        if (!visible) return;
        const activeId = visible.target.id;
        for (const link of navLinks) {
          if (link.dataset.navLink === activeId) {
            link.setAttribute('aria-current', 'location');
          } else {
            link.removeAttribute('aria-current');
          }
        }
      },
      { rootMargin: '-30% 0px -55% 0px' }
    );

    for (const id of sectionIds) {
      const section = document.getElementById(id);
      if (section) sectionObserver.observe(section);
    }
  }

  updateFabVisibility();

  return {
    setModalHidden(hidden) {
      isModalHidden = Boolean(hidden);
      updateFabVisibility();
    },
  };
}
