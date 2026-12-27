#!/bin/sh
# Installs or updates gstack for this folder only. Windows, in Git Bash. Takes a minute or two and about 1.2 GB.
#
#   bash core/gstack.sh           install from ~/gstack, fetching it first if it is not there
#   bash core/gstack.sh update    get the newest version first, then install
#
# Its own setup needs help on Windows: Bun must be on the PATH of Git Bash, one path must not be rewritten on the way,
# and the skills it generates contain backslash paths that Git Bash cannot read.
# The very first run on a computer without Bun was done by hand, not with this script.
set -u
root="$(cd "$(dirname "$0")/.." && pwd)"
skills="$root/.claude/skills"
src="$HOME/gstack"
export GSTACK_UPDATE_CHANNEL=stable DO_NOT_TRACK=1 DISABLE_TELEMETRY=1

[ -d "$src/.git" ] || git clone --depth 1 --branch stable https://github.com/garrytan/gstack "$src" || exit 1
if [ "${1:-}" = update ]; then
  # Setup writes its name prefix into tracked files of the checkout, so a plain pull would refuse.
  # Put them back first. Setup writes them again below. Do not keep changes of your own in ~/gstack.
  git -C "$src" checkout -- . && git -C "$src" pull --ff-only || exit 1
fi
cd "$src" || exit 1

setup() {
  rm -rf "$skills/gstack"
  ./setup --yes --host claude --claude-install-root "$skills" --prefix --pack full --no-browser \
    --no-destructive-guard --no-timeline-stop-hook --no-harness-auto --no-team
}

# Without Bun the first run installs it and may stop there.
[ -x "$HOME/.local/bin/bun.exe" ] || setup
if [ ! -e "$HOME/bin/bun" ]; then
  mkdir -p "$HOME/bin"
  cat > "$HOME/bin/bun" <<'BUN'
#!/bin/sh
# Lets Git Bash find the Bun that gstack's setup installed. Safe to delete if gstack is removed.
# Git Bash rewrites /c/... to C:/... for Windows programs, and gstack's setup refuses C:/... as --install-root,
# so that one value is passed through unchanged.
prev=""
for arg in "$@"; do
  [ "$prev" = "--install-root" ] && export MSYS2_ARG_CONV_EXCL="$arg"
  prev="$arg"
done
exec "$HOME/.local/bin/bun.exe" "$@"
BUN
  chmod +x "$HOME/bin/bun"
fi
PATH="$HOME/bin:$PATH"

setup
code=$?
# 126 comes from its PDF tool: Windows Smart App Control blocks that unsigned program. The skills are in place by then.
[ "$code" = 0 ] || [ "$code" = 126 ] || { echo "gstack setup stopped with $code"; exit "$code"; }

node -e '
const fs = require("fs"), path = require("path"), os = require("os");
const [skills] = process.argv.slice(1), renders = path.join(os.homedir(), ".gstack", "render", "installs");
const slashed = renders.replaceAll("\\", "/") + "/", forms = [renders + "\\", renders + "/", slashed.slice(0, -1) + "\\"];
let files = 0;
const walk = (dir) => { for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
  const p = path.join(dir, e.name);
  if (e.isDirectory()) { if (e.name !== "node_modules") walk(p); continue; }
  if (!p.endsWith(".md")) continue;
  const text = fs.readFileSync(p, "utf8"), fixed = forms.reduce((t, bad) => t.replaceAll(bad, slashed), text);
  if (fixed !== text) { fs.writeFileSync(p, fixed); files += 1; }
} };
for (const name of fs.readdirSync(skills)) if (name.startsWith("gstack-") || name === "_gstack-command") walk(path.join(skills, name));
walk(renders);
console.log("paths fixed in " + files + " files");
' "$(cygpath -w "$skills")" || exit 1

"$skills/gstack/bin/gstack-doctor"
