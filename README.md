# Env Editor for Herdr

Edit a project's `.env` as a form, inside the [Herdr](https://herdr.dev) desktop app. Each variable in `.env.example` is a field, with the example's comment as its help.

Available in the [Herdr gallery](https://herdr.dev/mods/EduardoBllc/herdr-env-editor/).

![Env Editor](preview.png)

- **See what's missing.** Variables the `.env` doesn't have are marked, and one click fills in the example's value. Commented-out ones show as optional.
- **Only your changes are written.** Order, comments and every other line stay as they were. If the file changed on disk in the meantime, nothing is overwritten.
- **Secrets start masked.**
- **Several `.env` files?** It lists every example in the repo and you pick one.
- **No example?** The fields are the variables of the `.env` itself.

## Install

```sh
git clone https://github.com/EduardoBllc/herdr-env-editor.git
cp -R herdr-env-editor/mods/env-editor ~/.config/herdr-app/mods/
```

Then, with a terminal of your project focused, open the command palette and choose **Edit .env**.

To update, `git pull` and copy it again. A link instead of a copy works only if the clone is inside your home folder: the command palette can't read mods outside it, so **Edit .env** wouldn't show.

## Example files

These names work with no setup:

| Example | Edits |
| --- | --- |
| `.env.example`, `.env.sample`, `.env.template`, `.env.dist` | `.env` |
| `example.env`, `sample.env`, `template.env` | `.env` |
| `.env.<name>.example`, and the same with the other endings | `.env.<name>` |

If only `.env.local` exists, `.env.example` edits that one. If both exist, you pick.

Yours has another name, such as `env.example` or `.env.tpl`? Add it in the settings (the gear in the dialog). It applies to every project.

A variable that is commented out in the example counts as optional.

## Optional: a button in your layout

The mod can also be a **.env** button that opens the dialog. Installing doesn't change your layout: to have the button, add this block to a row of `~/.config/herdr-app/layouts/<name>.json`, such as a status bar:

```json
{ "id": "env-button", "type": "block", "size": { "px": 78 }, "content": { "mod": "env-editor", "props": { "part": "button" } } }
```

Herdr restores its own layouts at every start, so if you use one of them, duplicate it first and edit the copy:

```sh
herdr-app do layout.clone '{"name":"main","as":"my-layout"}'
```

## Good to know

- It runs `sh`, `git` and `find` to locate the files, reads the example and the `.env` you open, and writes only that `.env`. It doesn't use the network.
- Files on another machine (a space over ssh) are read only.
- Values that span several lines have to be edited in the file.
- Tried on macOS and Linux. It isn't expected to work on Windows, which has no `sh` or `find`.
- Outside a git repo it looks 3 levels deep.

[RECIPE.md](RECIPE.md) describes everything it does.

## Tests

```sh
node --test tests/*.test.mjs   # Node 24
herdr-app check mods/env-editor
```

## License

[MIT](LICENSE). The icons are from [Lucide](https://lucide.dev), under [its own license](mods/env-editor/LICENSE-lucide.txt).
