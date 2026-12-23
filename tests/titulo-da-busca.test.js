const fs = require("fs");
const path = require("path");

// titulo-da-busca: a linha do 1º grupo encostava no título "N resultados para…".
test("o título da busca tem espaço antes da lista", () => {
  const css = fs.readFileSync(path.join(__dirname, "../estilo.css"), "utf8");
  expect(css).toMatch(/#resultados-titulo \{ margin-bottom: var\(--sp-3\); \}/);
});
