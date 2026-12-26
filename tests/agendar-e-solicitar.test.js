const fs = require("fs");
const path = require("path");

const artigo = fs.readFileSync(path.join(__dirname, "..", "artigos", "cliente", "solicitar-corte.html"), "utf8");

test("dia liberado agenda direto; pedido só em dia não liberado (DEC-460)", () => {
  expect(artigo).toMatch(/Dia liberado pelo profissional: você agenda direto, sem pedir/);
  expect(artigo).toMatch(/Dia ainda não liberado: você envia o pedido/);
  expect(artigo).toContain("<b>Solicitar agendamento</b>");
});

test("folga não recebe pedido, mas a loja pode abrir (DEC-459, 461)", () => {
  expect(artigo).toMatch(/não atende: não dá para pedir/);
  expect(artigo).toMatch(/só se ele abrir a loja/);
});

// Voltam no trem que levar o Client #316 (DEC-484).
test("não promete o que ainda não funciona no app", () => {
  expect(artigo).not.toMatch(/já aceitou um pedido|A regra é a mesma/);
});
