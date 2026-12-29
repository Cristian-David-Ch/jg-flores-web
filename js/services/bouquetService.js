/**
 * Servicio puro para el módulo "Armar mi ramo" y generación de cotizaciones en COP.
 * Sin dependencias del DOM para facilitar pruebas unitarias en Node.js.
 */

import { buildWhatsAppUrl, formatDeliveryDetails, formatPriceCOP } from './catalogService.js?v=49e8e2e6';

const MAX_DEDICATION_LENGTH = 180;
const DEFAULT_MAX_TOTAL_STEMS = 60;

function isValidIsoDate(rawDate) {
  if (typeof rawDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(rawDate.trim())) {
    return false;
  }
  const [y, m, d] = rawDate.trim().split('-').map(Number);
  const parsed = new Date(Date.UTC(y, m - 1, d));
  return (
    parsed.getUTCFullYear() === y &&
    parsed.getUTCMonth() === m - 1 &&
    parsed.getUTCDate() === d
  );
}

/**
 * Calcula el desglose y total exacto en COP de un ramo personalizado.
 * Bloquea explícitamente tarifas inválidas o cotizaciones <= $ 0 COP.
 */
export function calculateBouquetQuote(config, selection = {}, options = {}) {
  if (!config || typeof config !== 'object') {
    throw new Error('La configuración de "Armar mi ramo" no está disponible.');
  }

  const maxFlowers = Number.isInteger(config.maxFlowers) && config.maxFlowers > 0
    ? config.maxFlowers
    : 2;
  const minStemsPerFlower = Number.isInteger(options.minStemsPerFlower) && options.minStemsPerFlower > 0
    ? options.minStemsPerFlower
    : 1;
  const maxTotalStems = Number.isInteger(options.maxTotalStems) && options.maxTotalStems > 0
    ? options.maxTotalStems
    : DEFAULT_MAX_TOTAL_STEMS;

  const size = (config.sizes || []).find((item) => item.id === selection.sizeId);
  if (!size) {
    throw new Error(`Tamaño de ramo no válido: "${selection.sizeId ?? ''}"`);
  }
  if (!Number.isInteger(size.stems) || size.stems <= 0) {
    throw new Error(`Cantidad de tallos inválida para el tamaño "${size.name}".`);
  }
  if (!Number.isFinite(size.laborPrice) || size.laborPrice < 0) {
    throw new Error(`Tarifa de armado inválida para el tamaño "${size.name}".`);
  }

  const requestedFlowerIds = Array.isArray(selection.flowerIds)
    ? [...new Set(selection.flowerIds.filter(Boolean))]
    : [];

  if (requestedFlowerIds.length === 0) {
    throw new Error('Debes seleccionar al menos una flor principal.');
  }

  if (requestedFlowerIds.length > maxFlowers) {
    throw new Error(`Solo puedes combinar hasta ${maxFlowers} tipos de flor.`);
  }

  const flowers = requestedFlowerIds.map((id) => {
    const found = (config.flowers || []).find((item) => item.id === id);
    if (!found) {
      throw new Error(`Flor no válida: "${id}"`);
    }
    if (!Number.isFinite(found.pricePerStem) || found.pricePerStem <= 0) {
      throw new Error(`Tarifa por tallo inválida para "${found.name}".`);
    }
    return found;
  });

  const foliage = (config.foliages || []).find((item) => item.id === selection.foliageId);
  if (!foliage) {
    throw new Error(`Follaje no válido: "${selection.foliageId ?? ''}"`);
  }
  if (!Number.isFinite(foliage.price) || foliage.price < 0) {
    throw new Error(`Tarifa de follaje inválida para "${foliage.name}".`);
  }

  const wrapping = (config.wrappings || []).find((item) => item.id === selection.wrappingId);
  if (!wrapping) {
    throw new Error(`Empaque no válido: "${selection.wrappingId ?? ''}"`);
  }
  if (!Number.isFinite(wrapping.price) || wrapping.price < 0) {
    throw new Error(`Tarifa de empaque inválida para "${wrapping.name}".`);
  }

  const requestedExtraIds = Array.isArray(selection.extraIds)
    ? [...new Set(selection.extraIds.filter(Boolean))]
    : [];

  const extras = requestedExtraIds.map((id) => {
    const found = (config.extras || []).find((item) => item.id === id);
    if (!found) {
      throw new Error(`Extra no válido: "${id}"`);
    }
    if (!Number.isFinite(found.price) || found.price < 0) {
      throw new Error(`Tarifa de extra inválida para "${found.name}".`);
    }
    return found;
  });

  // Reparto de tallos: cantidades personalizadas o reparto automático del tamaño
  const hasCustomQty = selection.stemQuantities && typeof selection.stemQuantities === 'object';
  const baseStems = Number(size.stems);
  const flowerBreakdown = flowers.map((flower, index) => {
    let count;
    if (hasCustomQty && Object.prototype.hasOwnProperty.call(selection.stemQuantities, flower.id)) {
      const requested = selection.stemQuantities[flower.id];
      if (!Number.isInteger(requested) || requested < minStemsPerFlower) {
        throw new Error(
          `Cantidad inválida para "${flower.name}" (mínimo ${minStemsPerFlower} tallos).`
        );
      }
      count = requested;
    } else {
      count = flowers.length === 1
        ? baseStems
        : index === 0
          ? Math.ceil(baseStems / 2)
          : baseStems - Math.ceil(baseStems / 2);
    }

    const subtotal = count * flower.pricePerStem;
    return {
      ...flower,
      stems: count,
      subtotal,
    };
  });

  const totalStems = flowerBreakdown.reduce((sum, item) => sum + item.stems, 0);
  if (totalStems <= 0 || totalStems > maxTotalStems) {
    throw new Error(`El total de tallos debe estar entre 1 y ${maxTotalStems}.`);
  }

  const flowersSubtotal = flowerBreakdown.reduce((sum, item) => sum + item.subtotal, 0);
  const foliagePrice = Number(foliage.price);
  const wrappingPrice = Number(wrapping.price);
  const laborPrice = Number(size.laborPrice);
  const extrasSubtotal = extras.reduce((sum, item) => sum + Number(item.price), 0);
  const total = flowersSubtotal + foliagePrice + wrappingPrice + laborPrice + extrasSubtotal;

  if (!Number.isFinite(total) || total <= 0) {
    throw new Error('La cotización debe ser mayor a $ 0 COP.');
  }

  const occasion = String(selection.occasion ?? '').trim() || (config.occasions?.[0] ?? 'Sin ocasión específica');
  const dedication = String(selection.dedication ?? '')
    .trim()
    .slice(0, MAX_DEDICATION_LENGTH);

  const deliveryType = String(selection.deliveryType ?? '').trim();
  const branchName = String(selection.branchName ?? '').trim();
  const rawDeliveryDate = String(selection.deliveryDate ?? '').trim();
  let deliveryDate = '';
  if (rawDeliveryDate) {
    if (!isValidIsoDate(rawDeliveryDate)) {
      throw new Error('La fecha de entrega solicitada no es válida.');
    }
    if (options.referenceDate && isValidIsoDate(options.referenceDate) && rawDeliveryDate < options.referenceDate) {
      throw new Error('La fecha de entrega no puede ser anterior a hoy.');
    }
    deliveryDate = rawDeliveryDate;
  }

  const lineItems = [
    ...flowerBreakdown.map((item) => ({
      label: item.name,
      detail: `${item.stems} tallos × ${formatPriceCOP(item.pricePerStem)}`,
      amount: item.subtotal,
    })),
    {
      label: 'Follaje',
      detail: foliage.name,
      amount: foliagePrice,
    },
    {
      label: 'Presentación',
      detail: wrapping.name,
      amount: wrappingPrice,
    },
    {
      label: 'Diseño y armado',
      detail: totalStems === size.stems
        ? `Tamaño ${size.name} (${size.stems} tallos)`
        : `Base ${size.name} · ${totalStems} tallos personalizados`,
      amount: laborPrice,
    },
    ...extras.map((extra) => ({
      label: 'Extra',
      detail: extra.name,
      amount: Number(extra.price),
    })),
  ];

  return {
    size,
    totalStems,
    flowers,
    flowerBreakdown,
    foliage,
    wrapping,
    extras,
    occasion,
    dedication,
    deliveryType,
    deliveryDate,
    branchName,
    flowersSubtotal,
    foliagePrice,
    wrappingPrice,
    laborPrice,
    extrasSubtotal,
    lineItems,
    total,
    formattedTotal: formatPriceCOP(total),
  };
}

