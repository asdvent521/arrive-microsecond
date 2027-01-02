// 一條指令跑全部檢查，本機和每次提交 PR 跑的是同一條：
//   node v10/tests/all.js              → 全部
//   node v10/tests/all.js rules        → 只跑規則層（不用裝 playwright）
//   node v10/tests/all.js screens      → 只跑畫面
//   FILES=hold node v10/tests/all.js   → 只跑名字對得上的檔（會寫明只跑了一部分，不能當成全部通過）
// 乾淨的電腦先裝一次：npm install --no-save --no-package-lock playwright@1.63.0 && npx playwright install --with-deps chromium
// PAR＝同時跑幾個（預設看有幾核，最多 4）、OUT＝紀錄和截圖放哪裡（預設放暫存資料夾）
//
// 這幾種都算沒過，會標出是哪一個，並回傳非 0：測試沒過、程式讀不進來、中途斷掉、跑太久、一題都沒有、題數比清單少、清單上的檔案不見了、資料夾裡有檔案沒列進清單、組不起來、v10/index.html 不是現在的 src 組出來的。
// 只有全部真的跑完、都過，才印「全部通過」。
var fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
var HERE = __dirname, V10 = path.join(HERE, '..'), ROOT = path.join(V10, '..');

/* ---------- 清單：檔名、至少要有幾題。加了題目把數字改大；拿掉題目要改這裡，提交的時候看得出來 ----------
 * html：規則層除了測 src/core.js，也拿實際組出來的試用版再測一次 */
var RULES = [
  ['core.test.js', 134], ['goals.test.js', 40], ['count.test.js', 36], ['compare.test.js', 22], ['left.test.js', 28],
  ['step.test.js', 18, 'html'], ['revise.test.js', 11, 'html'], ['release.test.js', 22, 'html'], ['hold.test.js', 36, 'html'], ['gather.test.js', 24, 'html'], ['scrap.test.js', 26, 'html'], ['people.test.js', 25, 'html'],
  ['promise.test.js', 25, 'html'], ['plus.test.js', 15, 'html'], ['seven.test.js', 77, 'html'], ['mix.test.js', 7, 'html'], ['outside.test.js', 33, 'html'],
  ['cross.test.js', 60, 'html'], ['walk.test.js', 25, 'html'],
  ['ring.test.js', 18, 'html'], ['see.test.js', 12, 'html'], ['oldsave.test.js', 18, 'html'], ['edge.test.js', 14, 'html'],
  ['source.test.js', 21, 'html'], ['rights.test.js', 15, 'html'], ['turn.test.js', 21, 'html'], ['blend.test.js', 6, 'html']
];
var SCREENS = [
  ['t_cases.js', 301, 'zones'], ['t_recheck.js', 228], ['t_steps.js', 190], ['t_release.js', 165], ['t_promise.js', 144], ['t_sheets.js', 124], ['t_scrap.js', 123], ['t_gather.js', 93], ['t_people.js', 87], ['t_revise.js', 84], ['t_hold.js', 75], ['t_sizes.js', 71], ['t_left.js', 64], ['t_parts.js', 56], ['t_chars.js', 52],
  ['t_atlas.js', 45], ['t_cards.js', 44], ['t_left2.js', 43], ['t_left3.js', 38], ['t_greet.js', 38], ['t_board.js', 35], ['t_favor.js', 35], ['t_who.js', 32], ['t_practice.js', 31], ['t_cancel.js', 30], ['t_chain.js', 29], ['t_find.js', 29], ['t_hide.js', 28], ['t_left4.js', 26], ['t_tree.js', 26],
  ['t_cross.js', 318, 'zones'], ['t_ring.js', 156], ['t_deals.js', 23], ['t_multi.js', 23], ['t_trial.js', 23], ['t_village.js', 22], ['t_map.js', 19], ['t_self.js', 19], ['t_gpage.js', 18], ['t_together.js', 18], ['t_needs.js', 15], ['t_count.js', 14], ['t_escape.js', 14], ['t_gate.js', 11]
];
var LIMIT = 15 * 60 * 1000;   // 一個檔最多跑 15 分鐘

