// Artigos (site-novo-da-design, 30/11): assuntos à esquerda, "Nesta página" à direita (só os h2),
// caixa "Antes disso" (SUP-4), sumário no celular, Anterior/Próximo e "Este artigo ajudou?",
// com o voto no Backend (BAK voto-do-artigo).
(function () {
  "use strict";

  var VOTO = "https://vupth-backend-ia.onrender.com/support/articles/";

  // Artigo -> artigos de que ele depende (no mesmo público). Nome do arquivo sem .html.
  var ANTES = {
    cliente: {
      "entrar-na-conta": ["criar-conta"],
      "esqueci-a-senha": ["criar-conta"],
      "encontrar-uma-loja": ["entrar-na-conta"],
      "entrar-na-fila": ["criar-conta", "entrar-na-conta", "encontrar-uma-loja"],
      "acompanhar-a-vez": ["entrar-na-fila"],
      "mudar-minha-vez": ["entrar-na-fila"],
      "sair-da-fila": ["entrar-na-fila"],
      "solicitar-corte": ["entrar-na-conta", "encontrar-uma-loja"],
      "avaliar-atendimento": ["entrar-na-fila"],
      "atrasos": ["entrar-na-fila"],
      "multas": ["entrar-na-fila"],
      "nao-recebo-avisos": ["notificacoes"],
      "excluir-conta": ["entrar-na-conta"],
      "dados-pessoais": ["entrar-na-conta"],
    },
    parceiro: {
      "atender-a-fila": ["status-e-fila"],
      "adicionar-cliente": ["atender-a-fila"],
      "pedidos-de-encaixe": ["atender-a-fila"],
      "atrasos": ["atender-a-fila"],
      "refeicoes": ["status-e-fila"],
      "dono-profissionais": ["dono-loja-e-horario"],
      "relatorios-e-expediente": ["atender-a-fila"],
    },
  };

  var principal = document.querySelector("main.artigo[data-arquivo]");
  if (!principal) return;
  var publico = principal.getAttribute("data-publico") === "parceiro" ? "parceiro" : "cliente";
  var arquivo = principal.getAttribute("data-arquivo");
  var nome = arquivo.split("/").pop().replace(/\.html$/, "");

  function el(tag, attrs, filhos) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) {
      if (k === "texto") e.textContent = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    (filhos || []).forEach(function (f) { if (f) e.appendChild(typeof f === "string" ? document.createTextNode(f) : f); });
    return e;
  }
  function ico(nomeIco) {
    var ns = "http://www.w3.org/2000/svg";
    var s = document.createElementNS(ns, "svg");
    s.setAttribute("class", "ico ico-sm");
    s.setAttribute("aria-hidden", "true");
    var u = document.createElementNS(ns, "use");
    u.setAttribute("href", "#i-" + nomeIco);
    s.appendChild(u);
    return s;
  }
  function slug(t) {
    return t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  }

  var resumo = principal.querySelector(".resumo") || principal.querySelector("h1");
  var fim = principal.querySelector(".ajuda");
  function antesDoFim(e) {
    if (fim) fim.insertAdjacentElement("beforebegin", e);
    else principal.appendChild(e);
  }

  // "Antes disso": o título real entra quando o índice carregar.
  var antes = (ANTES[publico] || {})[nome] || [];
  var linksAntes = {};
  var ancora = resumo;
  if (antes.length) {
    var caixa = el("div", { class: "antes" }, [el("b", { texto: "Antes disso:" })]);
    antes.forEach(function (n) {
      var a = el("a", { href: "/artigos/" + publico + "/" + n + ".html", texto: n.replace(/-/g, " ") });
      linksAntes["artigos/" + publico + "/" + n + ".html"] = a;
      caixa.appendChild(a);
    });
    resumo.insertAdjacentElement("afterend", caixa);
    ancora = caixa;
  }

  // "Nesta página": só os h2 (o índice de passos ficava truncado).
  var itens = [], usados = {};
  Array.prototype.forEach.call(principal.querySelectorAll("h2"), function (h) {
    var txt = h.textContent.replace(/\s+/g, " ").trim();
    if (!txt) return;
    var id = h.id || slug(txt) || "secao";
    while (usados[id]) id += "-x";
    usados[id] = true;
    h.id = id;
    itens.push({ el: h, id: id, texto: txt });
  });
  var nesta = document.getElementById("nesta");
  var linksNesta = {};
  if (itens.length) {
    var lista = function () {
      return el("ul", {}, itens.map(function (i) { return el("li", {}, [el("a", { href: "#" + i.id, texto: i.texto })]); }));
    };
    if (nesta) {
      nesta.appendChild(el("h2", { texto: "Nesta página" }));
      var ul = lista();
      Array.prototype.forEach.call(ul.querySelectorAll("a"), function (a) { linksNesta[a.getAttribute("href").slice(1)] = a; });
      nesta.appendChild(ul);
    }
    var det = el("details", { class: "sumario-mobile" }, [el("summary", { texto: "Nesta página" }), lista()]);
    ancora.insertAdjacentElement("afterend", det);

    if ("IntersectionObserver" in window) {
      var obs = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          Object.keys(linksNesta).forEach(function (k) { linksNesta[k].classList.toggle("aqui", k === e.target.id); });
        });
      }, { rootMargin: "0px 0px -70% 0px" });
      itens.forEach(function (i) { obs.observe(i.el); });
    }
  }

  // "Este artigo ajudou?": o voto fica no aparelho e vai ao Backend; se a rede falhar, o voto local basta.
  var util = el("div", { class: "util" });
  var chave = "ajudou:" + publico + "/" + nome, votou = null;
  try { votou = localStorage.getItem(chave); } catch { /* sem armazenamento: segue sem */ }
  var pergunta = el("p", { texto: votou ? "Obrigado pelo retorno." : "Este artigo ajudou?" });
  util.appendChild(pergunta);
  if (!votou) {
    var votos = el("span", { class: "votos" });
    [["thumb-up", "Sim", "sim", "UP", "Ajudou"], ["thumb-down", "Não", "nao", "DOWN", "Não ajudou"]].forEach(function (v) {
      var b = el("button", { type: "button", class: "voto", "aria-label": v[4] }, [ico(v[0]), v[1]]);
      b.addEventListener("click", function () {
        try { localStorage.setItem(chave, v[2]); } catch { /* sem armazenamento: segue sem */ }
        try {
          fetch(VOTO + encodeURIComponent((publico + "-" + nome).slice(0, 80)) + "/vote", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ vote: v[3] }),
          }).catch(function () {});
        } catch { /* sem rede: o voto local basta */ }
        pergunta.textContent = "Obrigado pelo retorno.";
        votos.remove();
      });
      votos.appendChild(b);
    });
    util.appendChild(votos);
  }
  util.appendChild(el("a", { href: "/contato.html", texto: "Mande sua sugestão" }));
  var dt = new Date(document.lastModified);
  if (!isNaN(dt) && dt.getFullYear() > 2000) {
    util.appendChild(el("span", { class: "data", texto: "Atualizado em " + dt.toLocaleDateString("pt-BR") }));
  }
  antesDoFim(util);

  // Assuntos (à esquerda) e Anterior/Próximo: precisam do índice do público.
  fetch("/indice-" + publico + ".json").then(function (r) { return r.json(); }).then(function (lista) {
    var grupos = [], porNome = {}, ordem = [];
    lista.forEach(function (x) {
      var cat = x.categoria || "Outros";
      if (!porNome[cat]) { porNome[cat] = { nome: cat, itens: [] }; grupos.push(porNome[cat]); }
      porNome[cat].itens.push(x);
      if (linksAntes[x.arquivo]) linksAntes[x.arquivo].textContent = x.titulo;
    });
    grupos.forEach(function (g) { g.itens.forEach(function (x) { ordem.push({ x: x, cat: g.nome }); }); });

    var esq = document.getElementById("assuntos");
    if (esq) {
      esq.appendChild(el("h2", { texto: "Assuntos" }));
      grupos.forEach(function (g) {
        var aqui = g.itens.some(function (x) { return x.arquivo === arquivo; });
        var d = el("details", {}, [
          el("summary", {}, [g.nome, ico("chevron")]),
          el("ul", {}, g.itens.map(function (x) {
            var a = el("a", { href: "/" + x.arquivo, texto: x.titulo });
            if (x.arquivo === arquivo) { a.className = "aqui"; a.setAttribute("aria-current", "page"); }
            return el("li", {}, [a]);
          })),
        ]);
        d.open = aqui;
        esq.appendChild(d);
      });
    }

    var pos = -1;
    ordem.forEach(function (o, i) { if (o.x.arquivo === arquivo) pos = i; });
    if (pos < 0) return;
    var cartoes = el("div", { class: "cartoes" });
    function cartao(o, rotulo) {
      cartoes.appendChild(el("a", { class: "cartao " + (rotulo === "Anterior" ? "ant" : "prox"), href: "/" + o.x.arquivo }, [
        el("small", { texto: rotulo }), el("b", { texto: o.x.titulo }), el("span", { texto: o.cat }),
      ]));
    }
    if (pos > 0) cartao(ordem[pos - 1], "Anterior");
    if (pos < ordem.length - 1) cartao(ordem[pos + 1], "Próximo");
    util.insertAdjacentElement("beforebegin", cartoes);
  }).catch(function () {});
})();
