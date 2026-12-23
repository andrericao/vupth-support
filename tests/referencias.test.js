const fs = require("fs");
const path = require("path");
const { indice, pagina, roda, fetchFalso, espera } = require("./ajuda");

// faltas-de-teste-da-varredura (DEC-488): nomes de artigo escritos nos scripts, índices, âncoras e arquivos do Cloudflare.
const raiz = path.join(__dirname, "..");
const le = (f) => fs.readFileSync(path.join(raiz, f), "utf8");
const INDICES = ["indice-cliente.json", "indice-parceiro.json", "indice-recursos.json"];
const artigos = INDICES.flatMap(indice);
const arquivos = artigos.map((a) => a.arquivo);
const bloco = (fonte, nome) => le(fonte).match(new RegExp(`var ${nome} = ([\\[{][\\s\\S]*?\\n  [\\]}]);`))[1];

describe("índices", () => {
  test("nenhum artigo repetido", () => {
    expect(arquivos.filter((a, i) => arquivos.indexOf(a) !== i)).toEqual([]);
  });

  test("toda categoria está na ordem do busca.js (fora dela o artigo some do perfil)", () => {
    const ordem = bloco("busca.js", "CATEGORIAS").match(/"[^"]+"/g).map((x) => x.slice(1, -1));
    expect(artigos.filter((a) => !ordem.includes(a.categoria)).map((a) => a.arquivo)).toEqual([]);
  });

  test("todo perfil escrito no índice existe", () => {
    expect(artigos.flatMap((a) => a.perfis || []).filter((p) => !["cliente", "profissional", "dono"].includes(p))).toEqual([]);
  });
});

describe("artigos citados nos scripts existem", () => {
  test.each([["busca.js", "FREQUENTES", 6], ["contato.js", "TOPICOS", 14]])("%s, %s", (fonte, nome, total) => {
    const citados = bloco(fonte, nome).match(/artigos\/[\w/-]+\.html/g);
    expect(citados).toHaveLength(total);
    expect(citados.filter((a) => !arquivos.includes(a))).toEqual([]);
  });

  test.each(["cliente", "parceiro"])("artigo.js, 'Antes disso' (%s)", (publico) => {
    const parte = bloco("artigo.js", "ANTES").match(new RegExp(`${publico}: \\{([\\s\\S]*?)\\n    \\}`))[1];
    const nomes = parte.match(/"[\w-]+"/g).map((x) => x.slice(1, -1));
    expect(nomes.length).toBeGreaterThan(5);
    expect(nomes.filter((n) => !arquivos.includes(`artigos/${publico}/${n}.html`))).toEqual([]);
  });
});

test("todo link com # aponta para um id que existe", () => {
  const paginas = ["index.html", "contato.html", "campanhas.html", "termos.html", "privacidade.html",
    "cliente/index.html", "profissional/index.html", "dono/index.html", ...arquivos];
  const erros = [];
  let vistos = 0;
  paginas.forEach((p) => {
    [...le(p).matchAll(/<a[^>]*href="([^"#:]*)#([^"]+)"/g)].forEach(([, alvo, id]) => {
      vistos += 1;
      let f = alvo.split("?")[0];
      f = !f ? p : f.startsWith("/") ? f.slice(1) : path.join(path.dirname(p), f);
      if (!f || f.endsWith("/")) f += "index.html";
      if (!le(f).includes(`id="${id}"`)) erros.push(`${p}: ${alvo}#${id}`);
    });
  });
  expect(vistos).toBeGreaterThan(0);
  expect(erros).toEqual([]);
});

describe("Cloudflare Pages", () => {
  test("cabeçalhos de segurança em todas as páginas", () => {
    const todas = le("_headers").split(/\n(?=\S)/).find((b) => b.startsWith("/*\n"));
    expect(todas).toMatch(/X-Content-Type-Options: nosniff/);
    expect(todas).toMatch(/X-Frame-Options: SAMEORIGIN/);
    expect(todas).toMatch(/Referrer-Policy: strict-origin-when-cross-origin/);
  });

  test.each(["cliente", "profissional", "dono"])("/%s/<tipo> abre a página do perfil, sem mudar o endereço", (p) => {
    expect(le("_redirects")).toMatch(new RegExp(`^/${p}/\\*\\s+/${p}/\\s+200$`, "m"));
  });
});

describe("voto do artigo", () => {
  const votos = () => fetch.mock.calls.filter(([u]) => /\/vote$/.test(u));
  beforeEach(() => localStorage.clear());

  test("o endereço do voto tem o formato que o Backend aceita, em todos os artigos", async () => {
    const enderecos = [];
    for (const a of arquivos) {
      localStorage.clear();
      pagina(a, "/" + a);
      fetchFalso({ "indice-": [], "/vote": { status: 204 } });
      roda("artigo.js");
      document.querySelector(".voto").click();
      enderecos.push(votos()[0][0].match(/\/support\/articles\/(.+)\/vote$/)[1]);
    }
    await espera();
    expect(enderecos.filter((s) => !/^[a-z0-9-]{1,80}$/.test(s))).toEqual([]);
    expect(new Set(enderecos).size).toBe(arquivos.length);
  });

  test("depois do voto os botões saem da tela, antes da resposta: não dá para votar de novo", () => {
    pagina(arquivos[0], "/" + arquivos[0]);
    fetchFalso({ "indice-": [], "/vote": { status: 204 } });
    roda("artigo.js");
    expect(document.querySelectorAll(".voto")).toHaveLength(2);
    document.querySelector(".voto").click();
    expect(document.querySelectorAll(".voto")).toHaveLength(0);
    expect(votos()).toHaveLength(1);
  });
});
