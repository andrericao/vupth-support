const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

// Os nomes em negrito dos artigos existem no app em produção (a origin/main do Client e do Partner).
// Só roda no PC, com os repositórios ao lado; no CI é pulado. Atualize antes: git fetch nos dois.
// Limite: confere que o texto existe no app, não que está naquela tela.
const raiz = path.join(__dirname, "..");
const APPS = { cliente: "vupth", parceiro: "vupth-partner" };

// Negrito que é ênfase ou frase da ajuda, e mensagem que vem do Backend: não é nome de tela.
const ENFASE = {
  cliente: require("./nomes-que-nao-sao-tela.json").cliente,
  parceiro: require("./nomes-que-nao-sao-tela.json").parceiro,
};

// Nomes novos de artigo que vai no próximo trem (DEC-593): valem na origin/dev do app até ele chegar à main.
const TREM = require("./nomes-que-nao-sao-tela.json").no_trem;

const git = (repo, ...args) => execFileSync("git", ["-C", repo, ...args], { encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] });
function textoDoApp(app, ramo = "origin/main") {
  const repo = path.join(raiz, "..", app);
  try {
    return git(repo, "grep", "-h", "", ramo, "--", "src/*.ts", "src/*.tsx", "app/*.ts", "app/*.tsx", ":!*__tests__*", ":!*.test.*")
      .split("\n").filter((l) => !/^\s*(\/\/|\/?\*)/.test(l)).join(" ").replace(/\s+/g, " ").toLowerCase();
  } catch { return null; }
}
// "Menu → Relatórios", "Agendar · R$ valor", "Você está: …": cada parte fixa é conferida.
const partes = (t) => t.split(/ → |R\$ valor|HH:mm|\(\w+\)|…|\bN\b/i)
  .map((p) => p.replace(/^[\s·:.]+|[\s·:.]+$/g, "")).filter((p) => p.length > 2);
const negritos = (perfil) => fs.readdirSync(path.join(raiz, "artigos", perfil)).flatMap((f) => {
  document.body.innerHTML = fs.readFileSync(path.join(raiz, "artigos", perfil, f), "utf8").split("<main")[1].split("</main>")[0].replace(/^[^>]*>/, "");
  return [...document.querySelectorAll("b")].map((b) => [f, b.textContent.replace(/\s+/g, " ").trim()]);
});

describe.each(Object.keys(APPS))("nomes das telas (%s)", (perfil) => {
  const app = textoDoApp(APPS[perfil]);
  (app ? test : test.skip)(`existem no ${APPS[perfil]} em produção (pulado sem o repositório ao lado)`, () => {
    const dev = textoDoApp(APPS[perfil], "origin/dev");
    const faltam = negritos(perfil).filter(([, t]) => !ENFASE[perfil].includes(t))
      .filter(([, t]) => { const onde = TREM[perfil].includes(t) && dev ? dev : app; return partes(t).some((p) => !onde.includes(p.toLowerCase())); }).map(([f, t]) => `${f}: ${t}`);
    expect(faltam).toEqual([]);
  });

  test("a lista de exceções não tem sobra", () => {
    const usados = negritos(perfil).map(([, t]) => t);
    expect([...ENFASE[perfil], ...TREM[perfil]].filter((t) => !usados.includes(t))).toEqual([]);
  });
});
