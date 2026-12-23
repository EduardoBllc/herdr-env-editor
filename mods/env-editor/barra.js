// O botão .env ao lado da barra de abas de um layout. Só mexe na árvore recebida: ler e gravar o
// arquivo é com quem chama.
const ABAS = ["sheet-tabs", "tabs", "tabs-names"];
const ALTURA = 35; // das abas, encostadas na base da barra

const ehBotao = (no) => no.content?.mod === "env-editor" && no.content.props?.part === "button";
const ehBarra = (no) => Boolean(no.content?.mod) && (no.id === "tabs" || ABAS.includes(no.content.mod));

// A árvore com cada filho trocado pelos nós que `f(filho, pai)` devolve; undefined o mantém e desce nele.
const trocar = (no, f) => (no.children
  ? { ...no, children: no.children.flatMap((c) => f(c, no) ?? [trocar(c, f)]) } : no);

export const temBotao = (no) => ehBotao(no) || Boolean(no.children?.some(temBotao));

const encaixe = (altura) => ({
  id: "env-slot", type: "column", size: { px: 78 }, resizable: false, window_drag: true,
  children: [
    ...(altura > ALTURA ? [{ id: "env-top", type: "row", size: { px: altura - ALTURA }, children: [] }] : []),
    { id: "env-button", type: "block", size: { px: ALTURA }, content: { mod: "env-editor", props: { part: "button" } } },
  ],
});

/** O layout com o botão ao lado das abas, ou null se ele não tem barra de abas. `aEsquerda`: no Linux
 *  e no Windows a barra de abas desenha os botões da janela na ponta direita, e o canto é deles. */
export function comBotao(layout, { aEsquerda = false } = {}) {
  const lado = (barra, botao) => (aEsquerda ? [botao, barra] : [barra, botao]);
  if (temBotao(layout)) return layout;
  let achou = false;
  const novo = trocar(layout, (no, pai) => {
    if (achou || !ehBarra(no)) return undefined;
    achou = true;
    if (pai.type === "row") return lado(no, encaixe(46));
    return [{ id: "tabs-row", type: "row", ...(no.size && { size: no.size }), resizable: false,
      children: lado({ ...no, size: { weight: 1 } }, encaixe(no.size?.px ?? ALTURA)) }];
  });
  return achou ? novo : null;
}

/** O layout sem o botão, com a barra de abas de volta ao lugar dela. */
export function semBotao(layout) {
  return trocar(layout, (no) => {
    if (no.id === "tabs-row" && no.children?.length === 2 && temBotao(no)) {
      const { size, ...barra } = no.children.find((c) => !temBotao(c));
      return [no.size ? { ...barra, size: no.size } : barra];
    }
    return ehBotao(no) || (no.id === "env-slot" && temBotao(no)) ? [] : undefined;
  });
}
