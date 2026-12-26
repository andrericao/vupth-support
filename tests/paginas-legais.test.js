const { pagina } = require("./ajuda");

// paginas-termos-e-privacidade (André, 14/11): suporte.vupth.com/termos e /privacidade
// caíam na home. Agora existem, com uma parte para cada lado.
describe("páginas legais", () => {
  test.each([
    ["termos.html", "Termos de uso", "/privacidade.html"],
    ["privacidade.html", "Política de privacidade", "/termos.html"],
  ])("%s tem título, as duas partes e o link para a outra", (arquivo, titulo, outra) => {
    pagina(arquivo, "/" + arquivo);
    expect(document.querySelector("h1").textContent).toBe(titulo);
    expect(document.getElementById("cliente")).not.toBeNull();
    expect(document.getElementById("profissional")).not.toBeNull();
    expect(document.querySelector(`a[href="${outra}"]`)).not.toBeNull();
  });

  test("privacidade: cópias de segurança em até 30 dias (DEC-197) e o contato do domínio", () => {
    pagina("privacidade.html", "/privacidade.html");
    const t = document.body.textContent;
    expect(t).toMatch(/até 30 dias/);
    expect(document.querySelector('a[href="mailto:contato@vupth.com"]')).not.toBeNull();
  });

  test("termos: a multa do cliente em reais", () => {
    pagina("termos.html", "/termos.html");
    expect(document.body.textContent).toMatch(/multa de R\$ 3,00/);
  });

  // termos-iguais-por-tipo (DEC-207): cada parte é o texto inteiro que o app daquele tipo mostra.
  test.each([
    ["termos.html", ["Aceitação", "O serviço", "Sua conta"]],
    ["privacidade.html", ["Quem somos", "Com quem compartilhamos", "Notificações", "Por quanto tempo guardamos", "Seus direitos"]],
  ])("%s: cada parte é completa, numerada de 1 em diante, com os itens comuns", (arquivo, comuns) => {
    pagina(arquivo, "/" + arquivo);
    ["cliente", "profissional"].forEach((id) => {
      const parte = document.querySelector(`section#${id}.parte`);
      const itens = [...parte.querySelectorAll("h3")].map((h) => h.textContent);
      itens.forEach((t, i) => expect(t.startsWith(`${i + 1}. `)).toBe(true));
      expect(itens.slice(0, comuns.length).map((t) => t.replace(/^\d+\. /, ""))).toEqual(comuns);
    });
    expect(document.querySelector("main > h2")).toBeNull();
  });

  test("cada parte linka só o artigo de exclusão do seu tipo; o site de ajuda fica fora das partes", () => {
    pagina("privacidade.html", "/privacidade.html");
    const cli = document.getElementById("cliente").innerHTML;
    const pro = document.getElementById("profissional").innerHTML;
    expect(cli).toContain("/artigos/cliente/excluir-conta.html");
    expect(cli).not.toContain("/artigos/parceiro/");
    expect(pro).toContain("/artigos/parceiro/excluir-conta.html");
    expect(pro).not.toContain("/artigos/cliente/");
    expect(document.querySelector("section#site.parte h2").textContent).toBe("Este site de ajuda");
    expect(cli + pro).not.toContain("Este site de ajuda");
  });

  // termos-com-as-finalidades (DEC-204): cada dado com finalidade e base legal, por tipo de usuário.
  test("privacidade: cada parte diz o que coleta, para quê e a base legal; a do profissional separa a loja", () => {
    pagina("privacidade.html", "/privacidade.html");
    const cli = document.getElementById("cliente").textContent;
    const pro = document.getElementById("profissional").textContent;
    [cli, pro].forEach((p) => {
      expect(p).toMatch(/O que coletamos, para que e com quem compartilhamos/);
      expect(p).toMatch(/Base: execução de contrato/);
      expect(p).toMatch(/Base: consentimento/);
      expect(p).toMatch(/Base: legítimo interesse/);
      expect(p).toMatch(/6 meses/);
      expect(p).toMatch(/painel interno/);
      expect(p).toMatch(/Fale com o encarregado/);
      expect(p).toMatch(/estudos estatísticos/);
    });
    expect(cli).toMatch(/O app não pede o seu CPF/);
    expect(pro).toMatch(/obrigação legal/);
    expect(pro).toMatch(/Dados da loja/);
  });

  test("privacidade: o site de ajuda diz o prazo da mensagem e do voto (até 7 anos, DEC-272)", () => {
    pagina("privacidade.html", "/privacidade.html");
    const s = document.getElementById("site").textContent;
    expect(s).toMatch(/mensagem por até 7 anos/);
    expect(s).toMatch(/voto por pessoa, também por até 7 anos/);
    expect(s).not.toMatch(/12 meses|por 90 dias/);
  });

  // termos-multa-e-guarda-dos-dados (DEC-211, DEC-212)
  test("termos: multa de cancelamento R$ 3,00 (1 hora ou menos) e R$ 5,00 (30 minutos ou menos) e a multa por atraso", () => {
    pagina("termos.html", "/termos.html");
    const c = document.getElementById("cliente").textContent;
    expect(c).toMatch(/1 hora ou menos[^.]*multa de R\$ 3,00/);
    expect(c).toMatch(/30 minutos ou menos[^.]*R\$ 5,00/);
    expect(c).toMatch(/3º atraso gera multa de R\$ 5,00/);
  });

  // termos-retencao-por-categoria (DEC-214, DEC-215, DEC-217): modelo da Uber até o advogado.
  test("privacidade: guarda por categoria (7 anos), exclusão em 30 dias com exceções, atendimento fica; sem 'não são apagados' nem 5 anos", () => {
    pagina("privacidade.html", "/privacidade.html");
    ["cliente", "profissional"].forEach((id) => {
      const p = document.getElementById(id).textContent;
      expect(p).toMatch(/Prazos provisórios/);
      expect(p).toMatch(/7 anos da coleta/);
      expect(p).toMatch(/apagamos os seus dados pessoais em até 30 dias, exceto/);
      expect(p).toMatch(/pendências[^.]*litígio/);
      expect(p).toMatch(/texto aleatório[^.]*não leva até a pessoa/);
      expect(p).not.toMatch(/usuário removido/);
      expect(p).toMatch(/6 meses/);
      expect(p).toMatch(/respondemos em até 15 dias/);
      expect(p).not.toMatch(/não são apagados|5 anos|deixa de mostrar|apagados ou anonimizados/);
      ["acesso", "eliminação ou a anonimização", "bloqueio", "oposição|se opor", "compartilhamos", "decisão tomada só por sistema", "ANPD"].forEach((d) => expect(p).toMatch(new RegExp(d)));
    });
  });

  test("termos: ao excluir a conta, apagados exceto o que a lei manda guardar; o atendimento fica", () => {
    pagina("termos.html", "/termos.html");
    ["cliente", "profissional"].forEach((id) => {
      const p = document.getElementById(id).textContent;
      expect(p).toMatch(/exceto o que a lei manda guardar/);
      expect(p).toMatch(/atendimento continua para as outras partes/);
      expect(p).not.toMatch(/5 anos|não são apagados/);
    });
  });

  // foto-do-cliente-nos-termos (DEC-218)
  test("privacidade do cliente: a foto de perfil, quem a vê e a exclusão", () => {
    pagina("privacidade.html", "/privacidade.html");
    const c = document.getElementById("cliente").textContent;
    expect(c).toMatch(/Foto de perfil[^.]*opcional/);
    expect(c).toMatch(/profissional que atende e o dono da loja veem a sua foto/);
    expect(c).toMatch(/apagada ao excluir a conta/);
  });
});

