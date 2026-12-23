const fs = require("fs");
const path = require("path");

// termos-sempre-no-rodape (André, 14/11) no site-novo-da-design: toda página termina com o mesmo rodapé,
// e o rodapé termina com a linha "© 2026 VUPTH" e "Termos de uso · Política de privacidade".
const raiz = path.join(__dirname, "..");
const htmls = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  if (["node_modules", "coverage", ".git", "tests"].includes(e.name)) return [];
  const p = path.join(d, e.name);
  return e.isDirectory() ? htmls(p) : p.endsWith(".html") ? [path.relative(raiz, p)] : [];
});
const paginas = htmls(raiz);

const LEGAL = '<div class="rodape-base"><span>© 2026 VUPTH</span><p class="rodape-legal"><a href="/termos.html">Termos de uso</a> · <a href="/privacidade.html">Política de privacidade</a></p></div>';
const regra = (css, sel) => css.match(new RegExp(`\\n${sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} \\{([^}]*)\\}`))[1];
const rodapeDe = (html) => html.match(/<footer class="rodape"[\s\S]*<\/footer>/)[0];

describe("rodapé igual em todas as páginas, com os termos no fim", () => {
  test("o site tem as páginas de perfil", () => {
    expect(paginas).toEqual(expect.arrayContaining(["cliente/index.html", "profissional/index.html", "dono/index.html"]));
  });

  test.each(paginas)("%s termina com o rodapé, e o rodapé termina com © e os termos", (f) => {
    const html = fs.readFileSync(path.join(raiz, f), "utf8");
    const ultimo = html.slice(0, html.lastIndexOf("</body>")).trim();
    expect(ultimo.endsWith(`${LEGAL}\n</footer>`)).toBe(true);
    expect(html.match(/<footer/g)).toHaveLength(1);
  });

  test.each(paginas)("%s tem o rodapé da página inicial: marca e as 4 colunas", (f) => {
    const rodape = rodapeDe(fs.readFileSync(path.join(raiz, f), "utf8"));
    expect(rodape).toBe(rodapeDe(fs.readFileSync(path.join(raiz, "index.html"), "utf8")));
    expect([...rodape.matchAll(/<h2>([^<]+)<\/h2>/g)].map((m) => m[1])).toEqual(["Cliente", "Profissional", "Ajuda", "VUPTH"]);
  });

  test("links internos do rodapé apontam para páginas que existem", () => {
    const rodape = rodapeDe(fs.readFileSync(path.join(raiz, "index.html"), "utf8"));
    [...rodape.matchAll(/href="(\/[^"]*)"/g)].map((m) => m[1]).forEach((h) => {
      const alvo = path.join(raiz, h.endsWith("/") ? h + "index.html" : h);
      expect(fs.existsSync(alvo)).toBe(true);
    });
  });

  test.each(paginas)("%s pede o estilo e os scripts com a versão, para chegarem junto com o HTML", (f) => {
    const html = fs.readFileSync(path.join(raiz, f), "utf8");
    expect(html).toMatch(/href="\/estilo\.css\?v=\d{8}"/);
    [...html.matchAll(/<script src="([^"]+)"/g)].forEach((m) => expect(m[1]).toMatch(/^\/[\w-]+\.js\?v=\d{8}$/));
  });

  test("CSS e JS do site não ficam presos no cache por horas", () => {
    const h = fs.readFileSync(path.join(raiz, "_headers"), "utf8");
    expect(h).toMatch(/\/\*\.css\n\s+Cache-Control: public, max-age=300/);
    expect(h).toMatch(/\/\*\.js\n\s+Cache-Control: public, max-age=300/);
  });

  test("a linha dos termos: textSecondary, © à esquerda e termos à direita", () => {
    const css = fs.readFileSync(path.join(raiz, "estilo.css"), "utf8");
    expect(regra(css, ".rodape-base")).toMatch(/color: var\(--text-secondary\)/);
    expect(regra(css, ".rodape-base")).toMatch(/justify-content: space-between/);
  });

  test("4 colunas no computador e 2 no celular", () => {
    const css = fs.readFileSync(path.join(raiz, "estilo.css"), "utf8");
    expect(regra(css, ".rodape-colunas")).toMatch(/grid-template-columns: repeat\(2,/);
    expect(css).toMatch(/@media \(min-width: 560px\) \{[^@]*\.rodape-colunas \{ grid-template-columns: repeat\(4,/);
  });

  // rodape-no-fim-da-pagina (André, 15/11): o rodapé fica no fim da janela, sem vazio embaixo.
  test("o corpo é uma coluna da altura da janela e o conteúdo cresce", () => {
    const css = fs.readFileSync(path.join(raiz, "estilo.css"), "utf8");
    const corpo = css.match(/\nbody \{([^}]*)\}/)[1];
    expect(corpo).toMatch(/min-height: 100dvh/);
    expect(corpo).toMatch(/display: flex;\s+flex-direction: column/);
    expect(regra(css, ".pagina")).toMatch(/flex: 1/);
    expect(regra(css, ".artigo-wrap")).toMatch(/flex: 1 0 auto/);
  });

  // logo-sobre-o-botao-de-tema (André, 15/11): no celular o botão não cobre a logo.
  test("o topo é uma linha: voltar, logo e botão de tema lado a lado, sem posição absoluta", () => {
    const css = fs.readFileSync(path.join(raiz, "estilo.css"), "utf8");
    expect(regra(css, ".barra")).toMatch(/display: flex/);
    expect(regra(css, ".barra")).not.toMatch(/position: absolute/);
    expect(css).toMatch(/\.barra \.tema \{ margin-left: auto; \}/);
  });
});
