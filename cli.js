#!/usr/bin/env node
'use strict';

/**
 * CLI entry point for the Polish Treasury Bond Calculator.
 *
 * Usage:
 *   node cli.js [options]
 *
 * Options:
 *   -c, --capital <PLN>        Capital to invest, multiple of 100 (default: 10000)
 *   -i, --inflation <percent>  Expected annual CPI inflation % (default: 5.0)
 *   -n, --nbp-rate <percent>   NBP reference rate % (default: 5.75)
 *       --no-tax               Disable Belka tax (19% capital gains)
 *   -b, --bond <id>            Show detailed year-by-year schedule for one bond
 *                              (OTS | ROR | DOR | TOS | COI | EDO | ROS | ROD)
 *       --dca <months>         Periodic-buying mode: interval between purchases
 *                              in months (1, 6, or 12). --capital becomes the
 *                              per-purchase installment amount.
 *   -h, --help                 Show this help message
 */

const { parseArgs } = require('node:util');
const { DEFAULTS, BOND_DEFS, calculateAll, calculateDCA } = require('./src/calculator.js');

// ─── Shared footnote strings ─────────────────────────────────────────────────

const FOOTNOTE_FAMILY = '  * = wyłącznie dla beneficjentów Rodzina 800+';
const FOOTNOTE_BELKA  = '  Podatek Belki pobierany jednorazowo przy wykupie (art. 30a ustawy o PIT).';
function FOOTNOTE_REAL(prefix = '') {
  return `  Zysk realny = ${prefix}zysk netto pomniejszony o utratę siły nabywczej pieniądza.`;
}

// ─── Argument parsing ────────────────────────────────────────────────────────

const { values } = parseArgs({
  args: process.argv.slice(2),
  options: {
    capital:   { type: 'string',  short: 'c', default: String(DEFAULTS.capital) },
    inflation: { type: 'string',  short: 'i', default: String(DEFAULTS.inflation) },
    'nbp-rate':{ type: 'string',  short: 'n', default: String(DEFAULTS.nbpRate) },
    'no-tax':  { type: 'boolean',             default: false },
    bond:      { type: 'string',  short: 'b', default: '' },
    dca:       { type: 'string',              default: '' },
    help:      { type: 'boolean', short: 'h', default: false },
  },
  allowPositionals: false,
});

if (values.help) {
  printHelp();
  process.exit(0);
}

// ─── Validate / parse inputs ─────────────────────────────────────────────────

const rawCapital = parseFloat(values.capital);
if (isNaN(rawCapital) || rawCapital < 100) {
  die('Błąd: kapitał musi być liczbą >= 100 PLN.');
}
const capital = Math.floor(rawCapital / 100) * 100;
if (capital !== rawCapital) {
  console.warn(`Uwaga: kapitał zaokrąglono do ${fmtPLN(capital)} (${Math.floor(rawCapital / 100)} obligacji × 100 PLN).\n`);
}

const inflation = parseFloat(values.inflation);
if (isNaN(inflation) || inflation < 0) {
  die('Błąd: inflacja musi być liczbą >= 0.');
}

const nbpRate = parseFloat(values['nbp-rate']);
if (isNaN(nbpRate) || nbpRate < 0) {
  die('Błąd: stopa NBP musi być liczbą >= 0.');
}

const belkaTax = !values['no-tax'];

const bondFilter = values.bond ? values.bond.toUpperCase() : '';
if (bondFilter && !BOND_DEFS.find(b => b.id === bondFilter)) {
  die(`Błąd: nieznany typ obligacji "${bondFilter}". Dostępne: ${BOND_DEFS.map(b => b.id).join(', ')}.`);
}

// DCA interval validation
const dcaMode = values.dca !== '';
let intervalMonths = 0;
if (dcaMode) {
  intervalMonths = parseInt(values.dca, 10);
  if (![1, 6, 12].includes(intervalMonths)) {
    die('Błąd: --dca musi wynosić 1, 6 lub 12 (miesięcy między zakupami).');
  }
}

// ─── Run calculations ─────────────────────────────────────────────────────────

printHeader({ capital, inflation, nbpRate, belkaTax, dcaMode, intervalMonths });

