// Formulário do .env: um campo por variável do .env.example. Abre como diálogo (mod.open env-editor), a
// partir da pasta do terminal em foco. Com props.part "button", é o botão que um layout encaixa numa
// barra para abrir o diálogo. O que vira campo e o que é gravado está em env.js,
// a busca dos arquivos em busca.js e o encaixe do botão no layout em barra.js.
import { View, div, svg } from "gpui-kit";
import { v_flex, h_flex, InputState, Input, ScrollHandle } from "gpui-base";
import { theme, settings, focused, spaces, props, exec, readTextFile, writeTextFile, run, closeOverlay, checking, shared, setShared, appHome, window as janela } from "herdr";
import { montar, aplicar, pares, erroDe } from "./env.js";
import { PROCURAR } from "./busca.js";
import { comBotao, semBotao, temBotao } from "./barra.js";

const NOMES = "env-editor.names"; // os nomes extras de example, guardados pelo Herdr

const TECLAS = { tab: "env_proximo", "shift-tab": "env_anterior", "cmd-s": "env_salvar", "ctrl-s": "env_salvar", escape: "env_fechar" };

export default class Env extends View {
  init(_props, cx) {
    this.lista = null; // os pares example/.env achados
    this.cursor = 0;
    this.par = null; // o par aberto
    this.estados = new Map(); // nome da variável -> InputState
    this.campos = [];
    this.extras = [];
    this.visiveis = new Set(); // segredos revelados
    this.foco = null;
    this.erro = null;
    this.salvo = ""; // o recado da última gravação
    this.mudouNoDisco = false;
    this.confirmando = false; // Esc uma vez, com mudanças por salvar
    this.gravando = false;
    this.nomes = null; // o campo dos nomes extras; com ele, a tela é a das configurações
    this.layout = null; // o layout à mostra, lido do disco
    this.erroAjustes = null;
    this.handle = cx.focus_handle();
    this.scroll = ScrollHandle.new();
    if (props()?.part === "button") return;
    const f = focused();
    const espaco = spaces().find((s) => s.id === f?.space);
    this.maquina = espaco?.machine ?? null;
    this.pasta = f?.cwd || espaco?.folder || "";
    if (checking()) return;
    // O campo de texto consome o Tab, e o app fecha o diálogo no Esc antes de o mod ver a tecla: a
    // ligação precisa estar tão fundo quanto o campo para vencer.
    cx.bind_keys(Object.entries(TECLAS).flatMap(([keystroke, action]) =>
      ["EnvEditor", "EnvEditor > Input"].map((context) => ({ keystroke, action, context }))));
    this.handle.focus();
    // O diálogo toma o teclado ao abrir; depois disso ele volta para o primeiro campo ou a lista.
    cx.timer.after(600, () => { if (!this.foco) (this.estados.values().next().value ?? this.handle).focus(); });
    cx.spawn((cx) => this.procurar(cx));
  }

  close() {
    this.soltar();
    this.nomes?.release();
  }

  soltar() {
    for (const s of this.estados.values()) s.release();
    this.estados = new Map();
  }

  outros() {
    const nomes = shared(NOMES);
    return Array.isArray(nomes) ? nomes : [];
  }

  async procurar(cx) {
    try {
      const outros = this.outros();
      const r = await exec("sh", ["-c", PROCURAR, "sh", this.pasta, ...outros], { on: this.maquina });
      const [aqui, raiz, ...achados] = r.stdout.split("\n").filter(Boolean);
      if (r.code !== 0 || !raiz) throw new Error(r.stderr.trim() || `Couldn't open ${this.pasta}`);
      this.raiz = raiz;
      this.lista = pares(achados, aqui, outros);
      if (!this.par && this.lista.length === 1) await this.abrir(this.lista[0], cx);
    } catch (e) {
      this.lista = [];
      this.erro = String(e.message ?? e);
    }
    cx.notify();
  }

