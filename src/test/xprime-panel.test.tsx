import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UnitvRechargePanel } from "@/components/UnitvRechargePanel";
import type { Recharge } from "@/hooks/useRecharges";
vi.mock("@/components/AnimatedValue", () => ({ AnimatedValue: ({ value }: { value: number }) => <span>{value}</span> }));
vi.mock("@/components/ExplainableCard", () => ({ ExplainableCard: ({ children }: { children: React.ReactNode }) => <div>{children}</div> }));
afterEach(cleanup);
const cycle: Recharge = { id:"xprime-cycle", dataRecarga:"2026-12-10", quantidadeCreditos:10, mesReferencia:12, anoReferencia:2026, cicloFechado:false, vendasNoCiclo:3, dataFechamento:null, lucro:0, investimento:0, receita:0, diasParaFechar:null, createdAt:"2026-12-10T12:00:00Z" };
const base = { clients: [], onAddRecharge: vi.fn(), onCloseRecharge: vi.fn().mockResolvedValue(undefined), onUpdateProgress: vi.fn().mockResolvedValue(true) };
describe("Independent Xprime controls", () => {
  it("saves zero progress rather than substituting a default", async () => {
    const save = vi.fn().mockResolvedValue(true);
    render(<UnitvRechargePanel {...base} product="XPRIME" monthlySales={3} recharges={[cycle]} onUpdateProgress={save} />);
    fireEvent.click(screen.getByTitle("Editar progresso"));
    fireEvent.change(screen.getAllByRole("spinbutton")[0], { target: { value:"0" } });
    fireEvent.click(screen.getByTitle("Salvar"));
    await waitFor(() => expect(save).toHaveBeenCalledWith("xprime-cycle",0,10));
  });
  it("permits manual progress before the first recharge", async () => {
    const save = vi.fn().mockResolvedValue(true);
    render(<UnitvRechargePanel {...base} product="XPRIME" recharges={[]} onUpdateProgress={save} />);
    fireEvent.click(screen.getByTitle("Editar progresso"));
    fireEvent.change(screen.getAllByRole("spinbutton")[0], { target: { value:"2" } });
    fireEvent.click(screen.getByTitle("Salvar"));
    await waitFor(() => expect(save).toHaveBeenCalledWith("new",2,10));
  });
  it("closes incomplete Xprime cycles at R$18 per sale without calling UniTV", async () => {
    const closeXprime = vi.fn().mockResolvedValue(undefined);
    const closeUnitv = vi.fn();
    const { container } = render(<><UnitvRechargePanel {...base} recharges={[{...cycle,id:"unitv-cycle"}]} onCloseRecharge={closeUnitv} /><UnitvRechargePanel {...base} product="XPRIME" monthlySales={3} recharges={[cycle]} onCloseRecharge={closeXprime} /></>);
    fireEvent.click(screen.getAllByText("Fechar ciclo")[1]);
    fireEvent.click(screen.getByText("Confirmar fechamento"));
    await waitFor(() => expect(closeXprime).toHaveBeenCalledWith("xprime-cycle",3,expect.any(Number),0,0,54));
    expect(closeUnitv).not.toHaveBeenCalled();
  });
});
