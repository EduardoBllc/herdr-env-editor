# Env Editor for Herdr

Edit a project's `.env` as a form, inside the [Herdr](https://herdr.dev) desktop app. Each variable in `.env.example` is a field, with the example's comment as its help.

![Env Editor](preview.png)

- **See what's missing.** Variables the `.env` doesn't have are marked, and one click fills in the example's value. Commented-out ones show as optional.
- **Only your changes are written.** Order, comments and every other line stay as they were. If the file changed on disk in the meantime, nothing is overwritten.
- **Secrets start masked.**
- **Several `.env` files?** It lists every example in the repo, up to 3 levels deep, and you pick one.

## Install

```sh
git clone https://github.com/EduardoBllc/herdr-env-editor.git
cp -R herdr-env-editor/mods/env-editor ~/.config/herdr-app/mods/
```

Then, with a terminal of your project focused, open the command palette and choose **Edit .env**.

To update, `git pull` and copy it again. A link instead of a copy works only if the clone is inside your home folder: the command palette can't read mods outside it, so **Edit .env** wouldn't show.

## A button in your layout

The mod can also be a **.env** button that opens the dialog. Add this block to a row of your layout (`~/.config/herdr-app/layouts/<name>.json`), such as a tab bar or a status bar:

```json
{ "id": "env-button", "type": "block", "size": { "px": 78 }, "content": { "mod": "env-editor", "props": { "part": "button" } } }
```

To put it beside a tab bar that takes a whole row, wrap that block in a `row` of the same height, give the tab bar `"size": { "weight": 1 }` and add the button after it. An update of the layout can overwrite the change.

## Good to know

- It runs `sh`, `git` and `find` to locate the files, reads the example and the `.env` you open, and writes only that `.env`. It doesn't use the network.
- Files on another machine (a space over ssh) are read only.
- Values that span several lines have to be edited in the file.
- Only tried on macOS.

[RECIPE.md](RECIPE.md) describes everything it does.

## Tests

```sh
node --test tests/*.test.mjs   # Node 24
herdr-app check mods/env-editor
```

## License

[MIT](LICENSE). The icons are from [Lucide](https://lucide.dev), under [its own license](mods/env-editor/LICENSE-lucide.txt).