if (dcaMode) {
  const dcaResults = calculateDCA({ installment: capital, intervalMonths, inflation, nbpRate, belkaTax });

  if (bondFilter) {
    const r = dcaResults.find(r => r.bond.id === bondFilter);
    printDCATable(dcaResults, belkaTax);
    console.log('');
    printDCADetail(r, belkaTax);
  } else {
    printDCATable(dcaResults, belkaTax);
  }
} else {
  const results = calculateAll({ capital, inflation, nbpRate, belkaTax });

  if (bondFilter) {
    const r = results.find(r => r.bond.id === bondFilter);
    printSummaryTable(results, belkaTax);
    console.log('');
    printDetailSchedule(r, belkaTax);
  } else {
    printSummaryTable(results, belkaTax);
  }
}

// ─── Formatting helpers ───────────────────────────────────────────────────────

function fmtPLN(v) {
  return v.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' PLN';
}

function fmtPct(v) {
  return v.toFixed(2) + '%';
}

function fmtSign(v) {
  return (v >= 0 ? '+' : '') + fmtPLN(v);
}

// ─── Print helpers ────────────────────────────────────────────────────────────

function printHelp() {
  console.log(`
Kalkulator Obligacji Skarbowych — narzędzie wiersza poleceń

Użycie:
  node cli.js [opcje]

Opcje:
  -c, --capital <PLN>        Kapitał do zainwestowania (wielokrotność 100 PLN)
                             Domyślnie: ${DEFAULTS.capital}
                             W trybie --dca: kwota jednorazowego zakupu (rata)
  -i, --inflation <procent>  Przewidywana roczna inflacja CPI (%)
                             Domyślnie: ${DEFAULTS.inflation}
  -n, --nbp-rate <procent>   Stopa referencyjna NBP (%)
                             Domyślnie: ${DEFAULTS.nbpRate}
      --no-tax               Wyłącz podatek Belki (domyślnie: włączony, 19%)
  -b, --bond <id>            Pokaż harmonogram roczny dla wybranego typu obligacji
                             Dostępne: OTS, ROR, DOR, TOS, COI, EDO, ROS, ROD
      --dca <miesiące>       Tryb regularnych zakupów — co ile miesięcy kupować
                             obligacje (1, 6 lub 12). --capital staje się kwotą
                             jednej raty. Liczba transz = floor(czas_trwania / odstęp).
  -h, --help                 Pokaż tę pomoc

Przykłady:
  node cli.js
  node cli.js -c 50000 -i 4.5 -n 5.25
  node cli.js --capital 20000 --inflation 3.0 --nbp-rate 6.0 --no-tax
  node cli.js -c 10000 --bond EDO

  # Tryb DCA: 1 000 PLN co miesiąc
  node cli.js -c 1000 --dca 1
  # Tryb DCA: 6 000 PLN co 6 miesięcy, szczegóły TOS
  node cli.js -c 6000 --dca 6 --bond TOS
  # Tryb DCA: 12 000 PLN raz w roku, bez podatku
  node cli.js -c 12000 --dca 12 --no-tax
`);
}

function printHeader({ capital, inflation, nbpRate, belkaTax, dcaMode, intervalMonths }) {
  const line = '═'.repeat(72);
  console.log('');
  console.log(line);
  console.log('  Kalkulator Obligacji Skarbowych RP');
  console.log(line);
  if (dcaMode) {
    console.log(`  Rata (zakup co ${intervalMonths} mies.) : ${fmtPLN(capital)}`);
  } else {
    console.log(`  Kapitał         : ${fmtPLN(capital)}`);
  }
  console.log(`  Inflacja CPI    : ${fmtPct(inflation)}`);
  console.log(`  Stopa NBP       : ${fmtPct(nbpRate)}`);
  console.log(`  Podatek Belki   : ${belkaTax ? 'tak (19% od zysku)' : 'nie'}`);
  if (dcaMode) {
    console.log(`  Tryb            : regularne zakupy co ${intervalMonths} miesi${intervalMonths === 1 ? 'ąc' : 'ęcy'}`);
  }
  console.log(line);
  console.log('');
}