  // Lê o par do disco e monta os campos. `digitado` são as mudanças a manter ({ NOME: valor }).
  async abrir(par, cx, digitado = {}) {
    try {
      const [exemplo, env] = await Promise.all([par.exemplo, par.env].map((c) => c && readTextFile(c, { on: this.maquina })));
      if ((par.exemplo ? exemplo : env) == null) throw new Error(`${this.curto(par.exemplo ?? par.env)} is gone.`);
      Object.assign(this, { par, exemplo, env, ...montar(exemplo, env), erro: null, salvo: "", mudouNoDisco: false, confirmando: false });
    } catch (e) {
      this.erro = String(e.message ?? e);
      return cx.notify();
    }
    this.soltar();
    for (const c of this.editaveis()) {
      const s = InputState.new({ value: digitado[c.nome] ?? c.valor ?? "", placeholder: c.sugestao });
      if (c.segredo && !this.visiveis.has(c.nome)) s.set_masked(true);
      s.on("change", (_e, cx) => { this.confirmando = false; this.erro = this.mudouNoDisco ? this.erro : null; cx.notify(); });
      s.on("submit", (_e, cx) => this.andar(1, cx));
      s.on("focus", (_e, cx) => { this.foco = c.nome; cx.notify(); });
      s.on("blur", (_e, cx) => { if (this.foco === c.nome) this.foco = null; cx.notify(); });
      this.estados.set(c.nome, s);
    }
    this.estados.values().next().value?.focus();
    cx.notify();
  }

  curto(caminho) { return caminho.startsWith(`${this.raiz}/`) ? caminho.slice(this.raiz.length + 1) : caminho; }
  linhas() { return [...this.campos, ...this.extras]; }
  editaveis() { return this.linhas().filter((c) => !c.multilinha); }
  texto(c) { return this.estados.get(c.nome).value(); }
  mudancas() {
    return Object.fromEntries(this.editaveis().filter((c) => this.texto(c).trim() !== (c.valor ?? "")).map((c) => [c.nome, this.texto(c)]));
  }

  focar(nome) {
    this.estados.get(nome)?.focus();
    const i = this.linhas().findIndex((c) => c.nome === nome);
    this.scroll.scroll_to_item(i < this.campos.length ? i : i + 1); // o título de "fora do example"
  }

  andar(passo, cx) {
    if (this.nomes) return;
    const nomes = [...this.estados.keys()];
    if (!nomes.length) return;
    const i = nomes.indexOf(this.foco);
    this.focar(nomes[(i < 0 ? 0 : i + passo + nomes.length) % nomes.length]);
    cx.notify();
  }

  salvar(cx) {
    if (this.nomes) return this.salvarNomes(cx);
    if (!this.par || this.maquina || this.gravando) return;
    const mudancas = this.mudancas();
    if (this.env != null && !Object.keys(mudancas).length) return;
    const ruim = Object.keys(mudancas).find((n) => erroDe(mudancas[n]));
    if (ruim) {
      this.erro = `${ruim}: ${erroDe(mudancas[ruim])}`;
      this.focar(ruim);
      return cx.notify();
    }
    this.gravando = true;
    cx.notify();
    cx.spawn(async (cx) => {
      const { env: caminho } = this.par;
      try {
        // Com o texto lido como esperado, o Herdr recusa a gravação se o arquivo mudou.
        const texto = aplicar(this.exemplo, this.env, mudancas);
        await writeTextFile(caminho, texto, this.env);
        const n = Object.keys(mudancas).length;
        Object.assign(this, { env: texto, ...montar(this.exemplo, texto), erro: null, mudouNoDisco: false, confirmando: false });
        this.salvo = this.par.existe ? `${n} ${n === 1 ? "variable" : "variables"} saved` : "Created";
        this.par.existe = true;
        // O gravado pode diferir do digitado (aspas, espaços). O que mudou durante a gravação fica.
        for (const c of this.editaveis()) if (this.texto(c) === mudancas[c.nome]) this.estados.get(c.nome).set_value(c.valor ?? "");
      } catch (e) {
        const agora = await readTextFile(caminho).catch(() => this.env);
        this.mudouNoDisco = agora !== this.env;
        this.erro = this.mudouNoDisco ? "The file changed on disk, so nothing was saved. Reload keeps what you typed." : String(e.message ?? e);
      }
      this.gravando = false;
      cx.notify();
    });
  }

