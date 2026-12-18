/** A fixed footer is useful only if it leaves enough of the receipt visible
 * to start reading the score and earned rewards. Measurements are CSS px. */
export function needsSharedReceiptScroll(sheet: number, footer: number, receipt: number) {
  return Number.isFinite(sheet) && Number.isFinite(footer) && Number.isFinite(receipt) &&
    sheet > 0 && footer >= 0 && receipt > 0 && sheet - footer < Math.min(receipt, 220);
}
