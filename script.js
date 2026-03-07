/**
 * Kalkulator Obligacji Skarbowych Rzeczypospolitej Polskiej
 *
 * Obsługiwane typy obligacji (dostępne w sprzedaży detalicznej):
 *   OTS  – 3-miesięczne stałoprocentowe
 *   ROR  – roczne o zmiennym oprocentowaniu
 *   DOR  – 2-letnie o zmiennym oprocentowaniu
 *   TOS  – 3-letnie stałoprocentowe
 *   COI  – 4-letnie indeksowane inflacją
 *   EDO  – 10-letnie emerytalne indeksowane inflacją
 *   ROS  – 6-letnie rodzinne (Rodzina 800+) indeksowane inflacją
 *   ROD  – 12-letnie rodzinne (Rodzina 800+) indeksowane inflacją
 *
 * Wartość nominalna 1 obligacji = 100 PLN
 * Podatek Belki = 19% od zysku
 */

'use strict';

// ─── Default rates (approximate values; user can override) ──────────────────
const DEFAULTS = {
  capital:   10000,
  inflation: 5.0,    // %
  nbpRate:   5.75,   // % — stopa referencyjna NBP
  belkaTax:  true,
};

const BOND_DEFS = [
  {
    id: 'OTS',
    name: 'OTS',
    fullName: 'Obligacje Trzymiesięczne Oszczędnościowe',
    type: 'fixed',
    durationMonths: 3,
    durationLabel: '3 miesiące',
    rateFieldId: 'rate-OTS',
    defaultRate: 3.00,
    description: 'Stałe oprocentowanie przez cały okres (3 miesiące). Odsetki wypłacane w dniu wykupu.',
    compounding: 'none',
    earlyRedemptionFee: 0.50, // PLN per bond (50 gr)
    family: false,
  },
  {
    id: 'ROR',
    name: 'ROR',
    fullName: 'Roczne Obligacje Oszczędnościowe o Zmiennym Oprocentowaniu',
    type: 'variable',
    durationMonths: 12,
    durationLabel: '1 rok',
    rateFieldId: 'rate-ROR',
    defaultRate: 6.00,  // oprocentowanie w 1. miesiącu
    description: 'Zmienna stopa — 1. miesiąc wg stawki emisyjnej, kolejne miesiące wg stopy referencyjnej NBP. Miesięczna kapitalizacja.',
    compounding: 'monthly',
    earlyRedemptionFee: 0.50,
    family: false,
  },
  {
    id: 'DOR',
    name: 'DOR',
    fullName: 'Dwuletnie Obligacje Oszczędnościowe o Zmiennym Oprocentowaniu',
    type: 'variable',
    durationMonths: 24,
    durationLabel: '2 lata',
    rateFieldId: 'rate-DOR',
    defaultRate: 6.00,  // oprocentowanie w 1. miesiącu
    description: 'Zmienna stopa — 1. miesiąc wg stawki emisyjnej, kolejne miesiące wg stopy referencyjnej NBP. Miesięczna kapitalizacja.',
    compounding: 'monthly',
    earlyRedemptionFee: 0.70,
    family: false,
  },
  {
    id: 'TOS',
    name: 'TOS',
    fullName: 'Trzyletnie Obligacje Oszczędnościowe Stałoprocentowe',
    type: 'fixed',
    durationMonths: 36,
    durationLabel: '3 lata',
    rateFieldId: 'rate-TOS',
    defaultRate: 6.20,
    description: 'Stałe oprocentowanie przez cały okres. Roczna kapitalizacja odsetek.',
    compounding: 'annual',
    earlyRedemptionFee: 0.70,
    family: false,
  },
  {
    id: 'COI',
    name: 'COI',
    fullName: 'Czteroletnie Oszczędnościowe Obligacje Indeksowane',
    type: 'indexed',
    durationMonths: 48,
    durationLabel: '4 lata',
    rateFieldId: 'rate-COI',
    defaultRate: 6.50,  // rok 1
    margin: 1.50,       // inflacja + marża
    marginFieldId: 'margin-COI',
    description: 'Rok 1: stawka emisyjna. Lata 2–4: inflacja CPI + 1,50% marży. Roczna kapitalizacja.',
    compounding: 'annual',
    earlyRedemptionFee: 0.70,
    family: false,
  },
  {
    id: 'EDO',
    name: 'EDO',
    fullName: 'Dziesięcioletnie Emerytalne Obligacje Oszczędnościowe',
    type: 'indexed',
    durationMonths: 120,
    durationLabel: '10 lat',
    rateFieldId: 'rate-EDO',
    defaultRate: 6.55,  // rok 1
    margin: 1.75,       // inflacja + marża
    marginFieldId: 'margin-EDO',
    description: 'Rok 1: stawka emisyjna. Lata 2–10: inflacja CPI + 1,75% marży. Roczna kapitalizacja.',
    compounding: 'annual',
    earlyRedemptionFee: 2.00,
    family: false,
  },
  {
    id: 'ROS',
    name: 'ROS',
    fullName: 'Sześcioletnie Rodzinne Obligacje Oszczędnościowe',
    type: 'indexed',
    durationMonths: 72,
    durationLabel: '6 lat',
    rateFieldId: 'rate-ROS',
    defaultRate: 6.50,  // rok 1
    margin: 1.50,       // inflacja + marża
    marginFieldId: 'margin-ROS',
    description: 'Dostępne wyłącznie dla beneficjentów programu Rodzina 800+. Rok 1: stawka emisyjna. Lata 2–6: inflacja + 1,50% marży.',
    compounding: 'annual',
    earlyRedemptionFee: 0.70,
    family: true,
  },
  {
    id: 'ROD',
    name: 'ROD',
    fullName: 'Dwunastoletnie Rodzinne Obligacje Oszczędnościowe',
    type: 'indexed',
    durationMonths: 144,
    durationLabel: '12 lat',
    rateFieldId: 'rate-ROD',
    defaultRate: 6.55,  // rok 1
    margin: 1.75,       // inflacja + marża
    marginFieldId: 'margin-ROD',
    description: 'Dostępne wyłącznie dla beneficjentów programu Rodzina 800+. Rok 1: stawka emisyjna. Lata 2–12: inflacja + 1,75% marży.',
    compounding: 'annual',
    earlyRedemptionFee: 2.00,
    family: true,
  },
];

