/**
 * Controlador de modales accesibles (detalle de producto y vista previa segura de WhatsApp).
 * Incluye bloqueo de scroll, cierre con Escape/fondo, trampa de foco Tab y restauración de foco.
 */

import {
  buildProductWhatsAppPayload,
  formatPriceCOP,
} from '../services/catalogService.js';
import { createProductMedia } from './illustrations.js';
import { playCircularReveal, runMorphButtonAction } from './microInteractions.js';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

export function initModals({ onModalToggle, onNotify }) {
  const productModal = document.getElementById('product-modal');
  const productClose = document.getElementById('product-modal-close');
  const modalWaBtn = document.getElementById('modal-wa-btn');

  const waModal = document.getElementById('wa-modal');
  const waClose = document.getElementById('wa-modal-close');
  const waCopyBtn = document.getElementById('wa-copy-btn');

  let activeCatalog = null;
  let activeProduct = null;
  let productTrigger = null;
  let waTrigger = null;
  let currentWaUrl = '';

  function notifyModalState() {
    const isAnyOpen = !productModal.hidden || !waModal.hidden;
    document.body.classList.toggle('no-scroll', isAnyOpen);
    onModalToggle(isAnyOpen);
  }

  function getActiveDialog() {
    if (!waModal.hidden) return waModal.querySelector('.modal-dialog');
    if (!productModal.hidden) return productModal.querySelector('.modal-dialog');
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

  function openProductModal(catalog, product, triggerEl) {
    activeCatalog = catalog;
    activeProduct = product;
    productTrigger = triggerEl || document.activeElement;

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

    const includesList = document.getElementById('modal-includes');
    includesList.replaceChildren();
    for (const item of product.includes) {
      const li = document.createElement('li');
      li.textContent = item;
      includesList.append(li);
    }

    productModal.hidden = false;
    notifyModalState();
    playCircularReveal(productModal.querySelector('.modal-dialog'), 50, 50);
    productClose.focus();
  }

  function closeProductModal() {
    if (productModal.hidden) return;
    productModal.hidden = true;
    activeProduct = null;
    notifyModalState();
    if (productTrigger && typeof productTrigger.focus === 'function') {
      productTrigger.focus();
    }
  }

  function openWaPreview(payload, triggerEl) {
    waTrigger = triggerEl || document.activeElement;
    currentWaUrl = payload.url;
    document.getElementById('wa-flow-badge').textContent = payload.flowLabel;
    document.getElementById('wa-number').textContent = `+${payload.number} (prueba)`;
    document.getElementById('wa-message').textContent = payload.message;
    document.getElementById('wa-url').textContent = currentWaUrl;

    waModal.hidden = false;
    notifyModalState();
    playCircularReveal(waModal.querySelector('.modal-dialog'), 50, 50);
    waClose.focus();
  }

  function closeWaPreview() {
    if (waModal.hidden) return;
    waModal.hidden = true;
    notifyModalState();
    if (waTrigger && typeof waTrigger.focus === 'function') {
      waTrigger.focus();
    }
  }

  function triggerWhatsAppAction(payload, triggerEl, isMockData, { liveTest = false } = {}) {
    document.body.dataset.lastWaUrl = payload.url;

    const execute = () => {
      if (!isMockData || liveTest) {
        onNotify('Abriendo WhatsApp...');
        const opened = window.open(payload.url, '_blank', 'noopener,noreferrer');
        if (!opened) {
          window.location.assign(payload.url);
        }
        return;
      }
      openWaPreview(payload, triggerEl);
    };

    runMorphButtonAction(triggerEl, execute, { loadingMs: 320, successMs: 380 });
  }

  productClose.addEventListener('click', closeProductModal);
  productModal.addEventListener('click', (event) => {
    if (event.target === productModal) closeProductModal();
  });

  modalWaBtn.addEventListener('click', () => {
    if (!activeCatalog || !activeProduct) return;
    triggerWhatsAppAction(
      buildProductWhatsAppPayload(activeCatalog, activeProduct),
      modalWaBtn,
      activeCatalog.isMockData === true,
      { liveTest: activeCatalog.brand?.whatsappLiveTest === true }
    );
  });

  waClose.addEventListener('click', closeWaPreview);
  waModal.addEventListener('click', (event) => {
    if (event.target === waModal) closeWaPreview();
  });

  waCopyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(currentWaUrl);
      onNotify('Enlace wa.me copiado al portapapeles.');
    } catch {
      onNotify('Copia manualmente el enlace mostrado en pantalla.');
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      if (!waModal.hidden) {
        closeWaPreview();
      } else if (!productModal.hidden) {
        closeProductModal();
      }
      return;
    }
    trapFocus(event);
  });

  return {
    openProductModal,
    triggerWhatsAppAction,
    isAnyOpen: () => !productModal.hidden || !waModal.hidden,
  };
}