/**
 * Genera una referencia legible de cotización (ej. COT-20261226-A7K2).
 */
export function createQuoteReference(date = new Date()) {
  const safeDate = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const year = safeDate.getFullYear();
  const month = String(safeDate.getMonth() + 1).padStart(2, '0');
  const day = String(safeDate.getDate()).padStart(2, '0');
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 4; i += 1) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `COT-${year}${month}${day}-${suffix}`;
}

/**
 * Formatea un resumen en texto plano de la cotización para copiar o compartir.
 */
export function formatQuoteSummaryText(
  quote,
  { brandName = 'J&G Flores', quoteCode = '', isMockData = false } = {}
) {
  const stemCount = quote.totalStems ?? quote.size.stems;
  const deliveryText = formatDeliveryDetails({
    deliveryType: quote.deliveryType,
    deliveryDate: quote.deliveryDate,
    branchName: quote.branchName,
  });

  const lines = [
    `Cotización — ${brandName}`,
    quoteCode ? `Código: ${quoteCode}` : null,
    `Tamaño: ${quote.size.name} (${stemCount} tallos)`,
    `Flores: ${quote.flowerBreakdown.map((f) => `${f.stems} ${f.name}`).join(' + ')}`,
    `Follaje: ${quote.foliage.name}`,
    `Presentación: ${quote.wrapping.name}`,
    quote.extras.length > 0
      ? `Extras: ${quote.extras.map((e) => e.name).join(', ')}`
      : 'Extras: Ninguno',
    `Ocasión: ${quote.occasion}`,
    deliveryText ? `Entrega: ${deliveryText}` : null,
    quote.dedication ? `Dedicatoria: "${quote.dedication}"` : null,
    '',
    'Desglose:',
    ...quote.lineItems.map(
      (item) => `- ${item.label} (${item.detail}): ${formatPriceCOP(item.amount)}`
    ),
    '',
    `Total estimado: ${quote.formattedTotal}`,
    isMockData
      ? '(Valores de referencia con datos de prueba — confirmar precio final por WhatsApp.)'
      : '(Precio sujeto a disponibilidad de flor de temporada.)',
  ].filter((line) => line !== null);

  return lines.join('\n');
}