  // Sair do formulário com mudanças pede um segundo pedido.
  sair(acao, cx) {
    if (this.par && !this.confirmando && Object.keys(this.mudancas()).length) this.confirmando = true;
    else acao();
    cx.notify();
  }
  fechar() { closeOverlay(props()?.overlay); }
  voltar() {
    this.soltar();
    Object.assign(this, { par: null, campos: [], extras: [], erro: null, mudouNoDisco: false, confirmando: false });
    this.visiveis.clear();
    this.handle.focus();
  }

  // As configurações ficam por cima do formulário, que continua como estava.
  abrirAjustes(cx) {
    this.nomes = InputState.new({ value: this.outros().join(", "), placeholder: "env.example, .env.tpl" });
    this.nomes.on("submit", (_e, cx) => this.salvarNomes(cx));
    this.nomes.on("change", (_e, cx) => { this.erroAjustes = null; cx.notify(); });
    this.nomes.focus();
    cx.spawn(async (cx) => { await this.lerLayout().catch((e) => { this.erroAjustes = String(e.message ?? e); }); cx.notify(); });
    cx.notify();
  }

  fecharAjustes(cx) {
    this.nomes.release();
    Object.assign(this, { nomes: null, layout: null, erroAjustes: null });
    (this.estados.values().next().value ?? this.handle).focus();
    cx.notify();
  }

  salvarNomes(cx) {
    const nomes = [...new Set(this.nomes.value().split(/[\s,]+/).filter(Boolean))];
    const ruim = nomes.find((n) => /[/\\*?[\]]/.test(n));
    if (ruim) {
      this.erroAjustes = `${ruim}: use a file name, without folders or wildcards.`;
      return cx.notify();
    }
    setShared(NOMES, nomes);
    this.fecharAjustes(cx);
    if (!this.par) Object.assign(this, { lista: null, cursor: 0, erro: null });
    cx.spawn((cx) => this.procurar(cx));
  }

  async lerLayout() {
    const nome = shared("layout") ?? "main";
    const caminho = `${appHome()}/layouts/${nome}.json`;
    const [texto, instalados] = await Promise.all([caminho, `${appHome()}/installed.json`].map((c) => readTextFile(c)));
    if (texto == null) throw new Error(`Couldn't read the layout ${nome}.`);
    const arvore = JSON.parse(texto);
    this.layout = { nome, caminho, texto, arvore, tem: temBotao(arvore), cabe: comBotao(arvore) != null,
      doHerdr: `layout:${nome}` in JSON.parse(instalados ?? "{}") };
  }

  // O Herdr restaura os layouts dele ao iniciar: neles, o botão vai numa cópia.
  async duplicarLayout(cx) {
    const { nome } = this.layout;
    run("layout.clone", { name: nome });
    for (let i = 0; i < 40; i++) {
      await this.lerLayout().catch(() => {});
      if (this.layout.nome !== nome) return;
      await new Promise((pronto) => cx.timer.after(150, pronto));
    }
    throw new Error(`Herdr didn't duplicate the layout ${nome}.`);
  }

  async mudarBarra(cx) {
    if (this.gravando) return;
    this.gravando = true;
    this.erroAjustes = null;
    cx.notify();
    try {
      await this.lerLayout();
      const tirar = this.layout.tem;
      if (!tirar && this.layout.doHerdr) await this.duplicarLayout(cx);
      const { caminho, texto, arvore } = this.layout;
      const nova = tirar ? semBotao(arvore) : comBotao(arvore, { aEsquerda: Boolean(janela()?.buttons) });
      await writeTextFile(caminho, `${JSON.stringify(nova, null, 2)}\n`, texto);
      await this.lerLayout();
    } catch (e) {
      this.erroAjustes = String(e.message ?? e);
    }
    this.gravando = false;
    cx.notify();
  }

