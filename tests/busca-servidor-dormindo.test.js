const { pagina, roda, indice, espera } = require("./ajuda");

// Defeito 21 da varredura de QA (DEC-488): a lista de recursos vem do Backend, que pode demorar ou falhar;
// os artigos do site não podem esperar por ela.
const CAMINHO = "recursos/profissional-paga-taxa";
const promessa = () => { let resolve; const p = new Promise((r) => { resolve = r; }); return { p, resolve }; };
const ok = (corpo) => ({ ok: true, status: 200, json: () => Promise.resolve(corpo) });

function abre(arquivo, url, { recursos, indices } = {}) {
  pagina(arquivo, url);
  global.fetch = jest.fn((u) => {
    if (u.includes("/features/articles")) return recursos;
    const r = ok(indice(u.split("/").pop()));
    return indices ? indices.then(() => r) : Promise.resolve(r);
  });
  roda("busca.js");
}
function digita(texto) {
  const c = document.getElementById("busca");
  c.value = texto;
  c.dispatchEvent(new Event("input"));
}
const conta = (sel) => document.querySelectorAll(sel).length;
const texto = (id) => document.getElementById(id).textContent;

describe("a lista de recursos demora", () => {
  test("a home mostra perfis e assuntos sem esperar, uma vez só", async () => {
    const lenta = promessa();
    abre("index.html", "/", { recursos: lenta.p });
    await espera();
    expect(conta("#perfis-lista a")).toBe(3);
    expect(conta("#frequentes-lista a")).toBe(6);
    lenta.resolve(ok([{ article_path: CAMINHO, release: "ALL" }]));
    await espera();
    expect(conta("#perfis-lista a")).toBe(3);
    expect(conta("#frequentes-lista a")).toBe(6);
  });

  test("a busca acha os artigos do site, e o recurso entra quando a lista chega", async () => {
    const lenta = promessa();
    abre("index.html", "/", { recursos: lenta.p });
    await espera();
    digita("multa");
    expect(conta("#resultados a")).toBeGreaterThan(0);
    digita("riscada");
    expect(texto("resultados")).not.toMatch(/Taxas do app/);
    lenta.resolve(ok([{ article_path: CAMINHO, release: "ALL" }]));
    await espera();
    expect(texto("resultados")).toMatch(/Taxas do app/);
  });

  test("a página de perfil lista os artigos, e o recurso entra depois, sem repetir", async () => {
    const lenta = promessa();
    abre("profissional/index.html", "/profissional/", { recursos: lenta.p });
    await espera();
    const antes = conta("#categorias a");
    expect(antes).toBeGreaterThan(0);
    lenta.resolve(ok([{ article_path: CAMINHO, release: "ALL" }]));
    await espera();
    expect(conta("#categorias a")).toBe(antes + 1);
  });
});

test("o que foi digitado antes dos índices é buscado quando eles chegam", async () => {
  const indices = promessa();
  abre("index.html", "/", { recursos: Promise.resolve(ok([])), indices: indices.p });
  digita("multa");
  expect(document.getElementById("resultados-bloco").hidden).toBe(true);
  indices.resolve();
  await espera();
  expect(document.getElementById("resultados-bloco").hidden).toBe(false);
  expect(conta("#resultados a")).toBeGreaterThan(0);
});

test("resposta que não é lista: o site segue, sem o recurso", async () => {
  abre("index.html", "/", { recursos: Promise.resolve(ok({ message: "erro" })) });
  await espera();
  expect(conta("#perfis-lista a")).toBe(3);
  digita("riscada");
  expect(texto("resultados")).not.toMatch(/Taxas do app/);
});