/* ---------- 跑一個檔、判過不過 ---------- */
// 每一題過了印一行「ok…」或「通過…」，沒過印「FAIL…」或「未過…」
function count(out) { return (out.match(/^(ok|通過)[ :：]/gm) || []).length; }
function verdict(r, min) {
  var n = count(r.out), bad = (r.out.match(/^(FAIL|未過).*/gm) || []), why = [];
  if (r.timeout) why.push('跑太久，停掉了'); else if (r.signal) why.push('中途斷掉（' + r.signal + '）'); else if (r.code) why.push(n || bad.length ? '回傳 ' + r.code : '讀不進來或一開始就壞了（回傳 ' + r.code + '）');
  if (bad.length) why.push(bad.length + ' 題沒過'); if (!n) why.push('一題都沒跑到'); else if (n < min) why.push('只有 ' + n + ' 題，清單寫至少 ' + min + ' 題'); return { n: n, why: why };
}
// 各個檔自己的「只跑哪幾題、跑幾趟」不帶進去：這裡一律照預設整個跑完
function cleanEnv(env) { var e = Object.assign({}, process.env, env || {}); ['ONLY', 'RUN', 'RUNS', 'SEED', 'STEPS', 'KEY', 'SAVE_KEY'].forEach(function (k) { delete e[k]; }); return e; }
function run(cmd, args, env, limit, done) {
  var out = '', t0 = Date.now(), late = false, p = cp.spawn(cmd, args, { cwd: ROOT, env: cleanEnv(env), stdio: ['ignore', 'pipe', 'pipe'] }), timer = setTimeout(function () { late = true; p.kill('SIGTERM'); setTimeout(function () { p.kill('SIGKILL'); }, 5000).unref(); }, limit), end = function (r) { if (!done) return; clearTimeout(timer); var d = done; done = null; d(Object.assign({ out: out, ms: Date.now() - t0, timeout: late }, r)); };
  [p.stdout, p.stderr].forEach(function (s) { s.setEncoding('utf8'); s.on('data', function (x) { out += x; }); }); p.on('error', function (e) { out += String(e); end({ code: 1 }); }); p.on('close', function (code, signal) { end({ code: code, signal: signal }); });
}