function printSummaryTable(results, belkaTax) {
  // Find best net return
  const bestNet = Math.max(...results.map(r => r.netTotal));

  // Column widths
  const cols = {
    bond:      10,
    duration:  12,
    gross:     16,
    grossProfit: 15,
    tax:       14,
    net:       16,
    netProfit: 15,
    cagr:      10,
    real:      15,
  };

  const sep = '+' + [
    '-'.repeat(cols.bond + 2),
    '-'.repeat(cols.duration + 2),
    '-'.repeat(cols.gross + 2),
    '-'.repeat(cols.grossProfit + 2),
    '-'.repeat(cols.tax + 2),
    '-'.repeat(cols.net + 2),
    '-'.repeat(cols.netProfit + 2),
    '-'.repeat(cols.cagr + 2),
    '-'.repeat(cols.real + 2),
  ].join('+') + '+';

  const header = '| ' + [
    pad('Obligacja',   cols.bond),
    pad('Czas',        cols.duration),
    pad('Brutto',      cols.gross),
    pad('Zysk brutto', cols.grossProfit),
    pad('Podatek',     cols.tax),
    pad('Netto',       cols.net),
    pad('Zysk netto',  cols.netProfit),
    pad('CAGR netto',  cols.cagr),
    pad('Zysk realny', cols.real),
  ].join(' | ') + ' |';

  console.log(sep);
  console.log(header);
  console.log(sep);

  for (const r of results) {
    const isBest = Math.abs(r.netTotal - bestNet) < 0.01;
    const marker = isBest ? '★' : ' ';
    const bondLabel = marker + r.bond.id + (r.bond.family ? '*' : '');

    const row = '| ' + [
      pad(bondLabel,             cols.bond),
      pad(r.bond.durationLabel,  cols.duration),
      rpad(fmtPLN(r.grossTotal), cols.gross),
      rpad(fmtSign(r.grossProfit), cols.grossProfit),
      rpad(belkaTax ? fmtPLN(r.tax) : '—', cols.tax),
      rpad(fmtPLN(r.netTotal),   cols.net),
      rpad(fmtSign(r.netProfit), cols.netProfit),
      rpad(fmtPct(r.annualizedRate), cols.cagr),
      rpad(fmtSign(r.realProfit), cols.real),
    ].join(' | ') + ' |';

    console.log(row);
  }

  console.log(sep);
  console.log('  ★ = najwyższy zysk netto   ' + FOOTNOTE_FAMILY.trim());
  if (belkaTax) {
    console.log(FOOTNOTE_BELKA);
  }
  console.log(FOOTNOTE_REAL());
}

function printDetailSchedule(r, belkaTax) {
  const { bond, capital, grossTotal, tax, netTotal, netProfit, annualizedRate, realProfit, yearRows } = r;
  const years = bond.durationMonths / 12;

  console.log(`Harmonogram roczny: ${bond.id} — ${bond.fullName}`);
  if (bond.family) {
    console.log('  ⚠  Dostępne wyłącznie dla beneficjentów programu Rodzina 800+.');
  }
  console.log(`  ${bond.description}`);
  console.log('');

  const cols = { period: 14, rate: 10, start: 18, interest: 16, end: 18 };
  const sep = '+' + [
    '-'.repeat(cols.period + 2),
    '-'.repeat(cols.rate + 2),
    '-'.repeat(cols.start + 2),
    '-'.repeat(cols.interest + 2),
    '-'.repeat(cols.end + 2),
  ].join('+') + '+';

  const header = '| ' + [
    pad('Okres',               cols.period),
    pad('Stopa (%)',           cols.rate),
    rpad('Wartość na początku', cols.start),
    rpad('Odsetki brutto',     cols.interest),
    rpad('Wartość na końcu',   cols.end),
  ].join(' | ') + ' |';

  console.log(sep);
  console.log(header);
  console.log(sep);

  let prev = capital;
  for (const row of yearRows) {
    const interest = row.valueGross - prev;
    const line = '| ' + [
      pad(row.period,            cols.period),
      rpad(row.rate + '%',       cols.rate),
      rpad(fmtPLN(prev),         cols.start),
      rpad(fmtSign(interest),    cols.interest),
      rpad(fmtPLN(row.valueGross), cols.end),
    ].join(' | ') + ' |';
    console.log(line);
    prev = row.valueGross;
  }

  if (belkaTax) {
    const taxLine = '| ' + [
      pad('Podatek Belki',    cols.period),
      rpad('19%',             cols.rate),
      rpad('',                cols.start),
      rpad('−' + fmtPLN(tax), cols.interest),
      rpad(fmtPLN(netTotal),  cols.end),
    ].join(' | ') + ' |';
    console.log(taxLine);
  }

  console.log(sep);
  console.log('');
  console.log(`  Podsumowanie:`);
  console.log(`    Kapitał           : ${fmtPLN(capital)}`);
  console.log(`    Wartość brutto    : ${fmtPLN(grossTotal)}`);
  if (belkaTax) {
    console.log(`    Podatek Belki     : ${fmtPLN(tax)}`);
  }
  console.log(`    Wartość netto     : ${fmtPLN(netTotal)}`);
  console.log(`    Zysk netto        : ${fmtSign(netProfit)}`);
  console.log(`    CAGR netto        : ${fmtPct(annualizedRate)}`);
  console.log(`    Zysk realny       : ${fmtSign(realProfit)}`);
  console.log('');
}

