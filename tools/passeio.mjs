// Passeio no navegador de verdade (passeio-no-navegador): home, busca, artigo, contato e tema, no PC e no celular.
// Só no PC, fora do CI: `npm run passeio`. Usa o Chromium instalado (ou CHROMIUM=/caminho). O Backend é
// simulado: nada é enviado. Prints em ~/snap/chromium/common/vupth-passeio (o snap só grava ali).
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { existsSync, mkdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import path from "node:path";

const raiz = path.join(import.meta.dirname, "..");
const base = path.join(homedir(), "snap/chromium/common/vupth-passeio");
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

const site = createServer((req, res) => {
  let f = path.join(raiz, path.normalize(decodeURIComponent(new URL(req.url, "http://x").pathname)));
  if (existsSync(f) && statSync(f).isDirectory()) f = path.join(f, "index.html");
  if (!f.startsWith(raiz) || !existsSync(f)) return res.writeHead(404).end();
  res.writeHead(200, { "Content-Type": TIPOS[path.extname(f)] || "application/octet-stream" }).end(readFileSync(f));
});
await new Promise((r) => site.listen(0, "127.0.0.1", r));
const URL_BASE = `http://127.0.0.1:${site.address().port}`;

rmSync(base, { recursive: true, force: true });
mkdirSync(base, { recursive: true });
const navegador = spawn(process.env.CHROMIUM || "/snap/bin/chromium",
  ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${base}/perfil`, "--no-first-run", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
const ws = await new Promise((ok, erro) => {
  let saida = "";
  const t = setTimeout(() => erro(new Error("o Chromium não abriu em 30 s")), 30_000);
  navegador.on("error", erro);
  navegador.stderr.on("data", (d) => {
    saida += d;
    const m = saida.match(/DevTools listening on (ws:\S+)/);
    if (m) { clearTimeout(t); ok(new WebSocket(m[1])); }
  });
}).catch((e) => { console.error(e.message); navegador.kill(); process.exit(1); });
await new Promise((r) => { ws.onopen = r; });

let n = 0;
const pedidos = new Map();
const ouvintes = [];
ws.onmessage = ({ data }) => {
  const m = JSON.parse(data);
  if (m.id) { const p = pedidos.get(m.id); pedidos.delete(m.id); if (m.error) p.erro(new Error(m.error.message)); else p.ok(m.result); } else ouvintes.forEach((o) => o(m));
};
const cdp = (method, params = {}, sessionId) => new Promise((ok, erro) => { pedidos.set(++n, { ok, erro }); ws.send(JSON.stringify({ id: n, method, params, sessionId })); });

const falhas = [];
let conferidos = 0;
const confere = (nome, certo, detalhe = "") => { conferidos++; if (!certo) falhas.push(`${nome}${detalhe ? `: ${detalhe}` : ""}`); };

async function passeio(tela, largura, altura, celular) {
  const { browserContextId } = await cdp("Target.createBrowserContext");
  const { targetId } = await cdp("Target.createTarget", { url: "about:blank", browserContextId });
  const { sessionId } = await cdp("Target.attachToTarget", { targetId, flatten: true });
  const aba = (metodo, p) => cdp(metodo, p, sessionId);
  const envios = [];
  ouvintes.push((m) => {
    if (m.sessionId !== sessionId) return;
    if (m.method === "Runtime.exceptionThrown") falhas.push(`${tela}: erro de script: ${m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text}`);
    if (m.method === "Fetch.requestPaused") {
      const { url, method, postData } = m.params.request;
      if (method === "POST") envios.push({ url, corpo: postData });
      aba("Fetch.fulfillRequest", { requestId: m.params.requestId, responseCode: method === "GET" ? 200 : 204,
        responseHeaders: [["Access-Control-Allow-Origin", "*"], ["Access-Control-Allow-Headers", "*"], ["Content-Type", "application/json"]].map(([name, value]) => ({ name, value })),
        body: method === "GET" ? Buffer.from("[]").toString("base64") : undefined }).catch(() => {});
    }
  });
  await aba("Page.enable");
  await aba("Runtime.enable");
  await aba("Fetch.enable", { patterns: [{ urlPattern: "https://*" }] });
  await aba("Emulation.setDeviceMetricsOverride", { width: largura, height: altura, deviceScaleFactor: 1, mobile: celular });

  const js = async (expression) => (await aba("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true })).result.value;
  const ate = async (nome, expressao) => {
    for (let i = 0; i < 50; i++) { if (await js(expressao).catch(() => false)) return confere(`${tela}: ${nome}`, true); await espera(100); }
    confere(`${tela}: ${nome}`, false, "não apareceu em 5 s");
  };
  const abre = async (caminho) => { await aba("Page.navigate", { url: URL_BASE + caminho }); await ate(`abre ${caminho}`, `document.readyState === "complete" && location.pathname === ${JSON.stringify(caminho)}`); };
  const clica = async (seletor) => {
    const p = await js(`(() => { const e = document.querySelector(${JSON.stringify(seletor)}); if (!e) return null; e.scrollIntoView({ block: "center", behavior: "instant" });
      const r = e.getBoundingClientRect(); const x = r.x + r.width / 2, y = r.y + r.height / 2; const alvo = document.elementFromPoint(x, y); return { x, y, livre: !!alvo && (e.contains(alvo) || alvo.contains(e)) }; })()`);
    confere(`${tela}: dá para tocar em ${seletor}`, p?.livre);
    if (p) for (const type of ["mousePressed", "mouseReleased"]) await aba("Input.dispatchMouseEvent", { type, x: p.x, y: p.y, button: "left", clickCount: 1 });
  };
  const digita = async (seletor, text) => { await clica(seletor); await aba("Input.insertText", { text }); };
  const cabe = async (nome) => { const s = await js("document.documentElement.scrollWidth - document.documentElement.clientWidth"); confere(`${tela}: ${nome} sem rolagem lateral`, s <= 0, `${s}px a mais`); };
  const foto = async (nome) => { await espera(300); writeFileSync(path.join(base, `${tela}-${nome}.png`), Buffer.from((await aba("Page.captureScreenshot", {})).data, "base64")); };
  const visivel = (s) => `(() => { const e = document.querySelector(${JSON.stringify(s)}); return !!e && e.getClientRects().length > 0; })()`;

  await abre("/");
  await ate("a home mostra os perfis", "document.querySelectorAll('#perfis-lista a').length >= 3");
  await cabe("home");
  await foto("home");

  const fundo = "getComputedStyle(document.body).backgroundColor";
  const antes = await js(fundo);
  await clica("[data-tema-toggle]");
  await ate("o botão troca o tema", `${fundo} !== ${JSON.stringify(antes)}`);
  const trocado = await js("document.documentElement.getAttribute('data-tema')");
  await foto("home-outro-tema");

  await digita("#busca", "multa");
  await ate("a busca acha multa", "/multa/i.test(document.querySelector('#resultados li a')?.textContent)");
  await cabe("busca");
  await foto("busca");
  await clica("#resultados li a");
  await ate("o resultado abre o artigo", "location.pathname.startsWith('/artigos/')");
  await ate("o artigo aparece", visivel("main h1"));
  confere(`${tela}: o tema continua no artigo`, (await js("document.documentElement.getAttribute('data-tema')")) === trocado);
  await cabe("artigo");
  await foto("artigo");

  await abre("/contato.html");
  await cabe("contato");
  await clica("#enviar");
  await espera(300);
  confere(`${tela}: formulário vazio não envia`, envios.length === 0);
  await digita("#nome", "Teste do passeio");
  await digita("#email", "teste@example.com");
  await digita("#assunto", "Passeio");
  await digita("#mensagem", "Mensagem do passeio no navegador.");
  await foto("contato");
  await clica("#enviar");
  await ate("o envio confirma", visivel("#outra"));
  confere(`${tela}: um envio só`, envios.length === 1 && envios[0].url.endsWith("/support/contact"), JSON.stringify(envios));
  await foto("contato-enviado");

  for (const p of ["/cliente/", "/profissional/", "/dono/", "/campanhas.html", "/termos.html", "/privacidade.html", "/artigos/cliente/por-que-o-preco-muda.html"]) { await abre(p); await cabe(p); }
  await cdp("Target.disposeBrowserContext", { browserContextId });
}

try {
  await passeio("pc", 1280, 800, false);
  await passeio("celular", 390, 844, true);
} catch (e) { falhas.push(`o passeio parou: ${e.message}`); } finally {
  await cdp("Browser.close").catch(() => {});
  site.close();
  await espera(500);
  rmSync(path.join(base, "perfil"), { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
console.log(falhas.length ? `VERMELHO\n- ${falhas.join("\n- ")}` : `VERDE: ${conferidos} conferências`);
console.log(`Prints: ${base}`);
process.exit(falhas.length ? 1 : 0);
