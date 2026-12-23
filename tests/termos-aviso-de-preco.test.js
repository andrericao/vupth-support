const { pagina } = require("./ajuda");

// termos-aviso-de-preco (DEC-505): aviso de 7 dias, sem bloqueio. O mesmo texto está no app Vupth Parceiros (DEC-207).
const TEXTO = "Quando o preço que o cliente paga vai mudar, você recebe um aviso com 7 dias de antecedência. Se você não revisar os seus valores até lá, o preço novo passa a valer sozinho. O que você recebe não muda, e o aviso não bloqueia a fila nem a loja.";

test("o item 5 dos termos do profissional traz o texto aprovado, sem a ciência com bloqueio", () => {
  pagina("termos.html", "/termos.html");
  const t = document.getElementById("profissional").textContent.replace(/\s+/g, " ");
  expect(t).toContain(TEXTO);
  expect(t).not.toMatch(/Sem a ciência|dar ciência/);
});

test("a versão mudou, para todos lerem de novo (DEC-360)", () => {
  pagina("termos.html", "/termos.html");
  expect(document.body.textContent).not.toMatch(/Versão de 15 de novembro de 2026/);
});

test("o item 4 diz que o profissional escolhe quem paga as taxas (DEC-511)", () => {
  pagina("termos.html", "/termos.html");
  const t = document.getElementById("profissional").textContent.replace(/\s+/g, " ");
  expect(t).toContain("Com o pagamento pelo app ligado, o gateway Asaas divide cada cobrança. Você escolhe quem paga as taxas: se é o cliente, você recebe o valor que definiu; se você paga uma parte ou tudo, o preço do cliente cai e você recebe menos.");
  expect(t).not.toMatch(/são pagas por você/);
});