  // As teclas da lista de arquivos.
  tecla(e, cx) {
    if (this.nomes || this.par || !this.lista?.length) return;
    if (e.key === "down") this.cursor = Math.min(this.lista.length - 1, this.cursor + 1);
    else if (e.key === "up") this.cursor = Math.max(0, this.cursor - 1);
    else if (e.key === "enter") cx.spawn((cx) => this.abrir(this.lista[this.cursor], cx));
    else return;
    this.scroll.scroll_to_item(this.cursor);
    cx.stop_propagation();
    cx.notify();
  }

  render() {
    const t = theme();
    if (props()?.part === "button") return this.botaoDaBarra(t);
    return v_flex().id("env-editor").key_context("EnvEditor").size_full().min_h(0).bg(t.popover).text_color(t.foreground).text_size(13)
      .track_focus(this.handle).on_key_down((e, cx) => this.tecla(e, cx))
      .on_action("env_proximo", (_e, cx) => this.andar(1, cx))
      .on_action("env_anterior", (_e, cx) => this.andar(-1, cx))
      .on_action("env_salvar", (_e, cx) => this.salvar(cx))
      .on_action("env_fechar", (_e, cx) => (this.nomes ? this.fecharAjustes(cx) : this.sair(() => this.fechar(), cx)))
      .child(this.cabecalho(t))
      .child(this.nomes ? this.configuracoes(t) : this.par ? this.formulario(t) : this.escolha(t))
      .when(Boolean(this.par && !this.nomes), (el) => el.child(this.rodape(t)));
  }

  botaoDaBarra(t) {
    return h_flex().size_full().items_center()
      .child(h_flex().id("abrir").h(28).px(9).gap(6).flex_none().items_center().rounded(7).cursor_pointer()
        .text_size(12.5).text_color(t.muted).hover((s) => s.bg(t.hover)).tooltip("Edit .env")
        .on_mouse_down("left", (_e, cx) => cx.stop_propagation()) // senão arrasta a janela
        .on_click(() => run("mod.open", { name: "env-editor" }))
        .child(svg("mods/env-editor/abrir.svg").size(14)).child(".env"));
  }

  botao(t, id, dito, principal, acao) {
    return h_flex().id(id).h(32).px(14).flex_none().items_center().rounded(8).border_1().cursor_pointer()
      .border_color(principal ? t.solid : t.input).bg(principal ? t.solid : t.raised).text_color(principal ? t.solid_foreground : t.foreground)
      .text_size(12.5).font_medium().hover((s) => s.opacity(0.88)).on_click((_e, cx) => acao(cx)).child(dito);
  }

  icone(t, id, nome, dica, acao) {
    return div().id(id).size(28).flex_none().flex().items_center().justify_center().rounded(7).cursor_pointer()
      .hover((s) => s.bg(t.hover)).tooltip(dica).on_click((_e, cx) => acao(cx))
      .child(svg(`mods/env-editor/${nome}.svg`).size(15).text_color(t.muted));
  }

  cabecalho(t) {
    const p = !this.nomes && this.par;
    const detalhe = this.nomes ? "For every project" : !p ? this.raiz ?? this.pasta
      : (!p.exemplo ? "No example file: the fields are its own variables"
        : `${this.env == null ? "Doesn't exist yet: Create makes it from" : "Fields from"} ${this.curto(p.exemplo)}`)
        + (this.maquina ? ` · on ${this.maquina}, read only` : "");
    return h_flex().w_full().px(16).py(11).gap(10).items_center().flex_none().border_b(1).border_color(t.border)
      .when(Boolean(this.nomes), (el) => el.child(this.icone(t, "sair-ajustes", "voltar", "Back (Esc)", (cx) => this.fecharAjustes(cx))))
      .when(Boolean(p && this.lista.length > 1), (el) => el.child(this.icone(t, "voltar", "voltar", "Other files", (cx) => this.sair(() => this.voltar(), cx))))
      .child(v_flex().flex_1().min_w(0).gap(2)
        .child(div().text_size(15).font_semibold().truncate().child(this.nomes ? "Settings" : p ? this.curto(p.env) : "Edit .env"))
        .child(div().text_size(11.5).text_color(t.dim).truncate().child(detalhe)))
      .when(!this.nomes, (el) => el.child(this.icone(t, "ajustes", "ajustes", "Settings", (cx) => this.abrirAjustes(cx))))
      .child(this.icone(t, "fechar", "fechar", "Close (Esc)", (cx) => this.sair(() => this.fechar(), cx)));
  }

