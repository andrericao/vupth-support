const { pagina, roda, indice, fetchFalso, espera } = require("./ajuda");

const INDICES = { "indice-cliente": indice("indice-cliente.json"), "indice-parceiro": indice("indice-parceiro.json") };
async function abre(url, arquivo) {
  pagina(arquivo || "index.html", url);
  fetchFalso(INDICES);
  roda("busca.js");
  await espera();
}
function digita(texto) {
  const c = document.getElementById("busca");
  c.value = texto;
  c.dispatchEvent(new Event("input"));
}
const textos = (sel) => Array.from(document.querySelectorAll(sel)).map((e) => e.textContent);

describe("início (site-novo-da-design)", () => {
  test("mostra os três perfis, com link para a página de cada um", async () => {
    await abre("/");
    expect(textos("#perfis-lista h3")).toEqual(["Cliente", "Profissional", "Dono"]);
    expect(Array.from(document.querySelectorAll("#perfis-lista a")).map((a) => a.getAttribute("href"))).toEqual(["/cliente/", "/profissional/", "/dono/"]);
  });

  test("assuntos frequentes vêm dos índices", async () => {
    await abre("/");
    const cards = document.querySelectorAll("#frequentes-lista .artigo-card");
    expect(cards.length).toBe(6);
    expect(cards[0].getAttribute("href")).toBe("/artigos/cliente/entrar-na-fila.html");
  });

  test("frequente que sumiu do índice não aparece", async () => {
    pagina("index.html", "/");
    fetchFalso({ "indice-cliente": indice("indice-cliente.json").filter((x) => !/multas/.test(x.arquivo)), "indice-parceiro": [] });
    roda("busca.js");
    await espera();
    expect(document.querySelectorAll("#frequentes-lista .artigo-card").length).toBe(3);
  });

  test("achar sem acento nem maiúscula, agrupado por público", async () => {
    await abre("/");
    digita("MULTA");
    expect(document.getElementById("resultados-bloco").hidden).toBe(false);
    expect(document.getElementById("home-conteudo").hidden).toBe(true);
    expect(textos("#resultados a").join(" ")).toMatch(/[Mm]ulta/);
    expect(textos("#resultados .grupo")).toContain("Cliente");
    expect(document.getElementById("resultados-titulo").textContent).toMatch(/^\d+ resultados? para “MULTA”$/);
  });

  test("resultado traz o público e o resumo", async () => {
    await abre("/");
    digita("pix");
    const li = document.querySelector("#resultados li:not(.grupo)");
    expect(li.querySelector(".selo").textContent).toMatch(/Profissional|Dono|Cliente/);
    expect(li.querySelector("p").textContent.length).toBeGreaterThan(0);
  });

  test("um resultado só diz 'resultado' no singular", async () => {
    pagina("index.html", "/");
    fetchFalso({ "indice-cliente": indice("indice-cliente.json").filter((x) => /multas/.test(x.arquivo)), "indice-parceiro": [] });
    roda("busca.js");
    await espera();
    digita("multas");
    expect(document.getElementById("resultados-titulo").textContent).toBe("1 resultado para “multas”");
  });

  test("termo vazio volta ao início", async () => {
    await abre("/");
    digita("multa");
    digita("");
    expect(document.getElementById("resultados-bloco").hidden).toBe(true);
    expect(document.getElementById("home-conteudo").hidden).toBe(false);
  });

  test("erro de digitação sugere um termo parecido e o botão busca", async () => {
    await abre("/");
    digita("multaa");
    const b = document.querySelector("#resultados .sugestao button");
    expect(b).not.toBeNull();
    b.click();
    expect(document.getElementById("busca").value).toBe("multa");
    expect(textos("#resultados a").length).toBeGreaterThan(0);
  });

  test("sem resultado nem sugestão: oferece o Fale com a gente", async () => {
    await abre("/");
    digita("zzzzzzzzzz");
    expect(document.getElementById("resultados-titulo").textContent).toBe("Nada encontrado para “zzzzzzzzzz”");
    expect(textos("#resultados .sugestao").join(" ")).toMatch(/Tente outras palavras/);
    expect(document.querySelector('#resultados .sugestao a[href="/contato.html"]')).not.toBeNull();
  });

  test("?q= já busca ao abrir", async () => {
    await abre("/?q=fila");
    expect(document.getElementById("busca").value).toBe("fila");
    expect(document.getElementById("resultados-bloco").hidden).toBe(false);
  });

  test("índice indisponível não quebra a página", async () => {
    pagina("index.html", "/");
    fetchFalso({ "indice-cliente": { status: 500 } });
    roda("busca.js");
    await espera();
    expect(document.querySelectorAll("#perfis-lista a").length).toBe(3);
    expect(document.querySelectorAll("#frequentes-lista a").length).toBe(0);
  });

  test("roda depois do DOMContentLoaded quando a página ainda carrega", async () => {
    pagina("index.html", "/");
    fetchFalso(INDICES);
    const estado = Object.getOwnPropertyDescriptor(Document.prototype, "readyState");
    Object.defineProperty(document, "readyState", { configurable: true, get: () => "loading" });
    roda("busca.js");
    expect(document.querySelectorAll("#perfis-lista a").length).toBe(0);
    delete document.readyState;
    if (estado) Object.defineProperty(Document.prototype, "readyState", estado);
    document.dispatchEvent(new Event("DOMContentLoaded"));
    await espera();
    expect(document.querySelectorAll("#perfis-lista a").length).toBe(3);
  });
});

