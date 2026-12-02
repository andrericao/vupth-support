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
