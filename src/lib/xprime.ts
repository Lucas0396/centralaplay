export const XPRIME_PROFIT_PER_SALE = 18;
export function xprimeProfit(sales: number): number {
  return sales * XPRIME_PROFIT_PER_SALE;
}
export function xprimeMonthlySales(rows: { sale_date: string; quantity: number }[], month: string): number {
  return rows.filter((row) => row.sale_date.startsWith(month)).reduce((sum, row) => sum + row.quantity, 0);
}