// ─── Calculation engine ──────────────────────────────────────────────────────

/**
 * Calculate yearly breakdown for a bond.
 * Returns array of { period, rate (%), valueGross } objects (one per year or period).
 *
 * @param {Object} bond        - Bond definition from BOND_DEFS
 * @param {number} capital     - Invested capital in PLN
 * @param {number} inflation   - Annual CPI in %
 * @param {number} nbpRate     - NBP reference rate in %
 * @param {number} firstRate   - First period rate (overrides default) in %
 * @param {number} margin      - Inflation margin (for indexed bonds) in %
 * @returns {{ yearRows: Array, grossTotal: number }}
 */
function calcBond(bond, capital, inflation, nbpRate, firstRate, margin) {
  const rows = [];
  let value = capital;

  switch (bond.type) {
    case 'fixed': {
      if (bond.compounding === 'none') {
        // OTS — simple interest, single period
        const rate = firstRate;
        const interest = capital * (rate / 100) * (3 / 12);
        value = capital + interest;
        rows.push({ period: '3 miesiące', rate: rate.toFixed(2), valueGross: value });
      } else {
        // TOS — annual compounding
        const rate = firstRate;
        for (let y = 1; y <= bond.durationMonths / 12; y++) {
          value = value * (1 + rate / 100);
          rows.push({ period: `Rok ${y}`, rate: rate.toFixed(2), valueGross: value });
        }
      }
      break;
    }

    case 'variable': {
      // Monthly compounding: month 1 at firstRate, remaining at nbpRate
      const months = bond.durationMonths;
      const r1 = firstRate / 100 / 12;
      const rn = nbpRate / 100 / 12;

      // Year-by-year summary for display
      for (let y = 1; y <= months / 12; y++) {
        const startMonth = (y - 1) * 12 + 1;
        const endMonth   = y * 12;
        let yearStart = value;
        for (let m = startMonth; m <= endMonth; m++) {
          const r = (m === 1) ? r1 : rn;
          value = value * (1 + r);
        }
        // Weighted average rate for display: month 1 uses firstRate, months 2–12 use nbpRate
        const avgRate = (startMonth === 1)
          ? ((firstRate + nbpRate * 11) / 12).toFixed(2)
          : nbpRate.toFixed(2);
        rows.push({ period: `Rok ${y}`, rate: avgRate, valueGross: value });
      }
      break;
    }

    case 'indexed': {
      const totalYears = bond.durationMonths / 12;
      for (let y = 1; y <= totalYears; y++) {
        const rate = (y === 1) ? firstRate : (inflation + margin);
        value = value * (1 + rate / 100);
        rows.push({ period: `Rok ${y}`, rate: rate.toFixed(2), valueGross: value });
      }
      break;
    }
  }

  return { yearRows: rows, grossTotal: value };
}

