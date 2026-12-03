const { pagina, roda, indice, fetchFalso, espera } = require("./ajuda");

function preenche(valores) {
  const f = document.getElementById("form");
  Object.keys(valores).forEach((k) => { f.elements[k].value = valores[k]; });
  return f;
}
const completo = { nome: "Ana", email: "ana@x.com", assunto: "Oi", mensagem: "Olá" };
const envia = () => document.getElementById("form").dispatchEvent(new Event("submit", { cancelable: true }));
const aviso = () => document.getElementById("aviso");
const INDICES = { "indice-cliente": indice("indice-cliente.json"), "indice-parceiro": indice("indice-parceiro.json") };

describe("contato (site-novo-da-design)", () => {
  test("link do app pré-seleciona perfil, categoria e assunto do feedback", () => {
    pagina("contato.html", "/contato.html?perfil=profissional&categoria=feedback");
    fetchFalso({});
    roda("contato.js");
    const f = document.getElementById("form");
    expect(f.elements.perfil.value).toBe("profissional");
    expect(f.elements.categoria.value).toBe("FEEDBACK");
    expect(f.elements.assunto.value).toBe("Feedback sobre o app");
  });

  test("avisa para não escrever CPF, senha ou cartão e diz para que serve o nome e o e-mail (LGPD, DEC-204)", () => {
    pagina("contato.html", "/contato.html");
    const t = document.getElementById("aviso-dados").textContent;
    expect(t).toMatch(/CPF, senha ou dados de cartão/);
    expect(t).toMatch(/só para responder/);
  });

  test("categoria Privacidade e meus dados, também pelo link (LGPD, aceita pelo Backend)", () => {
    pagina("contato.html", "/contato.html?categoria=privacidade");
    fetchFalso({});
    roda("contato.js");
    const f = document.getElementById("form");
    const op = Array.from(f.elements.categoria.options).find((o) => o.value === "PRIVACIDADE");
    expect(op.textContent).toBe("Privacidade e meus dados");
    expect(f.elements.categoria.value).toBe("PRIVACIDADE");
    expect(f.elements.assunto.value).toBe("");
  });

  test("valores desconhecidos na URL são ignorados", () => {
    pagina("contato.html", "/contato.html?perfil=xyz&categoria=nada");
    fetchFalso({});
    roda("contato.js");
    const f = document.getElementById("form");
    expect(f.elements.perfil.value).toBe("cliente");
    expect(f.elements.categoria.value).toBe("DUVIDA");
    expect(f.elements.assunto.value).toBe("");
  });

  test("categoria da URL que não é feedback não preenche o assunto", () => {
    pagina("contato.html", "/contato.html?categoria=problema");
    fetchFalso({});
    roda("contato.js");
    expect(document.getElementById("form").elements.categoria.value).toBe("PROBLEMA");
    expect(document.getElementById("form").elements.assunto.value).toBe("");
  });

  test("o contador acompanha a mensagem", () => {
    pagina("contato.html", "/contato.html");
    fetchFalso({});
    roda("contato.js");
    const m = document.getElementById("form").elements.mensagem;
    m.value = "abc";
    m.dispatchEvent(new Event("input"));
    expect(document.getElementById("contador").textContent).toBe("3/2000");
  });

  test("campos vazios: pede para preencher e não envia", () => {
    pagina("contato.html", "/contato.html");
    fetchFalso({});
    roda("contato.js");
    preenche({ nome: "Ana" });
    envia();
    expect(aviso().textContent).toBe("Preencha nome, e-mail, assunto e mensagem.");
    expect(aviso().hidden).toBe(false);
    expect(aviso().className).toBe("aviso erro");
    expect(fetch).not.toHaveBeenCalledWith(expect.stringMatching(/support\/contact/), expect.anything());
  });

  test("e-mail inválido: pede para conferir e não envia", () => {
    pagina("contato.html", "/contato.html");
    fetchFalso({});
    roda("contato.js");
    preenche({ ...completo, email: "ana" });
    envia();
    expect(aviso().textContent).toMatch(/Confira o e-mail/);
  });

  test("204: o formulário dá lugar à confirmação; 'Enviar outra' volta", async () => {
    pagina("contato.html", "/contato.html");
    fetchFalso({ "/support/contact": { status: 204 } });
    roda("contato.js");
    preenche(completo);
    envia();
    await espera();
    expect(document.getElementById("form").hidden).toBe(true);
    expect(document.getElementById("confirmacao").hidden).toBe(false);
    expect(document.getElementById("aviso-dados").hidden).toBe(true);
    expect(document.getElementById("form").elements.nome.value).toBe("");
    document.getElementById("outra").click();
    expect(document.getElementById("form").hidden).toBe(false);
    expect(document.getElementById("confirmacao").hidden).toBe(true);
    expect(document.getElementById("aviso-dados").hidden).toBe(false);
  });

  test("204 sem o bloco de confirmação: avisa no lugar", async () => {
    pagina("contato.html", "/contato.html");
    document.getElementById("confirmacao").remove();
    fetchFalso({ "/support/contact": { status: 204 } });
    roda("contato.js");
    preenche(completo);
    envia();
    await espera();
    expect(aviso().textContent).toBe("Mensagem enviada. Respondemos por e-mail.");
    expect(aviso().className).toBe("aviso ok");
    expect(document.getElementById("form").hidden).toBe(false);
  });

  test.each([
    [422, "Confira os campos e tente de novo."],
    [429, "Muitas mensagens em pouco tempo. Tente mais tarde."],
    [500, "Não foi possível enviar agora. Tente de novo em instantes."],
  ])("resposta %i do Backend", async (status, texto) => {
    pagina("contato.html", "/contato.html");
    fetchFalso({ "/support/contact": { status } });
    roda("contato.js");
    preenche({ ...completo, categoria: "PAGAMENTO" });
    envia();
    await espera();
    const [url, op] = fetch.mock.calls.find(([u]) => /support\/contact/.test(u));
    expect(url).toMatch(/\/support\/contact$/);
    expect(JSON.parse(op.body)).toMatchObject({ nome: "Ana", categoria: "PAGAMENTO", perfil: "cliente" });
    expect(aviso().textContent).toBe(texto);
    expect(document.getElementById("enviar").disabled).toBe(false);
    expect(document.getElementById("form").hidden).toBe(false);
  });

  test("envia o campo-isca website vazio", async () => {
    pagina("contato.html", "/contato.html");
    fetchFalso({ "/support/contact": { status: 204 } });
    roda("contato.js");
    preenche(completo);
    envia();
    await espera();
    const [, op] = fetch.mock.calls.find(([u]) => /support\/contact/.test(u));
    expect(JSON.parse(op.body).website).toBe("");
  });

  test("o campo-isca fica fora da tela", () => {
    pagina("contato.html", "/contato.html");
    const isca = document.querySelector('input[name="website"]');
    expect(isca.closest(".isca").getAttribute("aria-hidden")).toBe("true");
    expect(isca.tabIndex).toBe(-1);
  });

  test("429 SUPPORT_DAILY_LIMIT mostra a frase do limite diário", async () => {
    pagina("contato.html", "/contato.html");
    fetchFalso({ "/support/contact": { status: 429, corpo: { code: "SUPPORT_DAILY_LIMIT" } } });
    roda("contato.js");
    preenche(completo);
    envia();
    await espera();
    expect(aviso().textContent).toBe("Você chegou ao limite de mensagens de hoje. Tente amanhã.");
  });

  test("sem conexão", async () => {
    pagina("contato.html", "/contato.html");
    fetchFalso({});
    roda("contato.js");
    preenche(completo);
    envia();
    await espera();
    expect(aviso().textContent).toBe("Sem conexão. Tente de novo.");
  });

  test("página sem formulário é ignorada", () => {
    pagina("index.html", "/");
    fetchFalso({});
    roda("contato.js");
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("ajuda rápida do contato", () => {
  async function abre() {
    pagina("contato.html", "/contato.html");
    fetchFalso(INDICES);
    roda("contato.js");
    await espera();
  }
  const resposta = () => document.querySelector("[data-assistente-resposta]");
  function pergunta(t) {
    document.querySelector("[data-assistente-campo]").value = t;
    document.querySelector("[data-assistente-form]").dispatchEvent(new Event("submit", { cancelable: true }));
  }

  test("seis tópicos; o clique mostra o texto e os artigos", async () => {
    await abre();
    const topicos = document.querySelectorAll(".assistente-topico");
    expect(topicos.length).toBe(6);
    topicos[1].click();
    expect(topicos[1].getAttribute("aria-pressed")).toBe("true");
    expect(resposta().hidden).toBe(false);
    expect(resposta().querySelectorAll(".assistente-links a").length).toBe(2);
    expect(resposta().querySelector(".assistente-links a").getAttribute("href")).toBe("/artigos/cliente/multas.html");
  });

  test("'Ainda preciso de ajuda' leva a dúvida para o formulário", async () => {
    await abre();
    document.querySelectorAll(".assistente-topico")[0].click();
    resposta().querySelector(".assistente-pedir").click();
    const f = document.getElementById("form");
    expect(f.elements.assunto.value).toBe("Ajuda: Entrar na fila");
    expect(f.elements.categoria.value).toBe("DUVIDA");
    const nota = resposta().querySelector(".assistente-nota");
    expect(nota.hidden).toBe(false);
    expect(nota.textContent).toMatch(/formulário/);
  });

  test("a busca acha até três artigos", async () => {
    await abre();
    document.querySelectorAll(".assistente-topico")[0].click();
    pergunta("multa de atraso");
    expect(document.querySelector(".assistente-topico[aria-pressed='true']")).toBeNull();
    const links = resposta().querySelectorAll(".assistente-links a");
    expect(links.length).toBeGreaterThan(0);
    expect(links.length).toBeLessThanOrEqual(3);
    expect(resposta().querySelector(".assistente-pedir").textContent).toBe("Falar com a gente");
  });

  test("sem achado: oferece o formulário com o texto digitado", async () => {
    await abre();
    pergunta("zzzz qqqq");
    expect(resposta().querySelector("p").textContent).toMatch(/Não achei/);
    resposta().querySelector(".assistente-pedir").click();
    expect(document.getElementById("form").elements.assunto.value).toBe("zzzz qqqq");
  });

  test("só palavras vazias também não acham", async () => {
    await abre();
    pergunta("de um");
    expect(resposta().querySelector("p").textContent).toMatch(/Não achei/);
  });

  test("campo vazio não busca", async () => {
    await abre();
    pergunta("   ");
    expect(resposta().hidden).toBe(true);
  });

  test("índice fora do ar: o tópico mostra só o texto", async () => {
    pagina("contato.html", "/contato.html");
    fetchFalso({ "indice-cliente": { status: 500 } });
    roda("contato.js");
    await espera();
    document.querySelectorAll(".assistente-topico")[0].click();
    expect(resposta().querySelector(".assistente-links")).toBeNull();
    expect(resposta().querySelector("p").textContent).toMatch(/Para entrar/);
  });

  test("sem o bloco da ajuda rápida, o formulário segue", () => {
    pagina("contato.html", "/contato.html");
    document.getElementById("ajuda-rapida").remove();
    fetchFalso({});
    roda("contato.js");
    expect(document.querySelectorAll(".assistente-topico").length).toBe(0);
  });
});

describe("sem explicação de servidor acordando", () => {
  test("o site não menciona 'preparando servidor'", () => {
    const fs = require("fs");
    const path = require("path");
    const raiz = path.resolve(__dirname, "..");
    const achados = [];
    (function varre(dir) {
      fs.readdirSync(dir, { withFileTypes: true }).forEach((e) => {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) { if (!["node_modules", ".git", "coverage", "tests"].includes(e.name)) varre(p); return; }
        if (/\.(html|js|json)$/.test(e.name) && e.name !== "package-lock.json" && /preparando servidor|servidor (dorme|est[aá] acordando)/i.test(fs.readFileSync(p, "utf8"))) achados.push(path.relative(raiz, p));
      });
    })(raiz);
    expect(achados).toEqual([]);
  });
});
