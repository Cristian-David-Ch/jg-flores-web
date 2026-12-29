/**
 * Controlador de modales accesibles (detalle de producto y vista previa segura de WhatsApp).
 * Incluye bloqueo de scroll, cierre con Escape/fondo, trampa de foco Tab (incl. select/textarea),
 * restauración de foco, favoritos, pedido rápido y productos relacionados.
 */

import {
  buildOrderClaritySummary,
  buildProductWhatsAppPayload,
  formatPriceCOP,
  getBranches,
  getDeliveryModes,
  getRelatedProducts,
  isValidWhatsAppNumber,
} from '../services/catalogService.js?v=49e8e2e6';
import { setDocumentTitle } from '../services/seoService.js?v=49e8e2e6';
import { createProductMedia } from './illustrations.js?v=49e8e2e6';
import { playCircularReveal, runMorphButtonAction } from './microInteractions.js?v=49e8e2e6';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function initModals({
  onModalToggle,
  onNotify,
  favoritesStore = null,
  onFavoritesChange = () => {},
}) {
  const productModal = document.getElementById('product-modal');
  const productClose = document.getElementById('product-modal-close');
  const modalWaBtn = document.getElementById('modal-wa-btn');
  const modalFavBtn = document.getElementById('modal-fav-btn');
  const modalQtyInput = document.getElementById('modal-qty');
  const modalQtyMinus = document.getElementById('modal-qty-minus');
  const modalQtyPlus = document.getElementById('modal-qty-plus');
  const modalDeliverySelect = document.getElementById('modal-delivery-type');
  const modalBranchField = document.getElementById('modal-branch-field');
  const modalBranchSelect = document.getElementById('modal-branch');
  const modalDateInput = document.getElementById('modal-delivery-date');
  const modalSubtotalEl = document.getElementById('modal-subtotal');
  const modalPriceIncludesEl = document.getElementById('modal-price-includes');
  const modalDeliveryClarityEl = document.getElementById('modal-delivery-clarity');
  const modalStoreConfirmsEl = document.getElementById('modal-store-confirms');
  const modalAvailabilityEl = document.getElementById('modal-availability');
  const modalRelatedSection = document.getElementById('modal-related-section');
  const modalRelatedGrid = document.getElementById('modal-related-grid');

  const waModal = document.getElementById('wa-modal');
  const waClose = document.getElementById('wa-modal-close');
  const waCopyBtn = document.getElementById('wa-copy-btn');

  const initialDocumentTitle = typeof document !== 'undefined' ? document.title : '';
  let activeCatalog = null;
  let activeProduct = null;
  let productTrigger = null;
  let waTrigger = null;
  let currentWaUrl = '';
  let waAllowed = true;
  let activeQty = 1;

  function isProductOpen() {
    return Boolean(productModal && !productModal.hidden);
  }

  function isWaOpen() {
    return Boolean(waModal && !waModal.hidden);
  }

  function notifyModalState() {
    const isAnyOpen = isProductOpen() || isWaOpen();
    document.body.classList.toggle('no-scroll', isAnyOpen);
    onModalToggle(isAnyOpen);
  }

  function getActiveDialog() {
    if (isWaOpen()) return waModal.querySelector('.modal-dialog');
    if (isProductOpen()) return productModal.querySelector('.modal-dialog');
    return null;
  }

  function trapFocus(event) {
    if (event.key !== 'Tab') return;
    const dialog = getActiveDialog();
    if (!dialog) return;

    const focusables = [...dialog.querySelectorAll(FOCUSABLE_SELECTOR)];
    if (focusables.length === 0) return;

    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  let activeFavoritesStore = favoritesStore;

  function syncModalFavButton() {
    if (!modalFavBtn || !activeProduct || !activeFavoritesStore) return;
    const isFav = activeFavoritesStore.has(activeProduct.id);
    modalFavBtn.setAttribute('aria-pressed', String(isFav));
    modalFavBtn.textContent = isFav ? 'Guardado en favoritos' : 'Guardar en favoritos';
  }

  function setFavoritesStore(store) {
    activeFavoritesStore = store || null;
    syncModalFavButton();
  }

  function syncModalSubtotal() {
    if (!modalQtyInput || !modalSubtotalEl || !activeProduct) return;
    modalQtyInput.value = String(activeQty);
    const subtotal = activeProduct.price * activeQty;
    modalSubtotalEl.textContent = formatPriceCOP(subtotal);
    if (modalQtyMinus) modalQtyMinus.disabled = activeQty <= 1;
    if (modalQtyPlus) modalQtyPlus.disabled = activeQty >= 10;
  }

  function populateDeliveryModes(catalog) {
    if (!modalDeliverySelect) return;
    const modes = getDeliveryModes(catalog);
    modalDeliverySelect.replaceChildren();
    for (const mode of modes) {
      const opt = document.createElement('option');
      opt.value = mode.id;
      opt.textContent = mode.label;
      modalDeliverySelect.append(opt);
    }
  }

  function populateModalBranches(catalog, product) {
    if (!modalBranchSelect) return;
    const allActive = getBranches(catalog);
    const matching = Array.isArray(product?.branchIds) && product.branchIds.length > 0
      ? allActive.filter((b) => product.branchIds.includes(b.id))
      : allActive;
    const branches = matching.length > 0 ? matching : allActive;

    modalBranchSelect.replaceChildren();
    for (const branch of branches) {
      const opt = document.createElement('option');
      opt.value = branch.id;
      opt.textContent = branch.name;
      modalBranchSelect.append(opt);
    }
    if (modalBranchField) {
      modalBranchField.hidden = branches.length === 0;
    }
  }

  function syncModalClarity() {
    if (!activeCatalog || !activeProduct) return;
    const clarity = buildOrderClaritySummary(activeCatalog, {
      deliveryType: modalDeliverySelect ? modalDeliverySelect.value : 'domicilio',
      branchIds: activeProduct.branchIds,
      selectedBranchId: modalBranchSelect ? modalBranchSelect.value : '',
      productIncludes: activeProduct.includes,
    });
    if (modalPriceIncludesEl) {
      modalPriceIncludesEl.textContent = clarity.includesText;
    }
    if (modalDeliveryClarityEl) {
      modalDeliveryClarityEl.textContent = `${clarity.deliveryCostText} Cobertura: ${clarity.coverageText}`;
    }
    if (modalStoreConfirmsEl) {
      modalStoreConfirmsEl.textContent = clarity.storeConfirmsItems.join(' · ');
    }
  }

  function renderRelatedProducts(catalog, product) {
    if (!modalRelatedSection || !modalRelatedGrid) return;
    const related = getRelatedProducts(catalog, product, 3);
    modalRelatedGrid.replaceChildren();

    if (related.length === 0) {
      modalRelatedSection.hidden = true;
      return;
    }

    for (const item of related) {
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'related-card';

      const media = document.createElement('span');
      media.className = 'related-card-media';
      media.append(createProductMedia(item));

      const copy = document.createElement('span');
      copy.className = 'related-card-copy';

      const name = document.createElement('strong');
      name.textContent = item.name;

      const price = document.createElement('span');
      price.className = 'tabular related-card-price';
      price.textContent = formatPriceCOP(item.price);

      copy.append(name, price);
      card.append(media, copy);
      card.addEventListener('click', () => {
        openProductModal(catalog, item, productTrigger);
      });
      modalRelatedGrid.append(card);
    }

    modalRelatedSection.hidden = false;
  }

  function setWhatsAppAllowed(allowed) {
    waAllowed = Boolean(allowed);
    if (modalWaBtn) {
      modalWaBtn.disabled = !waAllowed;
      modalWaBtn.setAttribute('aria-disabled', String(!waAllowed));
    }
  }

  function openProductModal(catalog, product, triggerEl) {
    if (!productModal) return;
    activeCatalog = catalog;
    activeProduct = product;
    activeQty = 1;
    if (triggerEl) {
      productTrigger = triggerEl;
    } else if (!productTrigger) {
      productTrigger = document.activeElement;
    }

    const categoryMap = new Map(catalog.categories.map((cat) => [cat.id, cat.name]));
    const branchMap = new Map(catalog.branches.map((branch) => [branch.id, branch.name]));

    const mediaBox = document.getElementById('modal-media');
    if (mediaBox) {
      mediaBox.replaceChildren(createProductMedia(product, { eager: true }));
    }

    document.getElementById('modal-category').textContent = categoryMap.get(product.categoryId) || 'Catálogo';
    document.getElementById('product-modal-title').textContent = product.name;
    document.getElementById('modal-description').textContent = product.description;
    document.getElementById('modal-price').textContent = formatPriceCOP(product.price);
    document.getElementById('modal-dimensions').textContent = product.dimensions || 'Por confirmar';
    document.getElementById('modal-sku').textContent = product.sku;
    document.getElementById('modal-branches').textContent = product.branchIds
      .map((id) => branchMap.get(id) || id)
      .join(' · ');

    if (modalAvailabilityEl) {
      modalAvailabilityEl.textContent = product.availabilityLabel || 'Disponible';
    }

    const includesList = document.getElementById('modal-includes');
    includesList.replaceChildren();
    for (const item of product.includes) {
      const li = document.createElement('li');
      li.textContent = item;
      includesList.append(li);
    }

    populateDeliveryModes(catalog);
    populateModalBranches(catalog, product);
    if (modalDateInput) {
      modalDateInput.min = getTodayIsoDate();
      modalDateInput.value = '';
    }
    syncModalClarity();
    syncModalSubtotal();
    syncModalFavButton();
    renderRelatedProducts(catalog, product);

    const hasValidPhone = isValidWhatsAppNumber(catalog.brand?.whatsappNumber) && waAllowed;
    if (modalWaBtn) {
      modalWaBtn.disabled = !hasValidPhone;
      modalWaBtn.setAttribute('aria-disabled', String(!hasValidPhone));
    }

    productModal.hidden = false;
    notifyModalState();
    setDocumentTitle(product.name, catalog.brand?.brandName);
    playCircularReveal(productModal.querySelector('.modal-dialog'), 50, 50);
    productClose?.focus();
  }

  function closeProductModal() {
    if (!productModal || productModal.hidden) return;
    productModal.hidden = true;
    const brandName = activeCatalog?.brand?.brandName;
    activeProduct = null;
    notifyModalState();
    if (initialDocumentTitle) {
      document.title = initialDocumentTitle;
    } else if (brandName) {
      setDocumentTitle('', brandName);
    }
    if (productTrigger && typeof productTrigger.focus === 'function') {
      productTrigger.focus();
    }
    productTrigger = null;
  }

  function openWaPreview(payload, triggerEl) {
    if (!waModal) {
      onNotify('Enlace wa.me generado (vista previa no disponible en esta página).');
      return;
    }
    waTrigger = triggerEl || document.activeElement;
    currentWaUrl = payload.url;
    const badgeEl = document.getElementById('wa-flow-badge');
    const numberEl = document.getElementById('wa-number');
    const messageEl = document.getElementById('wa-message');
    const urlEl = document.getElementById('wa-url');
    if (badgeEl) badgeEl.textContent = payload.flowLabel;
    if (numberEl) numberEl.textContent = `+${payload.number} (prueba)`;
    if (messageEl) messageEl.textContent = payload.message;
    if (urlEl) urlEl.textContent = currentWaUrl;

    waModal.hidden = false;
    notifyModalState();
    playCircularReveal(waModal.querySelector('.modal-dialog'), 50, 50);
    waClose?.focus();
  }

  function closeWaPreview() {
    if (!waModal || waModal.hidden) return;
    waModal.hidden = true;
    notifyModalState();
    if (waTrigger && typeof waTrigger.focus === 'function') {
      waTrigger.focus();
    }
  }

  function triggerWhatsAppAction(payload, triggerEl, isMockData, { liveTest = false } = {}) {
    if (!waAllowed) {
      onNotify('WhatsApp está deshabilitado en este entorno hasta completar la configuración comercial.');
      return;
    }

    if (!payload || !isValidWhatsAppNumber(payload.number)) {
      onNotify('Número de WhatsApp comercial no configurado o inválido.');
      return;
    }

    document.body.dataset.lastWaUrl = payload.url;
    const shouldOpenReal = !isMockData || liveTest;

    const execute = () => {
      if (shouldOpenReal) {
        onNotify('Abriendo WhatsApp...');
        const opened = window.open(payload.url, '_blank', 'noopener,noreferrer');
        if (!opened) {
          window.location.assign(payload.url);
        }
        return;
      }
      openWaPreview(payload, triggerEl);
    };

    // En redirección real se ejecuta síncronamente dentro del click para no perder el user gesture en Safari/iOS.
    runMorphButtonAction(triggerEl, execute, {
      loadingMs: 320,
      successMs: 380,
      immediateAction: shouldOpenReal,
    });
  }

  if (modalQtyMinus) {
    modalQtyMinus.addEventListener('click', () => {
      if (activeQty > 1) {
        activeQty -= 1;
        syncModalSubtotal();
      }
    });
  }

  if (modalQtyPlus) {
    modalQtyPlus.addEventListener('click', () => {
      if (activeQty < 10) {
        activeQty += 1;
        syncModalSubtotal();
      }
    });
  }

  if (modalFavBtn) {
    modalFavBtn.addEventListener('click', () => {
      if (!activeProduct || !activeFavoritesStore) return;
      const isFav = activeFavoritesStore.toggle(activeProduct.id);
      syncModalFavButton();
      onFavoritesChange();
      onNotify(
        isFav
          ? `"${activeProduct.name}" guardado en favoritos.`
          : `"${activeProduct.name}" quitado de favoritos.`
      );
    });
  }

  if (productClose) {
    productClose.addEventListener('click', closeProductModal);
  }
  if (productModal) {
    productModal.addEventListener('click', (event) => {
      if (event.target === productModal) closeProductModal();
    });
  }

  if (modalDeliverySelect) {
    modalDeliverySelect.addEventListener('change', syncModalClarity);
  }
  if (modalBranchSelect) {
    modalBranchSelect.addEventListener('change', syncModalClarity);
  }

  if (modalWaBtn) {
    modalWaBtn.addEventListener('click', () => {
      if (!activeCatalog || !activeProduct) return;
      const deliveryType = modalDeliverySelect ? modalDeliverySelect.value : '';
      const deliveryDate = modalDateInput ? modalDateInput.value : '';
      const selectedBranchId = modalBranchSelect ? modalBranchSelect.value : '';
      const branchName = selectedBranchId
        ? (getBranches(activeCatalog).find((b) => b.id === selectedBranchId)?.name || '')
        : '';
      const payload = buildProductWhatsAppPayload(activeCatalog, activeProduct, {
        quantity: activeQty,
        deliveryType,
        deliveryDate,
        branchName,
      });
      triggerWhatsAppAction(
        payload,
        modalWaBtn,
        activeCatalog.isMockData === true,
        { liveTest: activeCatalog.brand?.whatsappLiveTest === true }
      );
    });
  }

  if (waClose) {
    waClose.addEventListener('click', closeWaPreview);
  }
  if (waModal) {
    waModal.addEventListener('click', (event) => {
      if (event.target === waModal) closeWaPreview();
    });
  }

  if (waCopyBtn) {
    waCopyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(currentWaUrl);
        onNotify('Enlace wa.me copiado al portapapeles.');
      } catch {
        onNotify('Copia manualmente el enlace mostrado en pantalla.');
      }
    });
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (isWaOpen()) {
        closeWaPreview();
      } else if (isProductOpen()) {
        closeProductModal();
      }
      return;
    }
    trapFocus(event);
  });

  return {
    openProductModal,
    triggerWhatsAppAction,
    setWhatsAppAllowed,
    setFavoritesStore,
    isAnyOpen: () => isProductOpen() || isWaOpen(),
  };
}
