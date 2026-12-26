const fs = require("fs");
const path = require("path");

const ler = (f) => fs.readFileSync(path.join(__dirname, "..", "artigos", "cliente", f), "utf8");

test.each(["solicitar-corte.html", "entrar-na-fila.html"])("%s diz 'Solicitar atendimento' (DEC-459)", (f) => {
  expect(ler(f)).toContain("<b>Solicitar atendimento</b>");
  expect(ler(f)).not.toContain("Solicitar corte");
});
