// modo-escuro-oculto (DEC-229): tema fixo no claro, sem botão, mesmo com escolha antiga guardada.
const { pagina, roda } = require("./ajuda");

const raiz = document.documentElement;
const botoes = () => document.querySelectorAll(".tema-ctl, .tema-btn");

beforeEach(() => {
  localStorage.clear();
  raiz.removeAttribute("data-tema");
  document.body.innerHTML = "";
});

describe("modo escuro oculto", () => {
  afterEach(() => { delete window.matchMedia; });

  test.each(["index.html", "artigos/cliente/multas.html"])("%s: sem botão e tema claro", (arq) => {
    pagina(arq, "/" + arq);
    roda("tema.js");
    expect(botoes()).toHaveLength(0);
    expect(raiz.getAttribute("data-tema")).toBe("claro");
  });

  test("sistema escuro não muda nada: continua claro", () => {
    window.matchMedia = (q) => ({ matches: q.includes("dark") });
    pagina("index.html", "/index.html");
    roda("tema.js");
    expect(raiz.getAttribute("data-tema")).toBe("claro");
  });

  test("escolha 'escuro' guardada antes é ignorada", () => {
    localStorage.setItem("vupth-tema", "escuro");
    pagina("index.html", "/index.html");
    roda("tema.js");
    expect(raiz.getAttribute("data-tema")).toBe("claro");
    expect(botoes()).toHaveLength(0);
  });
});
