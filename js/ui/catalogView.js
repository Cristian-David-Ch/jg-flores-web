/**
 * Vista del catálogo: buscador en vivo, ordenamiento, filtros administrables por
 * categoría, ocasión y rango de precio COP, switch Solo destacados y favoritos.
 */

import {
  buildProductWhatsAppPayload,
  filterProducts,
  formatPriceCOP,
  getFeaturedProducts,
  getOccasions,
  getPriceRanges,
  isValidWhatsAppNumber,
} from '../services/catalogService.js?v=49e8e2e6';
import { createProductMedia } from './illustrations.js?v=49e8e2e6';
import {
  animateFlipReorder,
  attachCircularWave,
  createElasticSwitch,
  createMorphButton,
} from './microInteractions.js?v=49e8e2e6';

function createProductCardElement({
  catalog,
  product,
  categoryMap,
  favoritesStore,
  canOrderWhatsApp,
  onSelectProduct,
  onRequestWhatsApp,
  onNotify,
  onToggleFavorite = () => {},
}) {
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

  if (favoritesStore) {
    const isFav = favoritesStore.has(product.id);
    const favBtn = document.createElement('button');
    favBtn.type = 'button';
    favBtn.className = 'fav-btn';
    favBtn.setAttribute('aria-pressed', String(isFav));
    favBtn.setAttribute(
      'aria-label',
      isFav ? 'Quitar de favoritos' : 'Guardar en favoritos'
    );
    favBtn.textContent = isFav ? '★' : '☆';
    favBtn.addEventListener('click', (event) => {
      event.stopPropagation();
      const nextFav = favoritesStore.toggle(product.id);
      onToggleFavorite(product, nextFav);
      onNotify(
        nextFav
          ? `"${product.name}" guardado en favoritos.`
          : `"${product.name}" quitado de favoritos.`
      );
    });
    media.append(favBtn);
  }

  const body = document.createElement('div');
  body.className = 'product-body';

  const metaRow = document.createElement('div');
  metaRow.className = 'product-meta-row';

  const chip = document.createElement('span');
  chip.className = 'category-chip';
  chip.textContent = categoryMap.get(product.categoryId)?.name || 'Arreglo';
  metaRow.append(chip);

  if (product.availabilityLabel) {
    const avail = document.createElement('span');
    avail.className = product.stockStatus === 'made_to_order'
      ? 'availability-chip availability-chip--order'
      : 'availability-chip';
    avail.textContent = product.availabilityLabel;
    metaRow.append(avail);
  }

  const title = document.createElement('h3');
  title.className = 'product-title';
  title.textContent = product.name;

  const summary = document.createElement('p');
  summary.className = 'product-summary';
  summary.textContent = product.shortDescription;

  const clarityLine = document.createElement('p');
  clarityLine.className = 'product-clarity-line';
  const cleanIncludes = Array.isArray(product.includes)
    ? product.includes.map((item) => String(item ?? '').trim()).filter(Boolean)
    : [];
  const firstInclude = cleanIncludes[0] || 'Presentación y tarjeta';
  const extraCount = cleanIncludes.length > 1 ? ` (+${cleanIncludes.length - 1})` : '';
  clarityLine.textContent = `Incluye ${firstInclude}${extraCount} · Domicilio según zona · Recoger $0`;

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
  orderBtn.textContent = 'Pedir por WhatsApp';
  orderBtn.disabled = !canOrderWhatsApp;
  orderBtn.setAttribute('aria-disabled', String(!canOrderWhatsApp));
  createMorphButton(orderBtn);
  orderBtn.addEventListener('click', () => {
    onRequestWhatsApp(buildProductWhatsAppPayload(catalog, product), orderBtn);
  });

  actions.append(detailBtn, orderBtn);
  footer.append(price, actions);
  body.append(metaRow, title, summary, clarityLine, footer);
  card.append(media, body);
  return card;
}

