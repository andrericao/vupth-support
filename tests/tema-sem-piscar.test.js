// modo-escuro-oculto (DEC-229): todas as páginas fixam o tema claro num script inline no <head>, antes do CSS.
const fs = require("fs");
const path = require("path");

const RAIZ = path.join(__dirname, "..");
const paginas = (dir = RAIZ) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dir, e.name);
  if (e.isDirectory()) return ["node_modules", "coverage", ".git"].includes(e.name) ? [] : paginas(p);
  return e.name.endsWith(".html") ? [path.relative(RAIZ, p)] : [];
});
const INLINE = '<script>document.documentElement.setAttribute("data-tema","claro")</script>';

describe("tema claro fixo antes de pintar", () => {
  const todas = paginas();

  test("o site tem páginas", () => expect(todas.length).toBeGreaterThan(10));

  test.each(todas)("%s: script inline do tema claro no <head>, antes do CSS", (arq) => {
    const html = fs.readFileSync(path.join(RAIZ, arq), "utf8");
    const head = html.slice(0, html.indexOf("</head>"));
    expect(head).toContain(INLINE);
    expect(head.indexOf(INLINE)).toBeLessThan(head.indexOf('rel="stylesheet"'));
  });

  test("o código do script inline põe data-tema=claro", () => {
    document.documentElement.removeAttribute("data-tema");
    new Function(INLINE.replace(/<\/?script>/g, ""))();
    expect(document.documentElement.getAttribute("data-tema")).toBe("claro");
  });
});
