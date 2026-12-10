export function directorySelectionSummary(selected: number, total: number) {
  return total > 0 && selected === total
    ? "Entire directory selected"
    : `${selected.toLocaleString()} of ${total.toLocaleString()} selected`;
}
