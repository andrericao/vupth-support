const fs = require("fs");
const path = require("path");

const artigo = fs.readFileSync(path.join(__dirname, "..", "artigos", "cliente", "solicitar-corte.html"), "utf8");

test("dia liberado agenda direto; pedido só em dia não liberado (DEC-460, 484)", () => {
  expect(artigo).toMatch(/Dia liberado pelo profissional: você agenda direto, sem pedir/);
  expect(artigo).toMatch(/dia em que ele já aceitou um pedido/);
  expect(artigo).toMatch(/Dia ainda não liberado: você envia o pedido/);
  expect(artigo).toContain("<b>Solicitar agendamento</b>");
});

test("folga não recebe pedido, e a regra vale para os dois modos (DEC-459, 461, 484)", () => {
  expect(artigo).toMatch(/não atende: não dá para pedir/);
  expect(artigo).toMatch(/só se ele abrir a loja/);
  expect(artigo).toMatch(/quem tem fila e agenda e para quem tem só agenda/);
});
