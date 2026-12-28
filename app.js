(() => {
  'use strict';

  const STORAGE_KEY = 'repair_calc_projects_v1';
  const COOKIE_PREFIX = 'rc_state_';
  const COOKIE_MAX_AGE = 60 * 60 * 24 * 365; // 1 year
  const COOKIE_CHUNK_SIZE = 3200;
  const COOKIE_MAX_CHUNKS = 8;

  const GROUPS = [
    { id: 'walls', title: 'Стіни', unitLabel: 'м²' },
    { id: 'ceiling', title: 'Стеля', unitLabel: 'м²' },
    { id: 'slopes', title: 'Укоси', unitLabel: 'м.п.' },
    { id: 'extra', title: 'Підготовка та захист', unitLabel: '' }
  ];

  function createDefaultItems() {
    return [
      // Стіни
      { id: 'w1', group: 'walls', name: 'Шліфовка стін', qty: 200, unit: 'м²', price: 100, basePrice: 100, enabled: true, syncArea: 'walls' },
      { id: 'w2', group: 'walls', name: 'Ґрунтовка стін в один шар (буде ґрунтуватися 3 рази)', qty: 200, unit: 'м²', price: 45, basePrice: 45, enabled: true, syncArea: 'walls' },
      { id: 'w3', group: 'walls', name: 'Закладення швів ГКЛ стін', qty: 80, unit: 'м²', price: 95, basePrice: 95, enabled: true, syncArea: null },
      { id: 'w4', group: 'walls', name: 'Шпаклювання під скловолокно стін', qty: 200, unit: 'м²', price: 250, basePrice: 250, enabled: true, syncArea: 'walls' },
      { id: 'w5', group: 'walls', name: 'Поклейка скловолокна на стіни', qty: 200, unit: 'м²', price: 180, basePrice: 180, enabled: true, syncArea: 'walls' },
      { id: 'w6', group: 'walls', name: 'Шпаклювання під фарбування стін', qty: 200, unit: 'м²', price: 550, basePrice: 550, enabled: true, syncArea: 'walls' },
      { id: 'w7', group: 'walls', name: 'Фарбування стін', qty: 200, unit: 'м²', price: 200, basePrice: 200, enabled: true, syncArea: 'walls' },

      // Стеля
      { id: 'c1', group: 'ceiling', name: 'Ґрунтування стелі в один шар (буде 3 шари)', qty: 56, unit: 'м²', price: 45, basePrice: 45, enabled: true, syncArea: 'ceiling' },
      { id: 'c2', group: 'ceiling', name: 'Закладення швів ГКЛ стелі', qty: 56, unit: 'м²', price: 110, basePrice: 110, enabled: true, syncArea: 'ceiling' },
      { id: 'c3', group: 'ceiling', name: 'Шпаклювання стелі під скловолокно', qty: 56, unit: 'м²', price: 280, basePrice: 280, enabled: true, syncArea: 'ceiling' },
      { id: 'c4', group: 'ceiling', name: 'Поклейка скловолокна на стелю', qty: 59, unit: 'м²', price: 200, basePrice: 200, enabled: true, syncArea: null },
      { id: 'c5', group: 'ceiling', name: 'Шпаклювання під фарбування стелі', qty: 56, unit: 'м²', price: 580, basePrice: 580, enabled: true, syncArea: 'ceiling' },
      { id: 'c6', group: 'ceiling', name: 'Фарбування стелі', qty: 56, unit: 'м²', price: 250, basePrice: 250, enabled: true, syncArea: 'ceiling' },

      // Укоси
      { id: 's1', group: 'slopes', name: 'Ґрунтування укосів в один шар (буде 3 шари)', qty: 25, unit: 'м.п.', price: 35, basePrice: 35, enabled: true, syncArea: 'slopes' },
      { id: 's2', group: 'slopes', name: 'Шпаклювання укосів під скловолокно', qty: 25, unit: 'м.п.', price: 180, basePrice: 180, enabled: true, syncArea: 'slopes' },
      { id: 's3', group: 'slopes', name: 'Монтаж захисного кутика зовнішніх кутів', qty: 25, unit: 'м.п.', price: 100, basePrice: 100, enabled: true, syncArea: 'slopes' },
      { id: 's4', group: 'slopes', name: 'Поклейка скловолокна на укіс', qty: 25, unit: 'м.п.', price: 180, basePrice: 180, enabled: true, syncArea: 'slopes' },
      { id: 's5', group: 'slopes', name: 'Шпаклювання укосів під фарбування', qty: 25, unit: 'м.п.', price: 500, basePrice: 500, enabled: true, syncArea: 'slopes' },
      { id: 's6', group: 'slopes', name: 'Фарбування укосів', qty: 25, unit: 'м.п.', price: 180, basePrice: 180, enabled: true, syncArea: 'slopes' },

      // Підготовка та захист
      { id: 'e1', group: 'extra', name: 'Армування композитною стрічкою внутрішніх кутів', qty: 50, unit: 'м.п.', price: 80, basePrice: 80, enabled: true, syncArea: null },
      { id: 'e2', group: 'extra', name: 'Проклеювання малярною стрічкою', qty: 20, unit: 'м.п.', price: 50, basePrice: 50, enabled: true, syncArea: null },
      { id: 'e3', group: 'extra', name: 'Укривання стін захисною плівкою перед фарбуванням', qty: 200, unit: 'м²', price: 75, basePrice: 75, enabled: true, syncArea: 'walls' }
    ];
  }

  function createDefaultProject(name = 'Паньківська 12') {
    return {
      id: 'proj_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      name,
      areas: { walls: 200, ceiling: 56, slopes: 25 },
      discount: 0,
      items: createDefaultItems()
    };
  }

  // Cookie helpers (1-year persistent storage with chunking + compact encoding)
  function getCookieRaw(name) {
    const prefix = name + '=';
    const parts = document.cookie ? document.cookie.split('; ') : [];
    for (const part of parts) {
      if (part.startsWith(prefix)) {
        return part.slice(prefix.length);
      }
    }
    return null;
  }

  function setCookieRaw(name, value, maxAgeSeconds) {
    const secure = location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${name}=${value}; max-age=${maxAgeSeconds}; path=/; SameSite=Lax${secure}`;
  }

  function compactStore(data) {
    const defaultsById = new Map(createDefaultItems().map((item) => [item.id, item]));
    return {
      a: data.activeId,
      p: data.projects.map((proj) => ({
        i: proj.id,
        n: proj.name,
        r: [proj.areas.walls, proj.areas.ceiling, proj.areas.slopes],
        d: proj.discount,
        t: proj.items.map((item) => {
          const def = defaultsById.get(item.id);
          if (def && item.name === def.name && item.unit === def.unit && item.group === def.group) {
            return [item.id, item.qty, item.price, item.enabled ? 1 : 0];
          }
          return {
            i: item.id,
            g: item.group,
            n: item.name,
            q: item.qty,
            u: item.unit,
            p: item.price,
            b: item.basePrice,
            e: item.enabled ? 1 : 0,
            s: item.syncArea || null
          };
        })
      }))
    };
  }

  function expandStore(compact) {
    if (!compact || !Array.isArray(compact.p) || compact.p.length === 0) return null;
    const defaultsById = new Map(createDefaultItems().map((item) => [item.id, item]));
    const projects = compact.p.map((proj) => ({
      id: proj.i,
      name: proj.n,
      areas: {
        walls: Number(proj.r?.[0]) || 0,
        ceiling: Number(proj.r?.[1]) || 0,
        slopes: Number(proj.r?.[2]) || 0
      },
      discount: Number(proj.d) || 0,
      items: (proj.t || []).map((entry) => {
        if (Array.isArray(entry)) {
          const [id, qty, price, enabled] = entry;
          const def = defaultsById.get(id);
          if (!def) return null;
          return {
            ...def,
            qty: Number(qty) || 0,
            price: Number(price) || 0,
            enabled: Boolean(enabled)
          };
        }
        return {
          id: entry.i,
          group: entry.g || 'extra',
          name: entry.n || '',
          qty: Number(entry.q) || 0,
          unit: entry.u || 'м²',
          price: Number(entry.p) || 0,
          basePrice: Number(entry.b) || 0,
          enabled: Boolean(entry.e),
          syncArea: entry.s || null
        };
      }).filter(Boolean)
    }));
    return {
      activeId: compact.a || projects[0].id,
      projects
    };
  }

  function saveToCookies(data) {
    try {
      const encoded = encodeURIComponent(JSON.stringify(compactStore(data)));
      const chunkCount = Math.ceil(encoded.length / COOKIE_CHUNK_SIZE);
      if (chunkCount > COOKIE_MAX_CHUNKS) return;

      for (let i = 0; i < chunkCount; i++) {
        const chunk = encoded.slice(i * COOKIE_CHUNK_SIZE, (i + 1) * COOKIE_CHUNK_SIZE);
        setCookieRaw(`${COOKIE_PREFIX}${i}`, chunk, COOKIE_MAX_AGE);
      }
      setCookieRaw(`${COOKIE_PREFIX}n`, String(chunkCount), COOKIE_MAX_AGE);

      // Clear any stale extra chunks from larger previous states
      for (let i = chunkCount; i < COOKIE_MAX_CHUNKS; i++) {
        if (getCookieRaw(`${COOKIE_PREFIX}${i}`) !== null) {
          setCookieRaw(`${COOKIE_PREFIX}${i}`, '', 0);
        }
      }
    } catch (_) {
      // Ignore cookie write errors
    }
  }

  function loadFromCookies() {
    try {
      const countRaw = getCookieRaw(`${COOKIE_PREFIX}n`);
      const count = parseInt(countRaw, 10);
      if (!Number.isFinite(count) || count <= 0 || count > COOKIE_MAX_CHUNKS) return null;

      let encoded = '';
      for (let i = 0; i < count; i++) {
        const chunk = getCookieRaw(`${COOKIE_PREFIX}${i}`);
        if (chunk === null) return null;
        encoded += chunk;
      }
      const parsed = JSON.parse(decodeURIComponent(encoded));
      return expandStore(parsed);
    } catch (_) {
      return null;
    }
  }

  // State
  let store = loadStore();

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.projects) && parsed.projects.length > 0) {
          return parsed;
        }
      }
    } catch (_) {
      // Fallback to cookies
    }

    const fromCookie = loadFromCookies();
    if (fromCookie && Array.isArray(fromCookie.projects) && fromCookie.projects.length > 0) {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(fromCookie));
      } catch (_) {
        // Ignore
      }
      return fromCookie;
    }

    const first = createDefaultProject('Паньківська 12');
    return { activeId: first.id, projects: [first] };
  }

  function saveStore() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (_) {
      // Ignore storage quota errors
    }
    saveToCookies(store);
  }

  function getActiveProject() {
    return store.projects.find((p) => p.id === store.activeId) || store.projects[0];
  }

  // Formatting
  function formatMoney(value) {
    const rounded = Math.round(value);
    return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0') + ' ₴';
  }

  function formatNumber(value) {
    if (!Number.isFinite(value)) return '0';
    const rounded = Math.round(value * 100) / 100;
    return rounded.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00A0');
  }

  // DOM Elements
  const el = {
    topbar: document.querySelector('.topbar'),
    summarySection: document.querySelector('.summary-section'),
    mobileStickyTotal: document.getElementById('mobileStickyTotal'),
    projectName: document.getElementById('projectName'),
    projectSelect: document.getElementById('projectSelect'),
    newProjectBtn: document.getElementById('newProjectBtn'),
    deleteProjectBtn: document.getElementById('deleteProjectBtn'),
    resetBtn: document.getElementById('resetBtn'),
    copyBtn: document.getElementById('copyBtn'),
    printBtn: document.getElementById('printBtn'),

    printProjectTitle: document.getElementById('printProjectTitle'),
    printDate: document.getElementById('printDate'),
    printDiscountRow: document.getElementById('printDiscountRow'),
    printDiscountValue: document.getElementById('printDiscountValue'),
    printGrandTotal: document.getElementById('printGrandTotal'),

    grandTotal: document.getElementById('grandTotal'),
    originalTotal: document.getElementById('originalTotal'),
    discountSummaryNote: document.getElementById('discountSummaryNote'),

    metricWallsPerM2: document.getElementById('metricWallsPerM2'),
    metricWallsDetail: document.getElementById('metricWallsDetail'),
    metricCeilingPerM2: document.getElementById('metricCeilingPerM2'),
    metricCeilingDetail: document.getElementById('metricCeilingDetail'),
    metricSlopesPerMp: document.getElementById('metricSlopesPerMp'),
    metricSlopesDetail: document.getElementById('metricSlopesDetail'),
    metricOverallPerM2: document.getElementById('metricOverallPerM2'),
    metricOverallDetail: document.getElementById('metricOverallDetail'),

    baseWalls: document.getElementById('baseWalls'),
    baseCeiling: document.getElementById('baseCeiling'),
    baseSlopes: document.getElementById('baseSlopes'),

    discountInput: document.getElementById('discountInput'),
    pillButtons: Array.from(document.querySelectorAll('.pill-btn')),
    targetPriceBtn: document.getElementById('targetPriceBtn'),
    targetDrawer: document.getElementById('targetDrawer'),
    targetSumInput: document.getElementById('targetSumInput'),
    applyTargetBtn: document.getElementById('applyTargetBtn'),
    closeTargetBtn: document.getElementById('closeTargetBtn'),

    groupsContainer: document.getElementById('groupsContainer'),
    addRowBtn: document.getElementById('addRowBtn'),
    activeCountInfo: document.getElementById('activeCountInfo'),
    resetPricesBtn: document.getElementById('resetPricesBtn'),
    toast: document.getElementById('toast')
  };

  let toastTimer = null;
  function showToast(message) {
    el.toast.textContent = message;
    el.toast.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      el.toast.classList.remove('is-visible');
    }, 2400);
  }

  // Calculations
  function computeTotals(project) {
    const factor = 1 + (Number(project.discount) || 0) / 100;
    const groupTotals = { walls: 0, ceiling: 0, slopes: 0, extra: 0 };
    let rawSubtotal = 0;
    let enabledCount = 0;
    let hasModifiedPrice = false;

    for (const item of project.items) {
      if (Number(item.price) !== Number(item.basePrice)) {
        hasModifiedPrice = true;
      }
      if (!item.enabled) continue;
      enabledCount += 1;
      const lineTotal = (Number(item.qty) || 0) * (Number(item.price) || 0);
      rawSubtotal += lineTotal;
      if (groupTotals[item.group] !== undefined) {
        groupTotals[item.group] += lineTotal;
      } else {
        groupTotals.extra += lineTotal;
      }
    }

    const finalTotal = rawSubtotal * factor;
    const discountAmount = finalTotal - rawSubtotal;

    return {
      factor,
      rawSubtotal,
      finalTotal,
      discountAmount,
      groupTotals,
      enabledCount,
      totalCount: project.items.length,
      hasModifiedPrice
    };
  }

  // Update summary numbers without rebuilding the entire table DOM
  function updateSummaryUI() {
    const project = getActiveProject();
    const calc = computeTotals(project);
    const hasDiscount = Math.abs(project.discount) > 0.001;

    el.grandTotal.textContent = formatMoney(calc.finalTotal);
    el.printGrandTotal.textContent = formatMoney(calc.finalTotal);
    if (el.mobileStickyTotal) {
      el.mobileStickyTotal.textContent = formatMoney(calc.finalTotal);
    }

    if (hasDiscount) {
      el.originalTotal.hidden = false;
      el.originalTotal.textContent = formatMoney(calc.rawSubtotal);
      el.discountSummaryNote.hidden = false;
      const sign = project.discount > 0 ? '+' : '';
      const diffSign = calc.discountAmount > 0 ? '+' : '−';
      const label = project.discount < 0 ? 'Знижка' : 'Націнка';
      const pctText = Number(project.discount.toFixed(2));
      el.discountSummaryNote.textContent = `${label} ${sign}${pctText}% (${diffSign}${formatMoney(Math.abs(calc.discountAmount))})`;

      el.printDiscountRow.hidden = false;
      el.printDiscountValue.textContent = `${sign}${pctText}% (${diffSign}${formatMoney(Math.abs(calc.discountAmount))})`;
    } else {
      el.originalTotal.hidden = true;
      el.discountSummaryNote.hidden = true;
      el.printDiscountRow.hidden = true;
    }

    // Group totals & per-unit rates (reflecting discount factor so metrics match final price)
    const wallsSum = calc.groupTotals.walls * calc.factor;
    const ceilingSum = calc.groupTotals.ceiling * calc.factor;
    const slopesSum = calc.groupTotals.slopes * calc.factor;

    const wallsArea = Number(project.areas.walls) || 0;
    const ceilingArea = Number(project.areas.ceiling) || 0;
    const slopesLen = Number(project.areas.slopes) || 0;
    const totalBaseM2 = wallsArea + ceilingArea;

    el.metricWallsPerM2.textContent = wallsArea > 0 ? `${formatMoney(wallsSum / wallsArea).replace(' ₴', '')} ₴/м²` : '—';
    el.metricWallsDetail.textContent = `${formatMoney(wallsSum)} за ${formatNumber(wallsArea)} м²`;

    el.metricCeilingPerM2.textContent = ceilingArea > 0 ? `${formatMoney(ceilingSum / ceilingArea).replace(' ₴', '')} ₴/м²` : '—';
    el.metricCeilingDetail.textContent = `${formatMoney(ceilingSum)} за ${formatNumber(ceilingArea)} м²`;

    el.metricSlopesPerMp.textContent = slopesLen > 0 ? `${formatMoney(slopesSum / slopesLen).replace(' ₴', '')} ₴/м.п.` : '—';
    el.metricSlopesDetail.textContent = `${formatMoney(slopesSum)} за ${formatNumber(slopesLen)} м.п.`;

    el.metricOverallPerM2.textContent = totalBaseM2 > 0 ? `${formatMoney(calc.finalTotal / totalBaseM2).replace(' ₴', '')} ₴/м²` : '—';
    el.metricOverallDetail.textContent = `${formatNumber(totalBaseM2)} м² (стіни + стеля)`;

    // Update each group header in place
    for (const g of GROUPS) {
      const subtotalEl = document.querySelector(`[data-group-subtotal="${g.id}"]`);
      const rateEl = document.querySelector(`[data-group-rate="${g.id}"]`);
      const gSum = (calc.groupTotals[g.id] || 0) * calc.factor;

      if (subtotalEl) {
        subtotalEl.textContent = formatMoney(gSum);
      }
      if (rateEl) {
        if (g.id === 'walls' && wallsArea > 0) {
          rateEl.textContent = `${formatMoney(gSum / wallsArea).replace(' ₴', '')} ₴/м²`;
        } else if (g.id === 'ceiling' && ceilingArea > 0) {
          rateEl.textContent = `${formatMoney(gSum / ceilingArea).replace(' ₴', '')} ₴/м²`;
        } else if (g.id === 'slopes' && slopesLen > 0) {
          rateEl.textContent = `${formatMoney(gSum / slopesLen).replace(' ₴', '')} ₴/м.п.`;
        } else {
          rateEl.textContent = '';
        }
      }
    }

    el.activeCountInfo.textContent = `${calc.enabledCount} з ${calc.totalCount} позицій враховано`;
    el.resetPricesBtn.hidden = !calc.hasModifiedPrice;

    // Sync discount pills
    el.pillButtons.forEach((btn) => {
      const val = Number(btn.dataset.discount);
      btn.classList.toggle('is-active', Math.abs(val - project.discount) < 0.01);
    });

    // Print metadata
    el.printProjectTitle.textContent = project.name || 'Кошторис робіт';
    el.printDate.textContent = new Date().toLocaleDateString('uk-UA', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });
  }

  function renderProjectSelector() {
    const project = getActiveProject();
    el.projectName.value = project.name;
    el.projectSelect.innerHTML = '';

    store.projects.forEach((p) => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name || 'Без назви';
      if (p.id === project.id) opt.selected = true;
      el.projectSelect.appendChild(opt);
    });

    const hasMultiple = store.projects.length > 1;
    el.projectSelect.hidden = !hasMultiple;
    el.deleteProjectBtn.hidden = !hasMultiple;
  }

  function renderControls() {
    const project = getActiveProject();
    el.baseWalls.value = project.areas.walls;
    el.baseCeiling.value = project.areas.ceiling;
    el.baseSlopes.value = project.areas.slopes;
    el.discountInput.value = Number(project.discount.toFixed(2));
  }

  function createRowElement(item) {
    const row = document.createElement('div');
    row.className = 'work-row' + (item.enabled ? '' : ' is-disabled');
    row.dataset.id = item.id;

    // Checkbox
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'row-checkbox no-print';
    checkbox.checked = item.enabled;
    checkbox.setAttribute('aria-label', `Врахувати ${item.name}`);
    checkbox.addEventListener('change', () => {
      item.enabled = checkbox.checked;
      row.classList.toggle('is-disabled', !item.enabled);
      saveStore();
      updateSummaryUI();
    });

    // Name cell (auto-growing textarea so long descriptions never clip)
    const nameCell = document.createElement('div');
    nameCell.className = 'name-cell';
    const nameInput = document.createElement('textarea');
    nameInput.rows = 1;
    nameInput.className = 'row-name-input';
    nameInput.value = item.name;
    nameInput.placeholder = 'Назва виду робіт';
    nameInput.setAttribute('aria-label', 'Назва виду робіт');
    const autoSize = () => {
      nameInput.style.height = 'auto';
      nameInput.style.height = nameInput.scrollHeight + 'px';
    };
    nameInput.addEventListener('input', () => {
      item.name = nameInput.value.replace(/\n+/g, ' ');
      autoSize();
      saveStore();
    });
    nameInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        nameInput.blur();
      }
    });
    requestAnimationFrame(autoSize);
    nameCell.appendChild(nameInput);

    // Qty cell
    const qtyCell = document.createElement('div');
    qtyCell.className = 'num-cell qty-cell';
    const qtyMobileLabel = document.createElement('span');
    qtyMobileLabel.className = 'mobile-cell-label';
    qtyMobileLabel.textContent = 'К-сть';
    const qtyInput = document.createElement('input');
    qtyInput.type = 'number';
    qtyInput.inputMode = 'decimal';
    qtyInput.className = 'num-input';
    qtyInput.min = '0';
    qtyInput.step = 'any';
    qtyInput.value = item.qty;
    qtyInput.setAttribute('aria-label', `Кількість для ${item.name}`);

    const unitSelect = document.createElement('select');
    unitSelect.className = 'unit-select';
    unitSelect.setAttribute('aria-label', 'Одиниця виміру');
    ['м²', 'м.п.', 'шт.'].forEach((u) => {
      const opt = document.createElement('option');
      opt.value = u;
      opt.textContent = u;
      if (item.unit === u) opt.selected = true;
      unitSelect.appendChild(opt);
    });
    unitSelect.addEventListener('change', () => {
      item.unit = unitSelect.value;
      saveStore();
    });

    qtyCell.appendChild(qtyMobileLabel);
    qtyCell.appendChild(qtyInput);
    qtyCell.appendChild(unitSelect);

    // Price cell
    const priceCell = document.createElement('div');
    priceCell.className = 'num-cell price-cell' + (Number(item.price) !== Number(item.basePrice) ? ' is-modified' : '');
    const priceMobileLabel = document.createElement('span');
    priceMobileLabel.className = 'mobile-cell-label';
    priceMobileLabel.textContent = 'Ціна';
    const priceInput = document.createElement('input');
    priceInput.type = 'number';
    priceInput.inputMode = 'decimal';
    priceInput.className = 'num-input';
    priceInput.min = '0';
    priceInput.step = 'any';
    priceInput.value = item.price;
    priceInput.setAttribute('aria-label', `Ціна за одиницю для ${item.name}`);

    const currSpan = document.createElement('span');
    currSpan.className = 'unit-tag';
    currSpan.textContent = '₴';

    priceCell.appendChild(priceMobileLabel);
    priceCell.appendChild(priceInput);
    priceCell.appendChild(currSpan);

    // Line total
    const totalEl = document.createElement('div');
    totalEl.className = 'row-total';
    totalEl.textContent = formatMoney((Number(item.qty) || 0) * (Number(item.price) || 0));

    // Delete button
    const delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'row-delete-btn no-print';
    delBtn.title = 'Видалити позицію';
    delBtn.setAttribute('aria-label', `Видалити ${item.name}`);
    delBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"><path d="M3.5 3.5L10.5 10.5M10.5 3.5L3.5 10.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
    delBtn.addEventListener('click', () => {
      const project = getActiveProject();
      project.items = project.items.filter((i) => i.id !== item.id);
      saveStore();
      renderTable();
      updateSummaryUI();
      showToast('Позицію видалено');
    });

    // Live updates on qty/price input
    qtyInput.addEventListener('input', () => {
      const val = parseFloat(qtyInput.value);
      item.qty = Number.isFinite(val) && val >= 0 ? val : 0;
      totalEl.textContent = formatMoney(item.qty * (Number(item.price) || 0));
      saveStore();
      updateSummaryUI();
    });

    priceInput.addEventListener('input', () => {
      const val = parseFloat(priceInput.value);
      item.price = Number.isFinite(val) && val >= 0 ? val : 0;
      priceCell.classList.toggle('is-modified', Number(item.price) !== Number(item.basePrice));
      totalEl.textContent = formatMoney((Number(item.qty) || 0) * item.price);
      saveStore();
      updateSummaryUI();
    });

    row.appendChild(checkbox);
    row.appendChild(nameCell);
    row.appendChild(qtyCell);
    row.appendChild(priceCell);
    row.appendChild(totalEl);
    row.appendChild(delBtn);

    return row;
  }

  function renderTable() {
    const project = getActiveProject();
    el.groupsContainer.innerHTML = '';

    for (const group of GROUPS) {
      const groupItems = project.items.filter((i) => i.group === group.id);
      if (groupItems.length === 0) continue;

      const block = document.createElement('div');
      block.className = 'group-block';

      const header = document.createElement('div');
      header.className = 'group-header';

      const titleWrap = document.createElement('div');
      titleWrap.className = 'group-title-wrap';
      const title = document.createElement('div');
      title.className = 'group-title';
      title.textContent = group.title;
      titleWrap.appendChild(title);

      const stats = document.createElement('div');
      stats.className = 'group-stats';

      const rateSpan = document.createElement('span');
      rateSpan.className = 'group-rate';
      rateSpan.dataset.groupRate = group.id;

      const subSpan = document.createElement('span');
      subSpan.className = 'group-subtotal';
      subSpan.dataset.groupSubtotal = group.id;

      stats.appendChild(rateSpan);
      stats.appendChild(subSpan);

      header.appendChild(titleWrap);
      header.appendChild(stats);
      block.appendChild(header);

      const rowsWrap = document.createElement('div');
      rowsWrap.className = 'group-rows';
      groupItems.forEach((item) => {
        rowsWrap.appendChild(createRowElement(item));
      });
      block.appendChild(rowsWrap);

      el.groupsContainer.appendChild(block);
    }
  }

  function renderAll() {
    renderProjectSelector();
    renderControls();
    renderTable();
    updateSummaryUI();
  }

  // Event Handlers
  el.projectName.addEventListener('input', () => {
    const project = getActiveProject();
    project.name = el.projectName.value;
    saveStore();
    const opt = el.projectSelect.querySelector(`option[value="${project.id}"]`);
    if (opt) opt.textContent = project.name || 'Без назви';
    el.printProjectTitle.textContent = project.name || 'Кошторис робіт';
  });

  el.projectSelect.addEventListener('change', () => {
    store.activeId = el.projectSelect.value;
    saveStore();
    el.targetDrawer.hidden = true;
    renderAll();
  });

  el.newProjectBtn.addEventListener('click', () => {
    const num = store.projects.length + 1;
    const proj = createDefaultProject(`Об'єкт ${num}`);
    store.projects.push(proj);
    store.activeId = proj.id;
    saveStore();
    el.targetDrawer.hidden = true;
    renderAll();
    el.projectName.focus();
    el.projectName.select();
    showToast('Створено новий кошторис');
  });

  el.deleteProjectBtn.addEventListener('click', () => {
    if (store.projects.length <= 1) return;
    const current = getActiveProject();
    if (!confirm(`Видалити кошторис «${current.name || 'Без назви'}»?`)) return;
    store.projects = store.projects.filter((p) => p.id !== current.id);
    store.activeId = store.projects[0].id;
    saveStore();
    renderAll();
    showToast('Кошторис видалено');
  });

  // Bulk area sync
  function handleBaseAreaChange(areaKey, inputEl) {
    const project = getActiveProject();
    const prevValue = Number(project.areas[areaKey]) || 0;
    const nextValue = parseFloat(inputEl.value);
    const cleanValue = Number.isFinite(nextValue) && nextValue >= 0 ? nextValue : 0;

    project.areas[areaKey] = cleanValue;

    // Update all rows linked to this surface (or whose qty matched previous base value in the same group)
    project.items.forEach((item) => {
      if (item.syncArea === areaKey || (item.group === areaKey && Number(item.qty) === prevValue && item.syncArea !== null)) {
        item.qty = cleanValue;
      }
    });

    saveStore();
    renderTable();
    updateSummaryUI();
  }

  el.baseWalls.addEventListener('input', () => handleBaseAreaChange('walls', el.baseWalls));
  el.baseCeiling.addEventListener('input', () => handleBaseAreaChange('ceiling', el.baseCeiling));
  el.baseSlopes.addEventListener('input', () => handleBaseAreaChange('slopes', el.baseSlopes));

  // Discount / Negotiation
  function setDiscount(pct) {
    const project = getActiveProject();
    const clamped = Math.max(-90, Math.min(200, Number(pct) || 0));
    project.discount = clamped;
    el.discountInput.value = Number(clamped.toFixed(2));
    saveStore();
    updateSummaryUI();
  }

  el.pillButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      setDiscount(Number(btn.dataset.discount));
    });
  });

  el.discountInput.addEventListener('input', () => {
    const val = parseFloat(el.discountInput.value);
    const project = getActiveProject();
    project.discount = Number.isFinite(val) ? Math.max(-90, Math.min(200, val)) : 0;
    saveStore();
    updateSummaryUI();
  });

  // Target Price Drawer ("Підігнати суму")
  el.targetPriceBtn.addEventListener('click', () => {
    const isHidden = el.targetDrawer.hidden;
    el.targetDrawer.hidden = !isHidden;
    if (!el.targetDrawer.hidden) {
      const calc = computeTotals(getActiveProject());
      el.targetSumInput.value = Math.round(calc.finalTotal);
      el.targetSumInput.focus();
      el.targetSumInput.select();
    }
  });

  el.closeTargetBtn.addEventListener('click', () => {
    el.targetDrawer.hidden = true;
  });

  function applyTargetSum() {
    const project = getActiveProject();
    const calc = computeTotals(project);
    const target = parseFloat(el.targetSumInput.value);

    if (!Number.isFinite(target) || target < 0 || calc.rawSubtotal <= 0) {
      showToast('Вкажіть коректну суму');
      return;
    }

    const neededPct = ((target / calc.rawSubtotal) - 1) * 100;
    setDiscount(neededPct);
    el.targetDrawer.hidden = true;
    showToast(`Коригування застосовано (${neededPct > 0 ? '+' : ''}${neededPct.toFixed(2)}%)`);
  }

  el.applyTargetBtn.addEventListener('click', applyTargetSum);
  el.targetSumInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') applyTargetSum();
    if (e.key === 'Escape') el.targetDrawer.hidden = true;
  });

  // Add custom item
  el.addRowBtn.addEventListener('click', () => {
    const project = getActiveProject();
    const newItem = {
      id: 'custom_' + Date.now(),
      group: 'extra',
      name: 'Додаткова робота',
      qty: 1,
      unit: 'м²',
      price: 0,
      basePrice: 0,
      enabled: true,
      syncArea: null
    };
    project.items.push(newItem);
    saveStore();
    renderTable();
    updateSummaryUI();

    const row = el.groupsContainer.querySelector(`[data-id="${newItem.id}"] .row-name-input`);
    if (row) {
      row.focus();
      row.select();
    }
  });

  // Reset only modified prices
  el.resetPricesBtn.addEventListener('click', () => {
    const project = getActiveProject();
    project.items.forEach((item) => {
      item.price = item.basePrice;
    });
    saveStore();
    renderTable();
    updateSummaryUI();
    showToast('Базові ціни відновлено');
  });

  // Full reset of current project to spreadsheet defaults
  el.resetBtn.addEventListener('click', () => {
    const project = getActiveProject();
    project.areas = { walls: 200, ceiling: 56, slopes: 25 };
    project.discount = 0;
    project.items = createDefaultItems();
    saveStore();
    el.targetDrawer.hidden = true;
    renderAll();
    showToast('Скинуто до початкових значень');
  });

  // Copy formatted estimate for Telegram / Viber / WhatsApp
  el.copyBtn.addEventListener('click', async () => {
    const project = getActiveProject();
    const calc = computeTotals(project);
    const lines = [];

    lines.push(`Кошторис: ${project.name || 'Без назви'}`);
    lines.push('');

    for (const group of GROUPS) {
      const items = project.items.filter((i) => i.group === group.id && i.enabled);
      if (items.length === 0) continue;

      const gSum = (calc.groupTotals[group.id] || 0) * calc.factor;
      lines.push(`${group.title} (${formatMoney(gSum)}):`);
      items.forEach((item) => {
        const lineSum = (Number(item.qty) || 0) * (Number(item.price) || 0);
        lines.push(`- ${item.name}: ${formatNumber(item.qty)} ${item.unit} × ${formatNumber(item.price)} ₴ = ${formatMoney(lineSum)}`);
      });
      lines.push('');
    }

    if (Math.abs(project.discount) > 0.001) {
      const sign = project.discount > 0 ? '+' : '';
      lines.push(`Сума без знижки: ${formatMoney(calc.rawSubtotal)}`);
      lines.push(`Коригування: ${sign}${Number(project.discount.toFixed(2))}%`);
    }

    lines.push(`Підсумкова сума: ${formatMoney(calc.finalTotal)}`);

    const totalBaseM2 = (Number(project.areas.walls) || 0) + (Number(project.areas.ceiling) || 0);
    if (totalBaseM2 > 0) {
      lines.push(`Середня ціна за м² (стіни + стеля, ${formatNumber(totalBaseM2)} м²): ${formatMoney(calc.finalTotal / totalBaseM2).replace(' ₴', '')} ₴/м²`);
    }

    const text = lines.join('\n');

    try {
      await navigator.clipboard.writeText(text);
      showToast('Кошторис скопійовано');
    } catch (_) {
      // Fallback for file:// where clipboard API may be restricted
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('Кошторис скопійовано');
    }
  });

  // Pure-JS PDF 1.4 builder (embeds crisp high-DPI JPEG pages — zero external deps, works offline)
  function dataUrlToUint8Array(dataUrl) {
    const base64 = dataUrl.split(',')[1];
    const binary = atob(base64);
    const len = binary.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  function buildPdfFromJpegs(pages) {
    const encoder = new TextEncoder();
    const parts = [];
    let offset = 0;
    const offsets = [0]; // object 0 is free head

    const pushStr = (s) => {
      const b = encoder.encode(s);
      parts.push(b);
      offset += b.length;
    };

    const pushBytes = (b) => {
      parts.push(b);
      offset += b.length;
    };

    // Header (with binary comment bytes per PDF spec)
    pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

    // Objects layout:
    // 1: Catalog
    // 2: Pages
    // For each page i (0..N-1):
    //   3 + i*3     : Page object
    //   3 + i*3 + 1 : Content stream
    //   3 + i*3 + 2 : Image XObject
    const pageObjIds = pages.map((_, i) => 3 + i * 3);

    // 1: Catalog
    offsets.push(offset);
    pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    // 2: Pages
    offsets.push(offset);
    pushStr(`2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>\nendobj\n`);

    pages.forEach((page, i) => {
      const pageId = 3 + i * 3;
      const contentId = pageId + 1;
      const imgId = pageId + 2;
      const wPt = page.widthPt.toFixed(2);
      const hPt = page.heightPt.toFixed(2);

      // Page
      offsets.push(offset);
      pushStr(
        `${pageId} 0 obj\n` +
        `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] ` +
        `/Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\n` +
        `endobj\n`
      );

      // Content stream
      const streamStr = `q\n${wPt} 0 0 ${hPt} 0 0 cm\n/Im0 Do\nQ\n`;
      offsets.push(offset);
      pushStr(`${contentId} 0 obj\n<< /Length ${streamStr.length} >>\nstream\n${streamStr}endstream\nendobj\n`);

      // Image XObject
      offsets.push(offset);
      pushStr(
        `${imgId} 0 obj\n` +
        `<< /Type /XObject /Subtype /Image /Width ${page.widthPx} /Height ${page.heightPx} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpegBytes.length} >>\nstream\n`
      );
      pushBytes(page.jpegBytes);
      pushStr('\nendstream\nendobj\n');
    });

    // Cross-reference table
    const xrefOffset = offset;
    const totalObjs = offsets.length;
    pushStr(`xref\n0 ${totalObjs}\n0000000000 65535 f \n`);
    for (let i = 1; i < totalObjs; i++) {
      pushStr(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
    }

    pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

    const totalLen = parts.reduce((acc, b) => acc + b.length, 0);
    const out = new Uint8Array(totalLen);
    let pos = 0;
    for (const part of parts) {
      out.set(part, pos);
      pos += part.length;
    }
    return new Blob([out], { type: 'application/pdf' });
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function wrapCanvasText(ctx, text, maxWidth) {
    const words = String(text || '').trim().split(/\s+/);
    const lines = [];
    let current = '';
    for (const word of words) {
      const test = current ? `${current} ${word}` : word;
      if (ctx.measureText(test).width <= maxWidth || !current) {
        current = test;
      } else {
        lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    return lines.length > 0 ? lines : ['—'];
  }

  async function generateReceiptPdfBlob() {
    if (document.fonts && document.fonts.ready) {
      try {
        await document.fonts.ready;
      } catch (_) {
        // Proceed with system fonts
      }
    }

    const project = getActiveProject();
    const calc = computeTotals(project);
    const FONT = '-apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", Arial, sans-serif';

    const PAGE_W_PT = 595.28;
    const PAGE_H_PT = 841.89;
    const SCALE = 2.5;
    const W = Math.round(PAGE_W_PT * SCALE); // 1488 px
    const H = Math.round(PAGE_H_PT * SCALE); // 2105 px
    const PAD_X = 92;
    const PAD_TOP = 84;
    const PAD_BOTTOM = 76;
    const CONTENT_W = W - PAD_X * 2; // 1304 px

    const COL_NAME_W = 735;
    const COL_QTY_X = PAD_X + 915;
    const COL_PRICE_X = PAD_X + 1095;
    const COL_SUM_X = PAD_X + CONTENT_W;

    const pages = [];
    let canvas = null;
    let ctx = null;
    let y = PAD_TOP;

    const dateStr = new Date().toLocaleDateString('uk-UA', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });

    const flushPage = () => {
      if (!canvas) return;
      const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
      pages.push({
        widthPt: PAGE_W_PT,
        heightPt: PAGE_H_PT,
        widthPx: W,
        heightPx: H,
        jpegBytes: dataUrlToUint8Array(dataUrl)
      });
    };

    const drawTableHeader = () => {
      ctx.font = `500 20px ${FONT}`;
      ctx.fillStyle = '#6E6E73';
      ctx.textBaseline = 'middle';

      ctx.textAlign = 'left';
      ctx.fillText('Вид робіт', PAD_X, y + 14);
      ctx.textAlign = 'right';
      ctx.fillText('Кількість', COL_QTY_X, y + 14);
      ctx.fillText('Ціна', COL_PRICE_X, y + 14);
      ctx.fillText('Сума', COL_SUM_X, y + 14);

      y += 34;
      ctx.strokeStyle = '#D2D2D7';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(PAD_X, y);
      ctx.lineTo(PAD_X + CONTENT_W, y);
      ctx.stroke();
      y += 16;
    };

    const startPage = (isFirst) => {
      if (canvas) flushPage();
      canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      ctx = canvas.getContext('2d');

      // Pure white paper background
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);
      y = PAD_TOP;

      if (isFirst) {
        // Subtle receipt label
        ctx.font = `500 22px ${FONT}`;
        ctx.fillStyle = '#6E6E73';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText('Кошторис робіт', PAD_X, y);

        // Date on top right
        ctx.textAlign = 'right';
        ctx.fillText(dateStr, PAD_X + CONTENT_W, y);
        y += 34;

        // Object Title
        ctx.font = `700 46px ${FONT}`;
        ctx.fillStyle = '#000000';
        ctx.textAlign = 'left';
        ctx.fillText(project.name || 'Без назви', PAD_X, y);
        y += 66;

        // Crisp black header separator
        ctx.strokeStyle = '#1D1D1F';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(PAD_X, y);
        ctx.lineTo(PAD_X + CONTENT_W, y);
        ctx.stroke();
        y += 22;
      } else {
        // Continuation page small header
        ctx.font = `500 20px ${FONT}`;
        ctx.fillStyle = '#6E6E73';
        ctx.textBaseline = 'top';
        ctx.textAlign = 'left';
        ctx.fillText(`${project.name || 'Кошторис робіт'} (продовження)`, PAD_X, y);
        ctx.textAlign = 'right';
        ctx.fillText(dateStr, PAD_X + CONTENT_W, y);
        y += 38;
      }

      drawTableHeader();
    };

    const ensureSpace = (neededPx) => {
      if (y + neededPx > H - PAD_BOTTOM) {
        startPage(false);
      }
    };

    startPage(true);

    const wallsArea = Number(project.areas.walls) || 0;
    const ceilingArea = Number(project.areas.ceiling) || 0;
    const slopesLen = Number(project.areas.slopes) || 0;
    const totalBaseM2 = wallsArea + ceilingArea;

    // Render each enabled group
    for (const group of GROUPS) {
      const items = project.items.filter((i) => i.group === group.id && i.enabled);
      if (items.length === 0) continue;

      const gSum = (calc.groupTotals[group.id] || 0) * calc.factor;
      let gRate = '';
      if (group.id === 'walls' && wallsArea > 0) {
        gRate = `${formatMoney(gSum / wallsArea).replace(' ₴', '')} ₴/м²`;
      } else if (group.id === 'ceiling' && ceilingArea > 0) {
        gRate = `${formatMoney(gSum / ceilingArea).replace(' ₴', '')} ₴/м²`;
      } else if (group.id === 'slopes' && slopesLen > 0) {
        gRate = `${formatMoney(gSum / slopesLen).replace(' ₴', '')} ₴/м.п.`;
      }

      // Ensure group header + at least first row fit together
      ensureSpace(112);

      // Group header pill
      drawRoundedRect(ctx, PAD_X, y, CONTENT_W, 44, 10);
      ctx.fillStyle = '#F5F5F7';
      ctx.fill();

      ctx.textBaseline = 'middle';
      ctx.font = `600 23px ${FONT}`;
      ctx.fillStyle = '#000000';
      ctx.textAlign = 'left';
      ctx.fillText(group.title, PAD_X + 16, y + 22);

      ctx.textAlign = 'right';
      const subText = formatMoney(gSum);
      ctx.fillText(subText, PAD_X + CONTENT_W - 16, y + 22);
      const subWidth = ctx.measureText(subText).width;

      if (gRate) {
        ctx.font = `500 21px ${FONT}`;
        ctx.fillStyle = '#0071E3';
        ctx.fillText(gRate, PAD_X + CONTENT_W - 16 - subWidth - 22, y + 22);
      }

      y += 50;

      // Group rows
      items.forEach((item, idx) => {
        ctx.font = `400 22px ${FONT}`;
        const lines = wrapCanvasText(ctx, item.name, COL_NAME_W);
        const lineH = 29;
        const rowH = Math.max(46, lines.length * lineH + 16);

        ensureSpace(rowH + 4);

        const midY = y + rowH / 2;
        ctx.textBaseline = 'middle';

        // Name lines
        ctx.font = `400 22px ${FONT}`;
        ctx.fillStyle = '#1D1D1F';
        ctx.textAlign = 'left';
        const textStartY = y + (rowH - (lines.length - 1) * lineH) / 2;
        lines.forEach((line, li) => {
          ctx.fillText(line, PAD_X + 12, textStartY + li * lineH);
        });

        // Qty
        ctx.textAlign = 'right';
        ctx.fillStyle = '#1D1D1F';
        ctx.font = `400 22px ${FONT}`;
        ctx.fillText(`${formatNumber(item.qty)} ${item.unit}`, COL_QTY_X, midY);

        // Price
        ctx.fillText(`${formatNumber(item.price)} ₴`, COL_PRICE_X, midY);

        // Row total
        const lineSum = (Number(item.qty) || 0) * (Number(item.price) || 0);
        ctx.font = `600 22px ${FONT}`;
        ctx.fillStyle = '#000000';
        ctx.fillText(formatMoney(lineSum), COL_SUM_X - 8, midY);

        y += rowH;

        // Subtle divider between rows
        if (idx < items.length - 1) {
          ctx.strokeStyle = '#ECECEF';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(PAD_X + 8, y);
          ctx.lineTo(PAD_X + CONTENT_W - 8, y);
          ctx.stroke();
        }
      });

      y += 14;
    }

    // Receipt summary / total block
    const hasDiscount = Math.abs(project.discount) > 0.001;
    const footerNeeded = (hasDiscount ? 86 : 0) + 210;
    ensureSpace(footerNeeded);

    y += 8;
    ctx.strokeStyle = '#1D1D1F';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(PAD_X, y);
    ctx.lineTo(PAD_X + CONTENT_W, y);
    ctx.stroke();
    y += 22;

    if (hasDiscount) {
      ctx.textBaseline = 'middle';
      ctx.font = `400 23px ${FONT}`;
      ctx.fillStyle = '#6E6E73';
      ctx.textAlign = 'left';
      ctx.fillText('Сума без коригування', PAD_X + 12, y + 14);
      ctx.textAlign = 'right';
      ctx.fillText(formatMoney(calc.rawSubtotal), PAD_X + CONTENT_W - 12, y + 14);
      y += 38;

      const sign = project.discount > 0 ? '+' : '';
      const diffSign = calc.discountAmount > 0 ? '+' : '−';
      const label = project.discount < 0 ? 'Знижка' : 'Націнка';
      ctx.font = `500 23px ${FONT}`;
      ctx.fillStyle = '#0071E3';
      ctx.textAlign = 'left';
      ctx.fillText(`${label} (${sign}${Number(project.discount.toFixed(2))}%)`, PAD_X + 12, y + 14);
      ctx.textAlign = 'right';
      ctx.fillText(`${diffSign}${formatMoney(Math.abs(calc.discountAmount))}`, PAD_X + CONTENT_W - 12, y + 14);
      y += 42;
    }

    // Grand total box
    drawRoundedRect(ctx, PAD_X, y, CONTENT_W, 84, 14);
    ctx.fillStyle = '#F5F5F7';
    ctx.fill();

    ctx.textBaseline = 'middle';
    ctx.font = `600 28px ${FONT}`;
    ctx.fillStyle = '#1D1D1F';
    ctx.textAlign = 'left';
    ctx.fillText('Підсумкова сума', PAD_X + 26, y + 42);

    ctx.font = `700 44px ${FONT}`;
    ctx.fillStyle = '#000000';
    ctx.textAlign = 'right';
    ctx.fillText(formatMoney(calc.finalTotal), PAD_X + CONTENT_W - 26, y + 42);
    y += 102;

    // 4-column per-m2 breakdown strip
    const wallsSum = calc.groupTotals.walls * calc.factor;
    const ceilingSum = calc.groupTotals.ceiling * calc.factor;
    const slopesSum = calc.groupTotals.slopes * calc.factor;

    const metrics = [
      {
        label: 'Стіни',
        value: wallsArea > 0 ? `${formatMoney(wallsSum / wallsArea).replace(' ₴', '')} ₴/м²` : '—',
        sub: `${formatNumber(wallsArea)} м²`,
        accent: false
      },
      {
        label: 'Стеля',
        value: ceilingArea > 0 ? `${formatMoney(ceilingSum / ceilingArea).replace(' ₴', '')} ₴/м²` : '—',
        sub: `${formatNumber(ceilingArea)} м²`,
        accent: false
      },
      {
        label: 'Укоси',
        value: slopesLen > 0 ? `${formatMoney(slopesSum / slopesLen).replace(' ₴', '')} ₴/м.п.` : '—',
        sub: `${formatNumber(slopesLen)} м.п.`,
        accent: false
      },
      {
        label: 'Середня за м²',
        value: totalBaseM2 > 0 ? `${formatMoney(calc.finalTotal / totalBaseM2).replace(' ₴', '')} ₴/м²` : '—',
        sub: `${formatNumber(totalBaseM2)} м² (стіни + стеля)`,
        accent: true
      }
    ];

    const boxGap = 16;
    const boxW = (CONTENT_W - boxGap * 3) / 4;
    const boxH = 92;

    metrics.forEach((m, i) => {
      const bx = PAD_X + i * (boxW + boxGap);
      drawRoundedRect(ctx, bx, y, boxW, boxH, 10);
      ctx.fillStyle = m.accent ? 'rgba(0, 113, 227, 0.08)' : '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = m.accent ? 'rgba(0, 113, 227, 0.25)' : '#E5E5EA';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.font = `500 18px ${FONT}`;
      ctx.fillStyle = '#6E6E73';
      ctx.fillText(m.label, bx + 16, y + 14);

      ctx.font = `700 24px ${FONT}`;
      ctx.fillStyle = m.accent ? '#0071E3' : '#000000';
      ctx.fillText(m.value, bx + 16, y + 38);

      ctx.font = `400 16px ${FONT}`;
      ctx.fillStyle = '#86868B';
      ctx.fillText(m.sub, bx + 16, y + 67);
    });

    flushPage();
    return buildPdfFromJpegs(pages);
  }

  // Save PDF directly to phone/PC (clean receipt PDF, no printer dialog)
  el.printBtn.addEventListener('click', async () => {
    const project = getActiveProject();
    el.printBtn.disabled = true;
    try {
      const blob = await generateReceiptPdfBlob();
      const safeName = (project.name || 'Кошторис')
        .trim()
        .replace(/[\\/:*?"<>|]+/g, '')
        .replace(/\s+/g, '_');
      const today = new Date().toISOString().slice(0, 10);
      const filename = `Кошторис_${safeName}_${today}.pdf`;

      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.rel = 'noopener';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 15000);

      showToast('PDF чек збережено');
    } catch (_) {
      showToast('Не вдалося створити PDF');
    } finally {
      el.printBtn.disabled = false;
    }
  });

  // Sticky total visibility on mobile scroll (triggers as soon as big total scrolls under topbar)
  const summaryPrimaryEl = document.querySelector('.summary-primary');
  if ('IntersectionObserver' in window && summaryPrimaryEl && el.topbar) {
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        el.topbar.classList.toggle('is-scrolled', !entry.isIntersecting);
      },
      { rootMargin: '-90px 0px 0px 0px', threshold: 0 }
    );
    observer.observe(summaryPrimaryEl);
  }

  // Keep auto-growing row names sized cleanly on orientation/viewport change
  window.addEventListener('resize', () => {
    document.querySelectorAll('.row-name-input').forEach((ta) => {
      ta.style.height = 'auto';
      ta.style.height = ta.scrollHeight + 'px';
    });
  });

  // Flush state before mobile tab backgrounding or close
  window.addEventListener('pagehide', saveStore);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveStore();
  });

  // Initial render
  renderAll();
})();
