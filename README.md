# kalkulator_obligacji

Kalkulator polskich obligacji skarbowych dostępnych w sprzedaży detalicznej.

## Obsługiwane typy obligacji

| Symbol | Czas trwania | Typ oprocentowania |
|--------|--------------|-------------------|
| OTS    | 3 miesiące   | Stałe             |
| ROR    | 1 rok        | Zmienne (NBP)     |
| DOR    | 2 lata       | Zmienne (NBP)     |
| TOS    | 3 lata       | Stałe             |
| COI    | 4 lata       | CPI + 1,50%       |
| EDO    | 10 lat       | CPI + 1,75%       |
| ROS    | 6 lat        | CPI + 1,50% (Rodzina 800+) |
| ROD    | 12 lat       | CPI + 1,75% (Rodzina 800+) |

## Uruchomienie

Wymagany Node.js 18 lub nowszy.

```bash
node cli.js [opcje]
```

### Opcje

| Opcja | Skrót | Opis | Domyślnie |
|-------|-------|------|-----------|
| `--capital <PLN>` | `-c` | Kapitał do zainwestowania (wielokrotność 100 PLN) | 10000 |
| `--inflation <procent>` | `-i` | Przewidywana roczna inflacja CPI (%) | 5.0 |
| `--nbp-rate <procent>` | `-n` | Stopa referencyjna NBP (%) | 5.75 |
| `--no-tax` | | Wyłącz podatek Belki (domyślnie: włączony, 19%) | |
| `--bond <id>` | `-b` | Pokaż harmonogram roczny dla wybranego typu obligacji | |
| `--help` | `-h` | Pokaż pomoc | |

### Przykłady

```bash
# Domyślne parametry (10 000 PLN, inflacja 5%, NBP 5,75%)
node cli.js

# Własne parametry
node cli.js -c 50000 -i 4.5 -n 5.25

# Bez podatku Belki
node cli.js --capital 20000 --inflation 3.0 --nbp-rate 6.0 --no-tax

# Tabela porównawcza + szczegółowy harmonogram EDO
node cli.js -c 10000 --bond EDO
```

## Struktura projektu

```
cli.js              # Punkt wejścia narzędzia wiersza poleceń
src/
  calculator.js     # Silnik obliczeń (czyste funkcje, bez I/O)
```

Moduł `src/calculator.js` eksportuje czyste funkcje obliczeniowe (`calculateAll`, `calcBond`,
`applyBelka`, `cagr`, `realReturn`) gotowe do ponownego użycia jako backend API w przyszłości.
