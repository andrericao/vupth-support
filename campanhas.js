// "Cupons e promoções" (SUP-10): lê GET /campaigns/active (público) e mostra por perfil.
// Tela do site-novo-da-design (30/11): pílulas por perfil e cartões; sem campanha, o aviso da Design.
// Campos conforme o Backend (backend.html, Solicitadas 15/10 16h15, 4a94610 + 2dd32f9).
// Ligada: o Backend já serve /campaigns/active em produção (cards-de-campanhas-ativas).
(function () {
  "use strict";
  var ENDPOINT = "https://vupth-backend-ia.onrender.com/campaigns/active";
  var ATIVO = true;

  var AUDIENCIA = { cliente: "CLIENT", profissional: "PROFESSIONAL", dono: "OWNER" };
  var DIAS = { MONDAY: "segunda", TUESDAY: "terça", WEDNESDAY: "quarta", THURSDAY: "quinta", FRIDAY: "sexta", SATURDAY: "sábado", SUNDAY: "domingo" };

  var aviso = document.getElementById("aviso");
  var lista = document.getElementById("lista");
  var todas = null; // null: a rota ainda não respondeu
  var escolhido = "cliente", falhou = false;

  // Sempre "R$ 53,90" e "R$ 1.234,56" (valor-em-reais-padronizado).
  function reais(v) {
    var n = Number(v), p = Math.abs(n).toFixed(2).split(".");
    return (n < 0 ? "-" : "") + "R$ " + p[0].replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "," + p[1];
  }

  function ganho(c) {
    var valor = c.value_percent != null ? c.value_percent + "%" : c.value_amount != null ? reais(c.value_amount) : "";
    if (!valor && c.type !== "FEE_WAIVER") return null;
    if (c.type === "DISCOUNT") return "Desconto de " + valor + " no corte";
    if (c.type === "FEE_WAIVER") return "Sem a taxa do app";
    if (c.type === "REFERRAL_BONUS") return valor + " por cliente indicado";
    return valor;
  }
  function data(iso) {
    var d = new Date(iso);
    return isNaN(d) ? null : d.toLocaleDateString("pt-BR");
  }
  function linha(rotulo, valor) {
    if (valor == null || valor === "") return null;
    var p = document.createElement("p");
    var b = document.createElement("b");
    b.textContent = rotulo + ": ";
    p.appendChild(b);
    p.appendChild(document.createTextNode(valor));
    return p;
  }
  function vazio() {
    var caixa = document.createElement("div");
    caixa.className = "nota campanha-vazia";
    var b = document.createElement("b");
    b.textContent = "Nenhuma campanha ativa para este perfil agora.";
    var p = document.createElement("p");
    p.textContent = "Quando houver, o cupom aparece aqui com as regras e a validade.";
    caixa.appendChild(b);
    caixa.appendChild(p);
    lista.appendChild(caixa);
  }
  function carregando() {
    var p = document.createElement("p");
    p.className = "vazio";
    p.textContent = "Carregando…";
    lista.appendChild(p);
  }
  function mostra(perfil) {
    escolhido = perfil;
    lista.textContent = "";
    Array.prototype.forEach.call(document.querySelectorAll("[data-perfil]"), function (b) {
      if (b.getAttribute("data-perfil") === perfil) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    });
    if (falhou) return;
    if (!todas) { carregando(); return; }
    var itens = todas.filter(function (c) { return !c.audience || c.audience === AUDIENCIA[perfil]; });
    if (!itens.length) { vazio(); return; }
    itens.forEach(function (c) {
      var card = document.createElement("article");
      card.className = "campanha";
      var h = document.createElement("h2");
      h.textContent = c.name;
      card.appendChild(h);
      var g = ganho(c);
      if (g) {
        var v = document.createElement("p");
        v.className = "valor";
        v.textContent = g;
        card.appendChild(v);
      }
      var dias = c.weekdays ? c.weekdays.split(",").map(function (d) { return DIAS[d.trim()] || d.trim(); }).join(", ") : null;
      var vagas = c.remaining_slots != null ? c.remaining_slots + (c.max_redemptions != null ? " de " + c.max_redemptions : "") : null;
      [
        linha("Regras", c.description),
        linha("Só para quem nunca cortou pelo app", c.new_clients_only ? "sim" : null),
        linha("Dias da semana", dias),
        linha("Válida até", c.ends_at ? data(c.ends_at) : null),
        linha("Vagas restantes", vagas),
        linha("Como participar", c.code ? "digite o cupom " + c.code + " no app (Perfil > Promoções)" : null),
      ].forEach(function (p) { if (p) card.appendChild(p); });
      lista.appendChild(card);
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll("[data-perfil]"), function (b) {
    b.addEventListener("click", function () { mostra(b.getAttribute("data-perfil")); });
  });

  function avisa(texto) { aviso.textContent = texto; aviso.hidden = false; }
  if (!ATIVO) {
    avisa("Os cupons e promoções ainda não estão disponíveis aqui. Volte em breve.");
    return;
  }
  mostra(escolhido);
  fetch(ENDPOINT).then(function (r) { return r.ok ? r.json() : Promise.reject(); })
    .then(function (d) { todas = Array.isArray(d) ? d : []; mostra(escolhido); })
    .catch(function () { falhou = true; mostra(escolhido); avisa("Não foi possível carregar os cupons e promoções agora."); });
})();
