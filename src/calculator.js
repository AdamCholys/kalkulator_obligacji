'use strict';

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

// ─── Bond definitions ────────────────────────────────────────────────────────

const BOND_DEFS = [
  {
    id: 'OTS',
    name: 'OTS',
    fullName: 'Obligacje Trzymiesięczne Oszczędnościowe',
    type: 'fixed',
    durationMonths: 3,
    durationLabel: '3 miesiące',
    defaultRate: 3.00,
    description: 'Stałe oprocentowanie przez cały okres (3 miesiące). Odsetki wypłacane w dniu wykupu.',
    compounding: 'none',
    earlyRedemptionFee: 0.50,
    family: false,
  },
  {
    id: 'ROR',
    name: 'ROR',
    fullName: 'Roczne Obligacje Oszczędnościowe o Zmiennym Oprocentowaniu',
    type: 'variable',
    durationMonths: 12,
    durationLabel: '1 rok',
    defaultRate: 6.00,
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
    defaultRate: 6.00,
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
    defaultRate: 6.50,
    margin: 1.50,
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
    defaultRate: 6.55,
    margin: 1.75,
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
    defaultRate: 6.50,
    margin: 1.50,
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
    defaultRate: 6.55,
    margin: 1.75,
    description: 'Dostępne wyłącznie dla beneficjentów programu Rodzina 800+. Rok 1: stawka emisyjna. Lata 2–12: inflacja + 1,75% marży.',
    compounding: 'annual',
    earlyRedemptionFee: 2.00,
    family: true,
  },
];

// ─── Defaults ────────────────────────────────────────────────────────────────

const DEFAULTS = {
  capital:   10000,
  inflation: 5.0,
  nbpRate:   5.75,
  belkaTax:  true,
};

// ─── Calculation engine ──────────────────────────────────────────────────────

/**
 * Calculate yearly breakdown for a bond.
 *
 * @param {Object} bond      - Bond definition from BOND_DEFS
 * @param {number} capital   - Invested capital in PLN
 * @param {number} inflation - Annual CPI in %
 * @param {number} nbpRate   - NBP reference rate in %
 * @param {number} firstRate - First period rate in %
 * @param {number} margin    - Inflation margin for indexed bonds in %
 * @returns {{ yearRows: Array<{period:string, rate:string, valueGross:number}>, grossTotal: number }}
 */
