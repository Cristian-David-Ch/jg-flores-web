/**
 * Punto de entrada de la página web pública — v0.5.0 (Bloques 1–3).
 */

import { resolveCatalogMode, resolveRuntimeConfig } from './config/env.js?v=49e8e2e6';
import {
  buildGeneralWhatsAppPayload,
  buildOrderClaritySummary,
  buildProductWhatsAppPayload,
  getBranches,
  getDeliveryModes,
  isValidWhatsAppNumber,
  loadCatalog,
} from './services/catalogService.js?v=49e8e2e6';
import { createFavoritesStore } from './services/favoritesService.js?v=49e8e2e6';
import { syncSeoMetadata } from './services/seoService.js?v=49e8e2e6';
import { createWhatsAppIcon } from './ui/illustrations.js?v=49e8e2e6';
import { initCatalogView, initFeaturedPreview } from './ui/catalogView.js?v=49e8e2e6';
import { initModals } from './ui/modalView.js?v=49e8e2e6';
import { renderBranches, renderValueProps } from './ui/branchesView.js?v=49e8e2e6';
import { initNavigation } from './ui/navigation.js?v=49e8e2e6';
import {
  initHeroSlider,
  initScrollProgress,
  initScrollReveal,
  renderCollectionsStrip,
} from './ui/motionView.js?v=49e8e2e6';
import { initBouquetBuilder } from './ui/bouquetBuilderView.js?v=49e8e2e6';
import { initCareGuide } from './ui/careGuideView.js?v=49e8e2e6';
import { renderTrustSection } from './ui/trustView.js?v=49e8e2e6';

const GENERAL_WA_BUTTON_IDS = [
  'header-wa-btn',
  'mobile-wa-btn',
  'hero-wa-btn',
  'contact-wa-btn',
  'fab-wa-btn',
  'dock-wa-btn',
];

function createNotifier() {
  const toastEl = document.getElementById('toast');
  let timer = null;

  return function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.setAttribute('data-visible', 'true');
    clearTimeout(timer);
    timer = setTimeout(() => {
      toastEl.setAttribute('data-visible', 'false');
    }, 2600);
  };
}

function hydrateBrand(catalog, catalogMode, branchCount) {
  const setText = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };

  setText('brand-name', catalog.brand.brandName);
  setText('brand-monogram', catalog.brand.monogram);
  setText('hero-title', catalog.brand.brandName);
  setText('hero-tagline', catalog.brand.tagline);
  setText('footer-brand', catalog.brand.brandName);

  if (catalog.brand.theme) {
    document.documentElement.setAttribute('data-theme', catalog.brand.theme);
  }

  const branchLabel = branchCount === 1
    ? 'Cobertura desde 1 sucursal'
    : `Cobertura desde ${branchCount} sucursales`;
  setText('marquee-branches-primary', branchLabel);
  setText('marquee-branches-clone', branchLabel);

  const banner = document.getElementById('mock-banner');
  const footerNote = document.getElementById('footer-note');

  if (banner) {
    if (catalogMode.showMockBanner) {
      banner.textContent = catalogMode.bannerText;
      banner.hidden = false;
    } else {
      banner.hidden = true;
    }
  }

  if (footerNote) {
    footerNote.textContent = catalogMode.footerText;
  }
}

function setGeneralWhatsAppButtonsState(allowed) {
  for (const id of GENERAL_WA_BUTTON_IDS) {
    const button = document.getElementById(id);
    if (!button) continue;
    button.disabled = !allowed;
    button.setAttribute('aria-disabled', String(!allowed));
  }
}

function wireGeneralWhatsAppButtons(catalog, onRequestWhatsApp) {
  for (const id of GENERAL_WA_BUTTON_IDS) {
    const button = document.getElementById(id);
    if (!button) continue;
    button.onclick = () => {
      onRequestWhatsApp(buildGeneralWhatsAppPayload(catalog), button);
    };
  }
}

function showLoadError(error, onRetry) {
  const mainEl = document.getElementById('contenido-principal');
  if (mainEl) mainEl.setAttribute('aria-busy', 'false');

  const errorBox = document.getElementById('catalog-error');
  if (errorBox) {
    errorBox.hidden = false;
    errorBox.className = 'load-error';

    const copy = document.createElement('p');
    copy.textContent = `No se pudo cargar el catálogo (${error.message}). Verifica tu conexión o intenta de nuevo.`;

    const retryBtn = document.createElement('button');
    retryBtn.type = 'button';
    retryBtn.id = 'catalog-retry-btn';
    retryBtn.className = 'btn btn--primary btn--compact';
    retryBtn.textContent = 'Reintentar carga';
    retryBtn.addEventListener('click', onRetry);

    errorBox.replaceChildren(copy, retryBtn);
  }

  const tagline = document.getElementById('hero-tagline');
  if (tagline) tagline.textContent = 'La información del catálogo no está disponible temporalmente.';

  const counter = document.getElementById('catalog-counter');
  if (counter) counter.textContent = 'Catálogo no disponible';

  const builderSubtitle = document.getElementById('builder-preview-subtitle');
  if (builderSubtitle) builderSubtitle.textContent = 'Configurador temporalmente no disponible.';

  const builderTotal = document.getElementById('builder-total');
  if (builderTotal) builderTotal.textContent = 'Pendiente';

  const fallbackContainers = [
    ['catalog-grid', 'Usa el botón "Reintentar carga" en la parte superior para volver a consultar el catálogo.'],
    ['home-featured-grid', 'Usa el botón "Reintentar carga" en la parte superior para ver los arreglos destacados.'],
    ['branches-grid', 'Usa el botón "Reintentar carga" para consultar las sucursales y horarios.'],
    ['care-steps-grid', 'Usa el botón "Reintentar carga" para cargar la guía de cuidado floral.'],
  ];
  for (const [id, message] of fallbackContainers) {
    const node = document.getElementById(id);
    if (!node) continue;
    const fallback = document.createElement('p');
    fallback.className = 'module-pending';
    fallback.textContent = message;
    node.replaceChildren(fallback);
  }

  setGeneralWhatsAppButtonsState(false);
}

