const { pagina, roda, fetchFalso, espera } = require("./ajuda");

async function abre(mapa) {
  pagina("campanhas.html", "/campanhas.html");
  fetchFalso(mapa);
  roda("campanhas.js");
  await espera();
}
const lista = () => document.getElementById("lista");
const CAMPANHAS = [
  { name: "Teste de 10 Reais", description: "Dez reais", type: "DISCOUNT", audience: "CLIENT", value_amount: 10, weekdays: "THURSDAY", code: "TESTE10", max_redemptions: 5, remaining_slots: 4, ends_at: "2026-10-29T02:59:59Z", new_clients_only: true },
  { name: "Só dono", type: "FEE_WAIVER", audience: "OWNER" },
  { name: "Indique", type: "REFERRAL_BONUS", audience: "PROFESSIONAL", value_percent: 5, remaining_slots: 3, weekdays: "MONDAY, XDAY" },
  { name: "Para todos", type: "OUTRO", value_amount: 1234.5 },
  { name: "Sem valor", type: "OUTRO", audience: "CLIENT", ends_at: "não é data" },
];

describe("cupons e promoções (site-novo-da-design)", () => {
  test("lê a rota pública e mostra os cartões do cliente", async () => {
    await abre({ "/campaigns/active": CAMPANHAS });
    expect(fetch).toHaveBeenCalledWith(expect.stringContaining("/campaigns/active"));
    const cards = lista().querySelectorAll("article.campanha");
    expect(cards).toHaveLength(3);
    const t = lista().textContent;
    expect(t).toContain("Desconto de R$ 10,00 no corte");
    expect(t).toContain("quinta");
    expect(t).toContain("4 de 5");
    expect(t).toContain("TESTE10");
    expect(t).toContain("Só para quem nunca cortou pelo app");
    expect(t).toContain("R$ 1.234,50");
    expect(document.querySelector('[data-perfil="cliente"]').getAttribute("aria-current")).toBe("page");
  });

  test("as pílulas trocam o perfil e marcam a escolhida", async () => {
    await abre({ "/campaigns/active": CAMPANHAS });
    document.querySelector('[data-perfil="dono"]').click();
    expect(lista().textContent).toContain("Sem a taxa do app");
    expect(document.querySelector('[data-perfil="dono"]').getAttribute("aria-current")).toBe("page");
    expect(document.querySelector('[data-perfil="cliente"]').hasAttribute("aria-current")).toBe(false);
    document.querySelector('[data-perfil="profissional"]').click();
    expect(lista().textContent).toContain("5% por cliente indicado");
    expect(lista().textContent).toContain("segunda, XDAY");
    expect(lista().textContent).toContain("Vagas restantes: 3");
  });

  test("sem campanha do perfil: o aviso da Design", async () => {
    await abre({ "/campaigns/active": [] });
    expect(lista().querySelector(".campanha-vazia b").textContent).toBe("Nenhuma campanha ativa para este perfil agora.");
    expect(document.getElementById("aviso").hidden).toBe(true);
  });

  test("resposta que não é lista vira vazio", async () => {
    await abre({ "/campaigns/active": { nada: 1 } });
    expect(lista().querySelector(".campanha-vazia")).not.toBeNull();
  });

  test("falha da rede mostra aviso em português", async () => {
    await abre({ "/campaigns/active": { status: 500 } });
    expect(document.getElementById("aviso").hidden).toBe(false);
    expect(document.getElementById("aviso").textContent).toContain("Não foi possível carregar");
  });

  const cartao = async (campanha) => {
    await abre({ "/campaigns/active": [{ name: "X", audience: "CLIENT", ...campanha }] });
    return lista().querySelector("article.campanha");
  };

  test.each([
    [{ type: "DISCOUNT", value_percent: 10 }, "Desconto de 10% no corte"],
    [{ type: "DISCOUNT", value_amount: "7.5" }, "Desconto de R$ 7,50 no corte"],
    [{ type: "REFERRAL_BONUS", value_amount: 3 }, "R$ 3,00 por cliente indicado"],
    [{ type: "FEE_WAIVER" }, "Sem a taxa do app"],
  ])("o ganho de %j", async (campanha, texto) => {
    expect((await cartao(campanha)).querySelector(".valor").textContent).toBe(texto);
  });

  test.each(["DISCOUNT", "REFERRAL_BONUS"])("%s sem valor: o cartão sai sem a linha do ganho", async (type) => {
    const c = await cartao({ type });
    expect(c.querySelector("h2").textContent).toBe("X");
    expect(c.querySelector(".valor")).toBeNull();
  });

  test("a validade é o dia no fuso de quem lê", async () => {
    const fim = "2026-10-29T02:59:59Z";
    const c = await cartao({ type: "FEE_WAIVER", ends_at: fim });
    expect(c.textContent).toContain("Válida até: " + new Date(fim).toLocaleDateString("pt-BR"));
  });

  test("sem vagas: mostra 0, não esconde a linha", async () => {
    const c = await cartao({ type: "FEE_WAIVER", remaining_slots: 0, max_redemptions: 5 });
    expect(c.textContent).toContain("Vagas restantes: 0 de 5");
  });

  test("enquanto a rota não responde: 'Carregando', mesmo trocando de perfil; depois vale o perfil escolhido", async () => {
    let responde;
    pagina("campanhas.html", "/campanhas.html");
    global.fetch = jest.fn(() => new Promise((r) => { responde = r; }));
    roda("campanhas.js");
    expect(lista().textContent).toBe("Carregando…");
    document.querySelector('[data-perfil="dono"]').click();
    expect(lista().textContent).toBe("Carregando…");
    responde({ ok: true, json: () => Promise.resolve(CAMPANHAS) });
    await espera();
    expect(document.querySelector('[data-perfil="dono"]').getAttribute("aria-current")).toBe("page");
    expect(lista().textContent).toContain("Só dono");
    expect(lista().textContent).not.toContain("Carregando");
  });

  test("falha da rede: só o aviso, sem 'Carregando' nem 'Nenhuma campanha', também ao trocar de perfil", async () => {
    await abre({});
    document.querySelector('[data-perfil="dono"]').click();
    expect(lista().textContent).toBe("");
    expect(document.getElementById("aviso").hidden).toBe(false);
  });

  test("desligada (ATIVO = false): só o aviso, sem chamar o servidor", () => {
    const fonte = require("fs").readFileSync(require("path").join(__dirname, "..", "campanhas.js"), "utf8");
    expect(fonte).toContain("var ATIVO = true;");
    pagina("campanhas.html", "/campanhas.html");
    fetchFalso({ "/campaigns/active": CAMPANHAS });
    new Function(fonte.replace("var ATIVO = true;", "var ATIVO = false;"))();
    expect(document.getElementById("aviso").textContent).toContain("ainda não estão disponíveis");
    expect(document.getElementById("aviso").hidden).toBe(false);
    expect(lista().querySelector("article.campanha")).toBeNull();
    expect(fetch).not.toHaveBeenCalled();
  });
});
