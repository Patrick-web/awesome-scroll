export type ChipGridOptions = {
  /** Rows of cards per page. */
  rows: number;
  /** Cards per row; they share the page width equally. */
  cols: number;
  /** Space between chips and cards, both ways. */
  gap: number;
  cardHeight: number;
  /** Side margin inside each page (and before the first chip in the row). */
  inset: number;
};

export type ChipGrid = {
  /** Where each chip sits in the single row (x only), in content coordinates. */
  rowX: number[];
  /** Total width of the single row's content. */
  rowWidth: number;
  /** Where each card sits in the paged grid, in content coordinates. */
  grid: { x: number; y: number }[];
  /** Every card's width (they're all the same size). */
  cardWidth: number;
  pages: number;
  /** Height of one page of cards (without outer padding). */
  gridHeight: number;
};

/**
 * Lay chips out two ways: as one row of pills (`widths` are their natural widths), and as pages of
 * equal cards, `cols` × `rows` per page, filling the page width. Order is kept in both.
 */
export function packChipGrid(widths: readonly number[], pageWidth: number, o: ChipGridOptions): ChipGrid {
  const rowX: number[] = [];
  let x = o.inset;
  for (const w of widths) {
    rowX.push(x);
    x += w + o.gap;
  }
  const rowWidth = widths.length ? x - o.gap + o.inset : 0;

  const cardWidth = (pageWidth - 2 * o.inset - (o.cols - 1) * o.gap) / o.cols;
  const perPage = o.rows * o.cols;
  const grid = widths.map((_, i) => {
    const page = Math.floor(i / perPage);
    const slot = i % perPage;
    const row = Math.floor(slot / o.cols);
    const col = slot % o.cols;
    return { x: page * pageWidth + o.inset + col * (cardWidth + o.gap), y: row * (o.cardHeight + o.gap) };
  });
  return {
    rowX,
    rowWidth,
    grid,
    cardWidth,
    pages: Math.ceil(widths.length / perPage),
    gridHeight: o.rows * o.cardHeight + (o.rows - 1) * o.gap,
  };
}