export function initFeaturedPreview({
  catalog,
  containerId = 'home-featured-grid',
  limit = 3,
  onSelectProduct,
  onRequestWhatsApp,
  onNotify = () => {},
  favoritesStore = null,
  whatsappAllowed = true,
}) {
  const grid = document.getElementById(containerId);
  if (!grid) return { syncFavoritesUI() {} };

  const categoryMap = new Map(catalog.categories.map((cat) => [cat.id, cat]));
  const canOrderWhatsApp = whatsappAllowed && isValidWhatsAppNumber(catalog.brand?.whatsappNumber);
  const featured = getFeaturedProducts(catalog).slice(0, limit);
  const items = featured.length > 0 ? featured : catalog.products.slice(0, limit);
  const cardCache = new Map();

  function syncFavoritesUI() {
    for (const [productId, card] of cardCache.entries()) {
      const btn = card.querySelector('.fav-btn');
      if (!btn || !favoritesStore) continue;
      const isFav = favoritesStore.has(productId);
      btn.setAttribute('aria-pressed', String(isFav));
      btn.setAttribute(
        'aria-label',
        isFav ? 'Quitar de favoritos' : 'Guardar en favoritos'
      );
      btn.textContent = isFav ? '★' : '☆';
    }
  }

  grid.replaceChildren();
  if (items.length === 0) {
    const pending = document.createElement('p');
    pending.className = 'module-pending';
    pending.textContent = 'Pronto publicaremos nuestros arreglos destacados.';
    grid.append(pending);
    return { syncFavoritesUI };
  }

  for (const product of items) {
    const card = createProductCardElement({
      catalog,
      product,
      categoryMap,
      favoritesStore,
      canOrderWhatsApp,
      onSelectProduct,
      onRequestWhatsApp,
      onNotify,
      onToggleFavorite: syncFavoritesUI,
    });
    cardCache.set(product.id, card);
    grid.append(card);
  }

  return { syncFavoritesUI };
}

