#!/usr/bin/env bash
# hugging-Loader 検証ハーネス: launch / doctor / stop / files
# 実アプリ(tauri dev)を隔離した保存先で起動し、後始末で config.json を元に戻す。
set -euo pipefail

REPO="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../../.." && pwd)"
ROOT="${HL_VERIFY_ROOT:-${TMPDIR:-/tmp}/hugging-loader-verify}"
STATE="$ROOT/state"                 # pid / 退避した config など(stop で消える)
EVIDENCE="$ROOT/evidence"           # 証跡(stop では消さない)
DOWNLOADS="$ROOT/downloads"         # 検証用の保存先(stop では消さない)
CONFIG_DIR="$HOME/Library/Application Support/io.github.7thcode.hugging-loader"
CONFIG="$CONFIG_DIR/config.json"
PORT=1420

descendants() { # $1 の子孫 PID を列挙
  local p
  for p in $(pgrep -P "$1" 2>/dev/null || true); do echo "$p"; descendants "$p"; done
}

app_pid() { # 自分が起動したツリー内の実アプリ(target/debug/app)
  [ -f "$STATE/pid" ] || return 1
  local root; root="$(cat "$STATE/pid")"
  local p
  for p in $(descendants "$root"); do
    if ps -o command= -p "$p" 2>/dev/null | grep -q "target/debug/app"; then echo "$p"; return 0; fi
  done
  return 1
}

cmd_launch() {
  if [ -f "$STATE/pid" ] && kill -0 "$(cat "$STATE/pid")" 2>/dev/null; then
    echo "既に起動済み (pid $(cat "$STATE/pid"))。doctor を実行してください" >&2; exit 1
  fi
  if lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; then
    echo "ポート $PORT は他のプロセスが使用中。ユーザーの tauri dev を二重に操作しない。中止" >&2; exit 1
  fi
  if pgrep -f "src-tauri/target/(debug|release)/app" >/dev/null 2>&1; then
    echo "hugging-Loader が既に動作中(ユーザーのセッションの可能性)。中止" >&2; exit 1
  fi
  mkdir -p "$STATE" "$EVIDENCE" "$DOWNLOADS" "$CONFIG_DIR"
  # 既存 config を退避し、保存先を検証用ディレクトリに差し替える(空 data dir 相当)
  if [ -f "$CONFIG" ]; then cp "$CONFIG" "$STATE/config.json.bak"; else touch "$STATE/config.absent"; fi
  printf '{\n  "destinationDir": "%s"\n}\n' "$DOWNLOADS" > "$CONFIG"
  (cd "$REPO" && nohup npm run dev > "$STATE/dev.log" 2>&1 & echo $! > "$STATE/pid")
  echo "起動中 (pid $(cat "$STATE/pid"))。初回の debug ビルドは数分かかる。ログ: $STATE/dev.log"
  local i
  for i in $(seq 1 360); do # 最大 約 12 分
    if ! kill -0 "$(cat "$STATE/pid")" 2>/dev/null; then echo "npm run dev が終了した:" >&2; tail -30 "$STATE/dev.log" >&2; exit 1; fi
    if app_pid >/dev/null 2>&1 && lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; then
      sleep 3; echo "ready: app pid $(app_pid), vite :$PORT, 保存先 $DOWNLOADS"; return 0
    fi
    sleep 2
  done
  echo "タイムアウト" >&2; tail -30 "$STATE/dev.log" >&2; exit 1
}

cmd_doctor() {
  local ok=0
  [ -f "$STATE/pid" ] && kill -0 "$(cat "$STATE/pid")" 2>/dev/null && echo "OK  npm run dev 稼働中 (pid $(cat "$STATE/pid"))" || { echo "NG  この検証が起動した npm run dev が無い"; ok=1; }
  app_pid >/dev/null 2>&1 && echo "OK  実アプリ target/debug/app (pid $(app_pid))" || { echo "NG  実アプリのプロセスが無い"; ok=1; }
  lsof -nP -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1 && echo "OK  vite が :$PORT を LISTEN" || { echo "NG  :$PORT が LISTEN していない"; ok=1; }
  local v1 v2
  v1="$(node -p "require('$REPO/package.json').version")"; v2="$(node -p "require('$REPO/src-tauri/tauri.conf.json').version")"
  [ "$v1" = "$v2" ] && echo "OK  version $v1 (package.json == tauri.conf.json)" || { echo "NG  version 不一致 $v1 / $v2"; ok=1; }
  grep -q "\"$DOWNLOADS\"" "$CONFIG" 2>/dev/null && echo "OK  config.json の保存先 = $DOWNLOADS" || { echo "NG  config.json の保存先が検証用ではない(ユーザーのフォルダに書く恐れ)"; ok=1; }
  echo "build: $(cd "$REPO" && git rev-parse --short HEAD) $(cd "$REPO" && git branch --show-current)"
  exit $ok
}

cmd_files() { # 保存先の副作用を観測(読み取りのみ)
  echo "== $DOWNLOADS"; ls -la "$DOWNLOADS"
  if [ -f "$DOWNLOADS/.hugging-loader-manifest.json" ]; then echo "== manifest"; cat "$DOWNLOADS/.hugging-loader-manifest.json"; echo; fi
}

cmd_shot() { # $1 = ファイル名(証跡ディレクトリ内)。アプリのウィンドウだけを撮る(他アプリは写さない)
  [ -n "${1:-}" ] || { echo "usage: $0 shot <name.png>" >&2; exit 2; }
  local pid wid
  pid="$(app_pid)" || { echo "実アプリが無い" >&2; exit 1; }
  wid="$(swift -e 'import CoreGraphics
let pid = Int32(CommandLine.arguments[1])!
let l = CGWindowListCopyWindowInfo(.optionOnScreenOnly, kCGNullWindowID) as! [[String: Any]]
for w in l where (w["kCGWindowOwnerPID"] as? Int32) == pid { print(w["kCGWindowNumber"]!); break }' "$pid" 2>/dev/null | tail -1)"
  [ -n "$wid" ] || { echo "ウィンドウが見つからない" >&2; exit 1; }
  mkdir -p "$EVIDENCE"; screencapture -x -o -l "$wid" "$EVIDENCE/$1"; echo "$EVIDENCE/$1"
}

cmd_stop() {
  if [ -f "$STATE/pid" ]; then
    local root; root="$(cat "$STATE/pid")"
    local pids; pids="$(descendants "$root") $root"
    # shellcheck disable=SC2086
    kill $pids 2>/dev/null || true; sleep 2; kill -9 $pids 2>/dev/null || true
  fi
  if [ -f "$STATE/config.json.bak" ]; then cp "$STATE/config.json.bak" "$CONFIG"
  elif [ -f "$STATE/config.absent" ]; then rm -f "$CONFIG"; fi
  rm -r "$STATE"
  echo "停止し config.json を復元した。証跡は残してある: $EVIDENCE / 保存先: $DOWNLOADS"
}

case "${1:-}" in
  launch) cmd_launch ;; doctor) cmd_doctor ;; files) cmd_files ;; shot) shift; cmd_shot "$@" ;; stop) cmd_stop ;;
  evidence-dir) echo "$EVIDENCE" ;;
  *) echo "usage: $0 {launch|doctor|files|shot|stop|evidence-dir}" >&2; exit 2 ;;
esac
