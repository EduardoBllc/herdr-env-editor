// O script que acha os arquivos: recebe a pasta e os nomes extras, e escreve a pasta real, a raiz do
// repo (ou a própria pasta) e um caminho por linha, com repetidos.
//
// No repo, o git dá os examples em qualquer nível, sem entrar no que ele ignora; os .env, que ele
// ignora, saem das pastas desses examples. O find cobre 3 níveis: pasta sem git, .env sem example e
// example ignorado por engano. Na home nenhum dos dois desce: o macOS pediria permissão para
// Documentos, Mesa etc.
export const PROCURAR = `cd "$1" || exit 1
shift
pwd -P
raiz=$(git rev-parse --show-toplevel 2>/dev/null || pwd -P)
echo "$raiz"
pelo_git() {
  [ "$raiz" = "$HOME" ] && return
  for n; do set -- "$@" ":(glob)**/$n"; shift; done
  git -C "$raiz" -c core.quotepath=off ls-files -co --exclude-standard -- '*.env' '*.env.*' "$@" 2>/dev/null |
    while IFS= read -r f; do
      [ -f "$raiz/$f" ] || continue
      p="$raiz/$f"
      for v in "$p" "\${p%/*}"/.env* "\${p%/*}"/*.env; do [ -f "$v" ] && printf '%s\\n' "$v"; done
    done
}
pelo_disco() {
  niveis=3; [ "$raiz" = "$HOME" ] && niveis=1
  for n; do set -- "$@" -o -name "$n"; shift; done
  find "$raiz" -mindepth 1 -maxdepth $niveis \\( -type d \\( -name '.*' -o -name node_modules -o -name venv -o -name dist \\) -prune \\) -o \\( ! -type d \\( -name '*.env*' "$@" \\) -print \\) 2>/dev/null
}
pelo_git "$@"
pelo_disco "$@"
exit 0`;
