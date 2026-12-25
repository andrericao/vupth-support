const { pagina } = require("./ajuda");

// privacidade-do-posthog (DEC-490 e 493): os apps medem o uso por padrão, com botão no Perfil para desligar.
const parte = (id) => {
  pagina("privacidade.html", "/privacidade.html");
  return document.getElementById(id).textContent.replace(/\s+/g, " ");
};

describe.each(["cliente", "profissional"])("medição de uso (%s)", (id) => {
  test("diz quem recebe, o que vai, o que nunca vai e a base legal", () => {
    const t = parte(id);
    expect(t).toMatch(/medição de uso do app \(PostHog, com servidor nos Estados Unidos\)/);
    expect(t).toMatch(/código aleatório do aparelho, sem nome, e-mail, telefone, CPF, endereço, chave Pix nem o que você digita/);
    // DEC-495: servidor nos Estados Unidos; todo envio leva o IP.
    expect(t).toMatch(/esses dados são transferidos para outro país\. \(Ponto provisório, até a revisão de um advogado\.\)/);
    expect(t).toMatch(/O envio leva também o endereço IP do aparelho/);
    expect(t).not.toMatch(/União Europeia/);
    expect(t).toMatch(/Não gravamos a sua tela\. Base: legítimo interesse/);
  });

  test("guarda 12 meses e diz como desligar", () => {
    const t = parte(id);
    expect(t).toMatch(/Medição de uso: 12 meses/);
    // Na área do dono a aba se chama Menu.
    const [lista, frase] = id === "cliente" ? ["Perfil", "no Perfil"] : ["Perfil ou Menu", "no Perfil ou no Menu"];
    expect(t).toContain(`desligar a medição de uso quando quiser, no app (${lista}, Medição de uso)`);
    expect(t).toContain(`Você pode desligar ${frase}.`);
  });
});

test("o site de ajuda continua sem rastreadores", () => {
  expect(parte("site")).toMatch(/não há cookies nem rastreadores/);
  expect(parte("site")).not.toMatch(/PostHog/);
});

test("a versão mudou, para todos lerem de novo (DEC-360)", () => {
  pagina("privacidade.html", "/privacidade.html");
  expect(document.body.textContent).not.toMatch(/Versão de 15 de novembro de 2026/);
});
