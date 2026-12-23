# Env Editor

A dialog that edits a project's `.env` as a form. Each variable in `.env.example` is a field, with the example's comment as its help, so you see what a project needs, what you already have and what is missing. Saving changes only the lines you edited.

![Env Editor](preview.png)

## What you see

- **The dialog**: 720px wide, 85% of the window's height, centered, on `popover`.
- **Header**: the file's path from the repo's root (`.env`, `backend/.env`) in 15px semibold, under it 11.5px `dim` text saying which example the fields come from, that the file doesn't exist yet, that there is no example, or that it's on another machine and read only. A gear (settings) and a close button at the right; a back button at the left when there is more than one file.
- **File list**, only when there is more than one choice: 34px rows with each `.env`'s path, the ones in the terminal's own folder first. At the end of a row, 11px `dim`: "from <example>" when two rows edit the same `.env`, "doesn't exist yet" when there is only an example. The chosen row is `selected`.
- **A field**, one under the other, 14px apart: the variable's name in 12.5px medium, in the terminal's font; the input (32px high, 7px corners, `background`, `input` border, `accent` while focused); the help in 11.5px `dim`, wrapping.
- **Marks after a name**, 11px: "optional" in `dim` (commented out in the example), "missing" in `blocked` (required, not in the `.env`), "changed" in `accent`.
- **Beside an input**: "Use example" when the field is empty and the example has a value, which also shows as the placeholder; an eye button on secrets, which start masked.
- **"Not in .env.example"**: a heading after the example's fields, then the variables only the `.env` has.
- **Footer**: at the left how many variables changed, the error, or in `done` how many were just saved; at the right Cancel (Close when there is nothing to save) and Save (Create when the file doesn't exist), half transparent while there is nothing to save. Reload joins them when the file changed on disk.
- **Settings**, in place of the form, with a back button: a field with the other example file names and Save; under it, "Add button to the tab bar" or "Remove the button", with a line saying which layout changes.
- **The button**, only where a layout puts it: a 14px sliders icon and ".env" in 12.5px `muted`, 28px high with 7px corners, `hover` under the pointer.

## How it behaves

- It shows no agents, so no agent status either.
- **Opening**: "Edit .env" in the command palette, or a click on the button. It searches from the focused terminal's folder: the whole git repo, skipping what git ignores, or that folder outside one, 3 levels deep. With one choice it goes straight to the form.
- **Files**: `X` followed by `.example`, `.exemplo`, `.sample`, `.template` or `.dist` stands for `X`, where `X` ends in `.env` or `.env.<name>`: `.env`, `.env.e2e`, `common.env`. `example.env`, `exemplo.env`, `sample.env` and `template.env` stand for `.env`.
- **Other names** come from the settings and apply to every project. A name without its last ending says which file it stands for (`.env.staging.tpl` is `.env.staging`) when that is a `.env` name; otherwise it stands for `.env`.
- **`.env.local`** with no example of its own uses the one for `.env`: instead of `.env` when only `.env.local` exists, and as a second choice when both do.
- **No example anywhere**: the choices are the `.env` files, and the fields are their own variables. Nothing is "missing"; commented-out variables are optional.
- **The settings open over the form**, which keeps what was typed. Saving the names searches again.
- **Adding the button** wraps the tab bar's block in a row of the same height and writes the layout file. The button is at the right of the tabs; when `window().buttons` is true it is at their left, since the tab bar draws the window's buttons in the right corner. On one of Herdr's own layouts it duplicates the layout first (`layout.clone`, which also switches to it). Removing it puts the block back.
- **Values are the raw text after `=`**, quotes included, without the comment at the end of the line.
- **Saving** rewrites only the changed lines and keeps order, comments, blank lines, `export` and CRLF. For a variable set more than once, the last one counts and changes.
- **Saving keeps the dialog open.** The fields then show what was written, quotes included, except one you typed in meanwhile, and the next save builds on it.
- **A variable the `.env` doesn't have** goes after the one before it in the example. If the `.env` has it commented out, the same value uncomments that line and another value goes in below it.
- **Emptying** a required variable leaves `NAME=`. Emptying an optional one comments the line out, since an empty value would still count as set.
- **Quotes are added** only to a value some readers would cut (it has `#`) or that was pasted with line breaks, which become `\n`. A value whose quotes don't close isn't saved.
- **No `.env` yet**: the fields start with the example's values, and Create writes the example with your changes.
- **The file changed on disk** since it was read: nothing is written. Reload reads it again and keeps what you typed.
- **Secrets** are found by name (password, secret, token, key, JWT, DSN and the Portuguese and Spanish words, but not public keys, TTLs, paths or URLs) or by a password inside a URL.
- **Keys**: Tab and Shift-Tab, or Enter, move between fields; Cmd-S or Ctrl-S saves; Esc closes, or leaves the settings. With unsaved changes, Esc, Cancel, close and back ask to be repeated. In the file list, Up, Down and Enter.
- **On another machine** (a space over ssh) it reads the files there and doesn't offer to save.

## Built from

- **Mod** `mods/env-editor/`: `mod.json` (`place: "none"`, a dialog overlay with `modal: true`, one palette entry), `main.js` (the dialog), `env.js` (text in, fields or new text out), `barra.js` (a layout in, the layout with or without the button out), `busca.js` (the search script) and six Lucide icons. Only `main.js` touches Herdr and the disk. It has no layout and no `keys.json`.
- **Props**: `props.part` `"button"` draws the button, which runs `mod.open {name: "env-editor"}`; without it, the dialog. The button needs a block about 78px wide.
- **herdr**: `focused`, `spaces`, `theme`, `settings`, `props`, `exec`, `readTextFile`, `writeTextFile`, `run`, `closeOverlay`, `checking`, `shared`, `setShared`, `appHome`, `window`.
- **Programs**: `sh`, `git` (to find the repo's root and its examples; it works without) and `find`. No network.
- **Reads and writes** outside its folder: it lists files named `*.env*` and the names from the settings, reads the chosen example and its `.env`, and writes that `.env`. The settings also read `installed.json` and the shown layout, and the button writes that layout. The names are kept in the shared value `env-editor.names`.
- **Tests**: `node --test tests/*.test.mjs` (Node 24), with a fake Herdr and an in-memory disk; the search runs for real in a temporary git repo.

## Watch out

- A text field keeps Tab for itself, and Herdr closes a dialog on Esc before `on_key_down` sees it. Bind both with `cx.bind_keys` under a `key_context` of the mod's own and that context `> Input`, and handle them with `on_action`.
- The dialog takes the keyboard as it opens: focus the first field again 600ms later.
- `writeTextFile(path, text, expected)` is the guard against overwriting: pass the text that was read, never a fresh read.
- Comments can hold prose that starts like a variable (`# MODE=production, without the file it won't start`). A commented line with unquoted spaces and punctuation after a word is treated as prose.
- A value that spans several lines shows as a note and can only be edited in the file.
- `writeTextFile` only writes on this computer.
- The command palette only reads mods whose real path is inside the home folder. A mod linked from another disk loads, but its palette entry doesn't show, and nothing says why.
- In the home folder it doesn't look into subfolders, so macOS doesn't ask for access to Documents and the like.
- Outside git, hidden folders, `node_modules`, `venv` and `dist` are skipped.
- `git ls-files` finds the examples but not the `.env` files, which git ignores: those come from the folders of the examples it found.
- It needs `sh` and `find`, so it isn't expected to work on Windows. It was tried on macOS and Linux.
- Herdr restores its own layouts at every start. `installed.json` lists them as `layout:<name>`.
- `layout.clone` returns before the duplicate is on screen: wait for `shared("layout")` to change.
- Saving doesn't restart whatever uses the `.env`.

## Done when

- `herdr-app check mods/env-editor` and `node --test tests/*.test.mjs` pass.
- In a folder with one `.env.example`, "Edit .env" opens the form with a field per variable, commented ones marked "optional" and absent ones "missing".
- Changing one field and saving leaves `git diff --no-index` of the old and new file with that one line, and the dialog open.
- Saving after another program changed the file writes nothing and offers Reload, which keeps the typed value.
- A field named like a password starts masked, and the eye shows it.
- A folder with two examples shows the list first.
- A folder with only a `.env` opens it, and saving changes only the edited line.
- "Add button to the tab bar" shows the button beside the tabs, and "Remove the button" gives the layout file its earlier content back.