describe("páginas de perfil", () => {
  test.each(["cliente", "profissional", "dono"])("/%s/ tem filtros e categorias do perfil", async (p) => {
    await abre("/" + p + "/", p + "/index.html");
    expect(document.querySelector("#filtros .pilula[aria-current='page']").textContent).toBe("Todos");
    expect(document.querySelectorAll("#categorias .categoria").length).toBeGreaterThan(0);
    expect(textos("#filtros a")).toContain("Cupons e promoções");
  });

  test("tipo no caminho filtra e muda o título", async () => {
    await abre("/profissional/regulamentos", "profissional/index.html");
    expect(document.querySelector(".abertura h1").textContent).toBe("Profissional: regulamentos");
    expect(document.title).toBe("Regulamentos · Profissional · Suporte Vupth");
    expect(document.querySelector("#filtros [aria-current='page']").getAttribute("href")).toBe("/profissional/regulamentos");
    const hrefs = Array.from(document.querySelectorAll("#categorias a")).map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("/artigos/parceiro/atrasos.html");
  });

  test("tipo por ?tipo= (servidor local)", async () => {
    await abre("/cliente/?tipo=ajuda", "cliente/index.html");
    expect(document.querySelector(".abertura h1").textContent).toBe("Cliente: ajuda");
  });

  test("tipo sem artigo no perfil some dos filtros", async () => {
    await abre("/dono/", "dono/index.html");
    expect(textos("#filtros a")).not.toContain("Regulamentos");
  });

  test("filtro sem artigos mostra o vazio", async () => {
    await abre("/dono/regulamentos", "dono/index.html");
    expect(document.querySelector("#categorias .vazio").textContent).toBe("Nada aqui neste filtro.");
  });

  test("a busca do perfil só acha os artigos dele, sem grupos", async () => {
    await abre("/profissional/", "profissional/index.html");
    digita("fila");
    const hrefs = Array.from(document.querySelectorAll("#resultados a")).map((a) => a.getAttribute("href"));
    expect(hrefs.length).toBeGreaterThan(0);
    hrefs.forEach((h) => expect(h).toMatch(/\/parceiro\//));
    expect(document.querySelector("#resultados .grupo")).toBeNull();
    expect(document.getElementById("filtros").hidden).toBe(true);
    digita("");
    expect(document.getElementById("categorias").hidden).toBe(false);
  });

  test("perfil por query string na página inicial (servidor local)", async () => {
    await abre("/?perfil=dono", "dono/index.html");
    expect(document.querySelector(".abertura h1").textContent).toBe("Dono");
  });
});
