/**
 * Módulo de movimiento fluido, barra de progreso de scroll, Hero Slider táctil
 * y carrusel deslizable de colecciones.
 * 100% DOM seguro (sin innerHTML sobre datos dinámicos) y respetuoso de prefers-reduced-motion.
 */

import {
  formatPriceCOP,
  getCategorySummaries,
  getFeaturedProducts,
} from '../services/catalogService.js?v=49e8e2e6';
import { createProductMedia } from './illustrations.js?v=49e8e2e6';
import { attachCircularWave, playCircularReveal } from './microInteractions.js?v=49e8e2e6';

const AUTOPLAY_MS = 5500;

function prefersReducedMotion() {
  return typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Actualiza la barra superior dorada de progreso y el estado elevado del header al hacer scroll.
 */
export function initScrollProgress() {
  const bar = document.getElementById('scroll-progress');
  const header = document.querySelector('.site-header');
  let ticking = false;

  function update() {
    const doc = document.documentElement;
    const maxScroll = Math.max(doc.scrollHeight - window.innerHeight, 1);
    const ratio = Math.min(Math.max(window.scrollY / maxScroll, 0), 1);
    if (bar) {
      bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
    }
    if (header) {
      header.setAttribute('data-scrolled', String(window.scrollY > 24));
    }
    ticking = false;
  }

  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true }
  );

  window.addEventListener('resize', update, { passive: true });
  update();
}

/**
 * Revela elementos .reveal-on-scroll con suavidad a medida que entran en la pantalla.
 */
export function initScrollReveal() {
  const targets = [...document.querySelectorAll('.reveal-on-scroll')];
  if (targets.length === 0) return;

  if (prefersReducedMotion() || typeof IntersectionObserver !== 'function') {
    targets.forEach((el) => el.classList.add('is-revealed'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.08, rootMargin: '0px 0px -40px 0px' }
  );

  targets.forEach((el) => observer.observe(el));
}

/**
 * Hero Slider automático y táctil construido desde los arreglos destacados del catálogo.
 */
export function initHeroSlider({ catalog, onConsultProduct, onExploreCategory }) {
  const root = document.getElementById('hero-slider');
  const slidesBox = document.getElementById('hero-slides');
  const dotsBox = document.getElementById('slider-dots');
  const prevBtn = document.getElementById('slider-prev');
  const nextBtn = document.getElementById('slider-next');
  const pauseBtn = document.getElementById('slider-pause');

  const items = getFeaturedProducts(catalog);
  const categoryMap = new Map(catalog.categories.map((cat) => [cat.id, cat.name]));

  if (!root || !slidesBox) return;

  if (items.length === 0) {
    const pending = document.createElement('p');
    pending.className = 'module-pending';
    pending.textContent = 'Destacados pendientes de configuración en el catálogo.';
    slidesBox.replaceChildren(pending);
    dotsBox.replaceChildren();
    if (prevBtn) prevBtn.disabled = true;
    if (nextBtn) nextBtn.disabled = true;
    if (pauseBtn) pauseBtn.disabled = true;
    return;
  }

  let current = 0;
  let userPaused = prefersReducedMotion();
  let hoverPaused = false;
  let timer = null;
  let touchStartX = null;

  slidesBox.replaceChildren();
  dotsBox.replaceChildren();

  const slideEls = items.map((product, index) => {
    const slide = document.createElement('article');
    slide.className = 'hero-slide';
    slide.setAttribute('data-active', String(index === 0));
    slide.setAttribute('aria-hidden', String(index !== 0));

    const media = document.createElement('div');
    media.className = product.image?.url
      ? 'hero-slide-media hero-slide-media--photo'
      : 'hero-slide-media';
    media.append(createProductMedia(product, { eager: index === 0 }));

    const body = document.createElement('div');
    body.className = 'hero-slide-body';

    const chip = document.createElement('span');
    chip.className = 'category-chip';
    chip.textContent = categoryMap.get(product.categoryId) || 'Destacado';

    const title = document.createElement('h2');
    title.className = 'hero-slide-title';
    title.textContent = product.name;

    const desc = document.createElement('p');
    desc.className = 'hero-slide-desc';
    desc.textContent = product.shortDescription;

    const footer = document.createElement('div');
    footer.className = 'hero-slide-footer';

    const price = document.createElement('span');
    price.className = 'product-price tabular';
    price.textContent = formatPriceCOP(product.price);

    const actions = document.createElement('div');
    actions.style.display = 'flex';
    actions.style.flexWrap = 'wrap';
    actions.style.gap = '0.5rem';

    const exploreBtn = document.createElement('button');
    exploreBtn.type = 'button';
    exploreBtn.className = 'btn btn--secondary btn--compact';
    exploreBtn.textContent = 'Ver colección';
    exploreBtn.addEventListener('click', () => onExploreCategory(product.categoryId));

    const waBtn = document.createElement('button');
    waBtn.type = 'button';
    waBtn.className = 'btn btn--whatsapp btn--compact';
    waBtn.textContent = 'Pedir';
    waBtn.addEventListener('click', () => onConsultProduct(product, waBtn));

    actions.append(exploreBtn, waBtn);
    footer.append(price, actions);
    body.append(chip, title, desc, footer);
    slide.append(media, body);
    slidesBox.append(slide);
    return slide;
  });

  const dotEls = items.map((product, index) => {
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.className = 'slider-dot';
    dot.setAttribute('role', 'tab');
    dot.setAttribute('aria-selected', String(index === 0));
    dot.tabIndex = index === 0 ? 0 : -1;
    dot.setAttribute('aria-label', `Ver destacado ${index + 1}: ${product.name}`);
    dot.addEventListener('click', () => goTo(index));
    dot.addEventListener('keydown', (event) => {
      let nextIndex = -1;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % items.length;
      else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + items.length) % items.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = items.length - 1;
      if (nextIndex === -1) return;
      event.preventDefault();
      goTo(nextIndex, { focusDot: true });
    });
    dotsBox.append(dot);
    return dot;
  });

  function syncPauseState() {
    const paused = userPaused || hoverPaused;
    root.setAttribute('data-paused', String(paused));
    pauseBtn.setAttribute('aria-pressed', String(userPaused));
    pauseBtn.textContent = userPaused ? 'Reanudar' : 'Pausar';
  }

  function scheduleNext() {
    clearInterval(timer);
    if (userPaused || hoverPaused || items.length < 2) return;
    timer = setInterval(() => goTo(current + 1), AUTOPLAY_MS);
  }

  let hasRenderedOnce = false;

  function goTo(index, { focusDot = false } = {}) {
    current = (index + items.length) % items.length;
    slideEls.forEach((el, idx) => {
      const active = idx === current;
      el.setAttribute('data-active', String(active));
      el.setAttribute('aria-hidden', String(!active));
      if (!active) {
        el.classList.remove('circular-reveal');
      }
      el.querySelectorAll('button').forEach((btn) => {
        btn.tabIndex = active ? 0 : -1;
      });
    });
    if (hasRenderedOnce && slideEls[current]) {
      playCircularReveal(slideEls[current], 50, 50);
    }
    hasRenderedOnce = true;
    dotEls.forEach((dot, idx) => {
      const selected = idx === current;
      dot.setAttribute('aria-selected', String(selected));
      dot.tabIndex = selected ? 0 : -1;
    });
    if (focusDot && dotEls[current]) {
      dotEls[current].focus();
    }
    scheduleNext();
  }

  prevBtn.addEventListener('click', () => goTo(current - 1));
  nextBtn.addEventListener('click', () => goTo(current + 1));
  pauseBtn.addEventListener('click', () => {
    userPaused = !userPaused;
    syncPauseState();
    scheduleNext();
  });

  root.addEventListener('mouseenter', () => {
    hoverPaused = true;
    syncPauseState();
    clearInterval(timer);
  });

  root.addEventListener('mouseleave', () => {
    hoverPaused = false;
    syncPauseState();
    scheduleNext();
  });

  // Soporte táctil swipe en celulares
  root.addEventListener(
    'touchstart',
    (event) => {
      touchStartX = event.changedTouches[0]?.clientX ?? null;
    },
    { passive: true }
  );

  root.addEventListener(
    'touchend',
    (event) => {
      if (touchStartX === null) return;
      const endX = event.changedTouches[0]?.clientX ?? touchStartX;
      const delta = endX - touchStartX;
      touchStartX = null;
      if (Math.abs(delta) >= 45) {
        goTo(delta < 0 ? current + 1 : current - 1);
      }
    },
    { passive: true }
  );

  goTo(0);
  syncPauseState();
}