function calcBond(bond, capital, inflation, nbpRate, firstRate, margin) {
  const rows = [];
  let value = capital;

  switch (bond.type) {
    case 'fixed': {
      if (bond.compounding === 'none') {
        // OTS — simple interest, single period
        const interest = capital * (firstRate / 100) * (3 / 12);
        value = capital + interest;
        rows.push({ period: '3 miesiące', rate: firstRate.toFixed(2), valueGross: value });
      } else {
        // TOS — annual compounding
        const totalYears = bond.durationMonths / 12;
        for (let y = 1; y <= totalYears; y++) {
          value = value * (1 + firstRate / 100);
          rows.push({ period: `Rok ${y}`, rate: firstRate.toFixed(2), valueGross: value });
        }
      }
      break;
    }

    case 'variable': {
      // Monthly compounding: month 1 at firstRate, remaining at nbpRate
      const months = bond.durationMonths;
      const r1 = firstRate / 100 / 12;
      const rn = nbpRate / 100 / 12;
      const totalYears = months / 12;

      for (let y = 1; y <= totalYears; y++) {
        const startMonth = (y - 1) * 12 + 1;
        const endMonth   = y * 12;
        for (let m = startMonth; m <= endMonth; m++) {
          const r = (m === 1) ? r1 : rn;
          value = value * (1 + r);
        }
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
 * Apply Belka tax (19% on profit).
 *
 * @param {number}  grossTotal - Total gross value at maturity
 * @param {number}  capital    - Initial capital invested
 * @param {boolean} applyTax   - Whether to apply the tax
 * @returns {{ grossProfit: number, tax: number, netTotal: number, netProfit: number }}
 */
function applyBelka(grossTotal, capital, applyTax) {
  const grossProfit = grossTotal - capital;
  const tax         = applyTax ? grossProfit * 0.19 : 0;
  const netTotal    = capital + grossProfit - tax;
  const netProfit   = netTotal - capital;
  return { grossProfit, tax, netTotal, netProfit };
}

/**
 * Compound Annual Growth Rate.
 *
 * @param {number} netTotal - Net value at maturity
 * @param {number} capital  - Initial capital
 * @param {number} years    - Duration in years
 * @returns {number} CAGR in %
 */
function cagr(netTotal, capital, years) {
  if (years <= 0) return 0;
  return (Math.pow(netTotal / capital, 1 / years) - 1) * 100;
}

/**
 * Real return adjusted for cumulative inflation.
 *
 * @param {number} netTotal  - Net value at maturity
 * @param {number} capital   - Initial capital
 * @param {number} inflation - Annual inflation in %
 * @param {number} years     - Duration in years
 * @returns {number} Real profit in PLN
 */
function realReturn(netTotal, capital, inflation, years) {
  const inflationFactor = Math.pow(1 + inflation / 100, years);
  return (netTotal / inflationFactor) - capital;
}

/**
 * Calculate results for all bond types.
 *
 * @param {Object} params
 * @param {number}  params.capital   - Invested capital in PLN (multiple of 100)
 * @param {number}  params.inflation - Annual CPI in %
 * @param {number}  params.nbpRate   - NBP reference rate in %
 * @param {boolean} params.belkaTax  - Apply Belka tax
 * @param {Object}  [params.rateOverrides] - Map of bondId -> { firstRate, margin }
 * @returns {Array<Object>} Array of result objects, one per bond
 */
function calculateAll({ capital, inflation, nbpRate, belkaTax, rateOverrides = {} }) {
  const results = [];

  for (const bond of BOND_DEFS) {
    const override   = rateOverrides[bond.id] || {};
    const firstRate  = override.firstRate !== undefined ? override.firstRate : bond.defaultRate;
    const margin     = override.margin    !== undefined ? override.margin    : (bond.margin || 0);

    const { yearRows, grossTotal } = calcBond(bond, capital, inflation, nbpRate, firstRate, margin);
    const { grossProfit, tax, netTotal, netProfit } = applyBelka(grossTotal, capital, belkaTax);
    const years = bond.durationMonths / 12;
    const annualizedRate = cagr(netTotal, capital, years);
    const realProfit     = realReturn(netTotal, capital, inflation, years);

    results.push({
      bond,
      capital,
      grossTotal,
      grossProfit,
      tax,
      netTotal,
      netProfit,
      annualizedRate,
      realProfit,
      yearRows,
    });
  }

  return results;
}

/**
 * Calculate results for periodic (DCA) bond purchases.
 *
 * Models buying `installment` PLN worth of bonds every `intervalMonths` months
 * for one full bond-duration cycle. Each purchased tranche runs for the bond's
 * full term independently. Because all tranches use the same bond type and the
 * same rates, the aggregate result is simply the single-tranche result × number
 * of purchases.
 *
 * @param {Object}  params
 * @param {number}  params.installment     - Capital per purchase in PLN (multiple of 100)
 * @param {number}  params.intervalMonths  - Purchase interval: 1, 6, or 12 months
 * @param {number}  params.inflation       - Annual CPI in %
 * @param {number}  params.nbpRate         - NBP reference rate in %
 * @param {boolean} params.belkaTax        - Apply Belka tax
 * @param {Object}  [params.rateOverrides] - Map of bondId -> { firstRate, margin }
 * @returns {Array<Object>} Array of DCA result objects, one per bond
 */
function calculateDCA({ installment, intervalMonths, inflation, nbpRate, belkaTax, rateOverrides = {} }) {
  const results = [];

  for (const bond of BOND_DEFS) {
    const override  = rateOverrides[bond.id] || {};
    const firstRate = override.firstRate !== undefined ? override.firstRate : bond.defaultRate;
    const margin    = override.margin    !== undefined ? override.margin    : (bond.margin || 0);

    // How many complete purchases fit within one bond-duration cycle.
    // At minimum 1 (e.g. OTS 3m with interval 6m still gets one purchase).
    const numPurchases  = Math.max(1, Math.floor(bond.durationMonths / intervalMonths));
    const totalInvested = numPurchases * installment;

    // Single-tranche calculation (all tranches are identical)
    const { yearRows, grossTotal: singleGross } = calcBond(bond, installment, inflation, nbpRate, firstRate, margin);
    const {
      grossProfit: singleGrossProfit,
      tax: singleTax,
      netTotal: singleNet,
      netProfit: singleNetProfit,
    } = applyBelka(singleGross, installment, belkaTax);

    const years = bond.durationMonths / 12;
    const annualizedRate  = cagr(singleNet, installment, years);
    const singleRealProfit = realReturn(singleNet, installment, inflation, years);

    results.push({
      bond,
      installment,
      intervalMonths,
      numPurchases,
      totalInvested,
      totalGross:       singleGross       * numPurchases,
      totalGrossProfit: singleGrossProfit * numPurchases,
      totalTax:         singleTax         * numPurchases,
      totalNet:         singleNet         * numPurchases,
      totalNetProfit:   singleNetProfit   * numPurchases,
      annualizedRate,
      totalRealProfit:  singleRealProfit  * numPurchases,
      yearRows,  // single-tranche schedule, used by --bond detail
    });
  }

  return results;
}

module.exports = {
  BOND_DEFS,
  DEFAULTS,
  calcBond,
  applyBelka,
  cagr,
  realReturn,
  calculateAll,
  calculateDCA,
};
