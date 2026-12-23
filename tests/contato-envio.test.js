const { pagina, roda, fetchFalso, espera } = require("./ajuda");

// faltas-de-teste-da-varredura (DEC-488): o envio do contato.
const DADOS = { nome: "Ana", email: "ana@exemplo.com", assunto: "Dúvida", mensagem: "Não consigo entrar na fila" };
const form = () => document.getElementById("form");
const envios = () => fetch.mock.calls.filter(([u]) => /support\/contact/.test(u));
function abre(mapa) {
  pagina("contato.html", "/contato.html");
  fetchFalso(mapa);
  roda("contato.js");
}
function preenche(d) { Object.keys(d).forEach((k) => { form().elements[k].value = d[k]; }); }
const envia = () => form().dispatchEvent(new Event("submit", { cancelable: true }));

test("enquanto envia, o botão fica desligado; depois volta", async () => {
  abre({});
  let responde;
  global.fetch = jest.fn(() => new Promise((r) => { responde = r; }));
  preenche(DADOS);
  envia();
  const botao = document.getElementById("enviar");
  expect(botao.type).toBe("submit");
  expect(botao.disabled).toBe(true);
  responde({ status: 500 });
  await espera();
  expect(botao.disabled).toBe(false);
  expect(envios()).toHaveLength(1);
});

test.each([["422", 422], ["429", 429], ["500", 500], ["sem conexão", null]])("%s: o que a pessoa escreveu continua no formulário", async (_, status) => {
  abre(status ? { "/support/contact": { status } } : {});
  preenche(DADOS);
  envia();
  await espera();
  expect(document.getElementById("aviso").hidden).toBe(false);
  Object.keys(DADOS).forEach((k) => expect(form().elements[k].value).toBe(DADOS[k]));
});

test.each(["ana", "ana@", "ana@exemplo", "a na@exemplo.com"])("e-mail inválido (%s): nada é enviado", (email) => {
  abre({});
  preenche({ ...DADOS, email });
  envia();
  expect(envios()).toHaveLength(0);
});

test("perfis, categorias e tamanhos são os que o Backend aceita (SupportContactRequest)", () => {
  abre({});
  const opcoes = (campo) => Array.from(form().elements[campo].options).map((o) => o.value).sort();
  expect(opcoes("perfil")).toEqual(["cliente", "dono", "profissional"]);
  expect(opcoes("categoria")).toEqual(["DUVIDA", "ELOGIO", "FEEDBACK", "OUTRO", "PAGAMENTO", "PRIVACIDADE", "PROBLEMA", "RECLAMACAO", "SUGESTAO"]);
  Object.entries({ nome: 100, email: 254, assunto: 120, mensagem: 2000 }).forEach(([k, max]) => {
    expect(form().elements[k].maxLength).toBeGreaterThan(0);
    expect(form().elements[k].maxLength).toBeLessThanOrEqual(max);
  });
});
