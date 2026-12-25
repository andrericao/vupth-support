const fs = require("fs");
const path = require("path");

const raiz = path.join(__dirname, "..");
const paginas = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  if (["node_modules", "coverage", ".git"].includes(e.name)) return [];
  const p = path.join(dir, e.name);
  return e.isDirectory() ? paginas(p) : p.endsWith(".html") ? [p] : [];
});

describe("logotipo VUPTH em todas as abas (logotipo-nas-abas, site-novo-da-design)", () => {
  test.each(paginas(raiz).map((p) => [path.relative(raiz, p), p]))("%s tem o logotipo no topo e no rodapé", (_, p) => {
    const html = fs.readFileSync(p, "utf8");
    const marca = '<a class="marca" href="/index.html" aria-label="VUPTH, início"><span class="logo-v" aria-hidden="true"></span><span>upth</span></a>';
    expect(html.split(marca).length - 1).toBe(2);
  });

  test("o V é a máscara do marca/v.svg, na cor do texto", () => {
    const css = fs.readFileSync(path.join(raiz, "estilo.css"), "utf8");
    const regra = css.match(/\n\.logo-v \{([^}]*)\}/)[1];
    expect(regra).toMatch(/mask: url\(\/marca\/v\.svg\)/);
    expect(regra).toMatch(/background: currentColor/);
  });

  test("o logotipo é o de referência, com os riscos à esquerda (DEC-546)", () => {
    const da = path.join(raiz, "..", "vupth-docs", "assets", "marca", "v.svg");
    if (!fs.existsSync(da)) return;
    expect(fs.readFileSync(path.join(raiz, "marca", "v.svg"))).toEqual(fs.readFileSync(da));
  });
});
