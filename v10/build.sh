#!/bin/sh
# 把 src/ 組成單一 HTML，不連外面的字型或程式。
#   v10/build.sh                         → v10/index.html（正式版，完整網頁，可直接用瀏覽器開；存檔位置 arrive-v10）
#   v10/build.sh fragment                → 正式版印到標準輸出，沒有 doctype/html/body 外殼（發布成 Artifact 用）
#   v10/build.sh trial 名稱 檔案.html     → 試用版，完整網頁，寫到指定的檔案；存檔位置 arrive-v10-名稱，畫面標「試用版」
#   v10/build.sh trial-fragment 名稱     → 試用版印到標準輸出，沒有外殼
# 要交給別人試的檔案一律用 trial 組，不要拿 v10/index.html 去改名：那一份存在正式版的位置。
# 試用版多接一段 trial.js（驗收情境：幾天前、好幾個人的紀錄先做好，點一下就到要驗的地方）；正式版沒有這一段。
set -e
cd "$(dirname "$0")"
MODE="$1"; TRIAL=""; OUT=""; HERE="$OLDPWD"
case "$MODE" in
  ''|fragment) ;;
  trial|trial-fragment)
    TRIAL="$2"
    case "$TRIAL" in ''|*[!a-z0-9]*) echo "試用版要給名稱（小寫英文和數字）" >&2; exit 1;; esac
    if [ "$MODE" = trial ]; then
      OUT="$3"; if [ -z "$OUT" ]; then echo "試用版要給輸出的檔案，不會寫到 v10/index.html" >&2; exit 1; fi
      case "$OUT" in /*) ;; *) OUT="$HERE/$OUT";; esac
      if [ "$(basename "$OUT")" = index.html ] && [ "$(cd "$(dirname "$OUT")" && pwd)" = "$(pwd)" ]; then echo "試用版不能寫到正式版的 v10/index.html" >&2; exit 1; fi
    fi ;;
  *) echo "不認得 $MODE" >&2; exit 1;;
esac
if [ -n "$SAVE_KEY" ]; then echo "不用 SAVE_KEY 了：試用版用 v10/build.sh trial 名稱 檔案.html" >&2; exit 1; fi
cd src
LINE="  var TRIAL = '';"
if [ "$(grep -cxF "$LINE" core.js)" != 1 ]; then echo "core.js 裡找不到 TRIAL 那一行，不能組" >&2; exit 1; fi
core() { if [ -n "$TRIAL" ]; then sed "s/^  var TRIAL = '';\$/  var TRIAL = '$TRIAL';/" core.js; else cat core.js; fi; }
head_() { if [ -n "$TRIAL" ]; then sed "1s|</title>|（試用版）</title>|" head.html; else cat head.html; fi; }
body() {
  head_
  echo '<script>'
  core; echo
  for f in app.js ui.js sheets.js practice.js atlas.js; do cat "$f"; echo; done
  if [ -n "$TRIAL" ]; then cat trial.js; echo; fi
  echo '</script>'
}
page() {
  echo '<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body>'
  body
  echo '</body></html>'
}
case "$MODE" in
  fragment|trial-fragment) body;;
  trial) page > "$OUT"; echo "built $OUT（試用版，存檔位置 arrive-v10-$TRIAL）$(wc -c < "$OUT") bytes";;
  *) page > ../index.html; echo "built ../index.html $(wc -c < ../index.html) bytes";;
esac
