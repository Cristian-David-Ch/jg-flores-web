/**
 * Vista interactiva del módulo "Armar mi ramo" y generador de cotización en COP.
 * Incluye barra de progreso, cantidades personalizables por flor, entrega/fecha/sede,
 * onda circular, botones morphing, switches elásticos tipo "gota" y tabla FLIP dinámica.
 * 100% construcción segura del DOM (createElement, textContent, replaceChildren).
 */

import {
  buildOrderClaritySummary,
  formatPriceCOP,
  getBranches,
  getDeliveryModes,
  isValidWhatsAppNumber,
} from '../services/catalogService.js?v=49e8e2e6';
import {
  buildCustomBouquetWhatsAppPayload,
  calculateBouquetQuote,
  createQuoteReference,
  formatQuoteSummaryText,
} from '../services/bouquetService.js?v=49e8e2e6';
import { createBouquetPreviewSvg } from './illustrations.js?v=49e8e2e6';
import {
  animateFlipReorder,
  attachCircularWave,
  createElasticSwitch,
  createMorphButton,
  playCircularReveal,
  runMorphButtonAction,
} from './microInteractions.js?v=49e8e2e6';

const MAX_DEDICATION = 180;
const STEM_STEP = 2;

function formatTodayLabel() {
  return new Intl.DateTimeFormat('es-CO', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());
}

