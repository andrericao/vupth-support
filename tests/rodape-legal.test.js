const fs = require("fs");
const path = require("path");

// termos-sempre-no-rodape (André, 14/11): toda página termina com a mesma linha
// "Termos de uso · Política de privacidade", depois do conteúdo e do rodapé.
const raiz = path.join(__dirname, "..");
const paginas = fs.readdirSync(raiz).filter((f) => f.endsWith(".html"))
  .concat(["cliente", "parceiro", "recursos"].flatMap((d) =>
    fs.readdirSync(path.join(raiz, "artigos", d)).filter((f) => f.endsWith(".html")).map((f) => `artigos/${d}/${f}`)));

const LEGAL = '<div class="rodape-base"><span>© 2026 VUPTH</span><p class="rodape-legal"><a href="/termos.html">Termos de uso</a> · <a href="/privacidade.html">Política de privacidade</a></p></div>';
const regra = (css, sel) => css.match(new RegExp(`\\n${sel.replace(/[.]/g, "\\.")} \\{([^}]*)\\}`))[1];

describe("rodapé em colunas e termos sempre no fim (rodape-em-colunas, termos-sempre-no-rodape)", () => {
  test.each(paginas)("%s termina com o rodapé do site, e o rodapé termina com © e os termos", (f) => {
    const html = fs.readFileSync(path.join(raiz, f), "utf8");
    const corpo = html.replace(/<script[\s\S]*?<\/script>/gi, "");
    const ultimo = corpo.slice(0, corpo.lastIndexOf("</body>")).trim();
    expect(ultimo.endsWith(`${LEGAL}\n</footer>`)).toBe(true);
    expect(ultimo.match(/<footer[\s\S]*$/)[0].startsWith('<footer class="rodape-site"')).toBe(true);
    expect(html.match(/<footer/g)).toHaveLength(1);
  });

  test.each(paginas)("%s tem o logotipo e as 4 colunas, iguais em todas as páginas", (f) => {
    const html = fs.readFileSync(path.join(raiz, f), "utf8");
    const rodape = html.match(/<footer class="rodape-site"[\s\S]*<\/footer>/)[0];
    const daHome = fs.readFileSync(path.join(raiz, "index.html"), "utf8").match(/<footer class="rodape-site"[\s\S]*<\/footer>/)[0];
    expect(rodape).toBe(daHome);
    expect(rodape).toContain('class="marca-link rodape-marca"><span class="logo-v" role="img" aria-label="VUPTH">');
    expect([...rodape.matchAll(/<h2>([^<]+)<\/h2>/g)].map((m) => m[1])).toEqual(["Cliente", "Profissional", "Ajuda", "VUPTH"]);
  });

  test("links internos do rodapé apontam para páginas que existem (ou para as rotas de perfil)", () => {
    const html = fs.readFileSync(path.join(raiz, "index.html"), "utf8");
    const rodape = html.match(/<footer class="rodape-site"[\s\S]*<\/footer>/)[0];
    const rotas = fs.readFileSync(path.join(raiz, "_redirects"), "utf8");
    [...rodape.matchAll(/href="(\/[^"]*)"/g)].map((m) => m[1]).forEach((h) => {
      if (fs.existsSync(path.join(raiz, h))) return;
      expect(rotas).toMatch(new RegExp(`^${h} `, "m"));
    });
  });

  test.each(paginas)("%s pede o estilo com a versão, para o CSS novo chegar junto com o HTML", (f) => {
    const html = fs.readFileSync(path.join(raiz, f), "utf8");
    expect(html).toMatch(/href="(\.\.\/\.\.\/|\/)?estilo\.css\?v=20261117"/);
  });

  test("CSS e JS do site não ficam presos no cache por horas", () => {
    const h = fs.readFileSync(path.join(raiz, "_headers"), "utf8");
    expect(h).toMatch(/\/\*\.css\n\s+Cache-Control: public, max-age=300/);
    expect(h).toMatch(/\/\*\.js\n\s+Cache-Control: public, max-age=300/);
  });

  test("os termos ficam em fonte pequena e textSecondary; © à esquerda e termos à direita", () => {
    const css = fs.readFileSync(path.join(raiz, "estilo.css"), "utf8");
    expect(regra(css, ".rodape-legal")).toMatch(/color: var\(--text-secondary\)/);
    expect(regra(css, ".rodape-legal")).toMatch(/font-size: var\(--fs-sm\)/);
    expect(regra(css, ".rodape-base")).toMatch(/justify-content: space-between/);
  });

  test("faixa com cor de token, 4 colunas no computador e empilhadas no celular", () => {
    const css = fs.readFileSync(path.join(raiz, "estilo.css"), "utf8");
    expect(regra(css, ".rodape-site")).toMatch(/background: var\(--surface\)/);
    expect(regra(css, ".rodape-colunas")).toMatch(/grid-template-columns: repeat\(4,/);
    const celular = css.match(/@media \(max-width: 719px\) \{([\s\S]*?)\n\}/)[1];
    expect(celular).toMatch(/\.rodape-colunas \{ grid-template-columns: 1fr;/);
    expect(celular).toMatch(/\.rodape-base \{ flex-direction: column; text-align: center; \}/);
  });

  // rodape-no-fim-da-pagina (André, 15/11): em tela larga o rodapé ficava no meio, com vazio embaixo.
  test("o corpo é uma coluna de altura da janela e o rodapé é empurrado para o fim", () => {
    const css = fs.readFileSync(path.join(raiz, "estilo.css"), "utf8");
    const corpo = css.match(/\nbody \{([^}]*)\}/)[1];
    expect(corpo).toMatch(/min-height: 100dvh/);
    expect(corpo).toMatch(/display: flex; flex-direction: column/);
    expect(regra(css, ".rodape-site")).toMatch(/margin-top: auto/);
  });

  // logo-sobre-o-botao-de-tema (André, 15/11): no celular o botão não pode cobrir a logo.
  test("no celular o topo é uma linha: logo e botão de tema lado a lado, sem posição absoluta", () => {
    const css = fs.readFileSync(path.join(raiz, "estilo.css"), "utf8");
    const bloco = css.match(/@media \(max-width: 719px\) \{\n {2}\.topo-marca \{([^}]*)\}\n {2}\.topo-marca \.tema-ctl \{([^}]*)\}/);
    expect(bloco).not.toBeNull();
    expect(bloco[1]).toMatch(/display: flex/);
    expect(bloco[1]).toMatch(/justify-content: space-between/);
    expect(bloco[2]).toMatch(/position: static/);
  });
});
