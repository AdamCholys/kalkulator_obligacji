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
| `--capital <PLN>` | `-c` | Kapitał do zainwestowania (wielokrotność 100 PLN). W trybie `--dca`: kwota jednorazowego zakupu (rata). | 10000 |
| `--inflation <procent>` | `-i` | Przewidywana roczna inflacja CPI (%) | 5.0 |
| `--nbp-rate <procent>` | `-n` | Stopa referencyjna NBP (%) | 5.75 |
| `--no-tax` | | Wyłącz podatek Belki (domyślnie: włączony, 19%) | |
| `--bond <id>` | `-b` | Pokaż harmonogram roczny dla wybranego typu obligacji | |
| `--dca <miesiące>` | | Tryb regularnych zakupów — co ile miesięcy kupować (1, 6 lub 12) | |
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

# Tryb DCA: 1 000 PLN co miesiąc
node cli.js -c 1000 --dca 1

# Tryb DCA: 6 000 PLN co 6 miesięcy, szczegóły TOS
node cli.js -c 6000 --dca 6 --bond TOS

# Tryb DCA: 12 000 PLN raz w roku, bez podatku
node cli.js -c 12000 --dca 12 --no-tax
```

## Tryb regularnych zakupów (DCA)

Opcja `--dca` włącza symulację regularnego nabywania obligacji. Zamiast jednorazowej inwestycji,
co `N` miesięcy kupujesz obligacje za kwotę podaną przez `--capital`.

- Liczba transz = `floor(czas_trwania_obligacji / odstęp)`, minimum 1.
- Każda transza to niezależna obligacja biegnąca przez pełny czas trwania od daty zakupu.
- Wszystkie transze zarabiają identyczną stopę zwrotu (te same parametry), więc wynik łączny = wynik jednej transzy × liczba transz.
- Kolumna „CAGR/transzę" to roczna stopa zwrotu jednej transzy.
- Opcja `--bond` w trybie DCA wyświetla dodatkowo harmonogram jednej transzy.

## Struktura projektu

```
cli.js              # Punkt wejścia narzędzia wiersza poleceń
src/
  calculator.js     # Silnik obliczeń (czyste funkcje, bez I/O)
```

Moduł `src/calculator.js` eksportuje czyste funkcje obliczeniowe (`calculateAll`, `calculateDCA`,
`calcBond`, `applyBelka`, `cagr`, `realReturn`) gotowe do ponownego użycia jako backend API w przyszłości.