// ─── DCA output ───────────────────────────────────────────────────────────────

function printDCATable(dcaResults, belkaTax) {
  const bestNet = Math.max(...dcaResults.map(r => r.totalNet));

  const cols = {
    bond:      10,
    duration:  12,
    tranches:   9,
    invested:  18,
    gross:     18,
    tax:       14,
    net:       18,
    profit:    16,
    cagr:      10,
    real:      16,
  };

  const sep = '+' + [
    '-'.repeat(cols.bond + 2),
    '-'.repeat(cols.duration + 2),
    '-'.repeat(cols.tranches + 2),
    '-'.repeat(cols.invested + 2),
    '-'.repeat(cols.gross + 2),
    '-'.repeat(cols.tax + 2),
    '-'.repeat(cols.net + 2),
    '-'.repeat(cols.profit + 2),
    '-'.repeat(cols.cagr + 2),
    '-'.repeat(cols.real + 2),
  ].join('+') + '+';

  const header = '| ' + [
    pad('Obligacja',    cols.bond),
    pad('Czas',         cols.duration),
    pad('Transz',       cols.tranches),
    rpad('Zainwestowano', cols.invested),
    rpad('Brutto łącznie', cols.gross),
    rpad('Podatek',      cols.tax),
    rpad('Netto łącznie', cols.net),
    rpad('Zysk łączny',   cols.profit),
    rpad('CAGR/transzę',  cols.cagr),
    rpad('Zysk realny',   cols.real),
  ].join(' | ') + ' |';

  console.log(sep);
  console.log(header);
  console.log(sep);

  for (const r of dcaResults) {
    const isBest   = Math.abs(r.totalNet - bestNet) < 0.01;
    const marker   = isBest ? '★' : ' ';
    const bondLabel = marker + r.bond.id + (r.bond.family ? '*' : '');

    const row = '| ' + [
      pad(bondLabel,               cols.bond),
      pad(r.bond.durationLabel,    cols.duration),
      rpad(String(r.numPurchases), cols.tranches),
      rpad(fmtPLN(r.totalInvested),  cols.invested),
      rpad(fmtPLN(r.totalGross),     cols.gross),
      rpad(belkaTax ? fmtPLN(r.totalTax) : '—', cols.tax),
      rpad(fmtPLN(r.totalNet),       cols.net),
      rpad(fmtSign(r.totalNetProfit), cols.profit),
      rpad(fmtPct(r.annualizedRate),  cols.cagr),
      rpad(fmtSign(r.totalRealProfit), cols.real),
    ].join(' | ') + ' |';

    console.log(row);
  }

  console.log(sep);
  console.log('  ★ = najwyższy zysk netto łączny   ' + FOOTNOTE_FAMILY.trim());
  console.log('  Liczba transz = floor(czas_trwania / odstęp), min. 1.');
  console.log('  CAGR/transzę = roczna stopa zwrotu jednej transzy (identyczna dla każdej).');
  if (belkaTax) {
    console.log(FOOTNOTE_BELKA);
  }
  console.log(FOOTNOTE_REAL('łączny '));
}

