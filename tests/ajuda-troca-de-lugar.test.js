/** @jest-environment node */
// ajuda-troca-de-lugar (DEC-294): o artigo da troca existe, está no índice e cobre os pontos pedidos.
const fs = require("fs");
const path = require("path");

const raiz = path.join(__dirname, "..");
const ler = (f) => fs.readFileSync(path.join(raiz, f), "utf8");

describe("ajuda da troca de lugar (DEC-294)", () => {
  const html = ler("artigos/cliente/trocar-de-lugar.html");

  test("está no índice do cliente, logo depois de Mudar a minha vez", () => {
    const idx = JSON.parse(ler("indice-cliente.json")).map((x) => x.arquivo);
    const i = idx.indexOf("artigos/cliente/trocar-de-lugar.html");
    expect(i).toBeGreaterThan(0);
    expect(idx[i - 1]).toBe("artigos/cliente/mudar-minha-vez.html");
  });

  test("cobre o pedido, quem vê, o anonimato, a recusa, a validade e o pedido de fora", () => {
    for (const trecho of [
      "Preciso de mais tempo",
      "Trocar de lugar",
      "até 10 minutos de diferença",
      "Ninguém vê quem pediu nem quem aceitou",
      "<b>Aceitar</b>",
      "<b>Recusar</b>",
      "Seu atendimento iniciará às HH:MM. Esteja na loja em N minutos.",
      "5 minutos de folga",
      "oferecer a troca a qualquer pessoa da fila",
      "<b>30 min</b>, <b>1 h</b> ou <b>2 h</b>",
      "Solicitação de troca registrada. Gostaria de adiar seu atendimento para HH:MM? Vale por N minutos.",
    ]) {
      expect(html).toContain(trecho);
    }
  });

  test("não fala mais em passar a vez", () => {
    expect(html.toLowerCase()).not.toContain("passar a vez");
  });

  test("o profissional lê as frases de Fora e de fechar com fila (DEC-290)", () => {
    const p = ler("artigos/parceiro/status-e-fila.html");
    expect(p).toContain("Não é possível ficar indisponível com clientes na fila.");
    expect(p).toContain("Não é possível fechar o estabelecimento com clientes na fila.");
  });
});
