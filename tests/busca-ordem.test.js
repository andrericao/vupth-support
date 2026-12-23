const { pagina, roda, indice, fetchFalso, espera } = require("./ajuda");

// faltas-de-teste-da-varredura (DEC-488): a ordem dos resultados da busca e da ajuda rápida.
const artigo = (nome, titulo, palavras, resumo) => ({
  arquivo: `artigos/cliente/${nome}.html`, titulo, palavras, resumo, categoria: "Entrar na fila", publico: "cliente",
});
// Fora da ordem esperada, para a ordem do índice não passar por acerto.
const LISTA = [
  artigo("c", "Terceiro", ["nada"], "Fala de tesoura"),
  artigo("b", "Segundo", ["tesoura"], "Nada"),
  artigo("d", "Quarto", ["pente"], "Nada"),
  artigo("a", "Tesoura", ["nada"], "Nada"),
];
const links = (sel) => Array.from(document.querySelectorAll(sel)).map((a) => a.getAttribute("href").match(/(\w+)\.html/)[1]);

describe("busca do site", () => {
  async function busca(texto) {
    pagina("index.html", "/");
    fetchFalso({ "indice-cliente": LISTA, "indice-parceiro": [], "indice-recursos": [], "/features/articles": [] });
    roda("busca.js");
    await espera();
    const c = document.getElementById("busca");
    c.value = texto;
    c.dispatchEvent(new Event("input"));
    return links("#resultados li:not(.sugestao) a");
  }

  test("título antes de palavra-chave, palavra-chave antes de resumo", async () => {
    expect(await busca("tesoura")).toEqual(["a", "b", "c"]);
  });

  test("todos os termos precisam aparecer", async () => {
    expect(await busca("segundo tesoura")).toEqual(["b"]);
    expect(await busca("tesoura pente")).toEqual([]);
  });
});

describe("ajuda rápida do contato", () => {
  async function abre(cliente, parceiro) {
    pagina("contato.html", "/contato.html");
    fetchFalso({ "indice-cliente": cliente, "indice-parceiro": parceiro });
    roda("contato.js");
    await espera();
  }
  const SEL = "[data-assistente-resposta] .assistente-links a";

  test("título, palavra-chave e resumo, nessa ordem, e no máximo três", async () => {
    await abre([...LISTA, artigo("e", "Quinto", ["nada"], "Mais tesoura")], []);
    document.querySelector("[data-assistente-campo]").value = "tesoura";
    document.querySelector("[data-assistente-form]").dispatchEvent(new Event("submit", { cancelable: true }));
    expect(links(SEL)).toEqual(["a", "b", "c"]);
  });

  test("os seis tópicos mostram os artigos deles", async () => {
    await abre(indice("indice-cliente.json"), indice("indice-parceiro.json"));
    const achados = {};
    document.querySelectorAll(".assistente-topico").forEach((b) => { b.click(); achados[b.textContent] = links(SEL).length; });
    expect(achados).toEqual({
      "Entrar na fila": 3, "Multa e atraso": 2, "Não recebo os avisos": 2,
      "Conta e senha": 3, "Atender a fila": 2, "Pagamento e preço": 2,
    });
  });
});
