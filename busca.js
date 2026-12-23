// Suporte Vupth — início e páginas de perfil (site-novo-da-design, 30/11): perfis, assuntos frequentes,
// filtros por tipo e a busca no navegador sobre os índices dos artigos (site-de-suporte, André 11/10).
// Cada equipe mantém o seu índice; a busca junta os dois.
(function () {
  "use strict";

  var INDICES = ["/indice-cliente.json", "/indice-parceiro.json"];
  // artigos-por-recurso: só aparecem os artigos que o Backend lista como visíveis (sem resposta = ocultos).
  var INDICE_RECURSOS = "/indice-recursos.json";
  var RECURSOS = "https://vupth-backend-ia.onrender.com/features/articles";

  // home-por-perfil (SUP-12): /cliente, /profissional e /dono têm página própria; o tipo vem do
  // caminho (/cliente/regulamentos, pelo _redirects) ou de ?tipo=, para os apps linkarem direto.
  var PERFIS = [
    { id: "cliente", nome: "Cliente", resumo: "Entrar na fila, agendar, atrasos e a sua conta.", icone: "user" },
    { id: "profissional", nome: "Profissional", resumo: "Atender a fila, status, encaixes e o seu perfil.", icone: "scissors" },
    { id: "dono", nome: "Dono", resumo: "A loja, o horário, os profissionais e os relatórios.", icone: "store" },
  ];
  var TIPOS = [
    { id: "passo-a-passo", nome: "Passo a passo" },
    { id: "regulamentos", nome: "Regulamentos" },
    { id: "ajuda", nome: "Ajuda" },
  ];
  // Categoria do índice que não é passo a passo.
  var TIPO_DA_CATEGORIA = { "Atrasos e multas": "regulamentos", "Problemas comuns": "ajuda", "Notificações": "ajuda" };
  var REGULAMENTO_DO_PARCEIRO = { "artigos/parceiro/atrasos.html": true };

  // A ordem das categorias dentro de cada perfil.
  var CATEGORIAS = [
    "Primeiros passos", "Entrar na fila", "Agendar", "Atrasos e multas", "Notificações", "Conta e senha",
    "Problemas comuns", "Fila e status", "Atender", "Encaixes", "Seu perfil", "Relatórios", "Dono da loja", "Conta",
  ];
  // Assuntos frequentes do início (os do protótipo da Design).
  var FREQUENTES = [
    "artigos/cliente/entrar-na-fila.html",
    "artigos/cliente/multas.html",
    "artigos/cliente/sair-da-fila.html",
    "artigos/cliente/acompanhar-a-vez.html",
    "artigos/parceiro/atender-a-fila.html",
    "artigos/parceiro/chave-pix.html",
  ];

  var artigos = [];

  function normalizar(texto) {
    return String(texto || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  }
  function categoriaDe(a) { return a.categoria || "Problemas comuns"; }

  // O índice do Partner serve o profissional e o dono; "perfis" no JSON manda.
  function perfisDe(a) {
    if (a.perfis) return a.perfis;
    if (a.publico !== "parceiro") return ["cliente"];
    return a.categoria === "Dono da loja" ? ["dono"] : ["profissional"];
  }
  function tipoDe(a) {
    if (a.tipo) return a.tipo;
    if (REGULAMENTO_DO_PARCEIRO[a.arquivo]) return "regulamentos";
    return TIPO_DA_CATEGORIA[categoriaDe(a)] || "passo-a-passo";
  }
  function prepara(a) {
    a._perfis = perfisDe(a);
    a._tipo = tipoDe(a);
    a._titulo = normalizar(a.titulo);
    a._palavras = normalizar((a.palavras || []).join(" "));
    a._resumo = normalizar(a.resumo);
    return a;
  }
  function perfilDe(id) { return PERFIS.filter(function (p) { return p.id === id; })[0] || null; }

  // Perfil: o da página (data-perfil) ou o do caminho; tipo: o do caminho ou ?tipo=.
  function rota() {
    var partes = location.pathname.split("/").filter(Boolean);
    var q = new URLSearchParams(location.search);
    var perfil = perfilDe(document.body.getAttribute("data-perfil") || q.get("perfil") || partes[0]);
    var t = q.get("tipo") || partes[1];
    var tipo = perfil && TIPOS.filter(function (x) { return x.id === t; })[0] || null;
    return { perfil: perfil, tipo: tipo };
  }
  function href(perfil, tipo) { return "/" + perfil.id + "/" + (tipo ? tipo.id : ""); }

  function el(tag, attrs, filhos) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) {
      if (k === "texto") e.textContent = attrs[k];
      else e.setAttribute(k, attrs[k]);
    }
    (filhos || []).forEach(function (f) { if (f) e.appendChild(typeof f === "string" ? document.createTextNode(f) : f); });
    return e;
  }
  function ico(nome) {
    var ns = "http://www.w3.org/2000/svg";
    var s = document.createElementNS(ns, "svg");
    s.setAttribute("class", "ico");
    s.setAttribute("aria-hidden", "true");
    var u = document.createElementNS(ns, "use");
    u.setAttribute("href", "#i-" + nome);
    s.appendChild(u);
    return s;
  }

  // Todo termo precisa aparecer em algum lugar; o título pesa mais que as palavras-chave,
  // que pesam mais que o resumo.
  function pontua(a, termos) {
    var total = 0;
    for (var i = 0; i < termos.length; i++) {
      var t = termos[i], p = 0;
      if (a._titulo.indexOf(t) >= 0) p += 3;
      if (a._palavras.indexOf(t) >= 0) p += 2;
      if (a._resumo.indexOf(t) >= 0) p += 1;
      if (p === 0) return 0;
      total += p;
    }
    return total;
  }

  // "Você quis dizer…": vocabulário dos índices + distância de edição (SUP-3).
  function distancia(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 99;
    var prev = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      var cur = [i];
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prev = cur;
    }
    return prev[b.length];
  }
  function sugestao(termos) {
    var vocab = {};
    artigos.forEach(function (a) {
      (a._titulo + " " + a._palavras + " " + a._resumo).split(/[^a-z0-9]+/).forEach(function (w) {
        if (w.length > 2) vocab[w] = true;
      });
    });
    var palavras = Object.keys(vocab), mudou = false;
    var novos = termos.map(function (t) {
      if (vocab[t]) return t;
      var limite = t.length > 5 ? 2 : 1, melhor = t, dm = limite + 1;
      palavras.forEach(function (w) {
        var d = distancia(t, w);
        if (d < dm) { dm = d; melhor = w; }
      });
      if (melhor !== t) mudou = true;
      return melhor;
    });
    return mudou ? novos.join(" ") : null;
  }

  // Enquanto há busca, some o conteúdo da página (perfis, frequentes, filtros e categorias).
  function esconde(sim) {
    ["home-conteudo", "categorias", "filtros"].forEach(function (id) {
      var e = document.getElementById(id);
      if (e) e.hidden = sim;
    });
  }

  function itemDoResultado(a) {
    var nomes = a._perfis.map(function (id) { return perfilDe(id).nome; }).join(" e ");
    var link = el("a", { href: "/" + a.arquivo, texto: a.titulo });
    return el("li", {}, [
      el("span", { class: "ico-box" }, [ico("file")]),
      el("div", {}, [
        link,
        el("span", { class: "selo", texto: nomes }),
        a.parcial ? el("span", { class: "selo", texto: "Em liberação" }) : null,
        el("p", { texto: a.resumo }),
      ]),
    ]);
  }

  function busca(consulta) {
    var bloco = document.getElementById("resultados-bloco");
    var lista = document.getElementById("resultados");
    var termos = normalizar(consulta).split(/\s+/).filter(function (t) { return t.length > 1; });
    if (!termos.length) {
      bloco.hidden = true;
      esconde(false);
      return;
    }
    var r = rota();
    var achados = artigos
      .filter(function (a) { return !r.perfil || a._perfis.indexOf(r.perfil.id) >= 0; })
      .map(function (a) { return { a: a, p: pontua(a, termos) }; })
      .filter(function (x) { return x.p > 0; })
      .sort(function (x, y) { return y.p - x.p; });

    lista.textContent = "";
    var q = consulta.trim();
    document.getElementById("resultados-titulo").textContent = achados.length
      ? achados.length + (achados.length === 1 ? " resultado" : " resultados") + " para “" + q + "”"
      : "Nada encontrado para “" + q + "”";
    esconde(true);
    bloco.hidden = false;

    if (!achados.length) {
      var sug = sugestao(termos);
      var caixa = el("li", { class: "sugestao" });
      if (sug) {
        var b = el("button", { type: "button", class: "botao", texto: "Buscar por “" + sug + "”" });
        b.addEventListener("click", function () {
          var campo = document.getElementById("busca");
          campo.value = sug;
          campo.focus();
          busca(sug);
        });
        caixa.appendChild(el("p", {}, ["Você quis dizer ", el("b", { texto: sug }), "?"]));
        caixa.appendChild(b);
      } else {
        caixa.appendChild(el("p", { texto: "Não achamos esse assunto. Tente outras palavras, como “fila”, “agendar” ou “senha”." }));
        caixa.appendChild(el("a", { class: "botao secundario", href: "/contato.html", texto: "Fale com a gente" }));
      }
      caixa.appendChild(el("p", { class: "sem-resultado", texto: "Se preferir, conte o que aconteceu para a nossa equipe." }));
      lista.appendChild(caixa);
      return;
    }

    if (r.perfil) {
      achados.forEach(function (x) { lista.appendChild(itemDoResultado(x.a)); });
      return;
    }
    [
      { nome: "Cliente", itens: achados.filter(function (x) { return x.a._perfis.indexOf("cliente") >= 0; }) },
      { nome: "Profissional e dono", itens: achados.filter(function (x) { return x.a._perfis.indexOf("cliente") < 0; }) },
    ].forEach(function (g) {
      if (!g.itens.length) return;
      lista.appendChild(el("li", { class: "grupo" }, [el("span", { texto: g.nome })]));
      g.itens.forEach(function (x) { lista.appendChild(itemDoResultado(x.a)); });
    });
  }

  function mostraInicio() {
    var perfis = document.getElementById("perfis-lista");
    if (perfis) {
      PERFIS.forEach(function (p) {
        perfis.appendChild(el("a", { class: "perfil", href: href(p) }, [
          el("span", { class: "avatar" }, [ico(p.icone)]),
          el("div", {}, [el("h3", { texto: p.nome }), el("p", { texto: p.resumo })]),
          el("span", { class: "chev" }, [ico("chevron")]),
        ]));
      });
    }
    var freq = document.getElementById("frequentes-lista");
    if (freq) {
      FREQUENTES.forEach(function (arq) {
        var a = artigos.filter(function (x) { return x.arquivo === arq; })[0];
        if (!a) return;
        freq.appendChild(el("a", { class: "artigo-card", href: "/" + a.arquivo }, [
          el("span", { class: "ico-box" }, [ico("file")]),
          el("div", {}, [el("h3", { texto: a.titulo }), el("span", { texto: a.resumo })]),
        ]));
      });
    }
  }

  function mostraPerfil(r) {
    var filtros = document.getElementById("filtros");
    var cats = document.getElementById("categorias");
    var titulo = document.querySelector(".abertura h1");
    if (titulo) titulo.textContent = r.perfil.nome + (r.tipo ? ": " + r.tipo.nome.toLowerCase() : "");
    document.title = (r.tipo ? r.tipo.nome + " · " : "") + r.perfil.nome + " · Suporte Vupth";

    var doPerfil = artigos.filter(function (a) { return a._perfis.indexOf(r.perfil.id) >= 0; });
    if (filtros) {
      filtros.textContent = "";
      [{ id: null, nome: "Todos" }].concat(TIPOS).forEach(function (t) {
        if (t.id && !doPerfil.some(function (a) { return a._tipo === t.id; })) return;
        var ativo = (r.tipo ? r.tipo.id : null) === t.id;
        var a = el("a", { class: "pilula", href: href(r.perfil, t.id && t), texto: t.nome });
        if (ativo) a.setAttribute("aria-current", "page");
        filtros.appendChild(a);
      });
      filtros.appendChild(el("a", { class: "pilula", href: "/campanhas.html", texto: "Cupons e promoções" }));
    }

    if (!cats) return;
    cats.textContent = "";
    var mostrar = doPerfil.filter(function (a) { return !r.tipo || a._tipo === r.tipo.id; });
    var algum = false;
    CATEGORIAS.forEach(function (nome) {
      var daCategoria = mostrar.filter(function (a) { return categoriaDe(a) === nome; });
      if (!daCategoria.length) return;
      algum = true;
      cats.appendChild(el("div", { class: "categoria" }, [
        el("h3", { texto: nome }),
        el("ul", {}, daCategoria.map(function (a) {
          return el("li", {}, [el("a", { href: "/" + a.arquivo }, [el("span", { texto: a.titulo }), ico("chevron")])]);
        })),
      ]));
    });
    if (!algum) cats.appendChild(el("p", { class: "vazio", texto: "Nada aqui neste filtro." }));
  }

  // Sem resposta, com erro ou fora do formato: lista vazia.
  function le(url) {
    return fetch(url).then(function (r) { return r.ok ? r.json() : []; })
      .then(function (d) { return Array.isArray(d) ? d : []; })
      .catch(function () { return []; });
  }

  function inicia() {
    var campo = document.getElementById("busca");
    var r = rota(), pronto = false;
    var visiveis = le(RECURSOS); // já acorda o Backend, sem segurar a página
    var recursos = le(INDICE_RECURSOS);

    Promise.all(INDICES.map(le)).then(function (listas) {
      artigos = [].concat.apply([], listas).map(prepara);
      pronto = true;
      if (r.perfil) mostraPerfil(r);
      else mostraInicio();
      var q = new URLSearchParams(location.search).get("q");
      if (q && !campo.value) campo.value = q;
      if (campo.value) busca(campo.value); // também o que foi digitado durante a carga
      return Promise.all([recursos, visiveis]);
    }).then(function (d) {
      // Os artigos de recurso entram quando o Backend responder: ele pode levar perto de 1 minuto.
      var novos = d[0].filter(function (a) {
        var v = d[1].filter(function (x) { return x.article_path === a.recurso; })[0];
        if (v) a.parcial = v.release !== "ALL";
        return v;
      });
      if (!novos.length) return;
      artigos = artigos.concat(novos.map(prepara));
      if (r.perfil) mostraPerfil(r);
      if (campo.value) busca(campo.value);
    });
    campo.addEventListener("input", function () { if (pronto) busca(campo.value); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", inicia);
  else inicia();
})();