/**
 * Carrusel horizontal deslizable de colecciones/categorías con resumen de precios COP.
 */
export function renderCollectionsStrip({ catalog, onSelectCategory }) {
  const track = document.getElementById('collections-track');
  if (!track) return { setActiveCategory() {} };

  const summaries = getCategorySummaries(catalog);
  track.replaceChildren();

  const cardEls = summaries.map((cat) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'collection-card';
    btn.dataset.categoryId = cat.id;
    btn.setAttribute('aria-pressed', 'false');
    attachCircularWave(btn);

    const thumb = document.createElement('span');
    thumb.className = cat.image?.url
      ? 'collection-thumb collection-thumb--photo'
      : 'collection-thumb';
    thumb.append(createProductMedia({
      illustrationType: cat.illustrationType,
      image: cat.image,
      name: cat.name,
    }));

    const info = document.createElement('span');
    info.className = 'collection-info';

    const name = document.createElement('span');
    name.className = 'collection-name';
    name.textContent = cat.name;

    const meta = document.createElement('span');
    meta.className = 'collection-meta tabular';
    const countLabel = cat.count === 1 ? '1 arreglo' : `${cat.count} arreglos`;
    meta.textContent = cat.minPrice !== null
      ? `${countLabel} · Desde ${formatPriceCOP(cat.minPrice)}`
      : countLabel;

    info.append(name, meta);
    btn.append(thumb, info);

    btn.addEventListener('click', () => {
      onSelectCategory(cat.id);
    });

    track.append(btn);
    return btn;
  });

  return {
    setActiveCategory(categoryId) {
      for (const el of cardEls) {
        el.setAttribute('aria-pressed', String(el.dataset.categoryId === categoryId));
      }
    },
  };
}
