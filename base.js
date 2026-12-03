// Base de todas as páginas (site-novo-da-design, 30/11): os ícones do protótipo da Design, o botão de tema
// (DEC-241: segue o aparelho até a pessoa escolher; a escolha fica no aparelho) e o atalho "/" da busca.
// O tema guardado já é aplicado no <head>, antes de pintar (tema-claro-sem-piscar).
(function () {
  "use strict";
  var CHAVE = "vupth-tema";
  var SPRITE = `
  <svg class="sprite" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <symbol id="i-search" viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.6-3.6"/></symbol>
    <symbol id="i-chevron" viewBox="0 0 24 24"><path d="m9 18 6-6-6-6"/></symbol>
    <symbol id="i-back" viewBox="0 0 24 24"><path d="M19 12H5"/><path d="m12 19-7-7 7-7"/></symbol>
    <symbol id="i-user" viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></symbol>
    <symbol id="i-scissors" viewBox="0 0 24 24"><circle cx="6" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M20 4 8.1 15.9M8.1 8.1 20 20"/></symbol>
    <symbol id="i-store" viewBox="0 0 24 24"><path d="M3 9.5 4.6 4h14.8L21 9.5"/><path d="M4 9.5V20h16V9.5"/><path d="M9.5 20v-6h5v6"/><path d="M3 9.5c0 1.5 1.3 2.8 3 2.8s3-1.3 3-2.8c0 1.5 1.3 2.8 3 2.8s3-1.3 3-2.8c0 1.5 1.3 2.8 3 2.8s3-1.3 3-2.8"/></symbol>
    <symbol id="i-mail" viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></symbol>
    <symbol id="i-message" viewBox="0 0 24 24"><path d="M21 15a3 3 0 0 1-3 3H8l-5 3V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3z"/></symbol>
    <symbol id="i-sun" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></symbol>
    <symbol id="i-moon" viewBox="0 0 24 24"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></symbol>
    <symbol id="i-check" viewBox="0 0 24 24"><path d="m5 12 4 4L19 6"/></symbol>
    <symbol id="i-file" viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6M8 13h8M8 17h6"/></symbol>
    <symbol id="i-clock" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></symbol>
    <symbol id="i-alert" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 8v5M12 16.5v.5"/></symbol>
    <symbol id="i-thumb-up" viewBox="0 0 24 24"><path d="M7 10v11H4V10zM7 10l4-8c1.5 0 2.5 1 2.5 2.5V8H19a2 2 0 0 1 2 2.3l-1.2 8A2 2 0 0 1 17.8 20H7"/></symbol>
    <symbol id="i-thumb-down" viewBox="0 0 24 24"><path d="M17 14V3h3v11zM17 14l-4 8c-1.5 0-2.5-1-2.5-2.5V16H5a2 2 0 0 1-2-2.3l1.2-8A2 2 0 0 1 6.2 4H17"/></symbol>
    <symbol id="i-book" viewBox="0 0 24 24"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></symbol>
    <symbol id="i-list" viewBox="0 0 24 24"><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></symbol>
    <symbol id="i-external" viewBox="0 0 24 24"><path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></symbol>
    <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>
  </svg>`;

  function ico(nome) {
    return '<svg class="ico ico-sm" aria-hidden="true"><use href="#i-' + nome + '"/></svg>';
  }

  function escuroDoAparelho() {
    return !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  }
  function efetivo() {
    var t = document.documentElement.getAttribute("data-tema");
    if (t === "claro" || t === "escuro") return t;
    return escuroDoAparelho() ? "escuro" : "claro";
  }

  function tema() {
    var botao = document.querySelector("[data-tema-toggle]");
    if (!botao) return;
    function pinta() {
      var vaiClaro = efetivo() === "escuro";
      botao.innerHTML = vaiClaro ? ico("sun") + "Claro" : ico("moon") + "Escuro";
      botao.dataset.tema = vaiClaro ? "claro" : "escuro";
      botao.setAttribute("aria-label", vaiClaro ? "Usar tema claro" : "Usar tema escuro");
    }
    botao.addEventListener("click", function () {
      var prox = efetivo() === "escuro" ? "claro" : "escuro";
      document.documentElement.setAttribute("data-tema", prox);
      try { localStorage.setItem(CHAVE, prox); } catch { /* sem armazenamento: vale só nesta página */ }
      pinta();
    });
    var mq = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)");
    if (mq && mq.addEventListener) mq.addEventListener("change", pinta);
    pinta();
  }

  function atalhos() {
    var campo = document.getElementById("busca");
    if (!campo) return;
    document.addEventListener("keydown", function (ev) {
      var foco = document.activeElement;
      var digitando = foco && /^(input|textarea|select)$/i.test(foco.tagName);
      if (ev.key === "/" && foco !== campo && !digitando) {
        ev.preventDefault();
        campo.focus();
      } else if (ev.key === "Escape" && foco === campo) {
        campo.value = "";
        campo.dispatchEvent(new Event("input"));
        campo.blur();
      }
    });
  }

  function inicia() {
    if (!document.getElementById("i-search")) document.body.insertAdjacentHTML("afterbegin", SPRITE);
    tema();
    atalhos();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", inicia);
  else inicia();
})();
