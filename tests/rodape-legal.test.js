const fs = require("fs");
const path = require("path");

// termos-sempre-no-rodape (André, 14/11): toda página termina com a mesma linha
// "Termos de uso · Política de privacidade", depois do conteúdo e do rodapé.
const raiz = path.join(__dirname, "..");
const paginas = fs.readdirSync(raiz).filter((f) => f.endsWith(".html"))
  .concat(["cliente", "parceiro", "recursos"].flatMap((d) =>
    fs.readdirSync(path.join(raiz, "artigos", d)).filter((f) => f.endsWith(".html")).map((f) => `artigos/${d}/${f}`)));

describe("rodapé legal", () => {
  test.each(paginas)("%s termina com Termos de uso · Política de privacidade", (f) => {
    const html = fs.readFileSync(path.join(raiz, f), "utf8");
    const corpo = html.replace(/<script[\s\S]*?<\/script>/gi, "");
    const ultimo = corpo.slice(0, corpo.lastIndexOf("</body>")).trim();
    expect(ultimo).toMatch(/<footer class="rodape-legal" aria-label="Termos e privacidade"><a href="\/termos\.html">Termos de uso<\/a> · <a href="\/privacidade\.html">Política de privacidade<\/a><\/footer>$/);
  });

  test.each(paginas)("%s pede o estilo com a versão, para o CSS novo chegar junto com o HTML", (f) => {
    const html = fs.readFileSync(path.join(raiz, f), "utf8");
    expect(html).toMatch(/href="(\.\.\/\.\.\/|\/)?estilo\.css\?v=\d{8}"/);
  });

  test("CSS e JS do site não ficam presos no cache por horas", () => {
    const h = fs.readFileSync(path.join(raiz, "_headers"), "utf8");
    expect(h).toMatch(/\/\*\.css\n\s+Cache-Control: public, max-age=300/);
    expect(h).toMatch(/\/\*\.js\n\s+Cache-Control: public, max-age=300/);
  });

  test("a linha é pequena, centralizada e em textSecondary", () => {
    const css = fs.readFileSync(path.join(raiz, "estilo.css"), "utf8");
    const regra = css.match(/\.rodape-legal \{([^}]*)\}/)[1];
    expect(regra).toMatch(/text-align: center/);
    expect(regra).toMatch(/color: var\(--text-secondary\)/);
    expect(regra).toMatch(/font-size: var\(--fs-sm\)/);
  });
});
