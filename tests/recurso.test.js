const { pagina, roda, indice, fetchFalso, espera } = require("./ajuda");

const ARQ = "artigos/recursos/profissional-paga-taxa.html";
const CAMINHO = "recursos/profissional-paga-taxa";

async function abreArtigo(mapa) {
  pagina(ARQ, "/" + ARQ);
  fetchFalso(mapa);
  roda("recurso.js");
  await espera();
  await espera();
}
const principal = () => document.querySelector("main.artigo");

describe("artigo de recurso (a chave só exibe ou oculta)", () => {
  test("chave ligada para todos: artigo visível, sem faixa", async () => {
    await abreArtigo({ "/features/articles": [{ key: "profissional_paga_taxa", article_path: CAMINHO, profiles: [], release: "ALL" }] });
    expect(principal().hidden).toBe(false);
    expect(principal().querySelector(".faixa-parcial")).toBeNull();
    expect(principal().querySelector("h1").textContent).toMatch(/Taxas do app/);
  });

  test("chave ligada para alguém: faixa 'ainda não foi disponibilizado para todos'", async () => {
    await abreArtigo({ "/features/articles": [{ key: "profissional_paga_taxa", article_path: CAMINHO, profiles: [], release: "PARTIAL" }] });
    expect(principal().hidden).toBe(false);
    expect(principal().querySelector(".faixa-parcial").textContent).toMatch(/ainda não foi disponibilizado para todos/);
  });

  test("chave desligada (fora da lista): link direto mostra 'ainda não está disponível'", async () => {
    await abreArtigo({ "/features/articles": [] });
    expect(principal().hidden).toBe(false);
    expect(principal().textContent).toMatch(/Este assunto ainda não está disponível/);
    expect(principal().textContent).not.toMatch(/O que são as taxas/);
  });

  test("sem resposta do Backend: artigo oculto", async () => {
    await abreArtigo({ "/features/articles": { status: 503 } });
    expect(principal().textContent).toMatch(/ainda não está disponível/);
  });

  test("rede fora: artigo oculto", async () => {
    await abreArtigo({});
    expect(principal().textContent).toMatch(/ainda não está disponível/);
  });

  test("'Nesta página' não mostra os títulos enquanto espera nem com a chave desligada", async () => {
    let responde;
    const abre = () => {
      pagina(ARQ, "/" + ARQ);
      global.fetch = jest.fn((u) => (u.includes("/features/") ? new Promise((r) => { responde = r; }) : Promise.resolve({ ok: true, json: () => Promise.resolve([]) })));
      roda("artigo.js");
      roda("recurso.js");
    };
    const nesta = () => document.getElementById("nesta");
    abre();
    expect(nesta().textContent).toMatch(/O que são as taxas/);
    expect(nesta().hidden).toBe(true);
    responde({ ok: true, json: () => Promise.resolve([]) });
    await espera();
    expect(nesta().hidden).toBe(true);
    abre();
    responde({ ok: true, json: () => Promise.resolve([{ article_path: CAMINHO, release: "ALL" }]) });
    await espera();
    expect(nesta().hidden).toBe(false);
  });

  test("resposta que não é lista: artigo oculto, com o aviso", async () => {
    await abreArtigo({ "/features/articles": { message: "erro" } });
    expect(principal().hidden).toBe(false);
    expect(principal().textContent).toMatch(/ainda não está disponível/);
  });

  test("enquanto o Backend não responde: 'Carregando', sem mostrar o artigo; depois ele aparece", async () => {
    let responde;
    pagina(ARQ, "/" + ARQ);
    global.fetch = jest.fn(() => new Promise((r) => { responde = r; }));
    roda("recurso.js");
    await espera();
    const aviso = document.querySelector("[role='status']");
    expect(aviso.textContent).toBe("Carregando o artigo…");
    expect(aviso.closest("[hidden]")).toBeNull();
    expect(principal().hidden).toBe(true);
    responde({ ok: true, json: () => Promise.resolve([{ article_path: CAMINHO, release: "ALL" }]) });
    await espera();
    expect(document.querySelector("[role='status']")).toBeNull();
    expect(principal().hidden).toBe(false);
    expect(principal().querySelector("h1").textContent).toMatch(/Taxas do app/);
  });

  test("sem resposta em 90 segundos: desiste e mostra o aviso", async () => {
    jest.useFakeTimers();
    try {
      pagina(ARQ, "/" + ARQ);
      global.fetch = jest.fn(() => new Promise(() => {}));
      roda("recurso.js");
      await jest.advanceTimersByTimeAsync(89000);
      expect(principal().hidden).toBe(true);
      await jest.advanceTimersByTimeAsync(1000);
      expect(principal().hidden).toBe(false);
      expect(principal().textContent).toMatch(/ainda não está disponível/);
    } finally {
      jest.useRealTimers();
    }
  });

  test("página sem data-recurso não é tocada", () => {
    pagina("artigos/cliente/entrar-na-fila.html", "/artigos/cliente/entrar-na-fila.html");
    fetchFalso({});
    roda("recurso.js");
    expect(global.fetch).not.toHaveBeenCalled();
  });
});

describe("busca e índice com recursos", () => {
  async function abre(visiveis) {
    pagina("index.html", "/");
    fetchFalso({
      "indice-cliente": indice("indice-cliente.json"),
      "indice-parceiro": indice("indice-parceiro.json"),
      "indice-recursos": indice("indice-recursos.json"),
      "/features/articles": visiveis,
    });
    roda("busca.js");
    document.dispatchEvent(new Event("DOMContentLoaded"));
    await espera();
    await espera();
  }
  function digita(t) {
    const c = document.getElementById("busca");
    c.value = t;
    c.dispatchEvent(new Event("input"));
  }
  const achados = () => Array.from(document.querySelectorAll("#resultados a")).map((a) => a.textContent).join(" ");

  test("chave desligada: o artigo não aparece na busca", async () => {
    await abre([]);
    digita("riscada");
    expect(achados()).not.toMatch(/Taxas do app/);
  });

  test("chave ligada para todos: aparece, sem 'Em liberação'", async () => {
    await abre([{ article_path: CAMINHO, release: "ALL" }]);
    digita("riscada");
    expect(achados()).toMatch(/Taxas do app/);
    expect(document.getElementById("resultados").textContent).not.toMatch(/Em liberação/);
  });

  test("chave parcial: aparece com 'Em liberação'", async () => {
    await abre([{ article_path: CAMINHO, release: "PARTIAL" }]);
    digita("riscada");
    expect(document.getElementById("resultados").textContent).toMatch(/Em liberação/);
  });

  test("chave desligada: fora da lista do perfil", async () => {
    pagina("profissional/index.html", "/profissional/passo-a-passo");
    fetchFalso({ "indice-cliente": [], "indice-parceiro": indice("indice-parceiro.json"), "indice-recursos": indice("indice-recursos.json"), "/features/articles": [] });
    roda("busca.js");
    document.dispatchEvent(new Event("DOMContentLoaded"));
    await espera();
    await espera();
    expect(document.getElementById("categorias").textContent).not.toMatch(/Taxas do app/);
  });
});
