const { pagina, roda, indice, fetchFalso, espera } = require("./ajuda");

async function abre(arquivo, url) {
  pagina(arquivo, url || "/" + arquivo);
  fetchFalso({ "indice-cliente": indice("indice-cliente.json"), "indice-parceiro": indice("indice-parceiro.json"), "/vote": { status: 204 } });
  roda("artigo.js");
  await espera();
}
const ENTRAR = "artigos/cliente/entrar-na-fila.html";

beforeEach(() => { localStorage.clear(); });

describe("artigo (site-novo-da-design)", () => {
  test("monta assuntos, 'Nesta página', sumário do celular, cartões e rodapé", async () => {
    await abre(ENTRAR);
    expect(document.querySelectorAll("#assuntos details").length).toBeGreaterThan(1);
    expect(document.querySelector("#assuntos a.aqui").getAttribute("aria-current")).toBe("page");
    expect(document.querySelector("#assuntos a.aqui").closest("details").open).toBe(true);
    expect(document.querySelector("#nesta h2").textContent).toBe("Nesta página");
    expect(document.querySelector(".sumario-mobile summary").textContent).toBe("Nesta página");
    expect(document.querySelector(".cartoes .cartao")).not.toBeNull();
    expect(document.querySelector(".util")).not.toBeNull();
  });

  test("'Nesta página' só com os h2, com âncora em cada um", async () => {
    await abre(ENTRAR);
    const h2 = [...document.querySelectorAll("main.artigo h2")];
    const links = [...document.querySelectorAll("#nesta a")];
    expect(links.length).toBe(h2.length);
    links.forEach((a, i) => expect(a.getAttribute("href")).toBe("#" + h2[i].id));
  });

  test("anterior e próximo seguem a ordem do índice", async () => {
    await abre(ENTRAR);
    const ordem = indice("indice-cliente.json");
    const cats = [];
    ordem.forEach((x) => { if (!cats.includes(x.categoria)) cats.push(x.categoria); });
    const lista = cats.flatMap((c) => ordem.filter((x) => x.categoria === c));
    const pos = lista.findIndex((x) => x.arquivo === ENTRAR);
    expect(document.querySelector(".cartao.ant").getAttribute("href")).toBe("/" + lista[pos - 1].arquivo);
    expect(document.querySelector(".cartao.prox").getAttribute("href")).toBe("/" + lista[pos + 1].arquivo);
  });

  test("o primeiro artigo não tem 'Anterior'", async () => {
    const primeiro = indice("indice-cliente.json")[0].arquivo;
    await abre(primeiro);
    expect(document.querySelector(".cartao.ant")).toBeNull();
    expect(document.querySelector(".cartao.prox")).not.toBeNull();
  });

  test("artigo que depende de outro mostra 'Antes disso' com o título real", async () => {
    await abre(ENTRAR);
    const antes = document.querySelector(".antes");
    expect(antes.querySelectorAll("a").length).toBe(3);
    expect(antes.textContent).toMatch(/Criar a sua conta/);
    expect(antes.querySelector("a").getAttribute("href")).toBe("/artigos/cliente/criar-conta.html");
    expect(antes.nextElementSibling.classList.contains("sumario-mobile")).toBe(true);
  });

  test("artigo sem dependência não tem 'Antes disso'", async () => {
    await abre("artigos/cliente/criar-conta.html");
    expect(document.querySelector(".antes")).toBeNull();
  });

  test("Sim e Não enviam o voto ao Backend e guardam no aparelho", async () => {
    await abre(ENTRAR);
    const [sim] = document.querySelectorAll(".util .voto");
    sim.click();
    const [url, op] = fetch.mock.calls[fetch.mock.calls.length - 1];
    expect(url).toMatch(/\/support\/articles\/cliente-entrar-na-fila\/vote$/);
    expect(JSON.parse(op.body)).toEqual({ vote: "UP" });
    expect(localStorage.getItem("ajudou:cliente/entrar-na-fila")).toBe("sim");
    expect(document.querySelector(".util p").textContent).toBe("Obrigado pelo retorno.");
    expect(document.querySelector(".util .votos")).toBeNull();
  });

  test("Não manda DOWN", async () => {
    await abre(ENTRAR);
    document.querySelectorAll(".util .voto")[1].click();
    const [, op] = fetch.mock.calls[fetch.mock.calls.length - 1];
    expect(JSON.parse(op.body)).toEqual({ vote: "DOWN" });
    expect(localStorage.getItem("ajudou:cliente/entrar-na-fila")).toBe("nao");
  });

  test("quem já votou vê o agradecimento, sem botões", async () => {
    localStorage.setItem("ajudou:cliente/entrar-na-fila", "sim");
    await abre(ENTRAR);
    expect(document.querySelector(".util p").textContent).toBe("Obrigado pelo retorno.");
    expect(document.querySelector(".util .voto")).toBeNull();
  });

  test("falha de rede no voto não quebra", async () => {
    await abre(ENTRAR);
    global.fetch = jest.fn(() => Promise.reject(new Error("rede")));
    document.querySelector(".util .voto").click();
    await espera();
    expect(document.querySelector(".util p").textContent).toBe("Obrigado pelo retorno.");
  });

  test("fetch que estoura na hora não quebra o voto", async () => {
    await abre(ENTRAR);
    global.fetch = jest.fn(() => { throw new Error("sem fetch"); });
    document.querySelector(".util .voto").click();
    expect(document.querySelector(".util p").textContent).toBe("Obrigado pelo retorno.");
  });

  test("sem armazenamento no aparelho: o voto segue", async () => {
    const get = jest.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new Error("bloqueado"); });
    const set = jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("bloqueado"); });
    await abre(ENTRAR);
    document.querySelector(".util .voto").click();
    expect(document.querySelector(".util p").textContent).toBe("Obrigado pelo retorno.");
    get.mockRestore();
    set.mockRestore();
  });

  test("rodapé com 'Mande sua sugestão' e a data", async () => {
    await abre(ENTRAR);
    expect(document.querySelector('.util a[href="/contato.html"]').textContent).toBe("Mande sua sugestão");
    expect(document.querySelector(".util .data").textContent).toMatch(/^Atualizado em \d{2}\/\d{2}\/\d{4}$/);
  });

  test("o rodapé do artigo vem antes do 'Ainda precisa de ajuda?'", async () => {
    await abre(ENTRAR);
    expect(document.querySelector(".util").nextElementSibling.classList.contains("ajuda")).toBe(true);
  });

  test("artigo do Partner usa o índice do parceiro", async () => {
    await abre("artigos/parceiro/atrasos.html");
    expect(fetch.mock.calls.some(([u]) => String(u).includes("indice-parceiro"))).toBe(true);
    expect(document.querySelector("#assuntos a.aqui")).not.toBeNull();
    expect(document.querySelector(".antes a").getAttribute("href")).toBe("/artigos/parceiro/atender-a-fila.html");
  });

  test("índice fora do ar: o artigo fica sem laterais e sem quebrar", async () => {
    pagina(ENTRAR, "/" + ENTRAR);
    fetchFalso({});
    roda("artigo.js");
    await espera();
    expect(document.querySelector("#assuntos").children.length).toBe(0);
    expect(document.querySelector(".util")).not.toBeNull();
  });

  test("artigo fora do índice (recurso): sem Anterior/Próximo", async () => {
    await abre("artigos/recursos/profissional-paga-taxa.html");
    expect(document.querySelector(".cartoes")).toBeNull();
  });

  test("artigo sem .ajuda: o rodapé vai para o fim do main", async () => {
    pagina(ENTRAR, "/" + ENTRAR);
    document.querySelector("main.artigo .ajuda").remove();
    fetchFalso({ "indice-cliente": indice("indice-cliente.json") });
    roda("artigo.js");
    await espera();
    expect(document.querySelector("main.artigo").lastElementChild.classList.contains("cartoes") ||
      document.querySelector("main.artigo").lastElementChild.classList.contains("util")).toBe(true);
  });

  test("página sem main.artigo é ignorada", () => {
    pagina("index.html", "/");
    fetchFalso({});
    roda("artigo.js");
    expect(document.querySelector(".util")).toBeNull();
    expect(global.fetch).not.toHaveBeenCalled();
  });
});

describe("artigo: seção atual marcada pelo scroll", () => {
  test("o observador marca o item visível no 'Nesta página'", async () => {
    let cb;
    global.IntersectionObserver = jest.fn(function (f) { cb = f; this.observe = jest.fn(); });
    await abre(ENTRAR);
    const alvo = document.querySelector("main.artigo h2");
    cb([{ target: alvo, isIntersecting: true }]);
    expect(document.querySelectorAll("#nesta a.aqui").length).toBe(1);
    cb([{ target: alvo, isIntersecting: false }]);
    expect(document.querySelectorAll("#nesta a.aqui").length).toBe(1);
    delete global.IntersectionObserver;
  });
});
