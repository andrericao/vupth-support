/** @jest-environment node */
// DEC-284: o pre-push recusa a main antes de rodar os testes.
const { spawnSync } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");

const hook = path.join(__dirname, "..", ".githooks", "pre-push");
let pasta;

beforeEach(() => {
  pasta = fs.mkdtempSync(path.join(os.tmpdir(), "pre-push-"));
  // Comandos falsos: registram a chamada no lugar de rodar os testes de verdade.
  for (const nome of ["python3", "npm", "npx"]) {
    fs.writeFileSync(path.join(pasta, nome), `#!/bin/sh\necho ${nome} >> "${pasta}/chamadas"\n`, { mode: 0o755 });
  }
});
afterEach(() => fs.rmSync(pasta, { recursive: true, force: true }));

function empurrar(...destinos) {
  return spawnSync("sh", [hook], {
    input: destinos.map((d) => `refs/heads/x 1111 ${d} 2222\n`).join(""),
    env: { ...process.env, PATH: `${pasta}:${process.env.PATH}` },
    encoding: "utf8",
  });
}
const rodouTestes = () => fs.existsSync(path.join(pasta, "chamadas"));

test.each([[["refs/heads/main"]], [["refs/heads/dev", "refs/heads/main"]]])("recusa %j sem rodar os testes", (destinos) => {
  const r = empurrar(...destinos);
  expect(r.status).toBe(1);
  expect(r.stderr).toContain("a main só recebe por PR do André");
  expect(rodouTestes()).toBe(false);
});

test.each(["refs/heads/dev", "refs/heads/feat/x", "refs/heads/fix/main", "refs/heads/maintenance"])("deixa passar %s", (destino) => {
  expect(empurrar(destino).status).toBe(0);
  expect(rodouTestes()).toBe(true);
});

// DEC-286: um script só para o PC e o GitHub, em UTC.
const ler = (arquivo) => fs.readFileSync(path.join(__dirname, "..", arquivo), "utf8");

test.each([".github/workflows/ci.yml", ".githooks/pre-push"])("%s chama tools/testes-ci.sh e nenhum passo à parte", (arquivo) => {
  expect(ler(arquivo)).toMatch(/\bsh tools\/testes-ci\.sh\b/);
  expect(ler(arquivo)).not.toMatch(/conferir\.py|npm run lint|npx jest/);
});

test("o script roda em UTC, com todos os passos, e para no primeiro erro", () => {
  const script = ler("tools/testes-ci.sh");
  for (const linha of ["set -e", "export TZ=UTC", "python3 tools/conferir.py", "npm run lint", "npx jest --ci --coverage"]) {
    expect(script.split("\n")).toContain(linha);
  }
});

test("o pre-push falha quando um passo do script falha", () => {
  fs.writeFileSync(path.join(pasta, "npm"), "#!/bin/sh\nexit 1\n", { mode: 0o755 });
  const r = empurrar("refs/heads/dev");
  expect(r.status).toBe(1);
  expect(r.stdout).toContain("corrija os erros");
});
