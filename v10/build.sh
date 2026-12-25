#!/bin/sh
# 把 src/ 組成單一 HTML，不連外面的字型或程式。
#   v10/build.sh            → v10/index.html（完整網頁，可直接用瀏覽器開）
#   v10/build.sh fragment   → 印到標準輸出，沒有 doctype/html/body 外殼（發布成 Artifact 用）
#   SAVE_KEY=名稱           → 換一個存檔位置（預覽版用，不碰正式版的存檔）
set -e
cd "$(dirname "$0")/src"
body() {
  cat head.html
  echo '<script>'
  if [ -n "$SAVE_KEY" ]; then echo "var ARRIVE_SAVE_KEY = '$SAVE_KEY';"; fi
  for f in core.js app.js ui.js sheets.js practice.js atlas.js; do cat "$f"; echo; done
  echo '</script>'
}
if [ "$1" = "fragment" ]; then
  body
else
  {
    echo '<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"></head><body>'
    body
    echo '</body></html>'
  } > ../index.html
  echo "built ../index.html $(wc -c < ../index.html) bytes"
fi
