/**
 * Vista interactiva del módulo "Cómo cuidar mis flores".
 * 100% construcción segura del DOM (createElement, textContent, replaceChildren).
 */

import { createCareIcon } from './illustrations.js';
import { attachCircularWave, playCircularReveal } from './microInteractions.js';

export function initCareGuide({ catalog }) {
  const section = document.getElementById('cuidar-flores');
  const guide = catalog?.careGuide;
  if (!section || !guide) return;

  const stepsGrid = document.getElementById('care-steps-grid');
  const tabsBox = document.getElementById('care-tabs');
  const panelBox = document.getElementById('care-panel');
  const avoidGrid = document.getElementById('care-avoid-grid');

  // 1. Pasos universales numerados
  stepsGrid.replaceChildren();
  for (const item of guide.generalSteps || []) {
    const card = document.createElement('article');
    card.className = 'care-step-card';
    attachCircularWave(card);

    const top = document.createElement('div');
    top.className = 'care-step-top';

    const iconWrap = document.createElement('span');
    iconWrap.className = 'value-icon';
    iconWrap.append(createCareIcon(item.icon));

    const number = document.createElement('span');
    number.className = 'care-step-num tabular';
    number.textContent = item.step;

    top.append(iconWrap, number);

    const title = document.createElement('h3');
    title.textContent = item.title;

    const desc = document.createElement('p');
    desc.textContent = item.description;

    card.append(top, title, desc);
    stepsGrid.append(card);
  }

  // 2. Pestañas interactivas por tipo de flor / arreglo
  const flowerGuides = guide.flowerGuides || [];
  let activeId = flowerGuides[0]?.id ?? '';

  function renderPanel(activeGuide) {
    panelBox.replaceChildren();
    if (!activeGuide) return;

    panelBox.setAttribute('aria-labelledby', `care-tab-${activeGuide.id}`);

    const header = document.createElement('div');
    header.className = 'care-panel-header';

    const title = document.createElement('h3');
    title.textContent = `Cuidados para ${activeGuide.name}`;

    const metrics = document.createElement('dl');
    metrics.className = 'care-metrics';

    const entries = [
      ['Duración estimada', activeGuide.duration],
      ['Frecuencia de agua', activeGuide.waterFrequency],
      ['Luz ideal', activeGuide.light],
    ];
    for (const [label, value] of entries) {
      const box = document.createElement('div');
      box.className = 'care-metric';

      const dt = document.createElement('dt');
      dt.textContent = label;

      const dd = document.createElement('dd');
      dd.textContent = value;

      box.append(dt, dd);
      metrics.append(box);
    }

    header.append(title, metrics);

    const list = document.createElement('ul');
    list.className = 'care-tips-list';
    for (const tip of activeGuide.tips || []) {
      const li = document.createElement('li');
      li.textContent = tip;
      list.append(li);
    }

    const proTip = document.createElement('div');
    proTip.className = 'care-protip';

    const proLabel = document.createElement('strong');
    proLabel.textContent = 'Tip de florista: ';

    const proText = document.createElement('span');
    proText.textContent = activeGuide.proTip;

    proTip.append(proLabel, proText);
    panelBox.append(header, list, proTip);
  }

  function renderTabs() {
    tabsBox.replaceChildren();
    for (const item of flowerGuides) {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'filter-pill care-tab';
      tab.id = `care-tab-${item.id}`;
      tab.setAttribute('role', 'tab');
      tab.setAttribute('aria-controls', 'care-panel');
      tab.setAttribute('aria-selected', String(item.id === activeId));
      tab.textContent = item.name;
      tab.addEventListener('click', () => {
        activeId = item.id;
        tabsBox.querySelectorAll('.care-tab').forEach((btn) => {
          btn.setAttribute('aria-selected', String(btn.id === `care-tab-${activeId}`));
        });
        const tabRect = tab.getBoundingClientRect();
        const panelRect = panelBox.getBoundingClientRect();
        const originX = panelRect.width > 0
          ? Math.min(Math.max(((tabRect.left + tabRect.width / 2 - panelRect.left) / panelRect.width) * 100, 5), 95)
          : 50;
        renderPanel(item);
        playCircularReveal(panelBox, originX.toFixed(1), 8);
      });
      tabsBox.append(tab);
    }
    const activeGuide = flowerGuides.find((item) => item.id === activeId) || flowerGuides[0];
    renderPanel(activeGuide);
  }

  renderTabs();

  // 3. Errores comunes a evitar
  avoidGrid.replaceChildren();
  for (const item of guide.avoidItems || []) {
    const card = document.createElement('article');
    card.className = 'care-avoid-card';

    const head = document.createElement('div');
    head.className = 'care-avoid-head';

    const icon = document.createElement('span');
    icon.className = 'care-avoid-icon';
    icon.append(createCareIcon('alert'));

    const title = document.createElement('h4');
    title.textContent = item.title;

    head.append(icon, title);

    const desc = document.createElement('p');
    desc.textContent = item.description;

    card.append(head, desc);
    avoidGrid.append(card);
  }
}