/**
 * Calculate tax and net values.
 *
 * @param {number} grossTotal - Total gross value at maturity
 * @param {number} capital    - Initial capital invested
 * @param {boolean} applyTax  - Apply Belka tax (19%)
 * @returns {{ grossProfit, tax, netTotal, netProfit }}
 */
function applyBelka(grossTotal, capital, applyTax) {
  const grossProfit = grossTotal - capital;
  const tax         = applyTax ? grossProfit * 0.19 : 0;
  const netTotal    = capital + grossProfit - tax;
  const netProfit   = netTotal - capital;
  return { grossProfit, tax, netTotal, netProfit };
}

/**
 * Calculate annualised net return (CAGR).
 */
function cagr(netTotal, capital, years) {
  if (years <= 0) return 0;
  return (Math.pow(netTotal / capital, 1 / years) - 1) * 100;
}

/**
 * Real return adjusted for inflation.
 */
function realReturn(netTotal, capital, inflation, years) {
  const inflationFactor = Math.pow(1 + inflation / 100, years);
  return (netTotal / inflationFactor) - capital;
}

// ─── Number formatting ───────────────────────────────────────────────────────

const FMT_PLN = new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN', minimumFractionDigits: 2 });
const FMT_PCT = new Intl.NumberFormat('pl-PL', { style: 'percent', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const FMT_NUM = new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function pln(v) { return FMT_PLN.format(v); }
function pct(v) { return FMT_PCT.format(v / 100); }
function num(v) { return FMT_NUM.format(v); }

// ─── Chart instance ──────────────────────────────────────────────────────────
let chartInstance = null;

// ─── State ───────────────────────────────────────────────────────────────────
let lastResults = [];

// ─── DOM Helpers ─────────────────────────────────────────────────────────────
function $(id) { return document.getElementById(id); }

function getNum(id, fallback = 0) {
  const v = parseFloat($(id).value.replace(',', '.'));
  return isNaN(v) ? fallback : v;
}

// ─── Build UI ────────────────────────────────────────────────────────────────
function buildRateFields() {
  const grid = $('rates-grid');
  grid.innerHTML = '';
  for (const bond of BOND_DEFS) {
    const wrap = document.createElement('div');
    wrap.className = 'field';
    wrap.innerHTML = `
      <label for="${bond.rateFieldId}">
        ${bond.name} <span class="tag tag-${bond.type}">${labelForType(bond.type)}</span>
        <br><span style="font-weight:400;font-size:.75rem;color:#999">${bond.durationLabel} — ${bond.type === 'indexed' ? 'rok 1' : 'stopa'}</span>
      </label>
      <div class="input-wrap">
        <input type="number" id="${bond.rateFieldId}" value="${bond.defaultRate}" step="0.01" min="0" max="30">
        <span class="unit">%</span>
      </div>
    `;
    grid.appendChild(wrap);

    // Add margin field for indexed bonds
    if (bond.type === 'indexed') {
      const wrapM = document.createElement('div');
      wrapM.className = 'field';
      wrapM.innerHTML = `
        <label for="${bond.marginFieldId}">
          ${bond.name} — marża
          <br><span style="font-weight:400;font-size:.75rem;color:#999">inflacja + marża (lata 2+)</span>
        </label>
        <div class="input-wrap">
          <input type="number" id="${bond.marginFieldId}" value="${bond.margin}" step="0.01" min="0" max="10">
          <span class="unit">%</span>
        </div>
      `;
      grid.appendChild(wrapM);
    }
  }
}

function labelForType(type) {
  return { fixed: 'stałe', variable: 'zmienne', indexed: 'inflacyjne' }[type] ?? type;
}

// ─── Main calculation ────────────────────────────────────────────────────────
function calculate() {
  const rawCapital = getNum('capital', DEFAULTS.capital);
  const inflation  = getNum('inflation', DEFAULTS.inflation);
  const nbpRate    = getNum('nbpRate', DEFAULTS.nbpRate);
  const applyTax   = $('belka-toggle').checked;

  // Polish bonds are sold in 100 PLN units
  const numBonds   = Math.floor(rawCapital / 100);
  const capital    = numBonds * 100;

  if (numBonds < 1) {
    alert('Minimalna inwestycja to 100 PLN (1 obligacja).');
    return;
  }

  lastResults = [];

  for (const bond of BOND_DEFS) {
    const firstRate = getNum(bond.rateFieldId, bond.defaultRate);
    const margin    = bond.type === 'indexed' ? getNum(bond.marginFieldId, bond.margin) : 0;

    const { yearRows, grossTotal } = calcBond(bond, capital, inflation, nbpRate, firstRate, margin);
    const { grossProfit, tax, netTotal, netProfit } = applyBelka(grossTotal, capital, applyTax);
    const years = bond.durationMonths / 12;
    const ann   = cagr(netTotal, capital, years);
    const real  = realReturn(netTotal, capital, inflation, years);

    lastResults.push({
      bond,
      capital,
      grossTotal,
      grossProfit,
      tax,
      netTotal,
      netProfit,
      annualizedRate: ann,
      realProfit: real,
      yearRows,
    });
  }

  renderResults(capital, applyTax);
  renderChart();

  $('results-section').classList.remove('hidden');
  $('results-section').scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ─── Results table ───────────────────────────────────────────────────────────
function renderResults(capital, applyTax) {
  const tbody = $('results-tbody');
  tbody.innerHTML = '';

  // Find best net return
  const bestNet = Math.max(...lastResults.map(r => r.netTotal));

  for (const r of lastResults) {
    const isBest = Math.abs(r.netTotal - bestNet) < 0.01;
    const tr = document.createElement('tr');
    if (isBest) tr.className = 'col-best';
    tr.setAttribute('data-bond-id', r.bond.id);
    tr.style.cursor = 'pointer';
    tr.title = 'Kliknij, aby zobaczyć szczegółowy harmonogram';

    const typeTag = `<span class="tag tag-${r.bond.type}">${labelForType(r.bond.type)}</span>`;
    const familyTag = r.bond.family ? `<span class="tag tag-family">Rodzina 800+</span>` : '';

    const realSign = r.realProfit >= 0 ? '+' : '';
    const realClass = r.realProfit >= 0 ? 'positive' : 'negative';

    tr.innerHTML = `
      <td>${r.bond.name} ${typeTag}${familyTag}</td>
      <td>${r.bond.durationLabel}</td>
      <td>${pln(capital)}</td>
      <td>${pln(r.grossTotal)}</td>
      <td class="positive">+${pln(r.grossProfit)}</td>
      <td>${applyTax ? pln(r.tax) : '—'}</td>
      <td><strong>${pln(r.netTotal)}</strong></td>
      <td class="positive">+${pln(r.netProfit)}</td>
      <td>${pct(r.annualizedRate)}</td>
      <td class="${realClass}">${realSign}${pln(r.realProfit)}</td>
    `;

    tr.addEventListener('click', () => openDetail(r));
    tbody.appendChild(tr);
  }

  // Info about invested amount
  const noteEl = $('capital-note');
  const rawCapital = getNum('capital', DEFAULTS.capital);
  if (Math.floor(rawCapital / 100) * 100 !== rawCapital) {
    noteEl.textContent = `Uwaga: kapitał zaokrąglono do ${pln(capital)} (${Math.floor(rawCapital / 100)} obligacji × 100 PLN).`;
    noteEl.style.display = 'block';
  } else {
    noteEl.style.display = 'none';
  }
}

// ─── Chart ───────────────────────────────────────────────────────────────────
function renderChart() {
  if (typeof Chart === 'undefined') {
    $('results-chart').parentElement.innerHTML =
      '<p style="text-align:center;color:var(--clr-muted);padding:2rem;">Wykres niedostępny — nie udało się załadować biblioteki Chart.js.</p>';
    return;
  }

  const ctx = $('results-chart').getContext('2d');

  const labels   = lastResults.map(r => r.bond.name);
  const netVals  = lastResults.map(r => parseFloat(r.netTotal.toFixed(2)));
  const realVals = lastResults.map(r => parseFloat((r.capital + r.realProfit).toFixed(2)));
  const capital  = lastResults[0]?.capital ?? 0;

  const colors = lastResults.map(r => {
    const map = { fixed: '#3b82f6', variable: '#f59e0b', indexed: '#10b981' };
    return map[r.bond.type] ?? '#6b7280';
  });

  if (chartInstance) {
    chartInstance.destroy();
    chartInstance = null;
  }

  chartInstance = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        {
          label: 'Zainwestowany kapitał',
          data: lastResults.map(() => capital),
          backgroundColor: 'rgba(107,114,128,0.25)',
          borderColor: 'rgba(107,114,128,0.5)',
          borderWidth: 1,
        },
        {
          label: 'Wartość netto po wykupie',
          data: netVals,
          backgroundColor: colors.map(c => c + 'cc'),
          borderColor: colors,
          borderWidth: 2,
        },
        {
          label: 'Wartość realna (po inflacji)',
          data: realVals,
          backgroundColor: 'rgba(239,68,68,0.15)',
          borderColor: 'rgba(239,68,68,0.7)',
          borderWidth: 2,
          borderDash: [6, 3],
          type: 'line',
          pointRadius: 5,
          pointBackgroundColor: 'rgba(239,68,68,0.8)',
          fill: false,
          tension: 0.3,
        },
      ],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'top',
          labels: { font: { size: 12 }, padding: 16 },
        },
        tooltip: {
          callbacks: {
            label(ctx) {
              return ` ${ctx.dataset.label}: ${pln(ctx.parsed.y)}`;
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: false,
          ticks: {
            callback(val) {
              return pln(val);
            },
          },
          grid: { color: 'rgba(0,0,0,.06)' },
        },
        x: {
          grid: { display: false },
        },
      },
    },
  });
}