/**
 * Construye el payload seguro de WhatsApp para enviar la cotización de un ramo personalizado.
 */
export function buildCustomBouquetWhatsAppPayload(catalog, quote, quoteCode = '') {
  const number = catalog.brand.whatsappNumber;
  const stemCount = quote.totalStems ?? quote.size.stems;
  const flowersText = quote.flowerBreakdown
    .map((item) => `${item.stems} ${item.name}`)
    .join(' + ');
  const extrasText = quote.extras.length > 0
    ? quote.extras.map((item) => item.name).join(', ')
    : 'Ninguno';
  const deliveryText = formatDeliveryDetails({
    deliveryType: quote.deliveryType,
    deliveryDate: quote.deliveryDate,
    branchName: quote.branchName,
  });

  const parts = [
    `Hola ${catalog.brand.brandName}, quiero cotizar mi ramo personalizado${quoteCode ? ` (${quoteCode})` : ''}:`,
    `• Tamaño: ${quote.size.name} (${stemCount} tallos)`,
    `• Flores: ${flowersText}`,
    `• Follaje: ${quote.foliage.name}`,
    `• Presentación: ${quote.wrapping.name}`,
    `• Extras: ${extrasText}`,
    `• Ocasión: ${quote.occasion}`,
  ];

  if (deliveryText) {
    parts.push(`• Entrega: ${deliveryText}`);
  }

  if (quote.dedication) {
    parts.push(`• Dedicatoria: "${quote.dedication}"`);
  }

  parts.push(`• Total estimado: ${quote.formattedTotal}`);

  const message = parts.join('\n');
  return {
    flowLabel: quoteCode ? `Cotización (${quoteCode})` : 'Cotización ramo personalizado',
    number,
    message,
    url: buildWhatsAppUrl({ number, message }),
  };
}