  escolha(t) {
    const aviso = (texto, cor) => div().p(20).text_size(12.5).text_color(cor).child(texto);
    if (this.erro) return aviso(this.erro, t.blocked);
    if (!this.lista) return aviso("Looking for .env files…", t.dim);
    if (!this.lista.length) return aviso(`No .env or example file in ${this.raiz}. If yours has another name, add it in the settings.`, t.dim);
    const repetido = (p) => this.lista.some((o) => o !== p && o.env === p.env);
    return v_flex().id("lista").flex_1().min_h(0).p(8).overflow_y_scrollbar().track_scroll(this.scroll)
      .children(this.lista.map((p, i) => h_flex().id(`par-${i}`).flex_none().h(34).px(10).gap(10).items_center().rounded(7).cursor_pointer()
        .when(i === this.cursor, (el) => el.bg(t.selected)).hover((s) => s.bg(t.hover))
        .on_click((_e, cx) => { this.cursor = i; cx.spawn((cx) => this.abrir(p, cx)); })
        .child(div().flex_1().min_w(0).truncate().child(this.curto(p.env)))
        .when(repetido(p), (el) => el.child(div().flex_none().text_size(11).text_color(t.dim).child(`from ${this.curto(p.exemplo)}`)))
        .when(!p.existe, (el) => el.child(div().flex_none().text_size(11).text_color(t.dim).child("doesn't exist yet")))));
  }

  configuracoes(t) {
    const l = this.layout;
    const titulo = (dito) => div().text_size(12.5).font_medium().child(dito);
    const ajuda = (dito) => div().w_full().text_size(11.5).text_color(t.dim).whitespace_normal().child(dito);
    return v_flex().id("configuracoes").flex_1().min_h(0).px(20).py(16).gap(24).overflow_y_scrollbar()
      .child(v_flex().gap(6).flex_none()
        .child(titulo("Other example file names"))
        .child(h_flex().w_full().gap(8).items_center()
          .child(Input.new(this.nomes).flex_1().min_w(0).h(32).px(10).rounded(7).border_1().border_color(t.input).bg(t.background).text_size(12.5).text_color(t.foreground))
          .child(this.botao(t, "salvar-nomes", "Save", true, (cx) => this.salvarNomes(cx))))
        .child(ajuda("Separate them with commas. These always work: .env.example, .env.sample, .env.template, .env.dist, the same for .env.<name>, example.env, sample.env and template.env.")))
      .when(Boolean(l), (el) => el.child(v_flex().gap(6).flex_none().items_start()
        .child(titulo("Button in the tab bar"))
        .when(l.tem || l.cabe, (el) => el.child(this.botao(t, "barra", l.tem ? "Remove the button" : "Add button to the tab bar", false, (cx) => cx.spawn((cx) => this.mudarBarra(cx)))
          .opacity(this.gravando ? 0.5 : 1)))
        .child(ajuda(l.tem ? `The layout ${l.nome} has the button.`
          : !l.cabe ? `The layout ${l.nome} has no tab bar this mod knows. The README shows how to place the button yourself.`
          : l.doHerdr ? `${l.nome} is one of Herdr's own layouts, which it restores at every start. This makes a duplicate, switches to it and adds the button there.`
          : `Changes the layout ${l.nome}.`))))
      .when(Boolean(this.erroAjustes), (el) => el.child(div().w_full().text_size(12).text_color(t.blocked).whitespace_normal().child(this.erroAjustes)));
  }

  formulario(t) {
    return v_flex().id("campos").flex_1().min_h(0).px(20).pb(16).overflow_y_scrollbar().track_scroll(this.scroll)
      .children(this.campos.map((c) => this.linha(c, t)))
      .when(this.extras.length > 0, (el) => el
        .child(div().flex_none().pt(22).text_size(11.5).font_semibold().text_color(t.dim).child(`Not in ${this.par.exemplo?.split("/").at(-1)}`))
        .children(this.extras.map((c) => this.linha(c, t))));
  }

