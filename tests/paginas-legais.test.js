const { pagina } = require("./ajuda");

// paginas-termos-e-privacidade (André, 14/11): suporte.vupth.com/termos e /privacidade
// caíam na home. Agora existem, com uma parte para cada lado.
describe("páginas legais", () => {
  test.each([
    ["termos.html", "Termos de uso", "/privacidade.html"],
    ["privacidade.html", "Política de privacidade", "/termos.html"],
  ])("%s tem título, as duas partes e o link para a outra", (arquivo, titulo, outra) => {
    pagina(arquivo, "/" + arquivo);
    expect(document.querySelector("h1").textContent).toBe(titulo);
    expect(document.getElementById("cliente")).not.toBeNull();
    expect(document.getElementById("profissional")).not.toBeNull();
    expect(document.querySelector(`a[href="${outra}"]`)).not.toBeNull();
  });

  test("privacidade: cópias de segurança em até 30 dias (DEC-197) e o contato do domínio", () => {
    pagina("privacidade.html", "/privacidade.html");
    const t = document.body.textContent;
    expect(t).toMatch(/até 30 dias/);
    expect(document.querySelector('a[href="mailto:contato@vupth.com"]')).not.toBeNull();
  });

  test("termos: a multa do cliente em reais", () => {
    pagina("termos.html", "/termos.html");
    expect(document.body.textContent).toMatch(/multa de R\$ 3,00/);
  });
});
