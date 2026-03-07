# Kalkulator Obligacji Skarbowych

Aplikacja webowa do obliczania i porównywania zwrotu z polskich detalicznych obligacji skarbowych.

## Funkcje

- **8 typów obligacji**: OTS, ROR, DOR, TOS, COI, EDO, ROS, ROD
- Uwzględnienie **podatku Belki** (19% od zysku) – opcjonalne
- Obliczenia z uwzględnieniem **inflacji CPI** i **stopy referencyjnej NBP**
- Porównanie zysku brutto, netto i **realnego** (po inflacji)
- Obliczenie **CAGR** (skumulowanej rocznej stopy wzrostu) dla każdego instrumentu
- Interaktywny **wykres porównawczy** (Chart.js)
- Szczegółowy **harmonogram roczny** dla każdej obligacji
- W pełni **konfigurowalne stawki** oprocentowania

## Obsługiwane typy obligacji

| Symbol | Nazwa | Czas | Typ oprocentowania |
|--------|-------|------|--------------------|
| OTS | Trzymiesięczne Oszczędnościowe | 3 miesiące | Stałe |
| ROR | Roczne Oszczędnościowe Zmiennoprocentowe | 1 rok | Zmienne (NBP) |
| DOR | Dwuletnie Oszczędnościowe Zmiennoprocentowe | 2 lata | Zmienne (NBP) |
| TOS | Trzyletnie Oszczędnościowe Stałoprocentowe | 3 lata | Stałe |
| COI | Czteroletnie Oszczędnościowe Indeksowane | 4 lata | Inflacja + marża |
| EDO | Dziesięcioletnie Emerytalne Oszczędnościowe | 10 lat | Inflacja + marża |
| ROS | Sześcioletnie Rodzinne (Rodzina 800+) | 6 lat | Inflacja + marża |
| ROD | Dwunastoletnie Rodzinne (Rodzina 800+) | 12 lat | Inflacja + marża |

## Jak używać

1. Otwórz plik `index.html` w przeglądarce
2. Wpisz kwotę inwestycji (wielokrotność 100 PLN)
3. Podaj przewidywaną inflację CPI
4. Ustaw stopę referencyjną NBP
5. Opcjonalnie rozwiń sekcję stawek, aby dostosować oprocentowanie poszczególnych obligacji
6. Kliknij **„Oblicz zwrot"**
7. Kliknij dowolny wiersz w tabeli, aby zobaczyć szczegółowy harmonogram roczny

## Technologie

- HTML5, CSS3, Vanilla JavaScript (bez zewnętrznych zależności oprócz Chart.js)
- [Chart.js 4.4.4](https://www.chartjs.org/) (ładowany z CDN)

## Uwagi

> Kalkulator ma charakter **informacyjny** i nie stanowi porady inwestycyjnej.
> Aktualne stawki oprocentowania znajdziesz na [obligacjeskarbowe.pl](https://www.obligacjeskarbowe.pl).
> Oprocentowanie obligacji zmienno- i indeksowanych do inflacji może różnić się od podanych wartości domyślnych.
