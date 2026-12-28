/**
 * Vista del catálogo: buscador en vivo, ordenamiento, filtros por categoría
 * y rangos de precio COP (deslizables en móvil), contador y estado vacío.
 */

import {
  buildProductWhatsAppPayload,
  filterProducts,
  formatPriceCOP,
} from '../services/catalogService.js';
import { createProductMedia } from './illustrations.js';
import {
  animateFlipReorder,
  attachCircularWave,
  createElasticSwitch,
  createMorphButton,
} from './microInteractions.js';

const PRICE_OPTIONS = [
  { id: 'all', label: 'Todos los precios' },
  { id: 'under-200', label: 'Hasta $200.000' },
  { id: '200-300', label: '$200.000 – $300.000' },
  { id: 'over-300', label: 'Más de $300.000' },
];

export function initCatalogView({
  catalog,
  onSelectProduct,
  onRequestWhatsApp,
  onCategoryChange = () => {},
}) {
  const filterBar = document.getElementById('filter-bar');
  const priceBar = document.getElementById('price-filter-bar');
  const sortSelect = document.getElementById('catalog-sort');
  const featuredToggleMount = document.getElementById('catalog-featured-toggle');
  const grid = document.getElementById('catalog-grid');
  const counter = document.getElementById('catalog-counter');
  const searchInput = document.getElementById('catalog-search');
  const clearBtn = document.getElementById('catalog-search-clear');

  const categoryMap = new Map(catalog.categories.map((cat) => [cat.id, cat]));
  const cardCache = new Map();
  const state = {
    categoryId: 'all',
    query: '',
    priceRange: 'all',
    sortBy: 'featured',
    featuredOnly: false,
  };

  let featuredSwitchEl = null;

  function updateClearVisibility() {
    clearBtn.hidden = state.query.trim().length === 0;
  }

  function syncFilterButtons() {
    filterBar.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.categoryId === state.categoryId));
    });
    if (priceBar) {
      priceBar.querySelectorAll('.price-pill').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.priceRange === state.priceRange));
      });
    }
    if (sortSelect) {
      sortSelect.value = state.sortBy;
    }
    if (featuredSwitchEl) {
      featuredSwitchEl.setAttribute('aria-checked', String(state.featuredOnly));
    }
  }

  function selectCategory(categoryId, { scrollToCatalog = false } = {}) {
    state.categoryId = categoryId;
    syncFilterButtons();
    renderProducts();
    onCategoryChange(state.categoryId);

    if (scrollToCatalog) {
      document.getElementById('catalogo')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function resetAllFilters() {
    state.categoryId = 'all';
    state.query = '';
    state.priceRange = 'all';
    state.sortBy = 'featured';
    state.featuredOnly = false;
    searchInput.value = '';
    updateClearVisibility();
    syncFilterButtons();
    renderProducts();
    onCategoryChange('all');
    searchInput.focus();
  }

  function renderFeaturedToggle() {
    if (!featuredToggleMount) return;
    featuredSwitchEl = createElasticSwitch({
      id: 'catalog-featured-switch',
      label: 'Solo destacados',
      checked: state.featuredOnly,
      onChange: (next) => {
        state.featuredOnly = next;
        renderProducts();
      },
    });
    featuredToggleMount.replaceChildren(featuredSwitchEl);
  }

  function renderFilters() {
    filterBar.replaceChildren();
    const options = [{ id: 'all', name: 'Todos' }, ...catalog.categories];

    for (const cat of options) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'filter-pill';
      btn.dataset.categoryId = cat.id;
      btn.textContent = cat.name;
      btn.setAttribute('aria-pressed', String(cat.id === state.categoryId));
      btn.addEventListener('click', () => selectCategory(cat.id));
      filterBar.append(btn);
    }

    if (priceBar) {
      priceBar.replaceChildren();
      for (const option of PRICE_OPTIONS) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'price-pill';
        btn.dataset.priceRange = option.id;
        btn.textContent = option.label;
        btn.setAttribute('aria-pressed', String(option.id === state.priceRange));
        btn.addEventListener('click', () => {
          state.priceRange = option.id;
          syncFilterButtons();
          renderProducts();
        });
        priceBar.append(btn);
      }
    }
  }

  function renderEmptyState() {
    const empty = document.createElement('div');
    empty.className = 'empty-state card-enter';

    const title = document.createElement('h3');
    title.textContent = 'No encontramos arreglos con esos filtros';

    const message = document.createElement('p');
    message.textContent = state.query.trim()
      ? `No hay coincidencias para "${state.query.trim()}" con los filtros activos. Prueba otro término o muestra todo el catálogo.`
      : 'No hay arreglos disponibles en esa combinación de categoría, destacados y precio.';

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'btn btn--primary';
    resetBtn.textContent = 'Ver todos los arreglos';
    resetBtn.addEventListener('click', resetAllFilters);

    empty.append(title, message, resetBtn);
    grid.append(empty);
  }

  function buildProductCard(product) {
    const card = document.createElement('article');
    card.className = product.featured
      ? 'product-card product-card--featured'
      : 'product-card';
    card.dataset.productId = product.id;
    attachCircularWave(card);

    const media = document.createElement('div');
    media.className = 'product-media';
    media.append(createProductMedia(product));

    if (product.featured) {
      const badge = document.createElement('span');
      badge.className = 'featured-badge';
      badge.textContent = 'Destacado';
      media.append(badge);
    }

    const body = document.createElement('div');
    body.className = 'product-body';

    const chip = document.createElement('span');
    chip.className = 'category-chip';
    chip.textContent = categoryMap.get(product.categoryId)?.name || 'Arreglo';

    const title = document.createElement('h3');
    title.className = 'product-title';
    title.textContent = product.name;

    const summary = document.createElement('p');
    summary.className = 'product-summary';
    summary.textContent = product.shortDescription;

    const footer = document.createElement('div');
    footer.className = 'product-footer';

    const price = document.createElement('p');
    price.className = 'product-price tabular';
    price.textContent = formatPriceCOP(product.price);

    const actions = document.createElement('div');
    actions.className = 'product-actions';

    const detailBtn = document.createElement('button');
    detailBtn.type = 'button';
    detailBtn.className = 'btn btn--secondary btn--compact';
    detailBtn.textContent = 'Ver detalle';
    detailBtn.addEventListener('click', () => onSelectProduct(product, detailBtn));

    const orderBtn = document.createElement('button');
    orderBtn.type = 'button';
    orderBtn.className = 'btn btn--whatsapp btn--compact';
    orderBtn.textContent = 'Pedir';
    createMorphButton(orderBtn);
    orderBtn.addEventListener('click', () => {
      onRequestWhatsApp(buildProductWhatsAppPayload(catalog, product), orderBtn);
    });

    actions.append(detailBtn, orderBtn);
    footer.append(price, actions);
    body.append(chip, title, summary, footer);
    card.append(media, body);
    return card;
  }

  function getOrCreateCard(product) {
    if (!cardCache.has(product.id)) {
      cardCache.set(product.id, buildProductCard(product));
    }
    return cardCache.get(product.id);
  }

  function renderProducts() {
    const filtered = filterProducts(catalog.products, state, catalog.categories);
    const total = catalog.products.length;
    counter.textContent = `Mostrando ${filtered.length} de ${total} arreglos`;

    if (filtered.length === 0) {
      grid.replaceChildren();
      renderEmptyState();
      return;
    }

    animateFlipReorder(
      grid,
      (el) => el.dataset.productId,
      () => {
        const nodes = filtered.map((product) => getOrCreateCard(product));
        grid.replaceChildren(...nodes);
      }
    );
  }

  searchInput.addEventListener('input', () => {
    state.query = searchInput.value;
    updateClearVisibility();
    renderProducts();
  });

  clearBtn.addEventListener('click', () => {
    state.query = '';
    searchInput.value = '';
    updateClearVisibility();
    renderProducts();
    searchInput.focus();
  });

  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      state.sortBy = sortSelect.value;
      renderProducts();
    });
  }

  updateClearVisibility();
  renderFeaturedToggle();
  renderFilters();
  renderProducts();

  return {
    selectCategory,
    resetAllFilters,
  };
}
