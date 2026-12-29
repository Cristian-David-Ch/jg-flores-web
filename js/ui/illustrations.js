/**
 * Ilustraciones editoriales SVG y soporte automático de fotografías reales.
 * Construidas de forma segura mediante createElementNS (sin innerHTML).
 */

import { resolveSiteAssetUrl } from '../config/env.js?v=49e8e2e6';

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, String(value));
  }
  return el;
}

function buildFloralSvg(type) {
  const svg = svgEl('svg', { viewBox: '0 0 160 120', fill: 'none', 'aria-hidden': 'true' });

  if (type === 'hatbox') {
    svg.append(
      svgEl('rect', { x: 30, y: 64, width: 100, height: 42, rx: 8, stroke: 'var(--color-gold)', 'stroke-width': 1.6 }),
      svgEl('line', { x1: 30, y1: 78, x2: 130, y2: 78, stroke: 'var(--color-border-strong)', 'stroke-width': 1.2 }),
      svgEl('circle', { cx: 80, cy: 40, r: 15, stroke: 'var(--color-gold)', 'stroke-width': 1.5 }),
      svgEl('circle', { cx: 58, cy: 52, r: 12, stroke: 'var(--color-border-strong)', 'stroke-width': 1.3 }),
      svgEl('circle', { cx: 102, cy: 52, r: 12, stroke: 'var(--color-border-strong)', 'stroke-width': 1.3 }),
      svgEl('path', { d: 'M80 32C84 36 84 44 80 48C76 44 76 36 80 32Z', stroke: 'var(--color-gold)', 'stroke-width': 1.2 })
    );
  } else if (type === 'roses') {
    svg.append(
      svgEl('path', { d: 'M64 100L78 48M96 100L82 48', stroke: 'var(--color-gold)', 'stroke-width': 1.5, 'stroke-linecap': 'round' }),
      svgEl('circle', { cx: 74, cy: 38, r: 13, stroke: 'var(--color-gold)', 'stroke-width': 1.5 }),
      svgEl('circle', { cx: 94, cy: 44, r: 11, stroke: 'var(--color-border-strong)', 'stroke-width': 1.4 }),
      svgEl('path', { d: 'M58 82H102', stroke: 'var(--color-border-strong)', 'stroke-width': 1.2, 'stroke-dasharray': '3 3' })
    );
  } else if (type === 'orchid') {
    svg.append(
      svgEl('path', { d: 'M60 104H100L94 82H66L60 104Z', stroke: 'var(--color-gold)', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }),
      svgEl('path', { d: 'M78 82C76 62 72 44 96 24', stroke: 'var(--color-gold)', 'stroke-width': 1.6, 'stroke-linecap': 'round' }),
      svgEl('circle', { cx: 96, cy: 26, r: 8, stroke: 'var(--color-gold)', 'stroke-width': 1.4 }),
      svgEl('circle', { cx: 84, cy: 44, r: 9, stroke: 'var(--color-border-strong)', 'stroke-width': 1.4 }),
      svgEl('circle', { cx: 94, cy: 56, r: 7, stroke: 'var(--color-border-strong)', 'stroke-width': 1.3 })
    );
  } else if (type === 'centerpiece') {
    svg.append(
      svgEl('path', { d: 'M54 98C56 76 68 68 80 68C92 68 104 76 106 98H54Z', stroke: 'var(--color-gold)', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }),
      svgEl('path', { d: 'M80 68V38M62 70L48 48M98 70L112 48', stroke: 'var(--color-border-strong)', 'stroke-width': 1.3, 'stroke-linecap': 'round' }),
      svgEl('circle', { cx: 80, cy: 32, r: 12, stroke: 'var(--color-gold)', 'stroke-width': 1.5 }),
      svgEl('circle', { cx: 48, cy: 44, r: 9, stroke: 'var(--color-border-strong)', 'stroke-width': 1.3 }),
      svgEl('circle', { cx: 112, cy: 44, r: 9, stroke: 'var(--color-border-strong)', 'stroke-width': 1.3 })
    );
  } else if (type === 'corporate') {
    svg.append(
      svgEl('rect', { x: 24, y: 74, width: 112, height: 26, rx: 4, stroke: 'var(--color-gold)', 'stroke-width': 1.5 }),
      svgEl('path', { d: 'M46 74L42 46M80 74V32M114 74L118 46', stroke: 'var(--color-border-strong)', 'stroke-width': 1.4 }),
      svgEl('circle', { cx: 42, cy: 42, r: 9, stroke: 'var(--color-border-strong)', 'stroke-width': 1.3 }),
      svgEl('circle', { cx: 80, cy: 30, r: 12, stroke: 'var(--color-gold)', 'stroke-width': 1.5 }),
      svgEl('circle', { cx: 118, cy: 42, r: 9, stroke: 'var(--color-border-strong)', 'stroke-width': 1.3 })
    );
  } else {
    svg.append(
      svgEl('path', { d: 'M80 102V48', stroke: 'var(--color-gold)', 'stroke-width': 1.6, 'stroke-linecap': 'round' }),
      svgEl('path', { d: 'M80 82C65 79 58 67 60 58C71 59 78 68 80 82Z', stroke: 'var(--color-border-strong)', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }),
      svgEl('path', { d: 'M80 74C95 71 102 59 100 50C89 51 82 60 80 74Z', stroke: 'var(--color-border-strong)', 'stroke-width': 1.4, 'stroke-linejoin': 'round' }),
      svgEl('path', { d: 'M80 48C68 48 60 39 62 28C69 32 75 30 80 20C85 30 91 32 98 28C100 39 92 48 80 48Z', stroke: 'var(--color-gold)', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }),
      svgEl('circle', { cx: 80, cy: 36, r: 5, stroke: 'var(--color-gold)', 'stroke-width': 1.2 })
    );
  }

  return svg;
}

