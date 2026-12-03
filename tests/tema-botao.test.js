const { pagina, roda } = require("./ajuda");

// botao-de-tema-liberado (DEC-241) na tela nova: um botão no topo de todas as páginas;
// sem escolha segue o aparelho; a escolha fica no aparelho.
const raiz = document.documentElement;
const botao = () => document.querySelector("[data-tema-toggle]");
let ouvintes;
const aparelhoEscuro = (sim) => {
  ouvintes = [];
  window.matchMedia = (q) => ({ matches: sim && q.includes("dark"), addEventListener: (_, f) => ouvintes.push(f) });
};

beforeEach(() => {
  localStorage.clear();
  raiz.removeAttribute("data-tema");
  document.body.innerHTML = "";
});
afterEach(() => { delete window.matchMedia; });

describe("botão de tema (base.js)", () => {
  test("sem escolha segue o aparelho e oferece o outro tema", () => {
    aparelhoEscuro(false);
    pagina("artigos/cliente/multas.html", "/artigos/cliente/multas.html");
    roda("base.js");
    expect(raiz.hasAttribute("data-tema")).toBe(false);
    expect(botao().textContent).toBe("Escuro");
    expect(botao().getAttribute("aria-label")).toBe("Usar tema escuro");
    expect(botao().closest("header.barra")).not.toBeNull();
  });

  test("aparelho escuro: o botão oferece Claro", () => {
    aparelhoEscuro(true);
    pagina("index.html", "/index.html");
    roda("base.js");
    expect(botao().textContent).toBe("Claro");
    expect(botao().dataset.tema).toBe("claro");
  });

  test("o aparelho mudou de tema: o rótulo acompanha", () => {
    aparelhoEscuro(false);
    pagina("index.html", "/index.html");
    roda("base.js");
    window.matchMedia = () => ({ matches: true });
    ouvintes.forEach((f) => f());
    expect(botao().textContent).toBe("Claro");
  });

  test("clicar alterna claro/escuro, guarda e troca o rótulo", () => {
    aparelhoEscuro(false);
    pagina("artigos/cliente/multas.html", "/artigos/cliente/multas.html");
    roda("base.js");
    botao().click();
    expect(raiz.getAttribute("data-tema")).toBe("escuro");
    expect(localStorage.getItem("vupth-tema")).toBe("escuro");
    expect(botao().textContent).toBe("Claro");
    botao().click();
    expect(raiz.getAttribute("data-tema")).toBe("claro");
    expect(localStorage.getItem("vupth-tema")).toBe("claro");
    expect(botao().textContent).toBe("Escuro");
  });

  test("a escolha já aplicada no <head> manda no rótulo", () => {
    raiz.setAttribute("data-tema", "escuro");
    pagina("index.html", "/index.html");
    roda("base.js");
    expect(botao().textContent).toBe("Claro");
  });

  test("sem matchMedia, vale o claro", () => {
    pagina("index.html", "/index.html");
    roda("base.js");
    expect(botao().textContent).toBe("Escuro");
  });

  test("sem localStorage, funciona só na página", () => {
    const set = jest.spyOn(Storage.prototype, "setItem").mockImplementation(() => { throw new Error("bloqueado"); });
    pagina("index.html", "/index.html");
    roda("base.js");
    botao().click();
    expect(raiz.getAttribute("data-tema")).toBe("escuro");
    set.mockRestore();
  });

  test("todas as páginas têm o botão no topo", () => {
    const fs = require("fs");
    const path = require("path");
    const R = path.join(__dirname, "..");
    const htmls = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
      if (["node_modules", "coverage", ".git", "tests"].includes(e.name)) return [];
      const p = path.join(d, e.name);
      return e.isDirectory() ? htmls(p) : p.endsWith(".html") ? [p] : [];
    });
    htmls(R).forEach((p) => {
      const h = fs.readFileSync(p, "utf8");
      expect(h).toMatch(/<header class="barra">[\s\S]*data-tema-toggle[\s\S]*<\/header>/);
      expect(h).toContain('<script src="/base.js?v=');
    });
  });
});

describe("ícones e atalho da busca (base.js)", () => {
  test("põe os ícones uma vez só", () => {
    pagina("index.html", "/index.html");
    roda("base.js");
    roda("base.js");
    expect(document.querySelectorAll("#i-search").length).toBe(1);
    expect(document.querySelector("svg.sprite #i-back")).not.toBeNull();
  });

  test("'/' leva à busca e Esc limpa", () => {
    pagina("index.html", "/index.html");
    roda("base.js");
    const campo = document.getElementById("busca");
    const ev = new KeyboardEvent("keydown", { key: "/", cancelable: true });
    document.dispatchEvent(ev);
    expect(document.activeElement).toBe(campo);
    expect(ev.defaultPrevented).toBe(true);
    campo.value = "multa";
    let mudou = false;
    campo.addEventListener("input", () => { mudou = true; });
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(campo.value).toBe("");
    expect(mudou).toBe(true);
    expect(document.activeElement).not.toBe(campo);
  });

  test("'/' digitado num campo não é roubado", () => {
    pagina("contato.html", "/contato.html");
    document.body.insertAdjacentHTML("beforeend", '<input id="busca">');
    roda("base.js");
    const nome = document.getElementById("nome");
    nome.focus();
    const ev = new KeyboardEvent("keydown", { key: "/", cancelable: true });
    document.dispatchEvent(ev);
    expect(ev.defaultPrevented).toBe(false);
    expect(document.activeElement).toBe(nome);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(document.activeElement).toBe(nome);
  });

  test("página sem busca nem botão não quebra", () => {
    document.body.innerHTML = "<p>oi</p>";
    expect(() => roda("base.js")).not.toThrow();
  });

  test("roda no DOMContentLoaded quando a página ainda carrega", () => {
    pagina("index.html", "/index.html");
    Object.defineProperty(document, "readyState", { configurable: true, get: () => "loading" });
    roda("base.js");
    expect(botao().textContent).toBe("Tema");
    delete document.readyState;
    document.dispatchEvent(new Event("DOMContentLoaded"));
    expect(botao().textContent).toBe("Escuro");
  });
});