function printDCADetail(r, belkaTax) {
  const { bond, installment, intervalMonths, numPurchases, totalInvested,
    totalGross, totalTax, totalNet, totalNetProfit, annualizedRate,
    totalRealProfit, yearRows } = r;
  const years = bond.durationMonths / 12;

  console.log(`Harmonogram jednej transzy (${fmtPLN(installment)} co ${intervalMonths} mies.): ${bond.id} — ${bond.fullName}`);
  if (bond.family) {
    console.log('  ⚠  Dostępne wyłącznie dla beneficjentów programu Rodzina 800+.');
  }
  console.log(`  ${bond.description}`);
  console.log(`  Liczba zakupów (transz): ${numPurchases}  |  Łączny kapitał: ${fmtPLN(totalInvested)}`);
  console.log('');

  // Single-tranche schedule (all tranches are identical)
  const cols = { period: 14, rate: 10, start: 18, interest: 16, end: 18 };
  const sep = '+' + [
    '-'.repeat(cols.period + 2),
    '-'.repeat(cols.rate + 2),
    '-'.repeat(cols.start + 2),
    '-'.repeat(cols.interest + 2),
    '-'.repeat(cols.end + 2),
  ].join('+') + '+';

  const header = '| ' + [
    pad('Okres',                cols.period),
    pad('Stopa (%)',            cols.rate),
    rpad('Wartość na początku',  cols.start),
    rpad('Odsetki brutto',      cols.interest),
    rpad('Wartość na końcu',    cols.end),
  ].join(' | ') + ' |';

  console.log(`  Jedna transza (${fmtPLN(installment)}):`);
  console.log(sep);
  console.log(header);
  console.log(sep);

  let prev = installment;
  for (const row of yearRows) {
    const interest = row.valueGross - prev;
    const line = '| ' + [
      pad(row.period,              cols.period),
      rpad(row.rate + '%',         cols.rate),
      rpad(fmtPLN(prev),           cols.start),
      rpad(fmtSign(interest),      cols.interest),
      rpad(fmtPLN(row.valueGross), cols.end),
    ].join(' | ') + ' |';
    console.log(line);
    prev = row.valueGross;
  }

  const singleGross   = yearRows[yearRows.length - 1].valueGross;
  const singleNetProfit = totalNetProfit / numPurchases;
  const singleNet     = installment + singleNetProfit;

  if (belkaTax) {
    const singleTax = totalTax / numPurchases;
    const taxLine = '| ' + [
      pad('Podatek Belki',     cols.period),
      rpad('19%',              cols.rate),
      rpad('',                 cols.start),
      rpad('−' + fmtPLN(singleTax), cols.interest),
      rpad(fmtPLN(singleNet),  cols.end),
    ].join(' | ') + ' |';
    console.log(taxLine);
  }

  console.log(sep);
  console.log('');
  console.log(`  Podsumowanie łączne (${numPurchases} × ${fmtPLN(installment)}):`);
  console.log(`    Łączny kapitał       : ${fmtPLN(totalInvested)}`);
  console.log(`    Łączna wartość brutto: ${fmtPLN(totalGross)}`);
  if (belkaTax) {
    console.log(`    Łączny podatek Belki : ${fmtPLN(totalTax)}`);
  }
  console.log(`    Łączna wartość netto : ${fmtPLN(totalNet)}`);
  console.log(`    Łączny zysk netto    : ${fmtSign(totalNetProfit)}`);
  console.log(`    CAGR (na transzę)    : ${fmtPct(annualizedRate)}`);
  console.log(`    Łączny zysk realny   : ${fmtSign(totalRealProfit)}`);
  console.log('');
}

// ─── String padding utilities ─────────────────────────────────────────────────

function pad(str, width) {
  str = String(str);
  return str.length >= width ? str.slice(0, width) : str + ' '.repeat(width - str.length);
}

function rpad(str, width) {
  str = String(str);
  return str.length >= width ? str.slice(0, width) : ' '.repeat(width - str.length) + str;
}

// ─── Error helper ─────────────────────────────────────────────────────────────

function die(msg) {
  console.error(msg);
  console.error('Uruchom z opcją --help, aby zobaczyć dostępne opcje.');
  process.exit(1);
}