// rascunho-dos-termos (DEC-351, DEC-352): responsável pessoa física, Asaas e a taxa do profissional.
describe("rascunho dos termos com o pagamento pelo app", () => {
  test("privacidade: o responsável é a pessoa física, sem CPF, e o Asaas está no compartilhamento", () => {
    pagina("privacidade.html", "/privacidade.html");
    ["cliente", "profissional"].forEach((id) => {
      const p = document.getElementById(id).textContent;
      expect(p).toMatch(/André Henrique de Oliveira Paulo, pessoa física/);
      expect(p).toMatch(/gateway de pagamento Asaas/);
      expect(p).not.toMatch(/Os Paulo/);
    });
  });

  test("termos: o cliente lê como paga e o profissional lê a taxa, a dívida e o CPF", () => {
    pagina("termos.html", "/termos.html");
    expect(document.getElementById("cliente").textContent).toMatch(/pelo gateway Asaas/);
    const p = document.getElementById("profissional").textContent;
    expect(p).toMatch(/Você escolhe quem paga as taxas/);
    expect(p).toMatch(/até R\$ 5,00 por serviço/);
    expect(p).toMatch(/CPF em até 7 dias/);
  });

  test.each(["cliente", "parceiro"])("artigo do preço (%s) não diz que o app nunca cobra do profissional", (t) => {
    pagina(`artigos/${t}/por-que-o-preco-muda.html`, `/artigos/${t}/por-que-o-preco-muda.html`);
    expect(document.body.textContent).not.toMatch(/nunca cobra do profissional/);
  });
});

// DEC-219: os artigos de exclusão seguem a Política (código aleatório, sem "usuário removido").
describe("artigos de excluir conta", () => {
  test.each(["cliente", "parceiro"])("%s: texto aleatório, foto apagada, sem 'usuário removido'", (t) => {
    pagina(`artigos/${t}/excluir-conta.html`, `/artigos/${t}/excluir-conta.html`);
    const c = document.body.textContent;
    expect(c).toMatch(/texto aleatório[^.]*não leva até você/);
    expect(c).toMatch(/foto é apagada/);
    expect(c).not.toMatch(/[Uu]suário removido|Não há retenção/);
  });
});