// ─── Detail modal ─────────────────────────────────────────────────────────────
function openDetail(r) {
  const applyTax = $('belka-toggle').checked;
  const years = r.bond.durationMonths / 12;

  $('modal-title').textContent = `${r.bond.name} — ${r.bond.fullName}`;
  $('modal-description').textContent = r.bond.description;

  $('detail-capital').textContent  = pln(r.capital);
  $('detail-gross').textContent    = pln(r.grossTotal);
  $('detail-tax').textContent      = applyTax ? pln(r.tax) : 'Nie stosowano';
  $('detail-net').textContent      = pln(r.netTotal);
  $('detail-profit').textContent   = `+${pln(r.netProfit)}`;
  $('detail-cagr').textContent     = pct(r.annualizedRate);
  $('detail-real').textContent     = `${r.realProfit >= 0 ? '+' : ''}${pln(r.realProfit)}`;
  $('detail-duration').textContent = r.bond.durationLabel;

  // Year-by-year table — shows gross accumulation (tax paid at maturity)
  const tbody = $('detail-tbody');
  tbody.innerHTML = '';
  let prev = r.capital;
  for (const row of r.yearRows) {
    const grossInterest = row.valueGross - prev;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${row.period}</td>
      <td>${row.rate}%</td>
      <td>${pln(prev)}</td>
      <td class="positive">+${pln(grossInterest)}</td>
      <td><strong>${pln(row.valueGross)}</strong></td>
    `;
    prev = row.valueGross;
    tbody.appendChild(tr);
  }

  // Summary row: tax deduction at maturity
  if (applyTax) {
    const taxRow = document.createElement('tr');
    taxRow.style.cssText = 'background:#fff8f0;font-weight:600;';
    taxRow.innerHTML = `
      <td colspan="3" style="text-align:right;color:var(--clr-muted);">Podatek Belki (19%) przy wykupie:</td>
      <td class="negative" style="color:var(--clr-accent);">−${pln(r.tax)}</td>
      <td><strong>${pln(r.netTotal)}</strong></td>
    `;
    tbody.appendChild(taxRow);
  }

  if (r.bond.family) {
    $('family-notice').style.display = 'flex';
  } else {
    $('family-notice').style.display = 'none';
  }

  $('modal-overlay').classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal() {
  $('modal-overlay').classList.remove('open');
  document.body.style.overflow = '';
}

// ─── Collapsible rate settings ───────────────────────────────────────────────
function initRatesToggle() {
  const header = $('rates-toggle-header');
  const body   = $('rates-grid');
  header.addEventListener('click', () => {
    const isOpen = body.classList.toggle('open');
    header.classList.toggle('open', isOpen);
    header.querySelector('.toggle-icon').textContent = isOpen ? '▲' : '▼';
  });
}

// ─── Reset ───────────────────────────────────────────────────────────────────
function resetForm() {
  $('capital').value   = DEFAULTS.capital;
  $('inflation').value = DEFAULTS.inflation;
  $('nbpRate').value   = DEFAULTS.nbpRate;
  $('belka-toggle').checked = DEFAULTS.belkaTax;

  for (const bond of BOND_DEFS) {
    const el = $(bond.rateFieldId);
    if (el) el.value = bond.defaultRate;
    if (bond.type === 'indexed') {
      const mel = $(bond.marginFieldId);
      if (mel) mel.value = bond.margin;
    }
  }

  $('results-section').classList.add('hidden');
  lastResults = [];
}

// ─── Init ─────────────────────────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  buildRateFields();
  initRatesToggle();

  $('calc-btn').addEventListener('click', calculate);
  $('reset-btn').addEventListener('click', resetForm);
  $('modal-close-btn').addEventListener('click', closeModal);
  $('modal-overlay').addEventListener('click', e => {
    if (e.target === $('modal-overlay')) closeModal();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeModal();
  });

  // Allow Enter key to trigger calculation
  document.querySelectorAll('input[type="number"]').forEach(inp => {
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') calculate(); });
  });

  // Set default values
  $('capital').value   = DEFAULTS.capital;
  $('inflation').value = DEFAULTS.inflation;
  $('nbpRate').value   = DEFAULTS.nbpRate;
  $('belka-toggle').checked = DEFAULTS.belkaTax;
});