function getTodayIsoDate() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function initBouquetBuilder({
  catalog,
  onRequestWhatsApp,
  onNotify = () => {},
  whatsappAllowed = true,
}) {
  const section = document.getElementById('armar-ramo');
  if (!section) return;

  const config = catalog?.bouquetBuilder;
  const builderLayout = section.querySelector('.builder-layout');
  const progressBar = document.getElementById('builder-progress-bar');
  const progressText = document.getElementById('builder-progress-text');

  const generateBtn = document.getElementById('builder-generate-btn');
  const quickWaBtn = document.getElementById('builder-wa-btn');
  const barWaBtn = document.getElementById('builder-bar-wa-btn');
  const quoteWaBtn = document.getElementById('quote-wa-btn');
  const previewSubtitle = document.getElementById('builder-preview-subtitle');
  const totalEl = document.getElementById('builder-total');
  const validationBox = document.getElementById('builder-validation-error');
  const includesClarityEl = document.getElementById('builder-includes-clarity');
  const deliveryClarityEl = document.getElementById('builder-delivery-clarity');
  const storeConfirmsEl = document.getElementById('builder-store-confirms');
  const quoteClarityNoteEl = document.getElementById('quote-clarity-note');

  if (
    !config ||
    !Array.isArray(config.sizes) ||
    config.sizes.length === 0 ||
    !Array.isArray(config.flowers) ||
    config.flowers.length === 0
  ) {
    if (previewSubtitle) {
      previewSubtitle.textContent = 'Configurador pendiente de configuración comercial.';
    }
    if (totalEl) {
      totalEl.textContent = 'Pendiente';
    }
    if (generateBtn) generateBtn.disabled = true;
    if (quickWaBtn) quickWaBtn.disabled = true;
    if (barWaBtn) barWaBtn.disabled = true;
    if (quoteWaBtn) quoteWaBtn.disabled = true;
    if (progressBar) progressBar.hidden = true;
    if (builderLayout) {
      const pending = document.createElement('p');
      pending.className = 'module-pending';
      pending.textContent =
        'El configurador "Armar mi ramo" está pendiente de configuración de tarifas reales.';
      builderLayout.replaceChildren(pending);
    }
    return;
  }

  const sizesBox = document.getElementById('builder-sizes');
  const flowersBox = document.getElementById('builder-flowers');
  const flowerHint = document.getElementById('builder-flower-hint');
  const stemControlsBox = document.getElementById('builder-stem-controls');
  const foliagesBox = document.getElementById('builder-foliages');
  const wrappingsBox = document.getElementById('builder-wrappings');
  const extrasBox = document.getElementById('builder-extras');
  const occasionSelect = document.getElementById('builder-occasion');
  const deliveryTypeSelect = document.getElementById('builder-delivery-type');
  const branchSelect = document.getElementById('builder-branch');
  const branchField = document.getElementById('builder-branch-field');
  const deliveryDateInput = document.getElementById('builder-delivery-date');
  const dedicationInput = document.getElementById('builder-dedication');
  const dedicationCount = document.getElementById('builder-dedication-count');

  const ratesBody = document.getElementById('flower-rates-body');
  const ratesSortNameBtn = document.getElementById('rates-sort-name');
  const ratesSortPriceBtn = document.getElementById('rates-sort-price');
  const ratesEstHeader = document.getElementById('rates-est-header');

  const previewBox = document.getElementById('builder-preview-media');
  const breakdownList = document.getElementById('builder-breakdown');
  const resetBtn = document.getElementById('builder-reset-btn');

  const quoteResult = document.getElementById('quote-result');
  const quoteCodeEl = document.getElementById('quote-code');
  const quoteDateEl = document.getElementById('quote-date');
  const quoteSummaryList = document.getElementById('quote-summary-list');
  const quoteMetaEl = document.getElementById('quote-meta');
  const quoteTotalEl = document.getElementById('quote-total');
  const quoteCopyBtn = document.getElementById('quote-copy-btn');

  const defaults = config.defaults || {};
  const branches = getBranches(catalog);
  const deliveryModes = getDeliveryModes(catalog);
  const canOrderWhatsApp = whatsappAllowed && isValidWhatsAppNumber(catalog.brand?.whatsappNumber);

  const minStemsPerFlower = Number.isInteger(catalog.catalogConfig?.minStemsPerFlower)
    ? catalog.catalogConfig.minStemsPerFlower
    : 4;
  const maxTotalStems = Number.isInteger(catalog.catalogConfig?.maxTotalStems)
    ? catalog.catalogConfig.maxTotalStems
    : 60;
  const allowCustomStems = catalog.catalogConfig?.allowCustomStems !== false;

  const maxFlowers = Number.isInteger(config.maxFlowers) && config.maxFlowers > 0
    ? config.maxFlowers
    : 2;

  function distributeDefaultStems(sizeId, flowerIds) {
    const size = config.sizes.find((item) => item.id === sizeId) || config.sizes[0];
    const stems = size?.stems || 12;
    const map = {};
    flowerIds.forEach((id, index) => {
      map[id] = flowerIds.length === 1
        ? stems
        : index === 0
          ? Math.ceil(stems / 2)
          : stems - Math.ceil(stems / 2);
    });
    return map;
  }

  function createInitialState() {
    const sizeId = defaults.sizeId || config.sizes[0]?.id;
    const flowerIds = Array.isArray(defaults.flowerIds) && defaults.flowerIds.length > 0
      ? [...defaults.flowerIds].slice(0, maxFlowers)
      : [config.flowers[0]?.id].filter(Boolean);

    return {
      sizeId,
      flowerIds,
      stemQuantities: distributeDefaultStems(sizeId, flowerIds),
      foliageId: defaults.foliageId || config.foliages[0]?.id,
      wrappingId: defaults.wrappingId || config.wrappings[0]?.id,
      extraIds: Array.isArray(defaults.extraIds) ? [...defaults.extraIds] : [],
      occasion: defaults.occasion || (config.occasions?.[0] ?? 'Sin ocasión específica'),
      deliveryType: deliveryModes[0]?.id || 'domicilio',
      branchId: branches[0]?.id || '',
      deliveryDate: '',
      dedication: '',
    };
  }

  let state = createInitialState();
  let lastQuote = null;
  let lastQuoteCode = '';
  let hasRenderedPreview = false;
  let lastEstStems = 18;
  const rateSort = { col: 'price', dir: 'asc' };
  const rateRowCache = new Map();

  function getSelectedBranchName() {
    return branches.find((item) => item.id === state.branchId)?.name || '';
  }

  function getQuoteSelection() {
    return {
      sizeId: state.sizeId,
      flowerIds: state.flowerIds,
      stemQuantities: allowCustomStems ? state.stemQuantities : undefined,
      foliageId: state.foliageId,
      wrappingId: state.wrappingId,
      extraIds: state.extraIds,
      occasion: state.occasion,
      deliveryType: state.deliveryType,
      deliveryDate: state.deliveryDate,
      branchName: getSelectedBranchName(),
      dedication: state.dedication,
    };
  }

  function computeQuote() {
    return calculateBouquetQuote(config, getQuoteSelection(), {
      minStemsPerFlower,
      maxTotalStems,
      referenceDate: getTodayIsoDate(),
    });
  }

  function setValidationError(message = '') {
    if (!validationBox) return;
    if (message) {
      validationBox.textContent = message;
      validationBox.hidden = false;
      if (generateBtn) generateBtn.disabled = true;
      if (quickWaBtn) quickWaBtn.disabled = true;
      if (barWaBtn) barWaBtn.disabled = true;
      if (quoteWaBtn) quoteWaBtn.disabled = true;
    } else {
      validationBox.textContent = '';
      validationBox.hidden = true;
      if (generateBtn) generateBtn.disabled = false;
      if (quickWaBtn) {
        quickWaBtn.disabled = !canOrderWhatsApp;
        quickWaBtn.setAttribute('aria-disabled', String(!canOrderWhatsApp));
      }
      if (barWaBtn) {
        barWaBtn.disabled = !canOrderWhatsApp;
        barWaBtn.setAttribute('aria-disabled', String(!canOrderWhatsApp));
      }
      if (quoteWaBtn) {
        quoteWaBtn.disabled = !canOrderWhatsApp;
        quoteWaBtn.setAttribute('aria-disabled', String(!canOrderWhatsApp));
      }
    }
  }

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
            state.stemQuantities = distributeDefaultStems(state.sizeId, state.flowerIds);
            updateUI();
          },
          children: [title, meta, desc, price],
        })
      );
    }
  }

  function renderStemControls() {
    if (!stemControlsBox) return;
    if (!allowCustomStems) {
      stemControlsBox.hidden = true;
      return;
    }

    stemControlsBox.hidden = false;
    stemControlsBox.replaceChildren();

    const currentTotal = state.flowerIds.reduce(
      (sum, id) => sum + (state.stemQuantities[id] ?? 0),
      0
    );

    const head = document.createElement('p');
    head.className = 'builder-step-hint tabular';
    head.textContent = `Ajusta la cantidad de tallos por flor (total actual: ${currentTotal} / máx. ${maxTotalStems}).`;
    stemControlsBox.append(head);

    for (const flowerId of state.flowerIds) {
      const flower = config.flowers.find((item) => item.id === flowerId);
      if (!flower) continue;
      const qty = state.stemQuantities[flowerId] ?? minStemsPerFlower;

      const row = document.createElement('div');
      row.className = 'stem-qty-row';

      const info = document.createElement('div');
      info.className = 'stem-qty-info';

      const swatch = document.createElement('span');
      swatch.className = 'flower-swatch';
      swatch.style.setProperty('--swatch-color', flower.swatchColor);
      swatch.setAttribute('aria-hidden', 'true');

      const name = document.createElement('strong');
      name.textContent = flower.name;

      const rate = document.createElement('span');
      rate.className = 'tabular stem-qty-rate';
      rate.textContent = `${formatPriceCOP(flower.pricePerStem)} / tallo`;

      info.append(swatch, name, rate);

      const stepper = document.createElement('div');
      stepper.className = 'qty-stepper';

      const minusBtn = document.createElement('button');
      minusBtn.type = 'button';
      minusBtn.className = 'qty-btn';
      minusBtn.textContent = '−';
      minusBtn.setAttribute('aria-label', `Disminuir tallos de ${flower.name}`);
      minusBtn.disabled = qty <= minStemsPerFlower;
      minusBtn.addEventListener('click', () => {
        const next = Math.max(minStemsPerFlower, qty - STEM_STEP);
        if (next === qty) return;
        state.stemQuantities = { ...state.stemQuantities, [flowerId]: next };
        updateUI();
      });

      const valueEl = document.createElement('span');
      valueEl.className = 'qty-value tabular';
      valueEl.setAttribute('aria-live', 'polite');
      valueEl.textContent = `${qty} tallos`;

      const plusBtn = document.createElement('button');
      plusBtn.type = 'button';
      plusBtn.className = 'qty-btn';
      plusBtn.textContent = '+';
      plusBtn.setAttribute('aria-label', `Aumentar tallos de ${flower.name}`);
      plusBtn.disabled = currentTotal + STEM_STEP > maxTotalStems;
      plusBtn.addEventListener('click', () => {
        const next = qty + STEM_STEP;
        if (currentTotal - qty + next > maxTotalStems) {
          onNotify(`El máximo permitido es ${maxTotalStems} tallos por ramo.`);
          return;
        }
        state.stemQuantities = { ...state.stemQuantities, [flowerId]: next };
        updateUI();
      });

      stepper.append(minusBtn, valueEl, plusBtn);
      row.append(info, stepper);
      stemControlsBox.append(row);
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
            state.stemQuantities = distributeDefaultStems(state.sizeId, state.flowerIds);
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
    estTd.className = 'tabular rates-est-cell';
    estTd.textContent = formatPriceCOP(flower.pricePerStem * lastEstStems).replace(' COP', '');

    tr.append(nameTd, priceTd, estTd);
    rateRowCache.set(flower.id, tr);
    return tr;
  }

  function updateRatesEstimates(stemCount) {
    lastEstStems = stemCount;
    if (ratesEstHeader) {
      ratesEstHeader.textContent = `Est. ${stemCount} tallos`;
    }
    for (const flower of config.flowers) {
      const row = rateRowCache.get(flower.id);
      if (!row) continue;
      const cell = row.querySelector('.rates-est-cell');
      if (cell) {
        cell.textContent = formatPriceCOP(flower.pricePerStem * stemCount).replace(' COP', '');
      }
    }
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
    updateRatesEstimates(lastEstStems);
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

  function renderDeliveryFields() {
    if (deliveryTypeSelect) {
      deliveryTypeSelect.replaceChildren();
      for (const mode of deliveryModes) {
        const opt = document.createElement('option');
        opt.value = mode.id;
        opt.textContent = mode.label;
        deliveryTypeSelect.append(opt);
      }
      deliveryTypeSelect.value = state.deliveryType;
    }

    if (branchSelect) {
      branchSelect.replaceChildren();
      for (const branch of branches) {
        const opt = document.createElement('option');
        opt.value = branch.id;
        opt.textContent = branch.name;
        branchSelect.append(opt);
      }
      branchSelect.value = state.branchId;
    }

    if (branchField) {
      branchField.hidden = branches.length === 0;
    }

    if (deliveryDateInput) {
      deliveryDateInput.min = getTodayIsoDate();
      deliveryDateInput.value = state.deliveryDate;
    }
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

  function updateProgressBar(quote) {
    if (!progressText) return;
    const modeLabel = deliveryModes.find((m) => m.id === state.deliveryType)?.label || 'Entrega por confirmar';
    progressText.textContent = `${quote.size.name} · ${quote.totalStems} tallos · ${modeLabel} · ${quote.formattedTotal}`;
  }

  function syncBuilderClarity(quote) {
    const modeLabel = deliveryModes.find((m) => m.id === state.deliveryType)?.label || 'Entrega por confirmar';
    const clarity = buildOrderClaritySummary(catalog, {
      deliveryType: state.deliveryType,
      selectedBranchId: state.branchId,
      productIncludes: [
        `${quote.totalStems} tallos seleccionados`,
        `Follaje: ${quote.foliage.name}`,
        `Empaque: ${quote.wrapping.name}`,
        ...quote.extras.map((e) => e.name),
      ],
    });
    if (includesClarityEl) {
      includesClarityEl.textContent = `${clarity.includesText} Incluye mano de obra y armado.`;
    }
    if (deliveryClarityEl) {
      deliveryClarityEl.textContent = `${clarity.deliveryCostText} Cobertura: ${clarity.coverageText}`;
    }
    if (storeConfirmsEl) {
      storeConfirmsEl.textContent = clarity.storeConfirmsItems.join(' · ');
    }
    if (quoteClarityNoteEl) {
      quoteClarityNoteEl.textContent =
        `Modalidad: ${modeLabel}. ${clarity.deliveryCostText} Paso final: la tienda confirma ${clarity.storeConfirmsItems.join(', ').toLowerCase()} por WhatsApp.`;
    }
  }

  function updateSummary() {
    try {
      const quote = computeQuote();
      lastQuote = quote;
      setValidationError('');

      previewBox.replaceChildren(
        createBouquetPreviewSvg({
          flowers: quote.flowers,
          stems: quote.totalStems,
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
      previewSubtitle.textContent = `${quote.size.name} (${quote.totalStems} tallos) · ${flowersText}`;

      renderLineItems(breakdownList, quote.lineItems);
      totalEl.textContent = quote.formattedTotal;
      updateRatesEstimates(quote.totalStems);
      updateProgressBar(quote);
      syncBuilderClarity(quote);
    } catch (error) {
      lastQuote = null;
      previewSubtitle.textContent = 'Revisa la selección para calcular tu cotización.';
      totalEl.textContent = 'Por validar';
      setValidationError(error.message);
    }
  }

  function hideQuoteResult() {
    quoteResult.hidden = true;
    lastQuoteCode = '';
  }

  function showGeneratedQuote() {
    let quote;
    try {
      quote = computeQuote();
    } catch (error) {
      setValidationError(error.message);
      onNotify(error.message);
      return;
    }

    lastQuote = quote;
    lastQuoteCode = createQuoteReference();

    quoteCodeEl.textContent = lastQuoteCode;
    quoteDateEl.textContent = formatTodayLabel();
    renderLineItems(quoteSummaryList, quote.lineItems);

    const deliveryModeLabel = deliveryModes.find((m) => m.id === quote.deliveryType)?.label || '';
    const metaParts = [
      `Ocasión: ${quote.occasion}`,
      deliveryModeLabel ? `Entrega: ${deliveryModeLabel}` : null,
      quote.deliveryDate ? `Fecha: ${quote.deliveryDate}` : null,
      quote.deliveryType === 'recoger' && quote.branchName ? `Sede: ${quote.branchName}` : null,
      quote.dedication
        ? `Dedicatoria: "${quote.dedication}"`
        : 'Dedicatoria: Sin mensaje escrito',
    ].filter(Boolean);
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
    renderStemControls();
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
  if (barWaBtn) createMorphButton(barWaBtn);
  createMorphButton(quoteWaBtn);

  occasionSelect.addEventListener('change', () => {
    state.occasion = occasionSelect.value;
    if (!quoteResult.hidden) hideQuoteResult();
  });

  if (deliveryTypeSelect) {
    deliveryTypeSelect.addEventListener('change', () => {
      state.deliveryType = deliveryTypeSelect.value;
      updateSummary();
      if (!quoteResult.hidden) hideQuoteResult();
    });
  }

  if (branchSelect) {
    branchSelect.addEventListener('change', () => {
      state.branchId = branchSelect.value;
      updateSummary();
      if (!quoteResult.hidden) hideQuoteResult();
    });
  }

  if (deliveryDateInput) {
    deliveryDateInput.addEventListener('change', () => {
      state.deliveryDate = deliveryDateInput.value;
      updateSummary();
      if (!quoteResult.hidden) hideQuoteResult();
    });
  }

  dedicationInput.addEventListener('input', () => {
    state.dedication = dedicationInput.value.slice(0, MAX_DEDICATION);
    dedicationCount.textContent = `${state.dedication.length} / ${MAX_DEDICATION}`;
    if (!quoteResult.hidden) hideQuoteResult();
  });

  generateBtn.addEventListener('click', () => {
    runMorphButtonAction(generateBtn, showGeneratedQuote, { loadingMs: 360, successMs: 420 });
  });

  function sendBuilderQuoteToWhatsApp(triggerEl) {
    try {
      const quote = lastQuote || computeQuote();
      const code = lastQuoteCode || createQuoteReference();
      onRequestWhatsApp(buildCustomBouquetWhatsAppPayload(catalog, quote, code), triggerEl);
    } catch (error) {
      setValidationError(error.message);
      onNotify(error.message);
    }
  }

  quickWaBtn.addEventListener('click', () => sendBuilderQuoteToWhatsApp(quickWaBtn));
  if (barWaBtn) {
    barWaBtn.addEventListener('click', () => sendBuilderQuoteToWhatsApp(barWaBtn));
  }
  quoteWaBtn.addEventListener('click', () => sendBuilderQuoteToWhatsApp(quoteWaBtn));

  quoteCopyBtn.addEventListener('click', async () => {
    try {
      const quote = lastQuote || computeQuote();
      const summaryText = formatQuoteSummaryText(quote, {
        brandName: catalog.brand.brandName,
        quoteCode: lastQuoteCode,
        isMockData: catalog.isMockData === true,
      });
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
    renderDeliveryFields();
    hideQuoteResult();
    updateUI();
    onNotify('Configurador restablecido a los valores iniciales.');
  });

  renderOccasions();
  renderDeliveryFields();
  renderRatesTable({ animate: false });
  dedicationCount.textContent = `0 / ${MAX_DEDICATION}`;
  updateUI();
}
