import { describe, it, expect } from "vitest";
import {
  type Client,
  gerarMensagemCobrarRenovacao,
  gerarMensagemRecuperarCliente,
  buildCobrarRenovacaoUrl,
  buildRecuperarClienteUrl,
} from "@/types/client";

function makeClient(over: Partial<Client> = {}): Client {
  return {
    id: "1",
    name: "Maria Silva",
    phone: "(55) 11 99999-9999",
    email: "",
    plan: "Básico",
    devices: 1,
    username: "",
    startDate: "2026-01-01",
    dataRenovacao: "2026-01-01",
    expirationDate: "2026-01-31",
    notes: "",
    createdAt: "2026-01-01",
    painel: "UNITV",
    whatsapp: "5511999999999",
    duracaoPlano: "31 dias",
    duracaoDias: 31,
    linkPagamento: "",
    valorPlano: 35,
    dataPagamento: null,
    ...over,
  };
}

const LINK_UNITV = "https://planosunitv.lovable.app";

function decodedText(url: string): string {
  return decodeURIComponent(url.split("text=")[1]);
}

describe("mensagens dos clientes vencidos", () => {
  it("cobra renovação com nome, telefone e link do cliente", () => {
    const url = buildCobrarRenovacaoUrl(makeClient());
    expect(url).toContain("wa.me/5511999999999");
    const msg = decodedText(url);
    expect(msg).toContain("Olá, Maria Silva! Tudo bem?");
    expect(msg).toContain("LINK DE PAGAMENTO:");
    expect(msg).toContain(LINK_UNITV);
  });

  it("recupera cliente com nome, telefone e link do cliente", () => {
    const url = buildRecuperarClienteUrl(makeClient());
    expect(url).toContain("wa.me/5511999999999");
    const msg = decodedText(url);
    expect(msg).toContain("Olá, Maria Silva! Sentimos sua falta!");
    expect(msg).toContain(LINK_UNITV);
    expect(msg).toContain("Conte com a APLAY!");
  });

  it("usa o link de pagamento cadastrado do cliente quando existir", () => {
    const msg = gerarMensagemCobrarRenovacao(
      makeClient({ linkPagamento: "https://meu-link.com/pagar" }),
    );
    expect(msg).toContain("https://meu-link.com/pagar");
    expect(msg).not.toContain(LINK_UNITV);
  });

  it("usa o link do painel Live para clientes Live", () => {
    const msg = gerarMensagemRecuperarCliente(makeClient({ painel: "LIVE" }));
    expect(msg).toContain("https://planosaplay.lovable.app");
    expect(msg).not.toContain(LINK_UNITV);
  });

  it("personaliza cada cliente, sem nome fixo", () => {
    const a = gerarMensagemCobrarRenovacao(makeClient({ name: "Ana Souza", phone: "5521988887777" }));
    const b = gerarMensagemCobrarRenovacao(makeClient({ name: "Bruno Lima", phone: "5531977776666" }));
    expect(a).toContain("Ana Souza");
    expect(a).not.toContain("Bruno Lima");
    expect(b).toContain("Bruno Lima");
    expect(b).not.toContain("Ana Souza");
    expect(buildCobrarRenovacaoUrl(makeClient({ phone: "5521988887777" }))).toContain("wa.me/5521988887777");
    expect(buildRecuperarClienteUrl(makeClient({ phone: "5531977776666" }))).toContain("wa.me/5531977776666");
  });
});
