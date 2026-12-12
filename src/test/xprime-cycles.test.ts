import { describe, expect, it } from "vitest";
import { XPRIME_PROFIT_PER_SALE, xprimeProfit, xprimeMonthlySales } from "@/lib/xprime";
import { CUSTO_MENSAL_PAINEL, PLAN_CONFIGS, PAYMENT_LINKS } from "@/types/client";
describe("Xprime cycle rules", () => {
  it("charges R$30 and does not borrow another product payment link", () => { expect(PLAN_CONFIGS.XPRIME[0].valor).toBe(30); expect(PAYMENT_LINKS.XPRIME).toBe(""); });
  it.each([[0,0],[1,18],[2,36],[5,90],[10,180],[20,360],[30,540]])("%i sales have profit %i", (sales, profit) => expect(xprimeProfit(sales)).toBe(profit));
  it("counts only the current month's Xprime ledger including manual adjustments", () => {
    expect(xprimeMonthlySales([{sale_date:"2026-12-01",quantity:2},{sale_date:"2026-12-10",quantity:3},{sale_date:"2026-11-30",quantity:10},{sale_date:"2026-12-10",quantity:-1}], "2026-12")).toBe(4);
  });
  it("projects only Xprime profit annually", () => expect(xprimeProfit(5) * 12).toBe(1080));
  it("keeps Live and UniTV existing costs", () => { expect(CUSTO_MENSAL_PAINEL.LIVE).toBe(7); expect(CUSTO_MENSAL_PAINEL.UNITV).toBe(12); expect(XPRIME_PROFIT_PER_SALE).toBe(18); });
});