  linha(c, t) {
    const mono = settings()?.font_family;
    const texto = c.multilinha ? "" : this.texto(c);
    const mudou = !c.multilinha && texto.trim() !== (c.valor ?? "");
    const marca = (el, dito, cor) => el.child(div().flex_none().text_size(11).text_color(cor).child(dito));
    const nome = h_flex().gap(8).items_center()
      .child(div().min_w(0).truncate().text_size(12.5).font_medium().when(Boolean(mono), (el) => el.font_family(mono)).child(c.nome))
      .when(c.opcional, (el) => marca(el, "optional", t.dim))
      .when(c.valor == null && !c.opcional && !mudou, (el) => marca(el, "missing", t.blocked))
      .when(mudou, (el) => marca(el, "changed", t.accent));
    const controle = () => h_flex().w_full().gap(6).items_center()
      .child(Input.new(this.estados.get(c.nome)).flex_1().min_w(0).h(32).px(10).rounded(7).border_1()
        .border_color(this.foco === c.nome ? t.accent : t.input).bg(t.background).text_size(12.5).text_color(t.foreground)
        .when(Boolean(mono), (el) => el.font_family(mono)))
      .when(!texto && Boolean(c.sugestao), (el) => el.child(div().id(`usar-${c.nome}`).flex_none().px(8).py(5).rounded(7).cursor_pointer()
        .text_size(11.5).text_color(t.muted).hover((s) => s.bg(t.hover).text_color(t.foreground)).tooltip("Fill in the example's value")
        .on_click((_e, cx) => { this.estados.get(c.nome).set_value(c.sugestao); cx.notify(); }).child("Use example")))
      .when(c.segredo, (el) => {
        const aberto = this.visiveis.has(c.nome);
        return el.child(this.icone(t, `ver-${c.nome}`, aberto ? "ocultar" : "ver", aberto ? "Hide" : "Show", (cx) => {
          if (!this.visiveis.delete(c.nome)) this.visiveis.add(c.nome);
          this.estados.get(c.nome).set_masked(!this.visiveis.has(c.nome));
          cx.notify();
        }));
      });
    return v_flex().id(`campo-${c.nome}`).w_full().flex_none().pt(14).gap(5)
      .child(nome)
      .child(c.multilinha ? div().text_size(12).text_color(t.dim).child("This value spans several lines: edit it in the file.") : controle())
      .when(Boolean(c.ajuda), (el) => el.child(div().w_full().text_size(11.5).text_color(t.dim).whitespace_normal().child(c.ajuda)));
  }

  rodape(t) {
    const n = Object.keys(this.mudancas()).length;
    const pendente = n > 0 || this.env == null;
    const pode = !this.gravando && pendente;
    const [recado, cor] = this.confirmando ? ["You have unsaved changes. Do that again to discard them.", t.blocked]
      : this.erro ? [this.erro, t.blocked]
      : n ? [`${n} ${n === 1 ? "variable" : "variables"} changed`, t.dim] : [this.salvo, t.done];
    return h_flex().w_full().px(16).py(11).gap(8).items_center().flex_none().border_t(1).border_color(t.border)
      .child(div().flex_1().min_w(0).text_size(12).text_color(cor).whitespace_normal().child(recado))
      .when(this.mudouNoDisco, (el) => el.child(this.botao(t, "recarregar", "Reload", false, (cx) => {
        const digitado = this.mudancas();
        cx.spawn((cx) => this.abrir(this.par, cx, digitado));
      })))
      .child(this.botao(t, "cancelar", pendente ? "Cancel" : "Close", false, (cx) => this.sair(() => this.fechar(), cx)))
      .when(!this.maquina, (el) => el.child(this.botao(t, "salvar", this.env == null ? "Create" : "Save", true, (cx) => this.salvar(cx)).opacity(pode ? 1 : 0.5)));
  }
}
