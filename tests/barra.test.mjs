import test from "node:test";
import assert from "node:assert/strict";
import { comBotao, semBotao, temBotao } from "../mods/env-editor/barra.js";

const abas = (o = {}) => ({ id: "tabs", type: "block", size: { px: 46 }, window_drag: true, content: { mod: "sheet-tabs" }, ...o });
const layout = (barra, type = "column") => ({ id: "root", type: "row", children: [{ id: "lado", type: "block" }, { id: "work", type, children: [barra, { id: "main", type: "block" }] }] });

test("põe o botão ao lado das abas, sem mudar a altura da barra nem o resto", () => {
  const antes = layout(abas());
  const novo = comBotao(antes);
  assert.ok(temBotao(novo) && !temBotao(antes));
  const [linha, resto] = novo.children[1].children;
  assert.deepEqual([linha.type, linha.size, resto], ["row", { px: 46 }, { id: "main", type: "block" }]);
  assert.deepEqual(linha.children[0], abas({ size: { weight: 1 } }));
  assert.equal(linha.children[1].children.reduce((n, c) => n + c.size.px, 0), 46);
});

test("tirar o botão devolve o layout de antes", () => {
  assert.deepEqual(semBotao(comBotao(layout(abas()))), layout(abas()));
  assert.deepEqual(semBotao(comBotao(layout(abas(), "row"))), layout(abas(), "row"));
});

test("à esquerda, o botão vem antes das abas e tirá-lo também devolve o layout", () => {
  for (const tipo of ["column", "row"]) {
    const novo = comBotao(layout(abas(), tipo), { aEsquerda: true });
    const ordem = JSON.stringify(novo);
    assert.ok(ordem.indexOf('"env-button"') < ordem.indexOf('"sheet-tabs"'), tipo);
    assert.deepEqual(semBotao(novo), layout(abas(), tipo));
  }
});

test("pedir de novo não põe um segundo botão", () => {
  const um = comBotao(layout(abas()));
  assert.deepEqual(comBotao(um), um);
});

test("layout sem barra de abas não tem onde pôr", () => {
  assert.equal(comBotao({ id: "root", type: "row", children: [{ id: "x", type: "block", content: { mod: "win98" } }] }), null);
});
