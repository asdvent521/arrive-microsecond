# v10 測試

先組建，再一次跑一個檔（每個檔最上面寫它測什麼、怎麼跑）：

```sh
sh v10/build.sh
node v10/tests/core.test.js        # 規則層
node v10/tests/goals.test.js       # 規則層：目標、份數、四個規則
node v10/tests/compare.test.js     # 對照程式：從組好的 v10/index.html 拿出規則層跑
NODE_PATH=<裝 playwright 的地方> node v10/tests/t_sizes.js v10/index.html shots
```

畫面測試都用手指按：先確認 `elementFromPoint` 打到的就是那個按鈕，再點那個座標（`lib.js`）。預設手機轉橫（780×360）。v10 不連外，測試裡有任何一個外面的網址就算失敗。

## 規則層

| 檔 | 測什麼 |
| --- | --- |
| `core.test.js` | 每天最多給幾樣、每天一版、一樣換一樣、那一微秒成交、保留和兌現、取消和補判、人情鏈、展示和家規、公告欄（找、接成一圈）、藏、存檔和舊存檔 |
| `goals.test.js` | 目標和組件的份數（備妥、路上、還差、公告還找）、指定用途、確認已有、已產生、登記、沒公開的不外洩、對得上的三級、照送出那一刻的內容、一圈收需要、舊訊息、舊存檔、改目標被擋下來不留一半、換來別的東西先問、用掉的不會變回來、到期退回 |
| `compare.test.js` | 另一個 AI 檢查 v10.0 時列的情況，和驗收表「五個組件」那一列，在組好的檔上照規格走一次 |

## 資源圖和教學

| 檔 | 測什麼 |
| --- | --- |
| `t_sizes.js` | 七種螢幕大小一打開看得到目標和缺件、不超出畫面、每顆鈕捲得到按得到 |
| `t_atlas.js` | 從寫目標到登記成品整條走一次；公開範圍；所有資源；匯出、匯入、壞掉的存檔 |
| `t_parts.js` | 換來的東西用在哪一件、改組件被擋下來、刪掉做好的目標、公告欄掛滿的提醒、到期退回、200 件的目標 |
| `t_practice.js` | 新手教學橫放直放各走一次、離開、重練、回到原本的角色、正式存檔不變 |
| `t_deals.js` | 談好以後改名、下架；開新角色的兩個勾；兌現時問需要做到了嗎；舊訊息換不出去 |
| `t_map.js`、`t_village.js` | 交換網絡；鄰居 |

## 表格世界

| 檔 | 測什麼 |
| --- | --- |
| `t_sheets.js` | 五張紙、用手指換一次、兌現、資源表、規則表、讀 v8 存檔 |
| `t_cards.js`、`t_board.js`、`t_find.js`、`t_needs.js` | 看需要的卡片、公告欄、分類和找、需要那一塊 |
| `t_chain.js`、`t_tree.js`、`t_together.js`、`t_multi.js` | 接成一圈、整條鏈、一起成交的時段、多人時段 |
| `t_cancel.js`、`t_who.js`、`t_self.js`、`t_greet.js`、`t_favor.js` | 取消和補判、誰約的和照哪一版規則、自己的角色之間換、打招呼密鑰和固定約、人情鏈 |
| `t_chars.js`、`t_gate.js`、`t_gpage.js`、`t_hide.js` | 多個角色、展示和家規、家規頁、藏 |
| `t_escape.js` | 打進去的字一律當普通字，每一張紙和資源圖都走一遍 |

`lib.js` 是共用的手指和開頁工具，`bulk.js` 產生三年份的資料。

## v9 有、這裡沒有的

`t_house`、`t_build`、`t_empty`、`t_nature`（3D 房子、自己蓋、空地、房子當首頁）和 `t_tutorial`（引路人教學）測的東西 v10 沒有了，改由 `t_atlas`、`t_sizes`、`t_practice` 測新的首頁和教學。`t_calendar`（日曆長在房子上）也是；日曆那張紙和藏在 `t_hide`、`t_sheets`。這幾檔留在 `v9/tests/`。