function clearLoadError() {
  const errorBox = document.getElementById('catalog-error');
  if (errorBox) {
    errorBox.hidden = true;
    errorBox.replaceChildren();
  }
}

async function init() {
  const runtimeConfig = resolveRuntimeConfig({ dataset: document.documentElement.dataset });
  const showToast = createNotifier();
  const navigation = initNavigation();
  const mainEl = document.getElementById('contenido-principal');

  let activeFavoritesStore = createFavoritesStore('jg-flores');
  let catalogView = { syncFavoritesUI() {}, selectCategory() {} };
  let featuredPreview = { syncFavoritesUI() {} };

  const modals = initModals({
    onModalToggle: (isOpen) => navigation.setModalHidden(isOpen),
    onNotify: showToast,
    favoritesStore: activeFavoritesStore,
    onFavoritesChange: () => {
      catalogView.syncFavoritesUI();
      featuredPreview.syncFavoritesUI();
    },
  });

  initScrollProgress();

  const fab = document.getElementById('fab-wa-btn');
  if (fab) {
    fab.replaceChildren(createWhatsAppIcon(26));
  }

  const dockWaBtn = document.getElementById('dock-wa-btn');
  if (dockWaBtn) {
    dockWaBtn.replaceChildren(createWhatsAppIcon(26));
  }

  async function bootstrap() {
    clearLoadError();
    if (mainEl) mainEl.setAttribute('aria-busy', 'true');

    try {
      const catalog = await loadCatalog(runtimeConfig.catalogUrl);
      const catalogMode = resolveCatalogMode(catalog, runtimeConfig.env);
      const branches = getBranches(catalog);
      const hasValidBrandPhone = isValidWhatsAppNumber(catalog.brand?.whatsappNumber);
      const whatsappAllowed = !catalogMode.mismatch && hasValidBrandPhone;

      activeFavoritesStore = createFavoritesStore(catalog.businessId || catalog.tenantId || 'jg-flores');
      modals.setFavoritesStore(activeFavoritesStore);
      modals.setWhatsAppAllowed(whatsappAllowed);
      setGeneralWhatsAppButtonsState(whatsappAllowed);

      hydrateBrand(catalog, catalogMode, branches.length);
      syncSeoMetadata(catalog, { isMockData: catalogMode.isMockData });

      const flowCoverageEl = document.getElementById('order-flow-coverage');
      if (flowCoverageEl) {
        const clarity = buildOrderClaritySummary(catalog, { deliveryType: 'domicilio' });
        const modes = getDeliveryModes(catalog);
        const modeSummary = modes.map((m) => (m.note ? `${m.label}: ${m.note}` : m.label)).join(' · ');
        flowCoverageEl.textContent = `${modeSummary} — Cobertura: ${clarity.coverageText}`;
      }

      const requestWhatsApp = (payload, triggerEl) => {
        modals.triggerWhatsAppAction(payload, triggerEl, catalogMode.isMockData, {
          liveTest: catalogMode.allowLiveWhatsApp,
        });
      };

      wireGeneralWhatsAppButtons(catalog, requestWhatsApp);

      const hasFullCatalog = Boolean(document.getElementById('catalog-grid'));
      let collectionsStrip = { setActiveCategory() {} };

      const navigateToCategory = (categoryId) => {
        if (hasFullCatalog) {
          catalogView.selectCategory(categoryId, { scrollToCatalog: true });
          return;
        }
        window.location.assign(
          `${runtimeConfig.basePath}catalogo/?categoria=${encodeURIComponent(categoryId)}`
        );
      };

      catalogView = initCatalogView({
        catalog,
        onSelectProduct: (product, triggerEl) => modals.openProductModal(catalog, product, triggerEl),
        onRequestWhatsApp: requestWhatsApp,
        onCategoryChange: (categoryId) => collectionsStrip.setActiveCategory(categoryId),
        onNotify: showToast,
        favoritesStore: activeFavoritesStore,
        whatsappAllowed,
      });

      featuredPreview = initFeaturedPreview({
        catalog,
        onSelectProduct: (product, triggerEl) => modals.openProductModal(catalog, product, triggerEl),
        onRequestWhatsApp: requestWhatsApp,
        onNotify: showToast,
        favoritesStore: activeFavoritesStore,
        whatsappAllowed,
      });

      collectionsStrip = renderCollectionsStrip({
        catalog,
        onSelectCategory: navigateToCategory,
      });

      initHeroSlider({
        catalog,
        onConsultProduct: (product, triggerEl) => {
          requestWhatsApp(buildProductWhatsAppPayload(catalog, product), triggerEl);
        },
        onExploreCategory: navigateToCategory,
      });

      initBouquetBuilder({
        catalog,
        onRequestWhatsApp: requestWhatsApp,
        onNotify: showToast,
        whatsappAllowed,
      });

      initCareGuide({ catalog });
      renderValueProps(catalog.valueProps || []);
      renderTrustSection({ catalog, basePath: runtimeConfig.basePath });

      renderBranches({
        catalog,
        branches,
        onRequestWhatsApp: requestWhatsApp,
        onNotify: showToast,
        whatsappAllowed: !catalogMode.mismatch,
      });

      initScrollReveal();
      if (mainEl) mainEl.setAttribute('aria-busy', 'false');
    } catch (error) {
      showLoadError(error, () => {
        bootstrap();
      });
    }
  }

  await bootstrap();
}

init();
