/**
 * Vista interactiva del módulo "Armar mi ramo" y generador de cotización en COP.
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

  function buildOptionCard({ className = 'option-card', selected, onClick, children }) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = className;
    btn.setAttribute('aria-pressed', String(Boolean(selected)));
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
    extrasBox.replaceChildren();
    for (const extra of config.extras) {
      const label = document.createElement('span');
      label.className = 'extra-chip-label';
      label.textContent = extra.name;

      const price = document.createElement('span');
      price.className = 'extra-chip-price tabular';
      price.textContent = extra.price === 0 ? 'Incluida' : `+ ${formatPriceCOP(extra.price)}`;

      extrasBox.append(
        buildOptionCard({
          className: 'extra-chip',
          selected: state.extraIds.includes(extra.id),
          onClick: () => {
            if (state.extraIds.includes(extra.id)) {
              state.extraIds = state.extraIds.filter((id) => id !== extra.id);
            } else {
              state.extraIds = [...state.extraIds, extra.id];
            }
            updateUI();
          },
          children: [label, price],
        })
      );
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

  occasionSelect.addEventListener('change', () => {
    state.occasion = occasionSelect.value;
    if (!quoteResult.hidden) hideQuoteResult();
  });

  dedicationInput.addEventListener('input', () => {
    state.dedication = dedicationInput.value.slice(0, MAX_DEDICATION);
    dedicationCount.textContent = `${state.dedication.length} / ${MAX_DEDICATION}`;
    if (!quoteResult.hidden) hideQuoteResult();
  });

  generateBtn.addEventListener('click', showGeneratedQuote);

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
  dedicationCount.textContent = `0 / ${MAX_DEDICATION}`;
  updateUI();
}
