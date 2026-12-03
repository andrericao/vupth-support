// Fale com a gente (DEC-59/60): POST /support/contact no Backend, com o campo-isca anti-robô (DEC-169).
// Tela do site-novo-da-design (30/11): "Ajuda rápida" antes do formulário, contador da mensagem
// e a confirmação no lugar do formulário quando a mensagem chega.
(function () {
  "use strict";
  var ENDPOINT = "https://vupth-backend-ia.onrender.com/support/contact";
  var INDICES = ["/indice-cliente.json", "/indice-parceiro.json"];

  var form = document.getElementById("form");
  if (!form) return;
  var aviso = document.getElementById("aviso");
  var confirmacao = document.getElementById("confirmacao");
  var nota = document.getElementById("aviso-dados");
  var msg = form.elements.mensagem;
  var contador = document.getElementById("contador");

  function avisa(texto, tipo) {
    aviso.textContent = texto;
    aviso.className = "aviso " + (tipo || "erro");
    aviso.hidden = false;
  }
  function conta() { if (contador) contador.textContent = msg.value.length + "/2000"; }

  // Link dos apps: contato.html?perfil=cliente&categoria=feedback já escolhe perfil e categoria.
  (function () {
    var q = new URLSearchParams(window.location.search);
    var perfil = (q.get("perfil") || "").toLowerCase();
    var categoria = (q.get("categoria") || "").toUpperCase();
    function escolhe(campo, valor) {
      for (var i = 0; i < campo.options.length; i++) {
        if (campo.options[i].value === valor) { campo.value = valor; return true; }
      }
      return false;
    }
    if (perfil) escolhe(form.elements.perfil, perfil);
    if (categoria && escolhe(form.elements.categoria, categoria) && categoria === "FEEDBACK" && !form.elements.assunto.value) {
      form.elements.assunto.value = "Feedback sobre o app";
    }
  })();

  msg.addEventListener("input", conta);

  function enviado() {
    form.reset();
    conta();
    aviso.hidden = true;
    form.hidden = true;
    if (nota) nota.hidden = true;
    if (!confirmacao) { avisa("Mensagem enviada. Respondemos por e-mail.", "ok"); form.hidden = false; return; }
    confirmacao.hidden = false;
    var outra = document.getElementById("outra");
    if (outra) outra.addEventListener("click", function () {
      confirmacao.hidden = true;
      form.hidden = false;
      if (nota) nota.hidden = false;
      form.elements.nome.focus();
    }, { once: true });
  }

  form.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var d = {};
    ["nome", "email", "perfil", "categoria", "assunto", "mensagem"].forEach(function (k) { d[k] = form.elements[k].value.trim(); });
    d.website = form.elements.website ? form.elements.website.value : ""; // campo-isca: sempre vazio para gente
    if (!d.nome || !d.email || !d.assunto || !d.mensagem) { avisa("Preencha nome, e-mail, assunto e mensagem."); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email)) { avisa("Confira o e-mail: é nele que você recebe a resposta."); return; }
    var botao = document.getElementById("enviar");
    botao.disabled = true;
    aviso.hidden = true;
    fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(d) })
      .then(function (r) {
        if (r.status === 204) enviado();
        else if (r.status === 422) avisa("Confira os campos e tente de novo.");
        else if (r.status === 429) {
          return r.json().catch(function () { return {}; }).then(function (j) {
            avisa(j && j.code === "SUPPORT_DAILY_LIMIT"
              ? "Você chegou ao limite de mensagens de hoje. Tente amanhã."
              : "Muitas mensagens em pouco tempo. Tente mais tarde.");
          });
        }
        else avisa("Não foi possível enviar agora. Tente de novo em instantes.");
      })
      .catch(function () { avisa("Sem conexão. Tente de novo."); })
      .then(function () { botao.disabled = false; });
  });

  // ---------- Ajuda rápida (do protótipo): tópicos prontos e uma busca curta nos artigos ----------
  var TOPICOS = [
    { rotulo: "Entrar na fila", texto: "Para entrar, escolha a loja e o serviço, confira o total e o início estimado e confirme. Para sair ou mudar de lugar, use a tela da fila.",
      artigos: ["artigos/cliente/entrar-na-fila.html", "artigos/cliente/sair-da-fila.html", "artigos/cliente/mudar-minha-vez.html"] },
    { rotulo: "Multa e atraso", texto: "A multa depende de quanto falta para o início e do número de atrasos. Os valores e as regras estão nos artigos:",
      artigos: ["artigos/cliente/multas.html", "artigos/cliente/atrasos.html"] },
    { rotulo: "Não recebo os avisos", texto: "Confira se as notificações estão ligadas no celular e dentro do app. O passo a passo está aqui:",
      artigos: ["artigos/cliente/nao-recebo-avisos.html", "artigos/cliente/notificacoes.html"] },
    { rotulo: "Conta e senha", texto: "Dá para trocar a senha, editar os dados ou excluir a conta no Perfil. Comece por:",
      artigos: ["artigos/cliente/esqueci-a-senha.html", "artigos/cliente/dados-pessoais.html", "artigos/cliente/excluir-conta.html"] },
    { rotulo: "Atender a fila", texto: "Para chamar o próximo, pausar ou finalizar um atendimento, use a tela da fila do app do profissional. O passo a passo está em:",
      artigos: ["artigos/parceiro/atender-a-fila.html", "artigos/parceiro/status-e-fila.html"] },
    { rotulo: "Pagamento e preço", texto: "O valor inclui as taxas do app; o artigo mostra como o preço é montado e por que ele muda. Veja:",
      artigos: ["artigos/cliente/como-o-valor-e-calculado.html", "artigos/cliente/por-que-o-preco-muda.html"] },
  ];
  var PARADAS = ("de da do das dos que para com sem por uma um meu minha meus minhas nao no na nos os as em sobre " +
    "como quando onde porque quero preciso estou tem ter foi ser").split(" ");

  var topicos = document.querySelector("[data-assistente-topicos]");
  var busca = document.querySelector("[data-assistente-form]");
  var campo = document.querySelector("[data-assistente-campo]");
  var resposta = document.querySelector("[data-assistente-resposta]");
  if (!topicos || !busca || !campo || !resposta) return;

  var artigos = [];
  function normalizar(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
  Promise.all(INDICES.map(function (u) {
    return fetch(u).then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
  })).then(function (listas) {
    artigos = [].concat.apply([], listas).map(function (a) {
      a._titulo = normalizar(a.titulo);
      a._palavras = normalizar((a.palavras || []).join(" "));
      a._resumo = normalizar(a.resumo);
      return a;
    });
  });

  function linkDe(arq) {
    var a = artigos.filter(function (x) { return x.arquivo === arq; })[0];
    if (!a) return null;
    var el = document.createElement("a");
    el.href = "/" + a.arquivo;
    el.target = "_blank";
    el.rel = "noopener";
    el.textContent = a.titulo;
    var span = document.createElement("span");
    span.textContent = a.resumo;
    el.appendChild(span);
    return el;
  }

  // "Ainda preciso de ajuda": leva a dúvida para o formulário.
  function pedir(texto) {
    form.elements.assunto.value = (texto || "").trim().slice(0, 120);
    form.elements.categoria.value = "DUVIDA";
    var n = resposta.querySelector(".assistente-nota");
    n.textContent = "Levei a sua dúvida para o formulário abaixo.";
    n.className = "assistente-nota ok";
    n.hidden = false;
    if (form.scrollIntoView) form.scrollIntoView({ behavior: "smooth", block: "start" });
    form.elements.mensagem.focus({ preventScroll: true });
  }

  function mostra(texto, arquivos, pedirTexto, rotulo) {
    resposta.textContent = "";
    var p = document.createElement("p");
    p.textContent = texto;
    resposta.appendChild(p);
    var links = document.createElement("div");
    links.className = "assistente-links";
    arquivos.forEach(function (arq) { var a = linkDe(arq); if (a) links.appendChild(a); });
    if (links.children.length) resposta.appendChild(links);
    var b = document.createElement("button");
    b.type = "button";
    b.className = "botao ghost assistente-pedir";
    b.textContent = rotulo || "Ainda preciso de ajuda";
    b.addEventListener("click", function () { pedir(pedirTexto); });
    resposta.appendChild(b);
    var n = document.createElement("p");
    n.className = "assistente-nota";
    n.hidden = true;
    resposta.appendChild(n);
    resposta.hidden = false;
  }

  function solta() {
    Array.prototype.forEach.call(topicos.querySelectorAll(".assistente-topico"), function (b) { b.setAttribute("aria-pressed", "false"); });
  }

  TOPICOS.forEach(function (t) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "pilula assistente-topico";
    b.setAttribute("aria-pressed", "false");
    b.textContent = t.rotulo;
    b.addEventListener("click", function () {
      solta();
      b.setAttribute("aria-pressed", "true");
      campo.value = "";
      mostra(t.texto, t.artigos, "Ajuda: " + t.rotulo);
    });
    topicos.appendChild(b);
  });

  busca.addEventListener("submit", function (ev) {
    ev.preventDefault();
    var q = campo.value.trim();
    if (!q) { campo.focus(); return; }
    solta();
    var termos = normalizar(q).split(/\s+/).filter(function (t) { return t.length > 2 && PARADAS.indexOf(t) < 0; });
    var achados = artigos.map(function (a) {
      var p = 0;
      termos.forEach(function (t) {
        if (a._titulo.indexOf(t) >= 0) p += 3;
        else if (a._palavras.indexOf(t) >= 0) p += 2;
        else if (a._resumo.indexOf(t) >= 0) p += 1;
      });
      return { a: a, p: p };
    }).filter(function (x) { return x.p > 0; }).sort(function (x, y) { return y.p - x.p; }).slice(0, 3);
    if (!achados.length) {
      mostra("Não achei nada com essas palavras. Tente “multa”, “fila” ou “senha”.", [], q, "Fale com a gente");
      return;
    }
    mostra("Encontrei estes assuntos:", achados.map(function (x) { return x.a.arquivo; }), q, "Falar com a gente");
  });
})();