/**
 * Devuelve una fotografía real (<img loading="lazy|eager">) si image.url está definida,
 * con respaldo automático a la ilustración floral SVG si falla la descarga.
 */
export function createProductMedia(product, {
  eager = false,
  basePath = (typeof document !== 'undefined' ? document.documentElement?.dataset?.basePath : './') || './',
} = {}) {
  if (product.image?.url) {
    const img = document.createElement('img');
    img.src = resolveSiteAssetUrl(product.image.url, basePath);
    img.alt = product.image.alt || product.name;
    img.width = 960;
    img.height = 720;
    img.loading = eager ? 'eager' : 'lazy';
    img.decoding = 'async';
    img.referrerPolicy = 'no-referrer';
    if (eager) {
      img.fetchPriority = 'high';
    }
    img.addEventListener(
      'error',
      () => {
        img.replaceWith(buildFloralSvg(product.illustrationType));
      },
      { once: true }
    );
    return img;
  }
  return buildFloralSvg(product.illustrationType);
}

export function createHeroIllustration() {
  const svg = svgEl('svg', {
    viewBox: '0 0 220 160',
    fill: 'none',
    role: 'img',
    'aria-label': 'Ilustración editorial de arreglo floral',
  });
  svg.append(
    svgEl('circle', { cx: 110, cy: 80, r: 68, stroke: 'var(--color-border-strong)', 'stroke-width': 1.2 }),
    svgEl('circle', { cx: 110, cy: 80, r: 58, stroke: 'var(--color-border)', 'stroke-width': 0.9, 'stroke-dasharray': '3 5' }),
    svgEl('path', { d: 'M110 132V68', stroke: 'var(--color-gold)', 'stroke-width': 1.8, 'stroke-linecap': 'round' }),
    svgEl('path', { d: 'M110 106C92 102 82 88 85 77C99 78 107 89 110 106Z', stroke: 'var(--color-border-strong)', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }),
    svgEl('path', { d: 'M110 98C128 94 138 80 135 69C121 70 113 81 110 98Z', stroke: 'var(--color-border-strong)', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }),
    svgEl('path', { d: 'M110 68C94 68 84 57 86 43C95 48 103 45 110 32C117 45 125 48 134 43C136 57 126 68 110 68Z', stroke: 'var(--color-gold)', 'stroke-width': 1.8, 'stroke-linejoin': 'round' }),
    svgEl('circle', { cx: 110, cy: 53, r: 6, stroke: 'var(--color-gold)', 'stroke-width': 1.4 })
  );
  return svg;
}

