/**
 * Vistas de propuesta de valor (#nosotros) y sucursales (#sucursales).
 */

import { buildBranchWhatsAppPayload, isValidWhatsAppNumber } from '../services/catalogService.js?v=49e8e2e6';
import { createValueIcon } from './illustrations.js?v=49e8e2e6';

export function renderValueProps(items = []) {
  const grid = document.getElementById('values-grid');
  if (!grid) return;
  grid.replaceChildren();

  if (!Array.isArray(items) || items.length === 0) {
    const pending = document.createElement('p');
    pending.className = 'module-pending';
    pending.textContent = 'La propuesta de valor está pendiente de configuración.';
    grid.append(pending);
    return;
  }

  for (const item of items) {
    const card = document.createElement('article');
    card.className = 'value-card';

    const iconBox = document.createElement('div');
    iconBox.className = 'value-icon';
    iconBox.append(createValueIcon(item.icon));

    const title = document.createElement('h3');
    title.textContent = item.title;

    const desc = document.createElement('p');
    desc.textContent = item.description;

    card.append(iconBox, title, desc);
    grid.append(card);
  }
}

export function renderBranches({
  catalog,
  branches,
  onRequestWhatsApp,
  onNotify,
  whatsappAllowed = true,
}) {
  const grid = document.getElementById('branches-grid');
  if (!grid) return;
  grid.replaceChildren();

  if (!Array.isArray(branches) || branches.length === 0) {
    const pending = document.createElement('p');
    pending.className = 'module-pending';
    pending.textContent = 'Información de sucursales pendiente de configuración comercial.';
    grid.append(pending);
    return;
  }

  const liveTest = catalog.brand?.whatsappLiveTest === true;

  for (const branch of branches) {
    const card = document.createElement('article');
    card.className = 'branch-card';

    const code = document.createElement('span');
    code.className = 'branch-code';
    code.textContent = branch.code;

    const title = document.createElement('h3');
    title.className = 'branch-title';
    title.textContent = branch.name;

    const dl = document.createElement('dl');
    dl.className = 'branch-list';

    const validPhone = isValidWhatsAppNumber(branch.whatsappNumber);
    let whatsappLabel = 'Pendiente de configuración';
    if (validPhone) {
      if (catalog.isMockData) {
        whatsappLabel = liveTest
          ? `+${branch.whatsappNumber} (prueba en vivo)`
          : `+${branch.whatsappNumber} (prueba)`;
      } else {
        whatsappLabel = `+${branch.whatsappNumber}`;
      }
    }

    const rows = [
      ['Dirección', branch.address],
      ['Horario', branch.hours],
      ['Cobertura', branch.deliveryCoverage || 'Consultar por WhatsApp'],
      ['WhatsApp', whatsappLabel],
    ];

    for (const [label, value] of rows) {
      const row = document.createElement('div');
      row.className = 'branch-row';

      const dt = document.createElement('dt');
      dt.textContent = label;

      const dd = document.createElement('dd');
      dd.textContent = value;

      row.append(dt, dd);
      dl.append(row);
    }

    const actions = document.createElement('div');
    actions.className = 'branch-actions';

    const waBtn = document.createElement('button');
    waBtn.type = 'button';
    waBtn.className = 'btn btn--whatsapp btn--compact';
    waBtn.textContent = 'WhatsApp sede';
    const canSend = validPhone && whatsappAllowed;
    waBtn.disabled = !canSend;
    waBtn.setAttribute('aria-disabled', String(!canSend));
    waBtn.addEventListener('click', () => {
      onRequestWhatsApp(buildBranchWhatsAppPayload(catalog, branch), waBtn);
    });

    const hasRealMap = typeof branch.mapsUrl === 'string' && /^https?:\/\//i.test(branch.mapsUrl);
    if (hasRealMap) {
      const mapLink = document.createElement('a');
      mapLink.className = 'btn btn--secondary btn--compact';
      mapLink.href = branch.mapsUrl;
      mapLink.target = '_blank';
      mapLink.rel = 'noopener noreferrer';
      mapLink.textContent = 'Ver ubicación';
      actions.append(waBtn, mapLink);
    } else {
      const mapBtn = document.createElement('button');
      mapBtn.type = 'button';
      mapBtn.className = 'btn btn--secondary btn--compact';
      mapBtn.textContent = 'Ver ubicación';
      mapBtn.addEventListener('click', () => {
        onNotify(`Enlace de mapa pendiente de datos reales (${branch.code}).`);
      });
      actions.append(waBtn, mapBtn);
    }

    card.append(code, title, dl, actions);
    grid.append(card);
  }
}
