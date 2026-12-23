# Env Editor for Herdr

Edit a project's `.env` as a form, inside the [Herdr](https://herdr.dev) desktop app. Each variable in `.env.example` is a field, with the example's comment as its help.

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

## A button in the tab bar

In the settings, **Add button to the tab bar** puts a **.env** button beside your tabs, and the same place removes it. It goes at the right end, or before the first tab on Linux and Windows when Herdr draws the window's own buttons there. Herdr restores its own layouts at every start, so if you use one of them the mod first makes a duplicate and switches to it.

If your layout has no tab bar the mod knows, place this block yourself in any row of `~/.config/herdr-app/layouts/<name>.json`, such as a status bar:

```json
{ "id": "env-button", "type": "block", "size": { "px": 78 }, "content": { "mod": "env-editor", "props": { "part": "button" } } }
```

## Good to know

- It runs `sh`, `git` and `find` to locate the files, reads the example and the `.env` you open, and writes only that `.env`. The button is the one exception: adding or removing it writes your layout file. It doesn't use the network.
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
