const fs = require("fs");
const path = require("path");

const artigo = fs.readFileSync(path.join(__dirname, "..", "artigos", "parceiro", "relatorios-e-expediente.html"), "utf8");

test("relatórios: 'Receita do período' com Hoje, 7, 30 e 60 dias (DEC-478)", () => {
  for (const nome of ["Receita do período", "Hoje", "7 dias", "30 dias", "60 dias"]) expect(artigo).toContain(`<b>${nome}</b>`);
  expect(artigo).not.toMatch(/três botões de período/);
});
