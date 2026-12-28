/**
 * Punto de entrada de la página web pública — Parte 1 (Fase 3 dinámica).
 */

import {
  buildGeneralWhatsAppPayload,
  buildProductWhatsAppPayload,
  getBranches,
  loadCatalog,
} from './services/catalogService.js';
import { createWhatsAppIcon } from './ui/illustrations.js';
import { initCatalogView } from './ui/catalogView.js';
import { initModals } from './ui/modalView.js';
import { renderBranches, renderValueProps } from './ui/branchesView.js';
import { initNavigation } from './ui/navigation.js';
import {
  initHeroSlider,
  initScrollProgress,
  initScrollReveal,
  renderCollectionsStrip,
} from './ui/motionView.js';
import { initBouquetBuilder } from './ui/bouquetBuilderView.js';
import { initCareGuide } from './ui/careGuideView.js';

const DEFAULT_CATALOG_URL = './data/catalog.mock.json';

function createNotifier() {
  const toastEl = document.getElementById('toast');
  let timer = null;

  return function showToast(message) {
    toastEl.textContent = message;
    toastEl.setAttribute('data-visible', 'true');
    clearTimeout(timer);
    timer = setTimeout(() => {
      toastEl.setAttribute('data-visible', 'false');
    }, 2600);
  };
}

function hydrateBrand(catalog) {
  document.getElementById('brand-name').textContent = catalog.brand.brandName;
  document.getElementById('brand-monogram').textContent = catalog.brand.monogram;
  document.getElementById('hero-title').textContent = catalog.brand.brandName;
  document.getElementById('hero-tagline').textContent = catalog.brand.tagline;
  document.getElementById('footer-brand').textContent = catalog.brand.brandName;

  if (catalog.brand.theme) {
    document.documentElement.setAttribute('data-theme', catalog.brand.theme);
  }

  const banner = document.getElementById('mock-banner');
  const footerNote = document.getElementById('footer-note');

  if (catalog.isMockData) {
    banner.textContent =
      catalog.notice || 'Datos de prueba ficticios. No corresponden a precios ni teléfonos reales.';
    banner.hidden = false;
    footerNote.textContent = catalog.brand?.whatsappLiveTest === true
      ? 'Precios y sedes ficticias (isMockData: true) · WhatsApp en prueba en vivo.'
      : 'Precios, teléfonos y sedes ficticias (isMockData: true).';
  } else {
    banner.hidden = true;
    footerNote.textContent = 'Atención directa por WhatsApp.';
  }
}

function wireGeneralWhatsAppButtons(catalog, onRequestWhatsApp) {
  const ids = ['header-wa-btn', 'mobile-wa-btn', 'hero-wa-btn', 'contact-wa-btn', 'fab-wa-btn'];
  for (const id of ids) {
    const button = document.getElementById(id);
    if (!button) continue;
    button.addEventListener('click', () => {
      onRequestWhatsApp(buildGeneralWhatsAppPayload(catalog), button);
    });
  }
}

function showLoadError(error) {
  const errorBox = document.getElementById('catalog-error');
  errorBox.hidden = false;
  errorBox.className = 'load-error';
  errorBox.textContent = `No se pudo cargar el catálogo (${error.message}). Si estás abriendo este archivo localmente, usa un servidor HTTP como Live Server en VS Code.`;

  document.getElementById('hero-tagline').textContent =
    'La información del catálogo no está disponible temporalmente.';
  document.getElementById('catalog-counter').textContent = 'Catálogo no disponible';
}

async function init() {
  const showToast = createNotifier();
  const navigation = initNavigation();
  const modals = initModals({
    onModalToggle: (isOpen) => navigation.setModalHidden(isOpen),
    onNotify: showToast,
  });

  initScrollProgress();

  const fab = document.getElementById('fab-wa-btn');
  fab.replaceChildren(createWhatsAppIcon(26));

  try {
    const catalog = await loadCatalog(DEFAULT_CATALOG_URL);
    const isMockData = catalog.isMockData === true;

    hydrateBrand(catalog);

    const requestWhatsApp = (payload, triggerEl) => {
      modals.triggerWhatsAppAction(payload, triggerEl, isMockData, {
        liveTest: catalog.brand?.whatsappLiveTest === true,
      });
    };

    wireGeneralWhatsAppButtons(catalog, requestWhatsApp);

    let collectionsStrip = { setActiveCategory() {} };

    const catalogView = initCatalogView({
      catalog,
      onSelectProduct: (product, triggerEl) => modals.openProductModal(catalog, product, triggerEl),
      onRequestWhatsApp: requestWhatsApp,
      onCategoryChange: (categoryId) => collectionsStrip.setActiveCategory(categoryId),
    });

    collectionsStrip = renderCollectionsStrip({
      catalog,
      onSelectCategory: (categoryId) => catalogView.selectCategory(categoryId, { scrollToCatalog: true }),
    });

    initHeroSlider({
      catalog,
      onConsultProduct: (product, triggerEl) => {
        requestWhatsApp(buildProductWhatsAppPayload(catalog, product), triggerEl);
      },
      onExploreCategory: (categoryId) => catalogView.selectCategory(categoryId, { scrollToCatalog: true }),
    });

    initBouquetBuilder({
      catalog,
      onRequestWhatsApp: requestWhatsApp,
      onNotify: showToast,
    });

    initCareGuide({ catalog });

    renderValueProps(catalog.valueProps || []);

    renderBranches({
      catalog,
      branches: getBranches(catalog),
      onRequestWhatsApp: requestWhatsApp,
      onNotify: showToast,
    });

    initScrollReveal();
  } catch (error) {
    showLoadError(error);
  }
}

init();
