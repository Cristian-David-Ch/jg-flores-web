/**
 * Vista interactiva del módulo "Armar mi ramo" y generador de cotización en COP.
 * Incluye onda circular, botones morphing, switches elásticos tipo "gota"
 * y tabla ordenable de tarifas con animación FLIP.
 * 100% construcción segura del DOM (createElement, textContent, replaceChildren).
 */

import { formatPriceCOP } from '../services/catalogService.js';
import {
  buildCustomBouquetWhatsAppPayload,
  calculateBouquetQuote,
  createQuoteReference,
  formatQuoteSummaryText,
} from '../services/bouquetService.js';
import { createBouquetPreviewSvg } from './illustrations.js';
import {
  animateFlipReorder,
  attachCircularWave,
  createElasticSwitch,
  createMorphButton,
  playCircularReveal,
  runMorphButtonAction,
} from './microInteractions.js';

const MAX_DEDICATION = 180;

function formatTodayLabel() {
  return new Intl.DateTimeFormat('es-CO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());
}

export function initBouquetBuilder({ catalog, onRequestWhatsApp, onNotify = () => {} }) {
  const section = document.getElementById('armar-ramo');
  const config = catalog?.bouquetBuilder;
  if (!section || !config) return;

  const sizesBox = document.getElementById('builder-sizes');
  const flowersBox = document.getElementById('builder-flowers');
  const flowerHint = document.getElementById('builder-flower-hint');
  const foliagesBox = document.getElementById('builder-foliages');
  const wrappingsBox = document.getElementById('builder-wrappings');
  const extrasBox = document.getElementById('builder-extras');
  const occasionSelect = document.getElementById('builder-occasion');
  const dedicationInput = document.getElementById('builder-dedication');
  const dedicationCount = document.getElementById('builder-dedication-count');

  const ratesBody = document.getElementById('flower-rates-body');
  const ratesSortNameBtn = document.getElementById('rates-sort-name');
  const ratesSortPriceBtn = document.getElementById('rates-sort-price');

  const previewBox = document.getElementById('builder-preview-media');
  const previewSubtitle = document.getElementById('builder-preview-subtitle');
  const breakdownList = document.getElementById('builder-breakdown');
  const totalEl = document.getElementById('builder-total');
  const generateBtn = document.getElementById('builder-generate-btn');
  const quickWaBtn = document.getElementById('builder-wa-btn');
  const resetBtn = document.getElementById('builder-reset-btn');

  const quoteResult = document.getElementById('quote-result');
  const quoteCodeEl = document.getElementById('quote-code');
  const quoteDateEl = document.getElementById('quote-date');
  const quoteSummaryList = document.getElementById('quote-summary-list');
  const quoteMetaEl = document.getElementById('quote-meta');
  const quoteTotalEl = document.getElementById('quote-total');
  const quoteWaBtn = document.getElementById('quote-wa-btn');
  const quoteCopyBtn = document.getElementById('quote-copy-btn');

  const defaults = config.defaults || {};
  const maxFlowers = Number.isInteger(config.maxFlowers) && config.maxFlowers > 0
    ? config.maxFlowers
    : 2;

  function createInitialState() {
    return {
      sizeId: defaults.sizeId || config.sizes[0]?.id,
      flowerIds: Array.isArray(defaults.flowerIds) && defaults.flowerIds.length > 0
        ? [...defaults.flowerIds].slice(0, maxFlowers)
        : [config.flowers[0]?.id].filter(Boolean),
      foliageId: defaults.foliageId || config.foliages[0]?.id,
      wrappingId: defaults.wrappingId || config.wrappings[0]?.id,
      extraIds: Array.isArray(defaults.extraIds) ? [...defaults.extraIds] : [],
      occasion: defaults.occasion || (config.occasions?.[0] ?? 'Sin ocasión específica'),
      dedication: '',
    };
  }

  let state = createInitialState();
  let lastQuote = null;
  let lastQuoteCode = '';
  let hasRenderedPreview = false;
  const rateSort = { col: 'price', dir: 'asc' };
  const rateRowCache = new Map();

  function buildOptionCard({ className = 'option-card', selected, onClick, children }) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = className;
    btn.setAttribute('aria-pressed', String(Boolean(selected)));
    attachCircularWave(btn);
    btn.append(...children);
    btn.addEventListener('click', onClick);
    return btn;
  }

  function renderSizes() {
    sizesBox.replaceChildren();
    for (const size of config.sizes) {
      const title = document.createElement('span');
      title.className = 'option-title';
      title.textContent = size.name;

      const meta = document.createElement('span');
      meta.className = 'option-meta tabular';
      meta.textContent = `${size.stems} tallos`;

      const desc = document.createElement('span');
      desc.className = 'option-desc';
      desc.textContent = size.description;

      const price = document.createElement('span');
      price.className = 'option-price tabular';
      price.textContent = `Armado ${formatPriceCOP(size.laborPrice)}`;

      sizesBox.append(
        buildOptionCard({
          selected: state.sizeId === size.id,
          onClick: () => {
            state.sizeId = size.id;
            updateUI();
          },
          children: [title, meta, desc, price],
        })
      );
    }
  }

  function renderFlowers() {
    flowersBox.replaceChildren();
    if (flowerHint) {
      flowerHint.textContent = `Seleccionadas: ${state.flowerIds.length} de ${maxFlowers} (puedes combinar hasta ${maxFlowers} flores).`;
    }

    for (const flower of config.flowers) {
      const head = document.createElement('span');
      head.className = 'option-head';

      const swatch = document.createElement('span');
      swatch.className = 'flower-swatch';
      swatch.style.setProperty('--swatch-color', flower.swatchColor);
      swatch.setAttribute('aria-hidden', 'true');

      const title = document.createElement('span');
      title.className = 'option-title';
      title.textContent = flower.name;

      head.append(swatch, title);

      const price = document.createElement('span');
      price.className = 'option-price tabular';
      price.textContent = `${formatPriceCOP(flower.pricePerStem)} / tallo`;

      const desc = document.createElement('span');
      desc.className = 'option-desc';
      desc.textContent = flower.note;

      flowersBox.append(
        buildOptionCard({
          selected: state.flowerIds.includes(flower.id),
          onClick: () => {
            const exists = state.flowerIds.includes(flower.id);
            if (exists) {
              if (state.flowerIds.length === 1) {
                onNotify('Debes mantener al menos una flor principal en tu ramo.');
                return;
              }
              state.flowerIds = state.flowerIds.filter((id) => id !== flower.id);
            } else {
              if (state.flowerIds.length >= maxFlowers) {
                onNotify(`Puedes elegir hasta ${maxFlowers} flores. Desmarca una para cambiarla.`);
                return;
              }
              state.flowerIds = [...state.flowerIds, flower.id];
            }
            updateUI();
          },
          children: [head, price, desc],
        })
      );
    }
  }

  function renderFoliages() {
    foliagesBox.replaceChildren();
    for (const foliage of config.foliages) {
      const title = document.createElement('span');
      title.className = 'option-title';
      title.textContent = foliage.name;

      const price = document.createElement('span');
      price.className = 'option-price tabular';
      price.textContent = `+ ${formatPriceCOP(foliage.price)}`;

      const desc = document.createElement('span');
      desc.className = 'option-desc';
      desc.textContent = foliage.description;

      foliagesBox.append(
        buildOptionCard({
          selected: state.foliageId === foliage.id,
          onClick: () => {
            state.foliageId = foliage.id;
            updateUI();
          },
          children: [title, price, desc],
        })
      );
    }
  }

  function renderWrappings() {
    wrappingsBox.replaceChildren();
    for (const wrapping of config.wrappings) {
      const title = document.createElement('span');
      title.className = 'option-title';
      title.textContent = wrapping.name;

      const price = document.createElement('span');
      price.className = 'option-price tabular';
      price.textContent = `+ ${formatPriceCOP(wrapping.price)}`;

      const desc = document.createElement('span');
      desc.className = 'option-desc';
      desc.textContent = wrapping.description;

      wrappingsBox.append(
        buildOptionCard({
          selected: state.wrappingId === wrapping.id,
          onClick: () => {
            state.wrappingId = wrapping.id;
            updateUI();
          },
          children: [title, price, desc],
        })
      );
    }
  }

  function renderExtras() {
    extrasBox.className = 'extras-switch-list';
    extrasBox.replaceChildren();
    for (const extra of config.extras) {
      const switchEl = createElasticSwitch({
        id: `extra-switch-${extra.id}`,
        label: extra.name,
        sublabel: extra.price === 0 ? 'Incluida sin costo' : `+ ${formatPriceCOP(extra.price)}`,
        checked: state.extraIds.includes(extra.id),
        onChange: (nextChecked) => {
          if (nextChecked) {
            state.extraIds = [...new Set([...state.extraIds, extra.id])];
          } else {
            state.extraIds = state.extraIds.filter((id) => id !== extra.id);
          }
          updateSummary();
          if (!quoteResult.hidden) {
            hideQuoteResult();
          }
        },
      });
      extrasBox.append(switchEl);
    }
  }

  function getOrCreateRateRow(flower) {
    if (rateRowCache.has(flower.id)) {
      return rateRowCache.get(flower.id);
    }
    const tr = document.createElement('tr');
    tr.dataset.flowerId = flower.id;

    const nameTd = document.createElement('td');
    const nameWrap = document.createElement('span');
    nameWrap.className = 'rates-flower-cell';

    const swatch = document.createElement('span');
    swatch.className = 'flower-swatch';
    swatch.style.setProperty('--swatch-color', flower.swatchColor);
    swatch.setAttribute('aria-hidden', 'true');

    const nameText = document.createElement('span');
    nameText.textContent = flower.name;

    nameWrap.append(swatch, nameText);
    nameTd.append(nameWrap);

    const priceTd = document.createElement('td');
    priceTd.className = 'tabular';
    priceTd.textContent = formatPriceCOP(flower.pricePerStem).replace(' COP', '');

    const estTd = document.createElement('td');
    estTd.className = 'tabular';
    estTd.textContent = formatPriceCOP(flower.pricePerStem * 18).replace(' COP', '');

    tr.append(nameTd, priceTd, estTd);
    rateRowCache.set(flower.id, tr);
    return tr;
  }

  function syncRateSortLabels() {
    if (ratesSortNameBtn) {
      ratesSortNameBtn.textContent = rateSort.col === 'name'
        ? `Flor ${rateSort.dir === 'asc' ? '↑' : '↓'}`
        : 'Flor';
      ratesSortNameBtn.setAttribute('aria-pressed', String(rateSort.col === 'name'));
    }
    if (ratesSortPriceBtn) {
      ratesSortPriceBtn.textContent = rateSort.col === 'price'
        ? `Precio / tallo ${rateSort.dir === 'asc' ? '↑' : '↓'}`
        : 'Precio / tallo';
      ratesSortPriceBtn.setAttribute('aria-pressed', String(rateSort.col === 'price'));
    }
  }

  function renderRatesTable({ animate = false } = {}) {
    if (!ratesBody) return;

    const sorted = [...config.flowers].sort((a, b) => {
      if (rateSort.col === 'name') {
        const cmp = a.name.localeCompare(b.name, 'es');
        return rateSort.dir === 'asc' ? cmp : -cmp;
      }
      const cmp = a.pricePerStem - b.pricePerStem;
      return rateSort.dir === 'asc' ? cmp : -cmp;
    });

    const updateRows = () => {
      const rows = sorted.map((flower) => getOrCreateRateRow(flower));
      ratesBody.replaceChildren(...rows);
    };

    syncRateSortLabels();
    if (animate) {
      animateFlipReorder(ratesBody, (el) => el.dataset.flowerId, updateRows);
    } else {
      updateRows();
    }
  }

  function renderOccasions() {
    occasionSelect.replaceChildren();
    for (const occasion of config.occasions || []) {
      const opt = document.createElement('option');
      opt.value = occasion;
      opt.textContent = occasion;
      occasionSelect.append(opt);
    }
    occasionSelect.value = state.occasion;
  }

  function renderLineItems(container, lineItems) {
    container.replaceChildren();
    for (const item of lineItems) {
      const row = document.createElement('li');
      row.className = 'breakdown-row';

      const info = document.createElement('span');
      info.className = 'breakdown-info';

      const name = document.createElement('strong');
      name.textContent = item.label;

      const detail = document.createElement('span');
      detail.textContent = item.detail;

      info.append(name, detail);

      const amount = document.createElement('span');
      amount.className = 'breakdown-amount tabular';
      amount.textContent = item.amount === 0 ? 'Incluida' : formatPriceCOP(item.amount);

      row.append(info, amount);
      container.append(row);
    }
  }

  function updateSummary() {
    const quote = calculateBouquetQuote(config, state);
    lastQuote = quote;

    previewBox.replaceChildren(
      createBouquetPreviewSvg({
        flowers: quote.flowers,
        stems: quote.size.stems,
        wrappingStyle: quote.wrapping.style,
      })
    );
    if (hasRenderedPreview) {
      playCircularReveal(previewBox, 50, 50);
    }
    hasRenderedPreview = true;

    const flowersText = quote.flowerBreakdown
      .map((item) => `${item.stems} ${item.name}`)
      .join(' + ');
    previewSubtitle.textContent = `${quote.size.name} (${quote.size.stems} tallos) · ${flowersText}`;

    renderLineItems(breakdownList, quote.lineItems);
    totalEl.textContent = quote.formattedTotal;
  }

  function hideQuoteResult() {
    quoteResult.hidden = true;
    lastQuoteCode = '';
  }

  function showGeneratedQuote() {
    const quote = calculateBouquetQuote(config, state);
    lastQuote = quote;
    lastQuoteCode = createQuoteReference();

    quoteCodeEl.textContent = lastQuoteCode;
    quoteDateEl.textContent = formatTodayLabel();
    renderLineItems(quoteSummaryList, quote.lineItems);

    const metaParts = [
      `Ocasión: ${quote.occasion}`,
      quote.dedication
        ? `Dedicatoria: "${quote.dedication}"`
        : 'Dedicatoria: Sin mensaje escrito',
    ];
    quoteMetaEl.textContent = metaParts.join(' · ');
    quoteTotalEl.textContent = quote.formattedTotal;

    quoteResult.hidden = false;
    playCircularReveal(quoteResult, 50, 12);
    quoteResult.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    onNotify(`Cotización ${lastQuoteCode} generada.`);
  }

  function updateUI() {
    renderSizes();
    renderFlowers();
    renderFoliages();
    renderWrappings();
    renderExtras();
    updateSummary();
    if (!quoteResult.hidden) {
      hideQuoteResult();
    }
  }

  if (ratesSortNameBtn) {
    ratesSortNameBtn.addEventListener('click', () => {
      if (rateSort.col === 'name') {
        rateSort.dir = rateSort.dir === 'asc' ? 'desc' : 'asc';
      } else {
        rateSort.col = 'name';
        rateSort.dir = 'asc';
      }
      renderRatesTable({ animate: true });
    });
  }

  if (ratesSortPriceBtn) {
    ratesSortPriceBtn.addEventListener('click', () => {
      if (rateSort.col === 'price') {
        rateSort.dir = rateSort.dir === 'asc' ? 'desc' : 'asc';
      } else {
        rateSort.col = 'price';
        rateSort.dir = 'asc';
      }
      renderRatesTable({ animate: true });
    });
  }

  createMorphButton(generateBtn);
  createMorphButton(quickWaBtn);
  createMorphButton(quoteWaBtn);

  occasionSelect.addEventListener('change', () => {
    state.occasion = occasionSelect.value;
    if (!quoteResult.hidden) hideQuoteResult();
  });

  dedicationInput.addEventListener('input', () => {
    state.dedication = dedicationInput.value.slice(0, MAX_DEDICATION);
    dedicationCount.textContent = `${state.dedication.length} / ${MAX_DEDICATION}`;
    if (!quoteResult.hidden) hideQuoteResult();
  });

  generateBtn.addEventListener('click', () => {
    runMorphButtonAction(generateBtn, showGeneratedQuote, { loadingMs: 360, successMs: 420 });
  });

  quickWaBtn.addEventListener('click', () => {
    const quote = lastQuote || calculateBouquetQuote(config, state);
    const code = lastQuoteCode || createQuoteReference();
    onRequestWhatsApp(buildCustomBouquetWhatsAppPayload(catalog, quote, code), quickWaBtn);
  });

  quoteWaBtn.addEventListener('click', () => {
    const quote = lastQuote || calculateBouquetQuote(config, state);
    const code = lastQuoteCode || createQuoteReference();
    onRequestWhatsApp(buildCustomBouquetWhatsAppPayload(catalog, quote, code), quoteWaBtn);
  });

  quoteCopyBtn.addEventListener('click', async () => {
    const quote = lastQuote || calculateBouquetQuote(config, state);
    const summaryText = formatQuoteSummaryText(quote, {
      brandName: catalog.brand.brandName,
      quoteCode: lastQuoteCode,
      isMockData: catalog.isMockData === true,
    });
    try {
      await navigator.clipboard.writeText(summaryText);
      onNotify('Resumen de cotización copiado al portapapeles.');
    } catch {
      onNotify('No se pudo copiar automáticamente. Usa el botón de WhatsApp para ver el resumen.');
    }
  });

  resetBtn.addEventListener('click', () => {
    state = createInitialState();
    dedicationInput.value = '';
    dedicationCount.textContent = `0 / ${MAX_DEDICATION}`;
    renderOccasions();
    hideQuoteResult();
    updateUI();
    onNotify('Configurador restablecido a los valores iniciales.');
  });

  renderOccasions();
  renderRatesTable({ animate: false });
  dedicationCount.textContent = `0 / ${MAX_DEDICATION}`;
  updateUI();
}