/* ---------- 先檢查這支自己：放幾個假的測試檔，壞掉的每一種都要認得出來 ---------- */
function selfCheck(done) {
  var dir = fs.mkdtempSync(path.join(os.tmpdir(), 'all-self-')), tries = [
    ['好的', "console.log('ok: 一');console.log('通過 二')", 2, 1500, /^$/], ['有一題沒過', "console.log('ok: 一');console.log('未過 二');process.exitCode=1", 1, 1500, /1 題沒過/], ['沒過可是忘了回傳', "console.log('ok: 一');console.log('FAIL: 二')", 1, 1500, /1 題沒過/], ['讀不進來', "require('./沒有這個檔')", 1, 1500, /讀不進來/], ['語法壞了', "var = 1", 1, 1500, /讀不進來/],
    ['跑到一半出錯', "console.log('ok: 一');throw Error('x')", 1, 1500, /回傳 1/], ['一題都沒有', "console.log('一題都沒跑到')", 1, 1500, /一題都沒跑到/], ['少了題', "console.log('ok: 一')", 2, 1500, /只有 1 題，清單寫至少 2 題/], ['停不下來', "console.log('ok: 一');setInterval(function(){},1e3)", 1, 400, /跑太久/]
  ], bad = [], left = tries.length;
  tries.forEach(function (t, i) { var f = path.join(dir, i + '.js'); fs.writeFileSync(f, t[1]); run(process.execPath, [f], null, t[3] === 400 ? 400 : 20000, function (r) { var got = verdict(r, t[2]).why.join('、'); if (!t[4].test(got)) bad.push(t[0] + '：判成「' + got + '」'); if (--left) return; fs.rmSync(dir, { recursive: true, force: true }); done(bad); }); });
}
// 清單和資料夾要一樣
function listing() {
  var have = fs.readdirSync(HERE).filter(function (f) { return /\.test\.js$|^t_.*\.js$/.test(f); }), want = RULES.concat(SCREENS).map(function (x) { return x[0]; });
  return want.filter(function (f) { return have.indexOf(f) < 0; }).map(function (f) { return f + '：清單上有，檔案不見了'; }).concat(have.filter(function (f) { return want.indexOf(f) < 0; }).map(function (f) { return f + '：資料夾裡有，沒列進 all.js 的清單，不會跑到'; }));
}
// 組一次：index.html 要跟提交的一樣；正式版不能有驗收情境、測試工具；試用版另外組一份
function build(trial) {
  var bad = [], file = path.join(V10, 'index.html'), was = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '', sh = path.join(V10, 'build.sh'), make = function (args) { try { cp.execFileSync('sh', [sh].concat(args), { cwd: ROOT, stdio: 'pipe' }); return true; } catch (e) { bad.push('組不起來（' + (args.join(' ') || '正式版') + '）：' + String(e.stderr || e.message).trim()); return false; } };
  if (make([])) { var now = fs.readFileSync(file, 'utf8'); if (now !== was) bad.push('v10/index.html 不是現在的 src 組出來的（已經重新組好，請一起提交）'); if (now.indexOf(fs.readFileSync(path.join(V10, 'src', 'core.js'), 'utf8').trim()) < 0) bad.push('v10/index.html 裡的規則層跟 src/core.js 不一樣'); if (/驗收情境|deepStrictEqual|require\(/.test(now)) bad.push('正式版裡混進了驗收情境或測試工具'); }
  make(['trial', 'check', trial]); return bad;
}

/* ---------- 排工作、同時跑 ---------- */
function hourIn(tz) { return +new Intl.DateTimeFormat('en-GB', { hour: '2-digit', hourCycle: 'h23', timeZone: tz }).format(new Date()); }
// 平常用台北的時間跑；台北快半夜的時候換一個白天的時區，免得跑到一半換日
function dayZone() { return hourIn('Asia/Taipei') < 23 ? 'Asia/Taipei' : 'UTC'; }
// 找一個現在剛好快半夜的時區：當天的固定約、隔天的時段最容易在這時候出錯。剩不到 10 分鐘就往前一個小時，免得跑到一半換日
function lateZone() { var h = new Date().getUTCMinutes() > 49 ? 22 : 23, off = (h - new Date().getUTCHours() + 36) % 24 - 12; return off ? 'Etc/GMT' + (off > 0 ? '-' : '+') + Math.abs(off) : 'UTC'; }
function jobs(kind, out, trial, zone) {
  var list = [], shots = path.join(out, 'shots');
  if (kind !== 'screens') RULES.forEach(function (x) { list.push({ name: x[0], what: '原始碼', min: x[1], args: [x[0]] }); if (x[2] === 'html') list.push({ name: x[0], what: '組出來的試用版', min: x[1], args: [x[0], trial] }); });
  if (kind !== 'rules') SCREENS.forEach(function (x) { var args = [x[0], path.join(V10, 'index.html'), shots, trial]; list.push({ name: x[0], what: '畫面', min: x[1], args: args }); if (x[2] === 'zones') list.push({ name: x[0], what: '畫面，快半夜的時區 ' + lateZone(), min: x[1], args: args, tz: lateZone() }); });
  return list.map(function (j) { j.args = [path.join(HERE, j.args[0])].concat(j.args.slice(1)); j.env = { TZ: j.tz || zone }; return j; });
}
function main() {
  var kind = process.argv[2] || 'all'; if (['all', 'rules', 'screens'].indexOf(kind) < 0) { console.error('不認得「' + kind + '」：不寫是全部，或 rules、screens'); process.exit(2); }
  var only = process.env.FILES ? new RegExp(process.env.FILES) : null, out = path.resolve(process.env.OUT || fs.mkdtempSync(path.join(os.tmpdir(), 'v10-checks-'))), par = +process.env.PAR || Math.max(1, Math.min(4, os.cpus().length)), zone = process.env.TZ || dayZone(), trial = path.join(out, 'trial.html'), wrong = [], rows = [], t0 = Date.now();
  fs.mkdirSync(path.join(out, 'logs'), { recursive: true }); fs.mkdirSync(path.join(out, 'shots'), { recursive: true }); console.log('紀錄放在 ' + out + '；同時跑 ' + par + ' 個；時區 ' + zone + '；node ' + process.version);
  selfCheck(function (bad) {
    wrong = wrong.concat(bad.map(function (x) { return 'all.js 自己判錯：' + x; }), listing(), build(trial)); if (kind !== 'rules') { try { console.log('playwright ' + require('playwright/package.json').version); } catch (e) { wrong.push('找不到 playwright，畫面跑不了：先 npm install --no-save --no-package-lock playwright@1.63.0 && npx playwright install --with-deps chromium'); } }
    wrong.forEach(function (x) { console.log('✗ ' + x); });
    var all = jobs(kind, out, trial, zone), todo = all.filter(function (j) { return !only || only.test(j.name); }), queue = todo.slice().sort(function (a, b) { return b.min - a.min; }), busy = 0;   // 題數多的多半跑得久，先跑
    // 亂走那一支題數少、跑得久，排最前面
    var slow = ['walk.test.js', 'mix.test.js', 'blend.test.js']; queue.sort(function (a, b) { return slow.indexOf(b.name) - slow.indexOf(a.name); });
    (function next() {
      if (!queue.length && !busy) return finish(all, todo);
      while (busy < par && queue.length) (function (j) {
        busy++; run(process.execPath, j.args, j.env, LIMIT, function (r) {
          busy--; var v = verdict(r, j.min); j.n = v.n; j.why = v.why; j.ms = r.ms; j.log = path.join(out, 'logs', j.name.replace(/\.js$/, '') + (j.what === '原始碼' || j.what === '畫面' ? '' : j.tz ? '-late' : '-trial') + '.txt'); fs.writeFileSync(j.log, r.out); rows.push(j);
          console.log((v.why.length ? '✗ ' : '✓ ') + j.name + '（' + j.what + '）' + v.n + ' 題，' + (r.ms / 1000).toFixed(1) + ' 秒' + (v.why.length ? '：' + v.why.join('、') : '')); if (v.why.length) console.log(((r.out.match(/^(FAIL|未過)[^]*?(?=^(?:ok|通過|FAIL|未過)|(?![^]))/gm) || []).join('').slice(0, 4000) || r.out.slice(-3000)).replace(/^/gm, '    ')); next();
        });
      })(queue.shift());
    })();
  });
  function finish(all, todo) {
    var failed = rows.filter(function (j) { return j.why.length; }), missed = todo.filter(function (j) { return rows.indexOf(j) < 0; }), n = rows.reduce(function (k, j) { return k + j.n; }, 0), good = !wrong.length && !failed.length && !missed.length && rows.length > 0, part = todo.length < all.length || kind !== 'all';
    missed.forEach(function (j) { console.log('✗ ' + j.name + '（' + j.what + '）沒有跑到'); });
    var line = (good ? (part ? '這一部分通過（不是全部）' : '全部通過') : '沒有通過') + '：跑了 ' + rows.length + ' 組、' + n + ' 題，' + failed.length + ' 組沒過' + (wrong.length ? '，另外 ' + wrong.length + ' 件不對' : '') + '，' + Math.round((Date.now() - t0) / 1000) + ' 秒'; console.log('\n' + line);
    wrong.concat(failed.map(function (j) { return j.name + '（' + j.what + '）：' + j.why.join('、'); })).forEach(function (x) { console.log('  ✗ ' + x); });
    rows.sort(function (a, b) { return a.args[0] < b.args[0] ? -1 : a.args[0] > b.args[0] ? 1 : 0; }); fs.writeFileSync(path.join(out, 'summary.json'), JSON.stringify({ good: good, part: part, wrong: wrong, zone: zone, rows: rows.map(function (j) { return { name: j.name, what: j.what, n: j.n, min: j.min, seconds: Math.round(j.ms / 100) / 10, why: j.why }; }) }, null, 1));
    if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '### ' + (good ? '✓ ' : '✗ ') + line + '\n\n' + wrong.map(function (x) { return '- ✗ ' + x + '\n'; }).join('') + '\n| 檔 | 測哪一份 | 題數 | 秒 | |\n| --- | --- | --- | --- | --- |\n' + rows.map(function (j) { return '| ' + [j.name, j.what, j.n, Math.round(j.ms / 1000), j.why.length ? '✗ ' + j.why.join('、') : '✓'].join(' | ') + ' |\n'; }).join(''));
    process.exitCode = good ? 0 : 1;
  }
}
main();