export function initCatalogView({
  catalog,
  onSelectProduct,
  onRequestWhatsApp,
  onCategoryChange = () => {},
  onNotify = () => {},
  favoritesStore = null,
  whatsappAllowed = true,
}) {
  const filterBar = document.getElementById('filter-bar');
  const occasionBar = document.getElementById('occasion-filter-bar');
  const priceBar = document.getElementById('price-filter-bar');
  const sortSelect = document.getElementById('catalog-sort');
  const featuredToggleMount = document.getElementById('catalog-featured-toggle');
  const favoritesBtn = document.getElementById('catalog-favorites-btn');
  const grid = document.getElementById('catalog-grid');
  const counter = document.getElementById('catalog-counter');
  const searchInput = document.getElementById('catalog-search');
  const clearBtn = document.getElementById('catalog-search-clear');

  if (!grid || !filterBar) {
    return {
      selectCategory() {},
      resetAllFilters() {},
      syncFavoritesUI() {},
    };
  }

  const categoryMap = new Map(catalog.categories.map((cat) => [cat.id, cat]));
  const priceRanges = getPriceRanges(catalog);
  const occasions = getOccasions(catalog);
  const canOrderWhatsApp = whatsappAllowed && isValidWhatsAppNumber(catalog.brand?.whatsappNumber);

  const cardCache = new Map();
  const state = {
    categoryId: 'all',
    occasionId: 'all',
    query: '',
    priceRange: 'all',
    sortBy: 'featured',
    featuredOnly: false,
    favoritesOnly: false,
  };

  // Hidrata filtros iniciales desde query string (?categoria=, ?ocasion=, ?precio=, ?q=, ?favoritos=, ?destacados=)
  if (typeof window !== 'undefined' && window.location?.search) {
    const params = new URLSearchParams(window.location.search);
    const catParam = params.get('categoria');
    if (catParam) {
      const catMatch = catalog.categories.find(
        (cat) => cat.id === catParam || cat.slug === catParam
      );
      if (catMatch) state.categoryId = catMatch.id;
    }

    const occParam = params.get('ocasion');
    if (occParam) {
      const occMatch = occasions.find(
        (occ) => occ.id === occParam || occ.slug === occParam
      );
      if (occMatch) state.occasionId = occMatch.id;
    }

    const priceParam = params.get('precio');
    if (priceParam && priceRanges.some((opt) => opt.id === priceParam)) {
      state.priceRange = priceParam;
    }

    const queryParam = params.get('q');
    if (queryParam && queryParam.trim().length > 0) {
      state.query = queryParam.trim();
      if (searchInput) searchInput.value = state.query;
    }

    const favParam = params.get('favoritos');
    if (favParam === '1' || favParam === 'true') {
      state.favoritesOnly = true;
    }

    const featParam = params.get('destacados');
    if (featParam === '1' || featParam === 'true') {
      state.featuredOnly = true;
    }
  }

  let featuredSwitchEl = null;

  function updateClearVisibility() {
    if (!clearBtn || !searchInput) return;
    const hasQuery = state.query.trim().length > 0;
    clearBtn.hidden = !hasQuery;
    searchInput.closest('.search-field')?.classList.toggle('has-query', hasQuery);
  }

  function syncFavoritesUI() {
    const count = favoritesStore ? favoritesStore.count() : 0;
    if (favoritesBtn) {
      favoritesBtn.textContent = `Favoritos (${count})`;
      favoritesBtn.setAttribute('aria-pressed', String(state.favoritesOnly));
    }
    for (const [productId, card] of cardCache.entries()) {
      const btn = card.querySelector('.fav-btn');
      if (!btn || !favoritesStore) continue;
      const isFav = favoritesStore.has(productId);
      btn.setAttribute('aria-pressed', String(isFav));
      btn.setAttribute(
        'aria-label',
        isFav ? 'Quitar de favoritos' : 'Guardar en favoritos'
      );
      btn.textContent = isFav ? '★' : '☆';
    }
  }

  function syncFilterButtons() {
    filterBar.querySelectorAll('.filter-pill').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.categoryId === state.categoryId));
    });
    if (occasionBar) {
      occasionBar.querySelectorAll('.occasion-pill').forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.occasionId === state.occasionId));
      });
    }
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
    syncFavoritesUI();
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
    state.occasionId = 'all';
    state.query = '';
    state.priceRange = 'all';
    state.sortBy = 'featured';
    state.featuredOnly = false;
    state.favoritesOnly = false;
    if (searchInput) searchInput.value = '';
    updateClearVisibility();
    syncFilterButtons();
    renderProducts();
    onCategoryChange('all');
    searchInput?.focus();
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

    if (occasionBar) {
      occasionBar.replaceChildren();
      if (occasions.length === 0) {
        occasionBar.hidden = true;
      } else {
        occasionBar.hidden = false;
        const occOptions = [{ id: 'all', name: 'Todas las ocasiones' }, ...occasions];
        for (const occ of occOptions) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'price-pill occasion-pill';
          btn.dataset.occasionId = occ.id;
          btn.textContent = occ.name;
          btn.setAttribute('aria-pressed', String(occ.id === state.occasionId));
          btn.addEventListener('click', () => {
            state.occasionId = occ.id;
            syncFilterButtons();
            renderProducts();
          });
          occasionBar.append(btn);
        }
      }
    }

    if (priceBar) {
      priceBar.replaceChildren();
      for (const option of priceRanges) {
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
    title.textContent = state.favoritesOnly
      ? 'Aún no tienes arreglos guardados en favoritos'
      : 'No encontramos arreglos con esos filtros';

    const message = document.createElement('p');
    if (state.favoritesOnly) {
      message.textContent = 'Toca el botón de estrella en cualquier arreglo para guardarlo aquí.';
    } else if (state.query.trim()) {
      message.textContent = `No hay coincidencias para "${state.query.trim()}" con los filtros activos. Prueba otro término o muestra todo el catálogo.`;
    } else {
      message.textContent = 'No hay arreglos disponibles en esa combinación de filtros.';
    }

    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'btn btn--primary';
    resetBtn.textContent = 'Ver todos los arreglos';
    resetBtn.addEventListener('click', resetAllFilters);

    empty.append(title, message, resetBtn);
    grid.append(empty);
  }

  function buildProductCard(product) {
    return createProductCardElement({
      catalog,
      product,
      categoryMap,
      favoritesStore,
      canOrderWhatsApp,
      onSelectProduct,
      onRequestWhatsApp,
      onNotify,
      onToggleFavorite: () => {
        syncFavoritesUI();
        if (state.favoritesOnly) {
          renderProducts();
        }
      },
    });
  }

  function getOrCreateCard(product) {
    if (!cardCache.has(product.id)) {
      cardCache.set(product.id, buildProductCard(product));
    }
    return cardCache.get(product.id);
  }

  function renderProducts() {
    const favoriteIds = favoritesStore ? favoritesStore.getAll() : [];
    const filtered = filterProducts(
      catalog.products,
      {
        ...state,
        favoriteIds,
        priceRanges,
      },
      catalog.categories,
      occasions
    );
    const total = catalog.products.length;
    if (counter) {
      counter.textContent = `Mostrando ${filtered.length} de ${total} arreglos`;
    }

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

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      state.query = searchInput.value;
      updateClearVisibility();
      renderProducts();
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      state.query = '';
      if (searchInput) searchInput.value = '';
      updateClearVisibility();
      renderProducts();
      searchInput?.focus();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      state.sortBy = sortSelect.value;
      renderProducts();
    });
  }

  if (favoritesBtn) {
    favoritesBtn.addEventListener('click', () => {
      state.favoritesOnly = !state.favoritesOnly;
      syncFavoritesUI();
      renderProducts();
    });
  }

  updateClearVisibility();
  renderFeaturedToggle();
  renderFilters();
  syncFavoritesUI();
  renderProducts();

  return {
    selectCategory,
    resetAllFilters,
    syncFavoritesUI,
  };
}
