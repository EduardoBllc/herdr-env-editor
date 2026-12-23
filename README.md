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

## Optional: a button in the tab bar

Installing the mod adds **Edit .env** to the command palette and nothing else. It can also be a **.env** button, but a mod can't add itself to a layout, so you (or your agent) place it once:

1. If you use one of Herdr's own layouts, duplicate it first. Herdr restores its own at every start, so an edit there wouldn't last. This also switches to the copy:

   ```sh
   herdr-app do layout.clone '{"name":"main","as":"my-layout"}'
   ```

2. In `~/.config/herdr-app/layouts/my-layout.json`, find the block with `"id": "tabs"` and change its `size` to `{ "weight": 1 }`.
3. Put this row where that block was, with the block inside it as shown:

   ```json
   { "id": "tabs-row", "type": "row", "size": { "px": 46 }, "resizable": false, "children": [
     /* the "tabs" block goes here */
     { "id": "env-slot", "type": "column", "size": { "px": 78 }, "resizable": false, "window_drag": true, "children": [
       { "id": "env-top", "type": "row", "size": { "px": 11 }, "children": [] },
       { "id": "env-button", "type": "block", "size": { "px": 35 }, "content": { "mod": "env-editor", "props": { "part": "button" } } }
     ] }
   ] }
   ```

The `env-button` block works in any other row too, such as a status bar.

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
