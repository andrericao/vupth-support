const fs = require("fs");
const path = require("path");

// Os prazos escritos nos artigos (recursos-sem-teste, DEC-592). Mudar um prazo exige mudar este teste.
const artigo = (nome) => fs.readFileSync(path.join(__dirname, "..", "artigos", `${nome}.html`), "utf8")
  .replace(/<main/, "\u0000<main").split("\u0000").pop().split("</main>")[0]
  .replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").replace(/ ([.,:;)])/g, "$1");

test.each([
  ["tolerância de 5 minutos na chegada", "cliente/chegada-e-nao-cheguei", /tolerância de 5 minutos depois do horário/],
  ["Não cheguei só depois de 10 minutos, com o cliente em 1º", "cliente/chegada-e-nao-cheguei", /só pode marcar Não cheguei depois de 10 minutos, quando você é o 1º da fila/],
  ["aviso de chegada só com menos de 1 hora", "cliente/chegada-e-nao-cheguei", /menos de 1 hora para a sua vez, o app avisa[^]*Com mais de 1 hora de espera, esse aviso não aparece/],
  ["o mesmo aviso ao entrar na fila", "cliente/entrar-na-fila", /Com menos de 1 hora de espera, abre o aviso Esteja na loja/],
  ["sair com 1 hora ou menos gera multa", "cliente/como-a-fila-funciona", /faltando 1 hora ou menos para a sua vez, sair gera multa/],
  ["ir para o fim com 1 hora ou menos também", "cliente/como-a-fila-funciona", /Com 1 hora ou menos para a vez, isso também gera multa/],
  ["troca só com até 10 minutos de diferença de duração", "cliente/trocar-de-lugar", /até 10 minutos de diferença/],
  ["quem adianta na troca tem 5 minutos de folga", "cliente/trocar-de-lugar", /falta menos de 1 hora[^]*5 minutos de folga/],
  ["pedido de lugar espera 30 min, 1 h ou 2 h", "cliente/trocar-de-lugar", /30 min, 1 h ou 2 h/],
  ["o profissional responde a solicitação em 5 minutos", "cliente/solicitar-corte", /o profissional tem 5 minutos para responder/],
  ["o código da senha vale 15 minutos", "cliente/esqueci-a-senha", /código de 6 dígitos \(vale 15 minutos\)/],
  ["o preço novo só vale 7 dias depois do aviso", "parceiro/politica-de-preco-ciencia", /Você tem 7 dias a partir do aviso/],
])("%s", (_, nome, frase) => {
  expect(artigo(nome)).toMatch(frase);
});
