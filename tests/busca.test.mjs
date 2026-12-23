import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, writeFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { PROCURAR } from "../mods/env-editor/busca.js";

// Roda a busca de verdade numa pasta temporária com os arquivos dados.
function buscar(t, arquivos, { git = true, ignorar = "", rastrear = [], de = ".", outros = [], home = "/nenhuma" } = {}) {
  const raiz = realpathSync(mkdtempSync(join(tmpdir(), "env editor ")));
  t.after(() => rmSync(raiz, { recursive: true, force: true }));
  for (const a of arquivos) { mkdirSync(dirname(join(raiz, a)), { recursive: true }); writeFileSync(join(raiz, a), ""); }
  if (git) {
    execFileSync("git", ["init", "-q", raiz]);
    writeFileSync(join(raiz, ".gitignore"), ignorar);
    if (rastrear.length) execFileSync("git", ["-C", raiz, "add", "-f", ...rastrear]);
  }
  const env = { ...process.env, HOME: home === "raiz" ? raiz : home, GIT_CEILING_DIRECTORIES: dirname(raiz) };
  const [aqui, achada, ...achados] = execFileSync("sh", ["-c", PROCURAR, "sh", join(raiz, de), ...outros], { env, encoding: "utf8" }).split("\n").filter(Boolean);
  assert.equal(achada, git || de === "." ? raiz : join(raiz, de));
  assert.equal(aqui, join(raiz, de));
  return [...new Set(achados)].map((a) => a.slice(raiz.length + 1)).sort();
}

test("no repo, acha examples em qualquer nível e o .env ignorado ao lado deles", (t) => {
  assert.deepEqual(buscar(t, ["a/b/c/d/.env.example", "a/b/c/d/.env", "é/.env.sample", "a/x.js"], { ignorar: ".env\n", de: "a" }),
    ["a/b/c/d/.env", "a/b/c/d/.env.example", "é/.env.sample"]);
});

test("não entra no que o git ignora nem em dependências", (t) => {
  assert.deepEqual(buscar(t, [".env.example", "node_modules/x/.env.example", "saida/a/b/c/.env.example"], { ignorar: "node_modules\nsaida\n" }), [".env.example"]);
});

test("acha o example que o .gitignore pega por engano", (t) => {
  assert.deepEqual(buscar(t, ["api/.env.example"], { ignorar: ".env*\n" }), ["api/.env.example"]);
  assert.deepEqual(buscar(t, ["a/b/c/d/.env.example"], { ignorar: ".env*\n", rastrear: ["a/b/c/d/.env.example"] }), ["a/b/c/d/.env.example"]);
});

test("acha os nomes configurados, dentro e fora de um repo", (t) => {
  const arquivos = ["variaveis", "a/b/c/d/env.example", "a/outro"];
  assert.deepEqual(buscar(t, arquivos, { outros: ["variaveis", "env.example"] }), ["a/b/c/d/env.example", "variaveis"]);
  assert.deepEqual(buscar(t, arquivos, { git: false, outros: ["variaveis", "env.example"] }), ["variaveis"]);
});

test("fora de um repo desce 3 níveis, e na home nenhum", (t) => {
  const arquivos = [".env.example", "a/b/.env.example", "a/b/c/.env.example"];
  assert.deepEqual(buscar(t, arquivos, { git: false }), [".env.example", "a/b/.env.example"]);
  assert.deepEqual(buscar(t, arquivos, { git: false, home: "raiz" }), [".env.example"]);
  assert.deepEqual(buscar(t, arquivos, { git: true, home: "raiz" }), [".env.example"]);
});
