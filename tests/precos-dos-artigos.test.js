const fs = require("fs");
const path = require("path");

// A conta do preço (DEC-47, DEC-486), em centavos: o menor valor terminado em ,90 em que o total, menos a taxa
// do pagamento (a maior entre R$ 1,99 e R$ 0,49 + 2,99%) e os 2% do app, ainda dá o que o profissional recebe.
// As taxas incidem sobre o total, o valor que o cliente vê.
function clientePaga(recebe) {
  for (let total = 90; ; total += 100) {
    const gateway = Math.max(199, 49 + total * 0.0299);
    if (total - gateway - total * 0.02 >= recebe) return total;
  }
}
const centavos = (t) => Number(t.replace(/\D/g, ""));
const le = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ");
const VALOR = "R\\$ (\\d[\\d.]*,\\d{2})";

describe("os preços dos artigos batem com a conta do app", () => {
  test.each(["cliente", "parceiro"])("tabela de exemplos (%s)", (perfil) => {
    const tabela = le(`artigos/${perfil}/por-que-o-preco-muda.html`).split("O cliente paga ").pop();
    const linhas = [...tabela.matchAll(new RegExp(`${VALOR} ${VALOR}`, "g"))].map((m) => [centavos(m[1]), centavos(m[2])]);
    expect(linhas).toHaveLength(7);
    linhas.forEach(([recebe, paga]) => expect([recebe, paga]).toEqual([recebe, clientePaga(recebe)]));
  });

  test("exemplo do artigo das taxas do profissional", () => {
    const m = le("artigos/recursos/profissional-paga-taxa.html").match(new RegExp(`declarado em ${VALOR} sai por ${VALOR}`));
    expect(centavos(m[2])).toBe(clientePaga(centavos(m[1])));
  });

  test("quem paga as taxas: os exemplos do artigo batem com a conta (DEC-491)", () => {
    // A parte que o profissional paga sai do que ele digitou: até 6%, nas partes 0, metade e tudo.
    const recebe = (digitado, parte) => digitado - Math.round(digitado * 0.06 * parte);
    const linhas = [...le("artigos/recursos/profissional-paga-taxa.html").matchAll(new RegExp(`(O cliente|Metade|Você) ${VALOR} ${VALOR}`, "g"))]
      .map((m) => [m[1], centavos(m[2]), centavos(m[3])]);
    expect(linhas).toEqual([["O cliente", 0], ["Metade", 0.5], ["Você", 1]].map(([quem, parte]) => {
      const r = recebe(3000, parte);
      return [quem, clientePaga(r), r];
    }));
  });
});