export function createValueIcon(type) {
  const svg = svgEl('svg', { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true' });
  if (type === 'message') {
    svg.append(svgEl('path', { d: 'M4 5h16v11H8l-4 4V5Z', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linejoin': 'round' }));
  } else if (type === 'route') {
    svg.append(
      svgEl('circle', { cx: 6, cy: 6, r: 2.5, stroke: 'currentColor', 'stroke-width': 1.7 }),
      svgEl('circle', { cx: 18, cy: 18, r: 2.5, stroke: 'currentColor', 'stroke-width': 1.7 }),
      svgEl('path', { d: 'M8.5 6H14a3 3 0 0 1 0 6h-4a3 3 0 0 0 0 6h5.5', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round' })
    );
  } else {
    svg.append(
      svgEl('path', { d: 'M12 3c2 4 6 6 6 10a6 6 0 1 1-12 0c0-4 4-6 6-10Z', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linejoin': 'round' }),
      svgEl('path', { d: 'M12 19v-6', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round' })
    );
  }
  return svg;
}

export function createWhatsAppIcon(size = 24) {
  const svg = svgEl('svg', { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true' });
  svg.append(
    svgEl('path', { d: 'M12 3a9 9 0 0 0-7.79 13.5L3 21l4.65-1.18A9 9 0 1 0 12 3Z', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linejoin': 'round' }),
    svgEl('path', {
      d: 'M9.4 8.7c-.2-.4-.4-.4-.7-.4h-.6c-.2 0-.6.1-.8.4-.3.3-1 1-1 2.4s1 2.7 1.2 2.9c.1.2 2 3.2 5 4.3 2.4.9 2.9.7 3.4.7.5-.1 1.7-.7 1.9-1.4.2-.7.2-1.2.1-1.3-.1-.1-.3-.2-.7-.4l-1.6-.8c-.2-.1-.4-.1-.6.1l-.7.9c-.1.2-.3.2-.6.1-.3-.1-1.2-.4-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.4.1-.6l.4-.5c.1-.2.2-.3.2-.5 0-.2 0-.4-.1-.5l-.7-1.6Z',
      fill: 'currentColor',
    })
  );
  return svg;
}

export function createCareIcon(type) {
  const svg = svgEl('svg', { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', 'aria-hidden': 'true' });
  if (type === 'scissors') {
    svg.append(
      svgEl('circle', { cx: 6, cy: 6, r: 2.5, stroke: 'currentColor', 'stroke-width': 1.7 }),
      svgEl('circle', { cx: 6, cy: 18, r: 2.5, stroke: 'currentColor', 'stroke-width': 1.7 }),
      svgEl('path', { d: 'M8 8L20 19M8 16L20 5', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linecap': 'round' })
    );
  } else if (type === 'droplet') {
    svg.append(
      svgEl('path', { d: 'M12 3C9.2 7.2 6 10.7 6 14a6 6 0 0 0 12 0c0-3.3-3.2-6.8-6-11Z', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linejoin': 'round' }),
      svgEl('path', { d: 'M9.5 14.5a2.8 2.8 0 0 0 2.5 2.5', stroke: 'currentColor', 'stroke-width': 1.4, 'stroke-linecap': 'round' })
    );
  } else if (type === 'sun') {
    svg.append(
      svgEl('circle', { cx: 12, cy: 12, r: 4, stroke: 'currentColor', 'stroke-width': 1.7 }),
      svgEl('path', { d: 'M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3L7 7M17 17l1.7 1.7M18.7 5.3L17 7M7 17l-1.7 1.7', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linecap': 'round' })
    );
  } else if (type === 'box') {
    svg.append(
      svgEl('path', { d: 'M4 9h16v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V9Z', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linejoin': 'round' }),
      svgEl('path', { d: 'M3 6h18v3H3V6ZM12 6v15', stroke: 'currentColor', 'stroke-width': 1.5, 'stroke-linejoin': 'round' })
    );
  } else if (type === 'alert') {
    svg.append(
      svgEl('path', { d: 'M12 3.5L21 19.5H3L12 3.5Z', stroke: 'currentColor', 'stroke-width': 1.7, 'stroke-linejoin': 'round' }),
      svgEl('path', { d: 'M12 9.5V13.5M12 16.5H12.01', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round' })
    );
  } else {
    svg.append(
      svgEl('path', { d: 'M12 3l1.9 5.3L19.2 10l-5.3 1.9L12 17.2l-1.9-5.3L4.8 10l5.3-1.7L12 3Z', stroke: 'currentColor', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }),
      svgEl('path', { d: 'M18.5 16.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z', fill: 'currentColor' })
    );
  }
  return svg;
}

/**
 * Genera una vista previa editorial dinámica del ramo personalizado
 * usando los colores de flor y estilo de empaque/base seleccionados.
 */
export function createBouquetPreviewSvg({ flowers = [], stems = 18, wrappingStyle = 'paper-dark' } = {}) {
  const palette = flowers.length > 0
    ? flowers.map((f) => f.swatchColor || '#DFBE6F')
    : ['#B81D33'];

  const svg = svgEl('svg', {
    viewBox: '0 0 220 170',
    fill: 'none',
    role: 'img',
    'aria-label': `Vista previa ilustrativa de ramo de ${stems} tallos`,
  });

  // Halo sutil de fondo
  svg.append(
    svgEl('circle', {
      cx: 110,
      cy: 80,
      r: 68,
      fill: 'rgba(223, 190, 111, 0.08)',
      stroke: 'var(--color-border)',
      'stroke-width': 1,
    })
  );

  // Hojas / follaje posterior
  const foliagePaths = [
    'M110 100C84 94 64 76 62 56C82 60 98 78 110 100Z',
    'M110 100C136 94 156 76 158 56C138 60 122 78 110 100Z',
    'M110 92C96 70 84 44 92 26C106 42 112 68 110 92Z',
    'M110 92C124 70 136 44 128 26C114 42 108 68 110 92Z',
  ];
  for (const d of foliagePaths) {
    svg.append(
      svgEl('path', {
        d,
        fill: '#1E3328',
        stroke: 'rgba(110, 231, 168, 0.35)',
        'stroke-width': 1,
      })
    );
  }

  // Tallos centrales
  svg.append(
    svgEl('path', {
      d: 'M98 112L86 68M110 112V58M122 112L134 68',
      stroke: '#355A44',
      'stroke-width': 2.2,
      'stroke-linecap': 'round',
    })
  );

  // Flores (más densidad visual según cantidad de tallos)
  const positions = [
    [110, 48, 15],
    [88, 56, 13],
    [132, 56, 13],
    [72, 74, 12],
    [148, 74, 12],
    [98, 74, 14],
    [122, 74, 14],
    [110, 62, 13],
    [84, 84, 11],
    [136, 84, 11],
    [110, 82, 12],
  ];
  const blossomCount = stems >= 36 ? 11 : stems >= 24 ? 9 : stems >= 18 ? 7 : 5;

  positions.slice(0, blossomCount).forEach(([cx, cy, r], idx) => {
    const color = palette[idx % palette.length];
    svg.append(
      svgEl('circle', {
        cx,
        cy,
        r,
        fill: color,
        stroke: 'rgba(11, 10, 9, 0.35)',
        'stroke-width': 1.2,
      }),
      svgEl('circle', {
        cx,
        cy,
        r: Math.max(3, Math.round(r * 0.42)),
        fill: 'none',
        stroke: 'rgba(255, 255, 255, 0.38)',
        'stroke-width': 1.1,
      })
    );
  });

  // Presentación / empaque
  if (wrappingStyle === 'box-dark') {
    svg.append(
      svgEl('rect', {
        x: 68,
        y: 90,
        width: 84,
        height: 62,
        rx: 6,
        fill: '#151311',
        stroke: 'var(--color-gold)',
        'stroke-width': 1.8,
      }),
      svgEl('line', {
        x1: 68,
        y1: 108,
        x2: 152,
        y2: 108,
        stroke: 'var(--color-gold)',
        'stroke-width': 1.5,
      }),
      svgEl('circle', {
        cx: 110,
        cy: 130,
        r: 7,
        fill: 'none',
        stroke: 'var(--color-gold)',
        'stroke-width': 1.2,
      })
    );
  } else if (wrappingStyle === 'vase') {
    svg.append(
      svgEl('path', {
        d: 'M86 92H134L142 128C144 142 132 152 110 152C88 152 76 142 78 128L86 92Z',
        fill: 'rgba(223, 190, 111, 0.16)',
        stroke: 'var(--color-gold)',
        'stroke-width': 1.8,
        'stroke-linejoin': 'round',
      }),
      svgEl('path', {
        d: 'M88 118C100 122 120 122 132 118',
        stroke: 'rgba(246, 241, 231, 0.35)',
        'stroke-width': 1.3,
      })
    );
  } else {
    const paperFill = wrappingStyle === 'paper-kraft'
      ? '#8C6A4A'
      : wrappingStyle === 'paper-ivory'
        ? '#E6DEC8'
        : '#181512';
    const paperStroke = wrappingStyle === 'paper-ivory'
      ? '#B59648'
      : 'var(--color-gold)';
    svg.append(
      svgEl('path', {
        d: 'M62 84L110 100L158 84L126 154H94L62 84Z',
        fill: paperFill,
        stroke: paperStroke,
        'stroke-width': 1.6,
        'stroke-linejoin': 'round',
      }),
      svgEl('path', {
        d: 'M92 126C104 132 116 132 128 126',
        stroke: 'var(--color-gold)',
        'stroke-width': 2.4,
        'stroke-linecap': 'round',
      })
    );
  }

  return svg;
}
