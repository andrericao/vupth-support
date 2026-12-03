module.exports = {
  testEnvironment: "jsdom",
  testMatch: ["<rootDir>/tests/**/*.test.js"],
  collectCoverageFrom: ["artigo.js", "base.js", "busca.js", "campanhas.js", "contato.js", "recurso.js"],
  coverageThreshold: { global: { statements: 80, branches: 80, functions: 80, lines: 80 } },
};
