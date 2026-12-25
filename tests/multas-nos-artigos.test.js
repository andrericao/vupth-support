const fs = require("fs");
const path = require("path");

// As regras de multa e o arredondamento, iguais nos artigos e nos termos (faltas-de-teste-da-varredura, DEC-488).
const le = (f) => fs.readFileSync(path.join(__dirname, "..", f), "utf8")
  .replace(/<main/, "\u0000<main").split("\u0000").pop().split("</main>")[0]
  .replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").replace(/ ([.,:;)])/g, "$1");
const artigo = (nome) => le(`artigos/cliente/${nome}.html`);
const valores = (t) => [...new Set(t.match(/R\$ \d[\d.]*,\d{2}/g) || [])].sort();

describe("multas nos artigos do cliente", () => {
  test("sair da fila: R$ 3,00 com 1 hora ou menos e R$ 5,00 com 30 minutos ou menos", () => {
    expect(artigo("multas")).toMatch(/R\$ 3,00 \(1 hora ou menos para a sua vez\) ou R\$ 5,00 \(30 minutos ou menos\)/);
    const conta = artigo("como-o-valor-e-calculado");
    expect(conta).toMatch(/R\$ 3,00 quando você sai da fila[^.]*1 hora ou menos/);
    expect(conta).toMatch(/R\$ 5,00 quando faltam 30 minutos ou menos/);
  });

  test("atraso: sem multa no 1º e no 2º, R$ 5,00 no 3º", () => {
    const t = artigo("atrasos");
    expect(t).toMatch(/1º e 2º atraso: [^.]*sem multa/);
    expect(t).toMatch(/3º atraso: multa de R\$ 5,00/);
    expect(artigo("multas")).toMatch(/O 3º atraso/);
  });

  test("nenhum outro valor de multa aparece", () => {
    expect(valores(artigo("multas"))).toEqual(["R$ 3,00", "R$ 5,00"]);
    expect(valores(artigo("atrasos"))).toEqual(["R$ 5,00"]);
  });

  test("os termos dizem os mesmos valores", () => {
    const t = le("termos.html");
    expect(t).toMatch(/R\$ 3,00/);
    expect(t).toMatch(/R\$ 5,00/);
  });

  test("sair da fila avisa do limite de 1 hora e de quando a multa é cobrada", () => {
    expect(artigo("sair-da-fila")).toMatch(/1 hora ou menos para a sua vez, sair gera multa, cobrada no seu próximo atendimento/);
  });
});

test("no 3º atraso o cliente sai da fila", () => {
  for (const f of ["cliente/atrasos", "cliente/como-a-fila-funciona", "cliente/chegada-e-nao-cheguei", "parceiro/atrasos"]) {
    expect(le(`artigos/${f}.html`)).toMatch(/3º[^\n]*(você|ele) sai da fila/);
  }
});

test("arredondamento: os exemplos sobem até o próximo ,90", () => {
  const cent = (v) => Number(v.replace(/\D/g, ""));
  const pares = [...artigo("como-o-valor-e-calculado").matchAll(/R\$ (\d+,\d{2}) vira R\$ (\d+,\d{2})/g)];
  expect(pares).toHaveLength(2);
  pares.forEach(([, de, para]) => expect(cent(para)).toBe(Math.ceil((cent(de) - 90) / 100) * 100 + 90));
});
