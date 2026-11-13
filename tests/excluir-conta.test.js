// Página de exclusão de conta (Google Play, 12/11): pública, sem login, com o
// nome do app, as etapas e o que é apagado, anonimizado e mantido, e o prazo.
const fs = require("fs");
const path = require("path");

const raiz = path.join(__dirname, "..");
const ler = (p) => fs.readFileSync(path.join(raiz, p), "utf8");

describe.each([
  ["artigos/cliente/excluir-conta.html", "Vupth", "indice-cliente.json"],
  ["artigos/parceiro/excluir-conta.html", "Vupth Parceiros", "indice-parceiro.json"],
])("%s", (arquivo, app, indice) => {
  const html = ler(arquivo);

  it("diz o nome do app e o desenvolvedor", () => {
    expect(html).toContain(`App: <b>${app}</b>, do desenvolvedor <b>andrericao</b>`);
  });

  it("tem as etapas", () => {
    expect(html).toMatch(/<h2>Como excluir<\/h2>\s*<ol>/);
    expect(html).toContain("Senha atual");
  });

  it("diz o que é apagado, anonimizado e mantido, e o prazo", () => {
    expect(html).toContain("Apagado de vez:");
    expect(html).toContain("Anonimizado:");
    expect(html).toContain("Usuário removido");
    expect(html).toContain("Mantido sem identificar você:");
    expect(html).toContain("chave Pix");
    expect(html).toContain("Registro técnico:");
    expect(html).toContain("vale na hora, sem período extra de armazenamento");
  });

  it("diz o prazo dos backups e que o CPF é apagado", () => {
    expect(html).toContain("cópia de segurança pode manter os dados por até 30 dias");
    expect(html).toContain("o CPF (de quem informou)");
    expect(html).not.toContain("PENDENTE");
  });

  it("não cita e-mail nem promete retenção financeira", () => {
    expect(html).not.toMatch(/[\w.-]+@[\w-]+\.\w+/);
    expect(html).not.toMatch(/fiscal|\d+ anos/i);
  });

  it("está no índice do perfil", () => {
    const L = JSON.parse(ler(indice));
    expect(L.some((x) => x.arquivo === arquivo)).toBe(true);
  });
});
