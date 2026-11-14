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

  test("a linha é pequena, centralizada e em textSecondary", () => {
    const css = fs.readFileSync(path.join(raiz, "estilo.css"), "utf8");
    const regra = css.match(/\.rodape-legal \{([^}]*)\}/)[1];
    expect(regra).toMatch(/text-align: center/);
    expect(regra).toMatch(/color: var\(--text-secondary\)/);
    expect(regra).toMatch(/font-size: var\(--fs-sm\)/);
  });
});
