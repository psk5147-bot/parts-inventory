// 업무 달력 위젯 묶음 (2026-12-28)
// 업무 달력
CALMODE = ({ cal: "달력", big: "달력 크게" })[CALMODE] || String(CALMODE || "").normalize("NFC");
// 위젯 편집의 Parameter에 한글 단어를 적어 모양을 고른다. 비워 두면 크기에 맞는 기본 모양.
//   모양: 오늘 / 다음 / 일주일 / 달력 / 내것 / 사람별 / 업무판
//   달력(큰 칸·꽉 찬 화면): 날짜를 누르면 위젯 전체가 그날 일정으로 바뀌고, ‹ ›로 달을 넘긴다. 20분 지나면 이번 달로 돌아온다.
//   덧붙임: 크게(큰 글자) / 보기만(버튼 없이) / 높이640(꽉 찬 화면이 잘릴 때 높이를 직접 적는다)
// 앱에서 직접 실행하면 묻지 않고 업무판을 바로 보여 준다. 열쇠는 버튼 정보에 넣지 않는다.
const API = 'https://script.google.com/macros/s/AKfycbzTR62jHDyt44pkjN3y81sFdy2_DxZo7eKFZ-pjptIonwCPKXMKQQg585RHf2JEnz9-/exec', KEY = CALKEY;
const APP = 'https://psk5147-bot.github.io/parts-inventory/cal/?k=' + KEY;
const DAY = 864e5, KST = 9 * 36e5, WD = '일월화수목금토';
// 사람 색 [라이트, 다크] (문형록 주황, 문상록 보라, 문재영 초록, 개인 하늘색). TX 글자(바탕·옅은 바탕 위 대비 4.5:1 이상), DT 점·네모 테두리, TI 옅은 바탕
const TX = [['#9a5200', '#ffc978'], ['#6a3fc0', '#cfbaf9'], ['#1a7340', '#93dcab'], ['#0b6a85', '#6fd3f2']];
const DT = [['#e07a00', '#f0a43c'], ['#7b4fd0', '#a88bf0'], ['#1f8a4c', '#58c987'], ['#1590b3', '#4fbfe3']];
const TI = [['#fff0d9', '#3a2a12'], ['#efe8fd', '#2e2648'], ['#e0f4e7', '#18351f'], ['#ddf3fa', '#14323d']];
const NAME = ['문형록', '문상록', '문재영', '개인'];
const MODES = [['업무판', ['업무판', '보드', '전체']], ['사람별', ['사람별', '세사람', '사람', '나란히']], ['달력', ['달력', '한달', '월간']],
  ['일주일', ['일주일', '이번주', '주간', '한주']], ['다음', ['다음']], ['내것', ['내것', '내거', '내꺼', '내일만', '내할일', '나만']], ['오늘', ['오늘']]];
const FAMS = [['small', '작은 칸 (2x2)', 'presentSmall'], ['medium', '가로 긴 칸 (4x2)', 'presentMedium'], ['large', '큰 칸 (4x4)', 'presentLarge'], ['extraLargePortrait', '꽉 찬 화면 (4x6)', 'presentExtraLargePortrait']];

function dyn(a, b) { return Color.dynamic(new Color(a), new Color(b)); }
const C = { bg: dyn('#ffffff', '#1c1c1e'), ink: dyn('#1c1e21', '#f2f2f4'), dim: dyn('#646a73', '#9a9fa8'), line: dyn('#e3e6ea', '#38383b'), chip: dyn('#eef0f3', '#2c2d30'),
  blue: dyn('#1763c9', '#5b9dff'), green: dyn('#1b7f45', '#5fcf8c'), red: dyn('#dd0000', '#ff5c4f'), sat: dyn('#0046f0', '#5b9dff'), warn: dyn('#b45309', '#ffb35c'), off: dyn('#b9bfc8', '#5a5f68'), onBlue: dyn('#ffffff', '#0f1420') };
const CT = TX.map(x => dyn(x[0], x[1])), CD = DT.map(x => dyn(x[0], x[1])), CI = TI.map(x => dyn(x[0], x[1]));

// ---------- 날짜 (한국 시간 고정) ----------
let NOW = Date.now(), T = ymd(0);
function ymd(n) { return new Date(NOW + KST + (n || 0) * DAY).toISOString().slice(0, 10); }
function addDays(s, n) { return new Date(Date.parse(s + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10); }
function diff(a, b) { return Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / DAY); }
function dow(s) { return new Date(s + 'T00:00:00Z').getUTCDay(); }
function dnum(s) { return +s.slice(8, 10); }
function mnum(s) { return +s.slice(5, 7); }
function md(s) { return mnum(s) + '/' + dnum(s); }
function hm(ms) { return new Date(ms + KST).toISOString().slice(11, 16); }
function full(s) { return mnum(s) + '월 ' + dnum(s) + '일 (' + WD[dow(s)] + ')'; }
function short(s) { return dnum(s) + '일 (' + WD[dow(s)] + ')'; }
function dayLabel(s) { const i = diff(T, s); return (i === 0 ? '오늘 ' : i === 1 ? '내일 ' : '') + (mnum(s) !== mnum(T) ? full(s) : short(s)); }
function rel(s) { const i = diff(T, s); return i === 0 ? '오늘 ' : i === 1 ? '내일 ' : i < 0 || mnum(s) !== mnum(T) ? md(s) + ' ' : dnum(s) + '일 '; }

// ---------- 저장 (폰 안 Scriptable 폴더) ----------
const fm = FileManager.local();
function fp(n) { return fm.joinPath(fm.documentsDirectory(), 'work-cal-' + n + '.json'); }
function rd(n) { try { const f = fp(n); return fm.fileExists(f) ? JSON.parse(fm.readString(f)) : null; } catch (x) { return null; } }
function wr(n, v) { try { fm.writeString(fp(n), JSON.stringify(v)); } catch (x) {} }
const VER = '14판';   // 아래 줄에 보인다. 폰에 새 파일이 갔는지 확인용. 고칠 때마다 올린다
// 실행 기록(최근 40줄). 폰에서 무슨 일이 있었는지 맥에서 보려고 iCloud의 Scriptable 폴더에도 남긴다. 일정 내용·열쇠는 적지 않는다
function log(m) {
  try {
    const a = (rd('log') || []).concat(new Date(Date.now() + KST).toISOString().slice(5, 23) + ' ' + VER + ' ' + m).slice(-40); wr('log', a);
    const c = FileManager.iCloud(); c.writeString(c.joinPath(c.documentsDirectory(), 'work-cal-log.txt'), a.join('\n'));
  } catch (x) {}
}
const KINDS = ['W', 'M', 'N1', 'N2', 'N3', 'N4', 'N5', 'N6', 'N7', 'N8', 'N9', 'N10', 'N11', 'N12'];   // N숫자: 넘겨 본 다른 달
let st = {}, D = null, MO = '';   // MO: 넘겨 보고 있는 달(이번 달이면 비움)
function say(m) { st.msg = m; st.msgAt = Date.now(); }
function notice() { return st.msg && NOW - st.msgAt < 3 * 6e4 && NOW - st.msgAt > -6e4 ? st.msg : ''; }

// ---------- 서버 ----------
async function call(f, a, sec) {
  const q = new Request(API);
  q.method = 'POST'; q.headers = { 'Content-Type': 'text/plain;charset=utf-8' }; q.timeoutInterval = sec;
  q.body = JSON.stringify({ key: KEY, f: f, a: a });
  return await q.loadJSON();
}
function slim(e) {
  const m = String(e.m || '').split('\n').map(x => x.trim()).filter(Boolean)[0] || '';
  // 제목이 시각으로 시작하면("15:30 칸에 '15:40 공항 도착'") 사람이 적은 그 시각만 남긴다. 두 번 적히지 않게
  let t = String(e.t || '(제목 없음)').replace(/\s+/g, ' ').trim(), h = String(e.h || '');
  const hm = h && t.match(/^([01]?\d|2[0-3]):([0-5]\d) (?=[^~\-–])/);
  if (hm) { h = ('0' + hm[1]).slice(-2) + ':' + hm[2]; t = t.slice(hm[0].length); }
  return { c: +e.c, who: String(e.who || '').slice(0, 4), color: /^#[0-9a-fA-F]{6}$/.test(e.color) ? e.color : '#d5dccf', id: String(e.id), at: +e.at, on: !!e.on, ok: !!e.ok,
    t: t.slice(0, 80), h: h, a: String(e.a), b: String(e.b < e.a ? e.a : e.b), m: m.slice(0, 60), p: String(e.p || '').slice(0, 40) };
}
function live() { return NOW - st.selAt < 20 * 6e4 && NOW >= st.selAt; }   // 고른 날·달은 20분 동안만
function moAdd(mo, n) { const k = +mo.slice(0, 4) * 12 + +mo.slice(5) - 1 + n; return Math.floor(k / 12) + '-' + ('0' + (k % 12 + 1)).slice(-2); }
function goMo(x) { st.mo = /^\d{4}-(0[1-9]|1[0-2])$/.test(x || '') && x !== T.slice(0, 7) && Math.abs(diff(T, x + '-15')) < 800 ? x : ''; st.selAt = NOW; st.pg = 0; }
// W: 지난 7일부터 21일(오늘, 일주일, 밀린 일). M: 이번 달 달력 6주(일요일 시작)
function range(kind, mo) {
  if (kind === 'W') return [addDays(T, -7), 21];
  const first = (kind === 'M' ? T.slice(0, 7) : mo || MO) + '-01';
  return [addDays(first, -dow(first)), 42];
}
function keep(kind, g, j) {
  if (!j || !j.ok || !j.r || !Array.isArray(j.r.e)) throw new Error('bad');
  const r = { at: Date.now(), s: g[0], n: g[1], w: Array.isArray(j.r.w) ? j.r.w : [], e: j.r.e.filter(e => e && e.a && e.b && e.id).map(slim) };
  wr(kind, r);
  return r;
}
// 앞뒤 달을 미리 받아 둔다. ‹ ›를 눌렀을 때 기다리지 않게(3시간에 한 번, 실패해도 그만)
async function ahead(n) {
  const mo = moAdd(T.slice(0, 7), n), k = 'N' + +mo.slice(5), g = range(k, mo), c = rd(k);
  if (c && (c.blocked || (c.s === g[0] && NOW - c.at < 165 * 6e4 && NOW >= c.at))) return;
  try { keep(k, g, await call('month', g, 10)); } catch (x) {}
}
// how: net 꼭 새로 읽기 / auto 1분 안에 읽은 것이 있으면 그대로 / cache 30분 안이면 그대로(날짜 고르기)
async function load(kind, how) {
  const g = range(kind), c = rd(kind), far = kind[0] === 'N', age = c && c.e ? NOW - c.at : -1;
  if (c && c.e && c.s === g[0] && c.n === g[1] && how !== 'net' && age >= 0 && age < (how === 'cache' ? far ? 180 : 30 : 1) * 6e4) return c;
  try {
    const j = await call('month', g, 20);
    if (j && j.key === false) { KINDS.forEach(k => { if (k < 'N' || k === 'W' || rd(k)) wr(k, { blocked: 1 }); }); return { err: '막힌 주소입니다' }; }
    return keep(kind, g, j);
  } catch (x) {
    if (far) {
      if (c && c.e && c.s === g[0]) { c.old = true; return c; }
      say('그 달을 못 읽었습니다'); MO = st.mo = st.day = ''; wr('state', st);   // 저장해 둔 것도 없으면 이번 달로
      return load('M', 'cache');
    }
    const o = c && c.e ? c : rd(kind === 'M' ? 'W' : 'M');   // 끊기면 저장해 둔 자료로 그린다
    if (o && o.e) { o.old = true; return o; }
    return { err: '인터넷 연결을 확인해 주세요' };
  }
}
function patch(c, id, at, on) {
  KINDS.forEach(k => {
    const d = rd(k); let hit = false;
    if (!d || !d.e) return;
    d.e.forEach(e => { if (e.c === c && e.id === id && e.at === at && e.on !== on) { e.on = on; hit = true; } });
    if (hit) wr(k, d);
  });
}
// 지운 일정을 저장본에서 뺀다
function drop(c, id, at) { KINDS.forEach(k => { const d = rd(k); if (!d || !d.e) return; const l = d.e.filter(e => !(e.c === c && e.id === id && e.at === at)); if (l.length !== d.e.length) { d.e = l; wr(k, d); } }); }
// 삭제 모드: 날짜 화면에서만, 2분 동안. st.ask는 '정말 삭제'가 떠 있는 일정
function delMode() { return !!st.del && NOW - st.del < 12e4 && NOW >= st.del; }
function xid(e) { return e.a + '|' + e.c + '|' + e.at + '|' + e.id; }
// 버튼 정보: k|시작일|칸|시작시각|1(완료) 또는 0(취소)|일정 id. '뒤집기'가 아니라 '이 상태로'라서 두 번 눌려도 결과가 같다.
// 시작일이 들어 있어 자정이 지나서 눌러도 같은 일정을 찾는다.
function kid(e, on) { return 'k|' + e.a + '|' + e.c + '|' + e.at + '|' + (on ? 1 : 0) + '|' + e.id; }
// 첫 번째 누름은 '정말 삭제'로 바꾸기만, 두 번째에 지운다. 빠르게 두 번 눌린 것(0.8초 안)은 한 번으로 본다
async function kill(k, dm) {
  const p = k.split('|'), c = +p[1], at = +p[2], eid = p.slice(3).join('|');
  if (!dm || !live() || !st.day || !eid) { st.del = 0; st.ask = ''; return 'cache'; }
  st.selAt = st.del = NOW;
  if (st.ask !== k) { st.ask = k; st.askAt = NOW; return 'cache'; }
  if (NOW - st.askAt < 800) return 'cache';
  st.ask = ''; wr('state', st);   // 서버를 기다리는 동안 또 눌려도 다시 보내지 않게
  let j = null;
  try { j = await call('del', [p[0], c, eid, at], 15); } catch (x) {}
  st.del = 0; st.pg = 0;
  if (j && j.ok) { drop(c, eid, at); say(''); return 'cache'; }
  say(j && j.key === false ? '막힌 주소입니다' : j ? '삭제 안 됨. ' + String(j.err || '').slice(0, 24) : '삭제 안 됨. 연결을 확인해 주세요');
  return 'net';   // 지워졌는지 새로 읽어 맞춘다
}
async function act(a) {
  const id = String(a && a.id || ''), p = id.split('|'), dm = delMode();
  if (p[0] !== 'x') { st.del = 0; st.ask = ''; }   // 삭제가 아닌 것을 누르면 삭제 모드는 끝
  if (p[0] === 'q') { if (live() && st.day) { st.selAt = NOW; st.pg = 0; if (p[1] === '1' || (p[1] === '2' && dm)) { st.del = NOW; st.pg = +p[2] || 0; } } return 'cache'; }
  if (p[0] === 'x') return await kill(id.slice(2), dm);
  if (p[0] === 'r') { say(''); return 'net'; }
  if (p[0] === 'd') {
    if (/^\d{4}-\d\d-\d\d$/.test(p[1] || '')) { goMo(p[2]); st.day = p[1]; st.pg = +p[3] || 0; }   // 그날 전체 보기(몇 번째 쪽)
    return 'cache';
  }
  if (p[0] === 'm') { goMo(p[1]); st.day = ''; return 'cache'; }   // 그 달 달력
  if (p[0] !== 'k' || p.length < 6 || !/^\d{4}-\d\d-\d\d$/.test(p[1])) return 'auto';
  if (live()) st.selAt = NOW;
  const c = +p[2], at = +p[3], on = p[4] === '1', eid = p.slice(5).join('|');
  // 화면이 바뀌기 전에 같은 버튼이 또 눌리면 서버에 다시 보내지 않는다
  if (st.last && st.last.id === id && st.last.ok && NOW - st.last.t < 2e4 && NOW >= st.last.t) return 'auto';
  let j = null;
  try { j = await call('mark', [p[1], c, eid, at, on], 15); } catch (x) {}
  st.last = { id: id, t: Date.now(), ok: j && j.ok ? 1 : 0 };
  if (j && j.ok) { patch(c, eid, at, on); say(''); return 'auto'; }
  if (j && j.key === false) { say('막힌 주소입니다'); return 'net'; }
  if (j) { say('저장 안 됨. ' + String(j.err || '다시 눌러 주세요').slice(0, 24)); return 'net'; }   // 지워졌거나 옮겨진 일정: 새로 읽어 맞춘다
  say('저장 안 됨. 연결을 확인해 주세요');
  return 'auto';
}

// ---------- 자료 정리 ----------
let BY = {}, HOLI = {};
// 남은 일 먼저, 내 일 먼저(시각 순), 다른 사람 일은 사람별로 모아서
function cmp(a, b) { return (a.on - b.on) || (b.ok - a.ok) || (a.ok ? 0 : a.c - b.c) || ((a.h || '99') < (b.h || '99') ? -1 : (a.h || '99') > (b.h || '99') ? 1 : 0) || (a.c - b.c) || (a.at - b.at); }
function same(a, b) { return String(a).replace(/\s+/g, '') === String(b).replace(/\s+/g, ''); }
function index(mine) {
  BY = {}; HOLI = {};
  const lo = D.s || addDays(T, -7), hi = addDays(lo, (D.n || 21) - 1);
  const each = (e, f) => { let s = e.a < lo ? lo : e.a; const end = e.b > hi ? hi : e.b; for (let k = 0; s <= end && k < 42; k++, s = addDays(s, 1)) f(s); };
  D.e.forEach(e => {
    if (e.c >= 0) return;
    if (e.c < 0 && /^기념일/.test(e.m || '')) return; // 쉬는 날이 아닌 기념일은 빨갛게 보이지 않게 뺀다
    each(e, s => { if (!HOLI[s]) HOLI[s] = []; if (!HOLI[s].some(h => same(h, e.t))) HOLI[s].push(e.t); });
  });
  // 같은 날 휴일 이름과 제목이 같은 사람 칸 일정은 휴일 표시 하나로 충분하니 뺀다. 위에서 빠진 기념일과 같은 제목이면 사람 칸 일정만 남는다.
  D.e.forEach(e => {
    if (e.c < 0 || (mine && !e.ok)) return;
    each(e, s => { if (HOLI[s] && HOLI[s].some(h => same(h, e.t))) return; if (!BY[s]) BY[s] = []; BY[s].push(e); });
  });
  for (const s in BY) BY[s].sort(cmp);
}
function EV(s) { return BY[s] || []; }
function undone(l) { return l.filter(e => !e.on).length; }
function isRed(s) { return dow(s) === 0 || !!HOLI[s]; }
function dcol(s, base) { return isRed(s) ? C.red : dow(s) === 6 ? C.sat : base; }   // 일요일·휴일 빨강, 토요일 파랑
function title(e, s) { return (e.h ? e.h + ' ' : '') + e.t + (s && e.b > s ? ' (~' + md(e.b) + ')' : ''); }
function uniq(items) { const seen = {}; return items.filter(x => { const k = x.e.c + '|' + x.e.id + '|' + x.e.at; if (seen[k]) return false; seen[k] = 1; return true; }); }
// 오늘부터 n일 동안 남은 일(며칠짜리는 한 번만)
function upcoming(n, mineOnly) {
  const out = [];
  for (let i = 0; i < n; i++) { const s = addDays(T, i); EV(s).forEach(e => { if (!e.on && (!mineOnly || e.ok)) out.push({ e: e, s: s }); }); }
  return uniq(out);
}
// 지난 7일 동안 끝내지 못한 내 일
function overdue() {
  const out = [];
  for (let i = -7; i < 0; i++) { const s = addDays(T, i); EV(s).forEach(e => { if (e.ok && !e.on && e.b < T) out.push({ e: e, s: s }); }); }
  return uniq(out);
}
function people() { return [0, 1, 2].map(c => { const e = D.e.filter(x => x.c === c)[0]; return { c: c, who: e && e.who ? e.who : NAME[c] }; }); }
// 개인(3)은 서버가 보는 사람 본인 것만 보내므로 본인 줄에 붙인다
function own(q, l) { return l.filter(e => e.c === q.c || (e.c === 3 && q.c === ((D.w || [])[0] || 0))); }
function pc(e) { return e.c >= 0 && e.c < 4 ? e.c : 3; }
function deep(e) { return CD[pc(e)]; }
// 글자 너비 어림(한글 1, 숫자·영문 .62, 빈칸·점 .3). 실제보다 조금 넉넉하게 잡는다
function chw(ch) { return ch.charCodeAt(0) > 0x2e7f ? 1 : ' :.,·'.indexOf(ch) >= 0 ? .3 : .62; }
function wid(s, fs) { let x = 0; for (const ch of String(s)) x += chw(ch) * fs; return x; }
function cut(s, w, fs) { let x = 0, out = ''; for (const ch of String(s)) { x += chw(ch) * fs; if (x > w) break; out += ch; } return out; }
// 좁은 칸에 두 줄로 나눠 적기. 낱말 사이에서 끊을 수 있으면 거기서 끊는다(첫 줄이 두 글자는 되어야 한다)
function brk(s, w, fs) {
  const a = cut(s, w, fs);
  if (a.length >= s.length) return [s, ''];
  const b = cut(s.slice(a.length).trim(), w, fs).trim(), sp = a.lastIndexOf(' ');
  if (s[a.length] !== ' ' && sp >= 2) return [a.slice(0, sp).trim(), cut(s.slice(sp + 1), w, fs).trim()];
  return [a.trim(), b];
}

// ---------- 그리기 조각 ----------
let FAM = 'large', XL = false, BIG = false, ACT = 'none', IW = 0;
function X(p, s, size, color, wt, lines) {
  const t = p.addText(String(s));
  t.font = wt === 'b' ? Font.boldSystemFont(size) : wt === 's' ? Font.semiboldSystemFont(size) : wt === 'm' ? Font.mediumSystemFont(size) : Font.systemFont(size);
  t.textColor = color; t.lineLimit = lines || 1;
  return t;
}
function B(p, w, h, v) { const s = p.addStack(); s.size = new Size(w, h); if (v) s.layoutVertically(); return s; }
function dot(p, n, color) { const d = B(p, n, n); d.cornerRadius = n / 2; d.backgroundColor = color; }
function rule(p, w) { const s = B(p, w === IW ? 0 : w, 1); s.backgroundColor = C.line; if (w === IW) s.addSpacer(); }   // 전체 폭 선은 실제 폭만큼 늘어난다
function sep(p, m) { if (m.gap > 6) { const a = (m.gap - 1) >> 1; p.addSpacer(a); rule(p, IW); p.addSpacer(m.gap - 1 - a); } else p.addSpacer(m.gap); }
// 글자 크기 단계: tf 맨 윗줄, fs 본문, hf 날짜 머리글, sub 메모·이름·건수
function metrics() {
  const b = BIG, sm = FAM === 'small' || FAM === 'medium';
  const m = FAM === 'small' ? { fs: b ? 16 : 13, rh: b ? 27 : 22, hh: b ? 22 : 19, nh: b ? 20 : 17, top: b ? 24 : 22, tf: b ? 17 : 15, gap: 3 }
    : FAM === 'medium' ? { fs: b ? 16 : 13, rh: b ? 28 : 24, hh: b ? 23 : 20, nh: b ? 21 : 18, top: b ? 26 : 24, tf: b ? 18 : 16, gap: 4 }
    : XL ? { fs: b ? 18 : 14, rh: b ? 33 : 26, hh: b ? 28 : 23, nh: b ? 25 : 20, top: b ? 34 : 30, tf: b ? 23 : 20, gap: 9 }
    : { fs: b ? 17 : 13, rh: b ? 30 : 24, hh: b ? 27 : 22, nh: b ? 23 : 19, top: b ? 32 : 28, tf: b ? 21 : 18, gap: 7 };
  m.sub = b ? (sm ? 14 : 15) : 12; m.hf = b ? m.fs - 1 : sm ? m.fs : 12; m.dh = m.sub + 5; m.box = m.fs + 5; m.lw = m.box + 9; m.fh = sm ? 24 : (b ? 32 : 28) + (XL ? 6 : 0);
  if (ACT === 'btn') { m.rh = Math.max(m.rh, 34); m.fh = 34; }   // 시스템 버튼은 높이를 넉넉히
  return m;
}
// 맨 앞 칸: 내가 바꿀 수 있으면 누르는 네모, 아니면 사람 색 점(완료는 흐린 체크). dt: 누르는 네모 없이 점만
function lead(r, e, m, h, box, lw, dt) {
  box = box || m.box; lw = lw || m.lw;
  const slot = B(r, lw, h); slot.centerAlignContent();
  const k = B(slot, box, box); k.centerAlignContent();
  if (e.ok && ACT === 'act' && !dt) {
    k.cornerRadius = Math.round(box * .3);
    if (e.on) { k.backgroundColor = C.off; X(k, '✓', box - 6, C.bg, 'b'); } else { k.borderWidth = BIG ? 2 : 1.5; k.borderColor = deep(e); }
    slot.setAction(e.on ? '완료 취소' : '완료', { id: kid(e, !e.on) });
  } else if (e.on) X(k, '✓', box - 8, C.dim, 'b');
  else dot(k, Math.min(8, box), deep(e));
  slot.addSpacer();
}
// 이름은 바탕 없이 사람 색 글자로. 같은 사람 일이 이어지면 첫 줄에만 적는다
function who(r, e, m, h) { const g = B(r, m.sub * 3 + 6, h); g.centerAlignContent(); g.addSpacer(); X(g, e.who.slice(0, 3), m.sub, e.on ? C.dim : CT[pc(e)], 's'); }
// 일정 한 줄: [네모·점][시각][제목] ... [이름]. 시각은 자리를 정해 흐리게, 제목은 진하게.
// x.nm 이름 적기, x.detail 장소·메모 한 줄 더, x.pre 시각 앞에 붙일 날짜, x.dot 누르는 네모 없이, x.tw 시각 자리 너비, x.slim 좁은 자리
function evRow(p, e, m, x, s) {
  const rh = m.rh + ((x.ln || 1) - 1) * (m.fs + 4), r = B(p, 0, rh); r.centerAlignContent();
  lead(r, e, m, rh, 0, 0, x.dot);
  // 좁은 자리(작은 칸, 다음 일정 옆 목록)에서는 제목이 먼저다: 날짜가 붙으면 시각을 빼고, 시스템 버튼이 붙는 줄과 작은 칸의 큰 글씨는 둘 다 뺀다
  const slim = FAM === 'small' || x.slim, wt = (slim && ACT === 'btn' && e.ok && !x.dot) || (FAM === 'small' && BIG) ? '' : slim && x.pre ? x.pre.trim() : ((x.pre || '') + e.h).trim(), tw = x.tw || (wt ? Math.ceil(wid(wt, m.fs)) + 5 : 0);
  if (tw) { const t = B(r, tw, rh); t.centerAlignContent(); X(t, wt, m.fs, BIG && !e.on ? C.ink : C.dim); t.addSpacer(); }
  X(r, e.t + (s && e.b > s ? ' (~' + md(e.b) + ')' : ''), m.fs, x.del === 2 ? C.red : e.on ? C.dim : C.ink, x.del === 2 ? 'b' : e.on ? '' : BIG ? 's' : 'm', x.ln);
  r.addSpacer();
  if (x.del) {
    const on = x.del === 2, w = Math.ceil(m.sub * 4.3) + 18, g = B(r, w + 6, rh); g.centerAlignContent(); g.addSpacer();
    const b = B(g, on ? w : Math.ceil(m.sub * 2) + 18, Math.min(rh - 2, BIG ? 34 : 28)); b.cornerRadius = 8; b.centerAlignContent();
    if (on) b.backgroundColor = C.red; else { b.borderWidth = 1; b.borderColor = C.red; }
    X(b, on ? '정말 삭제' : '삭제', m.sub, on ? C.onBlue : C.red, 'b'); hit(g, on ? '정말 삭제' : '삭제', 'x|' + xid(e));
  } else if (x.nm) who(r, e, m, rh);
  if (e.ok && ACT === 'btn' && !x.dot) { r.addSpacer(6); r.addButton(e.on ? '취소' : '완료', { id: kid(e, !e.on) }); }
  if (x.detail && !e.on && (e.p || e.m)) { const d = B(p, 0, m.dh); d.addSpacer(m.lw + tw); X(d, [e.p, e.m].filter(Boolean).join(' · '), m.sub, C.dim); d.addSpacer(); }
}
// 큰 칸에서는 시각 자리를 한 묶음 안에서 같은 너비로 잡아 제목 시작을 맞춘다(큰 글자는 제목이 잘리지 않게 줄마다)
function timeW(list, m, pre) { return !BIG && !pre && (FAM === 'large' || XL) && list.some(e => e.h) ? Math.ceil(wid('00:00', m.fs)) + 7 : 0; }
function noteRow(p, s, m, color) { const r = B(p, 0, m.nh); r.centerAlignContent(); r.addSpacer(m.lw); X(r, s, m.sub, color || C.dim); r.addSpacer(); return r; }
// 누르는 자리. 바탕이 없으면 글자 획 위만 눌릴 수 있어 위젯 바탕색을 깐다
function hit(b, name, id) { if (!b.backgroundColor) b.backgroundColor = C.bg; b.setAction(name, { id: id }); }
// 테두리 있는 작은 버튼
function pill(p, s, w, h, id, fz, name) { const b = B(p, w, h); b.cornerRadius = 7; b.borderWidth = 1; b.borderColor = C.line; b.centerAlignContent(); b.backgroundColor = C.chip; X(b, s, fz, C.ink, 'b'); if (id) b.setAction(name || s, { id: id }); }
function secHead(p, sec, m) {
  const r = B(p, 0, m.hh); r.centerAlignContent();
  X(r, sec.label, m.hf, sec.col || (sec.red ? C.red : sec.s === T ? C.ink : sec.s && dow(sec.s) === 6 ? C.sat : C.dim), 'b');
  if (sec.holi) { r.addSpacer(6); X(r, sec.holi, m.sub, C.red, 'b'); }
  r.addSpacer();
  if (sec.right) X(r, sec.right, m.sub, C.dim);
}
function daySec(s, o) {
  const list = EV(s), sec = { s: s, label: dayLabel(s), red: s !== T && isRed(s), holi: (HOLI[s] || []).join(', '), list: list, right: list.length > 1 ? undone(list) + '건 남음' : '' };
  if (o) for (const k in o) sec[k] = o[k];
  return sec;
}
// 줄 계획: 높이 room 안에 들어가는 만큼만. even이면 모든 날에 고르게, 아니면 앞 날부터 채운다. 넘치면 '외 N건'.
function fitsDetail(list, room, m) { let h = 0; for (const e of list) h += m.rh + (!e.on && (e.p || e.m) ? m.dh : 0); return h <= room; }
function plan(secs, room, m, even, detail, inl) {
  const q = secs.map(sec => ({ sec: sec, n: 0, len: sec.list.length, on: false, empty: false }));
  let used = 0, shown = 0;
  const rh = e => m.rh + (detail && !e.on && (e.p || e.m) ? m.dh : 0);
  function grow(x) {
    const first = !x.on, pre = first ? (shown ? m.gap : 0) + (x.sec.nohead ? 0 : m.hh) : 0;
    if (!x.len) { if (first && x.sec.keep && used + pre + m.nh <= room) { x.on = x.empty = true; used += pre + m.nh; shown++; } return false; }
    if (x.n >= x.len || (x.sec.max && x.n >= x.sec.max && x.len > x.sec.max)) return false;   // max: 이 묶음은 여기까지만(지난 일이 오늘을 밀어내지 않게)
    const more = inl && !x.sec.nohead ? 0 : m.nh;
    const d = pre + rh(x.sec.list[x.n]) + (x.n + 1 < x.len ? more : 0) - (x.n > 0 ? more : 0);
    if (used + d > room) return false;
    used += d; x.n++;
    if (first) { x.on = true; shown++; }
    return true;
  }
  if (even) { let lim = q.length; for (let again = true; again;) { again = false; q.forEach((x, i) => { if (i >= lim) return; if (grow(x)) again = true; else if (x.len && !x.n) lim = i; }); } }
  else for (const x of q) { while (grow(x)); if (x.len && !x.n) break; }
  const out = q.filter(x => x.on); out.used = used;
  return out;
}
// x.tag: 1 이름을 적는다, 2 개인 칸만 적는다(묶음에 tag가 있으면 그것을 따른다)
function drawPlan(p, pl, m, x) {
  pl.forEach((q, k) => {
    const sec = q.sec, L = sec.list, tg = sec.tag === undefined ? x.tag : sec.tag;
    if (k) sep(p, m);
    const more = q.n < q.len ? '외 ' + (q.len - q.n) + '건' : '', inl = x.inl && !sec.nohead, tw = timeW(L.slice(0, q.n), m, sec.pre);
    if (!sec.nohead) secHead(p, more && inl ? Object.assign({}, sec, { right: more }) : sec, m);
    if (q.empty) noteRow(p, sec.none || '일정 없음', m);
    for (let i = 0; i < q.n; i++) {
      const e = L[i], f = !i || L[i - 1].c !== e.c || L[i - 1].on !== e.on;
      evRow(p, e, m, { nm: f && (tg === 1 || (tg === 2 && e.c === 3)), detail: x.detail, pre: sec.pre ? md(e.a) + ' ' : '', tw: tw }, sec.s);
    }
    if (more && !inl) { if (x.open) hit(noteRow(p, more + ' 전체 보기 ›', m, C.blue), '전체 보기', 'd|' + sec.s + '|' + MO); else noteRow(p, more, m); }
  });
}
// 맨 윗줄. 작은 크기는 아래 안내 줄이 없으니 알림을 오른쪽에 대신 적는다.
function top(p, m, left, right, rc, holi) {
  const r = B(p, 0, m.top); r.centerAlignContent();
  X(r, left, m.tf, C.ink, 'b');
  if (holi) { r.addSpacer(6); X(r, holi, m.sub, C.red, 'b'); }
  r.addSpacer();
  const n = notice();
  if (FAM === 'small' || FAM === 'medium') { if (n) { right = n.split('.')[0]; rc = C.warn; } else if (D.old) { right = '연결 안 됨'; rc = C.warn; } }
  if (right) { const t = X(r, right, m.fs, rc || C.dim, 's'); t.minimumScaleFactor = .8; }
  return m.top;
}
function countText(list, word) { const l = undone(list); return list.length ? (l ? (word || '남은 일 ') + l : '모두 완료') : ''; }
function countColor(list) { return undone(list) ? C.blue : C.green; }
// 맨 아랫줄(큰 크기): 왼쪽에 읽은 시각과 조용한 새로고침, 오른쪽 끝에 '+ 일정'. 엄지가 닿는 자리에 하나만 파랗게 채우고 새로고침과 떼어 잘못 누르지 않게 한다
// s: 등록 창에 미리 채울 날짜(비우면 오늘). 위젯은 글자를 못 받아서 웹 달력의 등록 창을 바로 연다
// dl: 1 '삭제' 단추를 같이, 2 삭제 모드(안내와 '그만')
function foot(p, m, s, dl) {
  const r = B(p, 0, m.fh), n = notice(), day = new Date(D.at + KST).toISOString().slice(0, 10), fz = BIG ? 14 : 12;
  r.centerAlignContent();
  if (dl === 2) {
    const t = X(r, st.ask ? '한 번 더 누르면 지워집니다' : '지울 일정 옆 삭제를 누르세요', fz + 1, C.red, 'b'); t.minimumScaleFactor = .7; r.addSpacer();
    const az = BIG ? 17 : 15, q = B(r, Math.round(az * 3) + 32, m.fh); q.cornerRadius = m.fh / 2; q.borderWidth = 1; q.borderColor = C.line; q.backgroundColor = C.chip; q.centerAlignContent();
    X(q, '그만', az, C.ink, 'b'); q.setAction('삭제 그만', { id: 'q|0' });
    return m.fh;
  }
  const t = n ? X(r, hm(st.msgAt) + ' ' + n, fz, C.warn, 'b')
    : D.old ? X(r, '연결 안 됨 ' + (ymd(0) === day ? '' : md(day) + ' ') + hm(D.at) + ' 자료', fz, C.warn, 'b')
    : X(r, hm(D.at) + ' · ' + VER, fz, C.dim);
  t.minimumScaleFactor = .7;
  if (ACT === 'act') {
    r.addSpacer(4);
    const b = B(r, fz * 4 + 26, m.fh); b.centerAlignContent(); b.addSpacer();
    const g = B(b, fz * 4 + 16, fz + 10); g.cornerRadius = fz / 2 + 5; g.borderWidth = 1; g.borderColor = C.line; g.centerAlignContent();
    X(g, '새로고침', fz, BIG ? C.ink : C.dim, 'm'); b.addSpacer(); hit(b, '새로고침', 'r');
    if (dl === 1 && !n && !D.old) {
      const c = B(r, fz * 2 + 22, m.fh); c.centerAlignContent(); c.addSpacer();
      const k = B(c, fz * 2 + 16, fz + 10); k.cornerRadius = fz / 2 + 5; k.borderWidth = 1; k.borderColor = C.line; k.centerAlignContent();
      X(k, '삭제', fz, BIG ? C.ink : C.dim, 'm'); c.addSpacer(); hit(c, '삭제할 일정 고르기', 'q|1');
    }
  } else if (ACT === 'btn' && typeof r.addRefreshButton === 'function') r.addRefreshButton('새로고침');
  r.addSpacer();
  if (ACT !== 'none') {
    const az = BIG ? 17 : 15, q = B(r, Math.round(az * 3) + 32, m.fh); q.cornerRadius = m.fh / 2; q.backgroundColor = C.blue; q.centerAlignContent();
    q.url = APP + '&add=' + (s || 'today'); X(q, '+ 일정', az, C.onBlue, 'b');
  }
  return m.fh;
}
function dots(p, list, w, h, size) {
  const r = B(p, w, h); r.centerAlignContent();
  const cs = []; list.forEach(e => { if (!e.on && cs.indexOf(e.c) < 0) cs.push(e.c); });
  cs.sort();
  if (!cs.length && list.length) dot(r, size, C.off);
  cs.slice(0, 4).forEach((c, i) => { if (i) r.addSpacer(3); dot(r, size, CD[c]); });
}
// 오늘부터 7일 띠: 요일, 날짜, 남은 일이 있는 사람 색 점
function strip(p, iw) {
  const cw = Math.floor(iw / 7), h = BIG ? 56 : 50, r = B(p, cw * 7, h);
  for (let i = 0; i < 7; i++) {
    const s = addDays(T, i), c = B(r, cw, h, true); c.centerAlignContent();
    X(c, WD[dow(s)], BIG ? 14 : 12, dcol(s, C.dim), i ? '' : 'b');
    c.addSpacer(2);
    const n = B(c, BIG ? 32 : 28, BIG ? 24 : 21); n.cornerRadius = 7; n.centerAlignContent();
    if (!i) n.backgroundColor = C.blue;
    X(n, dnum(s), BIG ? 16 : 14, i ? dcol(s, C.ink) : C.onBlue, 'b');
    c.addSpacer(3);
    dots(c, EV(s), cw, 7, 6);
  }
  return h;
}

// ---------- 모양 ----------
function vToday(p, iw, ih, m) {
  const list = EV(T), big = FAM === 'large' || XL;
  let room = ih - top(p, m, FAM === 'small' ? short(T) : full(T), countText(list, FAM === 'small' ? '남은 ' : ''), countColor(list), FAM === 'small' ? '' : (HOLI[T] || []).join(', '));
  p.addSpacer(m.gap); room -= m.gap;
  if (big) {
    room -= m.fh + 4;
    const od = overdue();
    if (od.length) { noteRow(p, '지난 일 ' + od.length + '건이 남아 있습니다', m, C.warn); room -= m.nh; }
  }
  const secs = [daySec(T, { keep: true, nohead: true })];
  for (let i = 1; i < 14; i++) secs.push(daySec(addDays(T, i)));
  const det = big && fitsDetail(list, room, m);
  drawPlan(p, plan(secs, room, m, false, det), m, { tag: FAM === 'small' ? 0 : 1, detail: det });
  p.addSpacer();
  if (big) foot(p, m);
}
function vNext(p, iw, ih, m) {
  const up = upcoming(14), lw = FAM === 'small' ? iw : Math.floor(iw * .47);
  const row = p.addStack(), a = B(row, lw, ih, true);
  const L = B(a, lw, BIG ? 20 : 17); L.centerAlignContent(); X(L, '다음 일정', m.sub, C.dim, 'b'); L.addSpacer();
  if (notice() || D.old) X(L, notice() ? notice().split('.')[0] : '연결 안 됨', m.sub, C.warn, 'b');
  if (!up.length) { a.addSpacer(8); X(a, '남은 일정이 없습니다', m.fs, C.dim, '', 2); a.addSpacer(); }
  else {
    const n = up[0], e = n.e, wh = BIG ? 24 : 21, tf = BIG ? 20 : 17, bh = ACT === 'btn' ? 34 : BIG ? 28 : 24, th = Math.min(BIG ? 54 : 70, ih - (BIG ? 20 : 17) - wh - bh);
    const w = B(a, lw, wh); w.centerAlignContent(); X(w, (rel(n.s) + (diff(T, n.s) > 1 ? '(' + WD[dow(n.s)] + ') ' : '') + e.h).trim(), m.fs + 1, isRed(n.s) && n.s !== T ? C.red : C.blue, 'b'); w.addSpacer();
    const t = B(a, lw, th, true), tr = t.addStack(); X(tr, e.t, tf, C.ink, 'b', Math.max(1, Math.min(BIG ? 2 : 3, Math.floor(th / Math.ceil(tf * 1.3))))); tr.addSpacer(); t.addSpacer();   // 가로 줄+빈칸으로 왼쪽 위에 붙인다
    a.addSpacer();
    const b = B(a, lw, bh); b.centerAlignContent();
    if (e.ok && ACT === 'act') lead(b, e, m, bh, m.box + 2, m.box + 10); else { dot(b, 8, deep(e)); b.addSpacer(6); }
    X(b, e.who.slice(0, 3), m.sub, CT[pc(e)], 'b'); b.addSpacer();
    if (e.ok && ACT === 'btn') b.addButton('완료', { id: kid(e, true) });
    else if (up.length > 1 && FAM === 'small') X(b, '외 ' + (up.length - 1), m.sub, C.dim);
  }
  if (FAM === 'small') return;
  row.addSpacer(10); const ln = B(row, 1, ih); ln.backgroundColor = C.line; row.addSpacer(10);
  const rw = iw - lw - 21, c = B(row, rw, ih, true);
  const h = B(c, rw, m.hh); h.centerAlignContent(); X(h, '그다음', m.sub, C.dim, 'b'); h.addSpacer();
  if (up.length > 1) X(h, '모두 ' + up.length + '건', m.sub, C.dim);
  const rest = up.slice(1), fit = Math.floor((ih - m.hh) / m.rh);
  rest.slice(0, fit).forEach(x => evRow(c, x.e, m, { pre: x.s === T ? '' : rel(x.s), slim: 1 }, ''));   // 오늘 일은 시각만, 다른 날은 날짜만
  if (!rest.length) noteRow(c, '없음', m);
  c.addSpacer();
}
function vWeek(p, iw, ih, m) {
  const up = upcoming(7);
  if (FAM === 'medium') {
    let room = ih - strip(p, iw) - 6; p.addSpacer(6);
    if (notice() || D.old) { noteRow(p, notice() ? notice().split('.')[0] : '연결 안 됨', m, C.warn); room -= m.nh; }
    const fit = Math.floor(room / m.rh);
    up.slice(0, fit).forEach((x, i) => evRow(p, x.e, m, { pre: rel(x.s), nm: !i || up[i - 1].e.c !== x.e.c }, ''));
    if (!up.length) noteRow(p, '7일 동안 남은 일이 없습니다', m);
    p.addSpacer(); return;
  }
  let room = ih - top(p, m, full(T), up.length ? '7일 남은 일 ' + up.length : '남은 일 없음', up.length ? C.blue : C.green, (HOLI[T] || []).join(', ')) - m.fh - 4;
  p.addSpacer(2); room -= strip(p, iw) + 8; p.addSpacer(6);
  const secs = []; for (let i = 0; i < 7; i++) secs.push(daySec(addDays(T, i), i ? null : { keep: true }));
  drawPlan(p, plan(secs, room, m, true, false, true), m, { tag: 1, inl: true });
  p.addSpacer(); foot(p, m);
}
// 사람별 건수 칸: 옅은 바탕에 같은 색 이름
function chipRow(p, iw, h, f) {
  const gap = 8, cw = Math.floor((iw - gap * 2) / 3), r = p.addStack(), list = EV(T);
  people().forEach((q, i) => {
    const l = own(q, list), u = undone(l);
    if (i) r.addSpacer();   // 실제 폭이 표보다 넓어도 오른쪽 끝이 맞게 늘어나는 간격
    const g = B(r, cw, h); g.cornerRadius = 7; g.backgroundColor = CI[q.c]; g.centerAlignContent();
    g.addSpacer(8); X(g, q.who, f, CT[q.c], 'b'); g.addSpacer(); X(g, l.length ? (u ? u + '건' : '완료') : '없음', f, u ? C.ink : C.dim, u ? 'b' : ''); g.addSpacer(8);
  });
  return cw;
}
// 앞으로 올 날 표: 왼쪽 날짜, 오른쪽 일정. 자리가 넉넉하면 일정을 한 줄씩(시각, 이름), 모자라면 한 줄에 이어 적는다
function week(p, iw, room, days, m) {
  const fs = BIG ? 16 : m.sub, lbw = BIG ? 66 : 50, l1 = BIG ? 26 : 22, l2 = BIG ? 44 : 36, pad = 7;
  const info = days.map(s => { const ev = EV(s), un = ev.filter(e => !e.on), cs = []; un.forEach(e => { if (cs.indexOf(e.c) < 0) cs.push(e.c); });
    return { s: s, ev: ev, un: un, cs: cs.sort(), hol: (HOLI[s] || []).join(', '), need: (un.length || (ev.length ? 1 : 0)) + (HOLI[s] ? 1 : 0) }; });
  const k1 = info.filter(d => diff(T, d.s) < 7).length, head = (n, c) => secHead(p, { label: n > k1 ? '앞으로 2주' : '이번 주', s: '', right: c ? c + '건 남음' : '' }, m);
  const left = n => info.slice(0, n).reduce((a, d) => a + d.un.length, 0);
  let lh = BIG ? 25 : 20, n = k1, cap = Math.max.apply(null, info.slice(0, k1).map(d => d.need).concat(1));
  const cost = () => { let a = m.hh - pad; for (let i = 0; i < n; i++) a += Math.min(info[i].need, cap) * lh + pad; return a; };
  if (XL && k1 && cost() <= room) {   // 이번 주 일정을 하나도 빼지 않고 적을 수 있을 때만 쌓는다(아니면 아래처럼 이어 적는 쪽이 더 많이 보인다)
    while (n < info.length) { n++; if (cost() > room) { n--; break; } }   // 다 적고도 남으면 다음 주까지(그 날은 넘치면 '외 N건')
    let lines = 0; for (let i = 0; i < n; i++) lines += Math.min(info[i].need, cap);
    lh += Math.max(0, Math.min(4, Math.floor((room - cost()) / lines)));
    const m2 = { fs: fs, rh: lh, box: 8, lw: 14, sub: BIG ? 14 : 12 }, w = iw - lbw;
    head(n, left(n));
    info.slice(0, n).forEach((d, i) => {
      if (i) { p.addSpacer(3); rule(p, iw); p.addSpacer(3); }
      let L = Math.min(d.need, cap);
      const r = p.addStack(), lb = B(r, lbw, L * lh, true), l0 = B(lb, lbw, lh); l0.centerAlignContent();
      X(l0, dnum(d.s) + '일 ' + WD[dow(d.s)], fs, dcol(d.s, C.ink), 'b'); l0.addSpacer(); lb.addSpacer();
      const col = B(r, w, L * lh, true), note = (s, c, wt) => { const g = B(col, w, lh); g.centerAlignContent(); X(g, s, fs, c, wt); g.addSpacer(); };
      if (d.hol) { note(d.hol, C.red, 'b'); L--; }
      if (!d.un.length && d.ev.length && L > 0) note('모두 완료 ' + d.ev.length + '건', C.dim);
      for (let j = 0; j < d.un.length && j < L; j++) {
        if (j === L - 1 && d.un.length > L) { note('외 ' + (d.un.length - j) + '건', C.dim); break; }
        evRow(col, d.un[j], m2, { dot: 1, nm: !j || d.un[j - 1].c !== d.un[j].c, tw: timeW(d.un.slice(0, L), m2) }, d.s);
      }
      col.addSpacer();
    });
    return;
  }
  n = Math.min(k1, Math.floor((room - m.hh) / l1));
  if (n < 1) return;
  const cw = Math.max(fs * 2 + 8, Math.ceil(wid(Math.max.apply(null, info.map(d => d.un.length)) + '건', fs)) + 16);   // 폰은 빈칸에도 최소 폭을 둬서 넉넉히
  // 줄 높이 정하기: 글이 길면 두 줄, 점 자리는 같은 너비로 잡아 글 시작을 맞춘다
  const lay = k => {
    const rows = info.slice(0, k), dw = Math.max.apply(null, rows.map(d => d.cs.length)) * 8 + 12;
    let spare = room - m.hh - k * l1, full = true;
    const out = rows.map(d => {
      const hw = d.hol ? Math.min(80, Math.ceil(wid(d.hol, fs)) + 3) : 0;
      const txt = d.un.length ? d.un.map(e => title(e, d.s)).join(' · ') : d.ev.length ? '모두 완료 ' + d.ev.length + '건' : '';
      let h = l1;
      if (wid(txt, fs) > iw - lbw - dw - (hw ? hw + 6 : 0) - (d.un.length > 1 ? cw : 0)) { if (spare >= l2 - l1) { h = l2; spare -= l2 - l1; } else full = false; }
      return { d: d, hw: hw, txt: txt, h: h };
    });
    return { rows: out, dw: dw, spare: spare, full: full };
  };
  let L = lay(n);
  while (XL && L.full && n < info.length && L.spare >= l1) { const L2 = lay(n + 1); if (!L2.full) break; n++; L = L2; }   // 이번 주를 다 적고도 남으면 다음 주까지
  const add = Math.max(0, Math.min(8, Math.floor(L.spare / n)));   // 남는 높이는 줄 사이에 나눈다
  head(n, left(n));
  L.rows.forEach(x => {
    const d = x.d, h = x.h + add, r = B(p, 0, h); r.centerAlignContent();
    const lb = B(r, lbw, h); lb.centerAlignContent(); X(lb, dnum(d.s) + '일 ' + WD[dow(d.s)], fs, dcol(d.s, C.ink), 'b'); lb.addSpacer();
    const ds = B(r, L.dw, h); ds.centerAlignContent(); ds.addSpacer();
    d.cs.forEach(c => { dot(ds, 6, CD[c]); ds.addSpacer(2); }); ds.addSpacer(2);
    if (x.hw) { const hb = B(r, x.hw, h); hb.centerAlignContent(); X(hb, d.hol, fs, C.red, 'b'); hb.addSpacer(); r.addSpacer(6); }
    X(r, x.txt, fs, d.un.length ? C.ink : C.dim, '', x.h === l2 ? 2 : 1);
    r.addSpacer();
    if (d.un.length > 1) { const cb = B(r, cw, h); cb.centerAlignContent(); cb.addSpacer(); X(cb, d.un.length + '건', fs, C.dim); }
  });
}
function vBoard(p, iw, ih, m) {
  const list = EV(T), ch = BIG ? 30 : 26;
  let room = ih - top(p, m, full(T), countText(list), countColor(list), (HOLI[T] || []).join(', ')) - m.fh - 4;
  p.addSpacer(3); chipRow(p, iw, ch, m.sub); p.addSpacer(7); room -= ch + 10;
  const days = []; for (let i = 1; i < 14; i++) { const s = addDays(T, i); if (EV(s).length || HOLI[s]) days.push(s); }
  const keepN = Math.min(days.filter(s => diff(T, s) < 7).length, XL ? 6 : 3), wk = keepN ? m.hh + m.gap + keepN * (BIG ? 26 : 22) : 0;
  const det = XL && fitsDetail(list, room - wk - (XL ? keepN * 30 : 0), m);
  const pl = plan([daySec(T, { keep: true, nohead: true })], room - wk, m, false, det);
  drawPlan(p, pl, m, { tag: 1, detail: det });
  room -= pl.used + m.gap;
  if (keepN && room >= m.hh + (BIG ? 26 : 22)) { sep(p, m); week(p, iw, room, days, m); }
  p.addSpacer(); foot(p, m);
}
function vMine(p, iw, ih, m) {
  const od = overdue(), today = EV(T), big = FAM === 'large' || XL;
  if (big && !BIG && !XL) { m.fs = 14; m.rh = Math.max(m.rh, 26); m.box = 19; m.lw = 28; }
  const all = undone(today) + od.length;
  let room = ih - top(p, m, '내 일', FAM === 'small' ? (all ? '남은 ' + all : '') : (undone(today) ? '오늘 ' + undone(today) : today.length ? '오늘 완료' : '') + (od.length ? (today.length ? ' · ' : '') + '밀린 ' + od.length : ''), all ? C.blue : C.green);
  p.addSpacer(m.gap); room -= m.gap;
  if (!big) {
    const items = od.concat(today.map(e => ({ e: e, s: T })), upcoming(14).filter(x => x.s !== T));
    const fit = Math.floor(room / m.rh);
    items.slice(0, fit).forEach(x => evRow(p, x.e, m, { pre: x.s === T ? '' : rel(x.s), nm: FAM !== 'small' && x.e.c === 3 }, ''));
    if (!items.length) noteRow(p, '남은 일이 없습니다', m);
    p.addSpacer(); return;
  }
  room -= m.fh + 4;
  const secs = [];
  if (od.length) secs.push({ s: '', label: '지난 일', list: od.map(x => x.e), right: od.length + '건', pre: 1, max: XL ? 5 : 2 });
  secs.push(daySec(T, { keep: true, none: '오늘 내 일정 없음' }));
  for (let i = 1; i < 14; i++) secs.push(daySec(addDays(T, i)));
  const det = fitsDetail(od.map(x => x.e).concat(today), room - 2 * m.hh - m.gap, m);
  drawPlan(p, plan(secs, room, m, false, det), m, { tag: 2, detail: det });
  p.addSpacer(); foot(p, m);
}
// 사람 칸 안의 일정 하나. 칸이 좁아 시각은 윗줄에 작게, 제목은 두 줄까지
function cellLw(e, f) { return e.ok && ACT === 'act' ? f.box + 6 : 12; }
function cellH(e, lines, f) { return (e.h ? f.th : 0) + (lines === 2 ? f.r2 : f.r1); }
function cellWant(e, w, f) { return wid(e.t, f.fs) * .9 > w - cellLw(e, f) ? 2 : 1; }
function cellNeed(l, w, f) { return l.reduce((a, e) => a + cellH(e, cellWant(e, w, f), f), 0); }
function cellEv(p, e, w, lines, f) {
  const h = cellH(e, lines, f), lw = cellLw(e, f), r = B(p, w, h); r.centerAlignContent();
  if (e.ok && ACT === 'act') lead(r, e, f, h, f.box, lw);
  else { r.addSpacer(2); dot(r, 5, e.on ? C.off : deep(e)); r.addSpacer(5); }
  // 두 줄일 때는 낱말 사이에서 줄을 바꾼다(글자 하나만 다음 줄로 넘어가지 않게). 둘째 줄이 길면 폰이 말줄임한다
  let s = (e.on && !(e.ok && ACT === 'act') ? '✓ ' : '') + e.t.trim();
  if (lines === 2) { let a = cut(s, (w - lw) / .9, f.fs); const sp = a.lastIndexOf(' '); if (a.length < s.length && s[a.length] !== ' ' && sp >= 2) a = a.slice(0, sp); if (a.trim() && a.length < s.length) s = a.trim() + '\n' + s.slice(a.length).trim(); }
  const tx = q => { X(q, s, f.fs, e.on ? C.dim : C.ink, '', lines); q.addSpacer(); };
  if (!e.h) return tx(r);
  const c = B(r, w - lw, h, true), t = B(c, w - lw, f.th); t.centerAlignContent(); X(t, e.h, f.ts, C.dim); t.addSpacer();
  const g = B(c, w - lw, h - f.th); g.centerAlignContent(); tx(g);
}
function cellList(c, list, w, h, f) {
  const n = list.length, ln = [];
  let show = n, used = list.reduce((a, e) => a + cellH(e, 1, f), 0);
  if (used > h) { show = 0; used = 0; while (show < n && used + cellH(list[show], 1, f) + f.r1 <= h) { used += cellH(list[show], 1, f); show++; } }
  let spare = h - used - (show < n ? f.r1 : 0);
  for (let i = 0; i < show; i++) { const two = cellWant(list[i], w, f) === 2 && spare >= f.r2 - f.r1; if (two) spare -= f.r2 - f.r1; ln.push(two ? 2 : 1); }
  list.slice(0, show).forEach((e, i) => cellEv(c, e, w, ln[i], f));
  if (show < n && h >= f.r1) { const r = B(c, w, f.r1); r.centerAlignContent(); r.addSpacer(12); X(r, '외 ' + (n - show) + '건', f.fs, C.dim); r.addSpacer(); }
}
// 세 사람 칸. days가 하나면 오늘만, 여럿이면 날마다 한 줄씩 나란히
function matrix(p, iw, avail, days, m) {
  const lab = days.length > 1, lw = lab ? 34 : 0, gap = 5, P = people();
  const f = { fs: BIG ? 16 : XL ? 13 : 12, ts: BIG ? 14 : 12 }; f.r1 = f.fs + 9; f.r2 = 2 * (f.fs + 4) + 4; f.box = f.fs + 4; f.th = Math.ceil(f.ts * 1.3) + 1;
  const ch = BIG ? 30 : 24, hd = p.addStack();
  if (lw) hd.addSpacer(lw);
  const cw = chipRow(hd, iw - lw, ch, m.sub);
  p.addSpacer(4); avail -= ch + 4;
  const cells = days.map(s => P.map(q => own(q, EV(s))));
  const minH = lab ? 40 : 0;
  const need = cells.map(row => Math.max(minH, 6 + Math.max.apply(null, row.map(l => cellNeed(l, cw, f)))));
  const floor = Math.max(minH, f.th + f.r1 * 2 + 6);   // 좁아도 시각 있는 일정 하나와 '외 N건'은 들어가게
  let h0 = Math.min(need[0], Math.max(floor, Math.floor(avail * .45)));   // 오늘은 넉넉히
  let k = days.length, cap = floor;
  const mx = Math.max.apply(null, need), hOf = i => i ? Math.min(need[i], cap) : h0, hx = i => lab && i && HOLI[days[i]] ? 16 : 0;   // 휴일 이름 한 줄(오늘 것은 맨 윗줄에 있다)
  const tot = () => { let a = 0; for (let i = 0; i < k; i++) a += hOf(i) + 1 + hx(i); return a; };
  while (k > 1 && tot() > avail) k--;                 // 먼저 보일 날 수를 정하고
  while (cap < mx) { cap += 2; if (tot() > avail) { cap -= 2; break; } }   // 남는 높이를 칸에 나눈다
  while (h0 < need[0]) { h0 += 2; if (tot() > avail) { h0 -= 2; break; } }
  const add = lab ? Math.max(0, Math.min(XL ? 14 : 4, Math.floor((avail - tot()) / k))) : 0;   // 그래도 남으면 줄 사이를 조금 넓힌다
  for (let i = 0; i < k; i++) {
    const s = days[i], h = lab ? hOf(i) + add : avail - 1;
    rule(p, iw);
    if (hx(i)) { const g = B(p, 0, 16); g.centerAlignContent(); g.addSpacer(lw); X(g, HOLI[s].join(', '), 12, C.red, 'b'); g.addSpacer(); }
    const r = p.addStack();
    if (lw) {
      const l = B(r, lw, h, true); l.addSpacer(5);
      X(l, i ? WD[dow(s)] : '오늘', f.fs + 1, i ? dcol(s, C.ink) : C.blue, 'b');
      X(l, dnum(s) + '일', 12, i ? dcol(s, C.dim) : C.dim);
      l.addSpacer();
    }
    P.forEach((q, j) => {
      if (j) r.addSpacer(gap);
      const c = B(r, cw, h, true); c.addSpacer(3);
      if (!cells[i][j].length && !lab) { const e = B(c, cw, f.r1); e.centerAlignContent(); e.addSpacer(4); X(e, '일정 없음', f.fs, C.dim); e.addSpacer(); }
      cellList(c, cells[i][j], cw, h - 6 - add, f);
      c.addSpacer();
    });
  }
}
function vPeople(p, iw, ih, m) {
  const list = EV(T), P = people();
  if (FAM === 'small') {
    let room = ih - top(p, m, short(T), countText(list, '남은 '), countColor(list));
    const h = Math.min(34, Math.floor((room - 4) / 3)); p.addSpacer(4);
    P.forEach(q => {
      const l = own(q, list), u = undone(l), r = B(p, 0, h); r.centerAlignContent();
      const g = B(r, m.fs * 3 + 14, h - 8); g.cornerRadius = 7; g.backgroundColor = CI[q.c]; g.centerAlignContent(); X(g, q.who, m.fs, CT[q.c], 'b');
      r.addSpacer();
      X(r, l.length ? (u ? u + '건' : '완료') : '없음', l.length && u ? m.fs + 3 : m.fs, l.length ? (u ? C.ink : C.green) : C.dim, 'b');
    });
    p.addSpacer(); return;
  }
  if (FAM === 'medium') { matrix(p, iw, ih, [T], m); p.addSpacer(); return; }
  let room = ih - top(p, m, full(T), countText(list), countColor(list), (HOLI[T] || []).join(', ')) - m.fh - 4;
  p.addSpacer(4); room -= 4;
  if (BIG) {   // 큰 글자는 세 칸으로 나누면 글이 잘린다. 사람마다 한 묶음씩 세로로 적고, 내 것을 맨 위에
    const mine = q => (D.w || []).indexOf(q.c) >= 0 ? 0 : 1;
    const a = P.slice().sort((x, y) => mine(x) - mine(y) || x.c - y.c).map(q => { const l = own(q, list); return { s: T, label: q.who, col: CT[q.c], list: l, right: l.length ? (undone(l) ? undone(l) + '건 남음' : '모두 완료') : '', keep: true, tag: 2 }; });
    const pl = plan(a, room, m, true, false, true), b = [];
    drawPlan(p, pl, m, { inl: true });
    for (let i = 1; XL && i < 7; i++) b.push(daySec(addDays(T, i)));
    const p2 = plan(b, room - pl.used - m.gap, m, false, false, true);
    if (p2.length) { sep(p, m); drawPlan(p, p2, m, { tag: 1, inl: true }); }
    p.addSpacer(); foot(p, m); return;
  }
  const days = [T];
  for (let i = 1; i < 7; i++) { const s = addDays(T, i); if (EV(s).length || (XL && HOLI[s])) days.push(s); }
  matrix(p, iw, room, XL ? days : days.slice(0, 4), m);
  p.addSpacer(); foot(p, m);
}
// 한 달 달력(일요일 시작). kind: mini 숫자만 / dots 사람 색 점 / chips 제목(한 일정을 두 줄까지)
// 제목 칸 달력의 주별 높이: 일정이 적은 주는 낮게 잡아 남는 높이를 아래 목록에 준다. want는 그 주 제목을 다 적는 데 드는 높이
function calRows(cw, cap, g0, rows) {
  const w = cw - 2, two = t => brk(t, w * 1.13, 9)[1] ? 2 : 1, out = [];
  for (let r = 0; r < rows; r++) {
    let k = 1;
    for (let i = 0; i < 7; i++) { const s = addDays(g0, r * 7 + i); k = Math.max(k, (HOLI[s] ? (wid(HOLI[s][0], 10) <= w ? 1 : two(HOLI[s][0])) : 0) + EV(s).reduce((a, e) => a + two(e.t), 0)); }
    out.push({ h: Math.min(cap, 22 + 14 * k), want: Math.min(102, 22 + 14 * k), all: 22 + 14 * k });
  }
  return out;
}
function grid(p, cw, chh, kind, g0, rows, hs) {
  const gp = kind === 'mini' ? 0 : Math.max(0, Math.min(5, Math.floor((IW - cw * 7) / 6)));   // 남는 폭은 칸 사이에 나눠 오른쪽 끝을 맞춘다
  const hh = kind === 'mini' ? 15 : BIG ? 20 : 17, hd = p.addStack();
  '일월화수목금토'.split('').forEach((d, i) => { if (i && gp) hd.addSpacer(gp); const c = B(hd, cw, hh); c.centerAlignContent(); X(c, d, kind === 'mini' ? 11 : BIG ? 14 : 12, i === 0 ? C.red : i === 6 ? C.sat : C.dim, i % 6 ? 's' : 'b'); });
  const nf = kind === 'mini' ? 12 : BIG ? 16 : 13, mon = MO || T.slice(0, 7);
  let total = hh;
  for (let r = 0; r < rows; r++) {
    if (hs) chh = hs[r];
    total += chh;
    const row = p.addStack();
    for (let i = 0; i < 7; i++) {
      if (i && gp) row.addSpacer(gp);
      const s = addDays(g0, r * 7 + i), ev = EV(s), inM = s.slice(0, 7) === mon, c = B(row, cw, chh, kind !== 'mini');
      const col = s === T ? C.onBlue : !inM ? C.off : dcol(s, C.ink);
      if (kind === 'mini') {
        const n = B(c, cw - 2, chh); n.cornerRadius = 5; n.centerAlignContent();
        if (s === T) n.backgroundColor = C.blue; else if (undone(ev)) n.backgroundColor = C.chip;
        X(n, dnum(s), nf, col, s === T || undone(ev) ? 'b' : '');
        continue;
      }
      const tight = kind === 'chips' || chh < (BIG ? 33 : 29), sp = tight ? 1 : 2;   // 자리가 모자라면 칸을 조금 낮춘다
      c.centerAlignContent(); c.addSpacer(sp);
      const nh = kind === 'chips' ? 17 : tight ? chh - 8 : BIG ? 22 : 18;
      let rest = chh - sp - nh;   // 칸 아래 남는 높이. 늘어나는 빈칸은 폰이 최소 8을 잡아 숫자가 위로 밀리므로 정확한 값으로 채운다
      let slack = kind === 'chips' && s !== T ? nh - 15.51 : 0;   // 상자가 없어 글자 실제 높이(글자 크기 x 1.193)만큼만 차지한다. 모자란 만큼을 아래에 채워야 숫자 줄이 맞는다
      const n = s === T || kind !== 'chips' ? B(c, BIG ? 32 : 26, nh) : c;   // 제목 달력은 상자를 아낀다(아래 설명)
      if (n !== c) { n.cornerRadius = 6; n.centerAlignContent(); if (s === T) n.backgroundColor = C.blue; }
      X(n, dnum(s), nf, col, 'b');
      if (kind === 'dots') { c.addSpacer(sp); dots(c, ev, cw, tight ? 6 : 7, BIG ? 6 : 5); rest -= sp + (tight ? 6 : 7); }
      else {
        const w = cw - 2, one = (t, color) => { rest -= 14; slack += 1.07; c.addSpacer(1); X(c, t, 10, color, 'b'); };
        let left = Math.max(1, Math.floor((chh - 18) / 14));
        // 제목 한 조각: 낱말 단위로 두 줄까지(작은 글자 대신 뜻이 읽히게)
        const put = (t, fg, wt, can) => {
          const a = brk(t, w * 1.13, 9), two = !!a[1] && can;
          c.addSpacer(1); rest -= two ? 28 : 14; slack += two ? 5.52 : 2.26;
          X(c,   // 제목마다 바탕 상자를 두면 폰이 무거워 새 화면을 못 받아들이고 멈춘다(2026-12-29 실폰 확인). 사람은 글자색으로 구분
            two ? a[0] + '\n' + a[1] : cut(t, w * 1.13, 9).trim(), 9, fg, wt, two ? 2 : 1);   // 한 줄뿐이면 들어가는 데까지
          return two ? 2 : 1;
        };
        if (HOLI[s]) { if (wid(HOLI[s][0], 10) <= w) { one(HOLI[s][0], C.red); left--; } else left -= put(HOLI[s][0], C.red, 'b', left >= 2); }
        for (let k = 0; k < ev.length && left > 0; k++) {
          const e = ev[k], rest = ev.length - k - 1;
          if (rest && left === 1) { one('+' + (rest + 1), C.dim); break; }
          left -= put(e.t, e.on ? C.dim : CT[pc(e)], 'm', left >= 2 && (!rest || left >= 3));
        }
      }
      rest += slack; if (kind === 'chips' && rest >= 10) c.addSpacer(); else if ((rest -= Math.min(slack, 3)) > 0) c.addSpacer(Math.floor(rest * 100) / 100);   // 늘어나는 빈칸은 최소 8이라 넉넉할 때만. 꽉 찬 칸은 3을 남긴다(한글 줄이 조금 더 높아 제목이 잘렸다)
      if (ACT === 'act') hit(c, full(s), 'd|' + s + '|' + MO);
    }
  }
  return total;
}
// 그날 전체 보기: 달력 대신 위젯 전체에 그날 일정을 적는다. 다 들어갈 때까지 글자를 줄이고, 그래도 넘치면 쪽을 나눈다
function vDay(p, iw, ih, m, s) {
  const own1 = EV(s).filter(e => e.ok), del = delMode() && own1.length > 0;   // 삭제 모드에서는 내 일정만
  const list = del ? own1 : EV(s), n = list.length, hol = (HOLI[s] || []).join(', '), fz = BIG ? 15 : 13, back = 'm|' + MO;
  const r = B(p, 0, m.top); r.centerAlignContent();
  pill(r, '‹ 달력', fz * 5, m.top - 4, '', fz); r.addSpacer(9); hit(r, '달력으로', back);   // 맨 윗줄 어디를 눌러도 돌아간다
  X(r, (s === T ? '오늘 ' : '') + full(s), BIG ? 17 : XL ? 17 : 15, s !== T ? dcol(s, C.ink) : C.ink, 'b'); r.addSpacer();
  if (del) X(r, '내 일정 ' + n + '건', m.sub, C.red, 'b');
  else if (n) X(r, undone(list) ? undone(list) + '건 남음' : '모두 완료', m.sub, countColor(list), 'b');
  p.addSpacer(6);
  let room = ih - m.top - 6 - m.fh - 10;
  if (hol) { const h = B(p, 0, m.nh); h.centerAlignContent(); X(h, hol, m.sub, C.red, 'b'); h.addSpacer(); room -= m.nh; }
  if (!n) { noteRow(p, '일정 없음', m); room -= m.nh; }
  const lv = del ? (BIG ? [[m.fs, 42], [m.fs, 34], [m.fs - 2, 30]] : [[14, 36], [14, 30], [13, 26]]) : BIG ? [[m.fs, m.rh], [m.fs - 2, m.rh - 4], [14, 24]] : XL ? [[14, 26], [13, 23], [12, 20]] : [[13, 24], [12, 20]];
  const z = lv.filter(v => n * v[1] <= room)[0] || lv[lv.length - 1], q = Object.assign({}, m, { fs: z[0], rh: z[1], box: z[0] + 5, lw: z[0] + 14 });
  const ph = BIG ? 34 : 30, many = n * q.rh > room, per = many ? Math.max(1, Math.floor((room - ph) / q.rh)) : Math.max(1, n), pages = Math.ceil(n / per);
  const pg = Math.max(0, Math.min(pages - 1, st.pg || 0)), L = list.slice(pg * per, pg * per + per), tw = timeW(L, q);
  let spare = room - (many ? ph : 0) - L.length * q.rh;
  const it = L.map((e, i) => {
    const nm = !i || L[i - 1].c !== e.c || L[i - 1].on !== e.on, w = iw - q.lw - (tw || (e.h ? Math.ceil(wid(e.h, q.fs)) + 5 : 0)) - (del ? q.sub * 4.3 + 32 : nm ? q.sub * 3 + 14 : 8);
    return { del: del ? (st.ask === xid(e) ? 2 : 1) : 0, dot: del, nm: nm, tw: tw, ln: 1, want: Math.min(3, Math.ceil(wid(e.t + (e.b > s ? ' (~00/00)' : ''), q.fs) / w)) };
  });
  // 남는 높이는 잘리는 제목을 두 줄, 세 줄로 늘리는 데 먼저 쓰고, 그다음 장소·메모에 쓴다
  for (let k = 2; k <= 3; k++) it.forEach(x => { if (x.want >= k && x.ln === k - 1 && spare >= q.fs + 4) { x.ln = k; spare -= q.fs + 4; } });
  L.forEach((e, i) => { if (!e.on && (e.p || e.m) && spare >= q.dh) { it[i].detail = true; spare -= q.dh; } });
  L.forEach((e, i) => evRow(p, e, q, it[i], s));
  if (many) {
    const b = B(p, 0, ph), go = (t, k) => pill(b, t, fz * 5 + 6, ph - 4, (del ? 'q|2|' + k : 'd|' + s + '|' + MO + '|' + k), fz); b.centerAlignContent();
    X(b, (pg + 1) + ' / ' + pages + '쪽', fz, C.dim, 'b'); b.addSpacer();
    if (pg) { go('‹ 이전', pg - 1); if (pg < pages - 1) b.addSpacer(8); }
    if (pg < pages - 1) go('다음 ›', pg + 1);
  }
  if (spare >= 44 && !del) {   // 남는 자리도 돌아가기 버튼으로
    const b = B(p, 0, Math.floor(spare)); b.centerAlignContent(); b.addSpacer(); X(b, '‹ 달력으로 돌아가기', fz, C.dim, 's'); b.addSpacer(); hit(b, '달력으로 돌아가기', back);
  }
  p.addSpacer(); foot(p, m, s, del ? 2 : own1.length ? 1 : 0);
}
function vCal(p, iw, ih, m) {
  const cm = MO || T.slice(0, 7);
  if (ACT === 'act' && (FAM === 'large' || XL) && live() && st.day && st.day >= D.s && st.day < addDays(D.s, D.n)) return vDay(p, iw, ih, m, st.day);
  const first = cm + '-01', off = dow(first), nd = new Date(Date.UTC(+cm.slice(0, 4), +cm.slice(5), 0)).getUTCDate();
  const rows = Math.ceil((off + nd) / 7), g0 = addDays(first, -off), list = EV(T);
  if (FAM === 'small' || FAM === 'medium') {
    const cw = FAM === 'small' ? Math.floor(iw / 7) : 20, gw = cw * 7, th = 20;
    const row = p.addStack(), a = B(row, gw, ih, true);
    const t = B(a, gw, th); t.centerAlignContent(); X(t, mnum(T) + '월', 14, C.ink, 'b'); t.addSpacer();
    if (FAM === 'small') { const n = notice(); X(t, n ? n.split('.')[0] : D.old ? '연결 안 됨' : countText(list, '남은 '), 12, n || D.old ? C.warn : countColor(list), 'b'); }
    grid(a, cw, Math.min(19, Math.floor((ih - th - 15) / rows)), 'mini', g0, rows);
    a.addSpacer();
    if (FAM === 'small') return;
    row.addSpacer(12);
    const rw = iw - gw - 12, c = B(row, rw, ih, true), q = FAM; FAM = 'small'; const ms = metrics(); FAM = q;
    const h = B(c, rw, th); h.centerAlignContent(); X(h, '오늘 ' + short(T), 14, C.ink, 'b'); h.addSpacer();
    const n = notice(); X(h, n ? n.split('.')[0] : D.old ? '연결 안 됨' : countText(list, '남은 '), 12, n || D.old ? C.warn : countColor(list), 'b');
    c.addSpacer(2);
    drawPlan(c, plan([daySec(T, { keep: true, nohead: true })], ih - th - 2, ms, false, false), ms, { tag: 0 });
    c.addSpacer(); return;
  }
  const chips = XL && !BIG, cw = Math.floor(iw / 7), sl = EV(T), hd = MO ? 0 : m.hh + 4;
  const name = cm.slice(0, 4) + '년 ' + +cm.slice(5) + '월';
  let room = ih - m.fh - 4;
  if (ACT !== 'act') room -= top(p, m, name, countText(list, '오늘 남은 일 '), countColor(list));
  else {
    const r = B(p, 0, m.top), bw = BIG ? 38 : 34; r.centerAlignContent(); room -= m.top;
    X(r, name, m.tf, C.ink, 'b'); r.addSpacer(BIG ? 6 : 10);
    pill(r, '‹', bw, m.top - 4, 'm|' + moAdd(cm, -1), m.tf, '지난달'); r.addSpacer(6); pill(r, '›', bw, m.top - 4, 'm|' + moAdd(cm, 1), m.tf, '다음 달'); r.addSpacer();
    if (MO) pill(r, '이번 달', BIG ? 66 : 56, m.top - 4, 'm|', BIG ? 15 : 13);
    else { const t = X(r, countText(list, BIG ? '남은 ' : '오늘 남은 일 '), m.fs, countColor(list), 's'); t.minimumScaleFactor = .8; }
    hit(r, name, 'm|' + MO);   // 돌아가기를 빨리 두 번 눌러도 웹 달력이 열리지 않게
  }
  // 오늘 일정이 다 들어갈 만큼만 목록에 주고 나머지 높이는 달력 칸에 준다(일정이 적은 날은 칸이 커져 제목이 더 보인다)
  const secs = MO ? [] : [{ s: T, list: sl, keep: true, nohead: true }];
  if (MO) { if (!chips) for (let i = 0; i < 31 && addDays(first, i).slice(0, 7) === cm; i++) secs.push(daySec(addDays(first, i), { label: full(addDays(first, i)) })); }   // 다른 달은 1일부터
  else for (let i = 1; i < 7; i++) secs.push(daySec(addDays(T, i)));   // 오늘이 한가하면 이어지는 날로 채운다
  const fit = Math.floor((room - (BIG ? 20 : 17) - 6 - hd - (XL ? (sl.length ? sl.length * m.rh : m.nh) : m.rh * (BIG ? 1 : 2) + m.nh)) / rows);
  const chh = chips ? Math.max(rows > 5 ? 46 : 60, Math.min(74, fit)) : XL ? Math.max(40, Math.min(54, fit)) : Math.max(BIG ? 29 : 25, Math.min(BIG ? 33 : 29, fit));
  let hs = null;
  if (chips) {
    const rw = calRows(cw, chh, g0, rows); hs = rw.map(x => x.h);
    const r0 = room - 17 - hs.reduce((a, b) => a + b, 0) - 6 - hd;
    let spare = r0 - plan(secs, r0, m, false, fitsDetail(sl, r0, m) && !MO).used;
    if (MO) {   // 목록이 없으니 남는 높이를 모든 주에 고르게(제목이 더 있는 주부터 한 줄씩)
      for (let go = true; go;) { go = false; rw.forEach((x, i) => { if (hs[i] + 14 <= x.all && spare >= 14) { hs[i] += 14; spare -= 14; go = true; } }); }
    } else rw.forEach((x, i) => { const d = Math.max(0, Math.floor(Math.min(spare, x.want - x.h) / 14) * 14); hs[i] += d; spare -= d; });   // 목록을 다 적고도 남으면 제목이 잘린 주부터 키운다
    const d = Math.max(0, Math.min(10, Math.floor(spare / rows))); hs = hs.map(h => h + d);
  }
  room -= grid(p, cw, chh, chips ? 'chips' : 'dots', g0, rows, hs) + 6 + hd; p.addSpacer(6);
  const act = ACT === 'act';
  if (!MO) {
    const h = B(p, 0, hd); h.centerAlignContent();
    X(h, '오늘 ' + full(T), m.fs + 1, C.ink, 'b');
    if (HOLI[T]) { h.addSpacer(6); X(h, HOLI[T].join(', '), m.sub, C.red, 'b'); }
    h.addSpacer();
    if (act && sl.length) X(h, '크게 보기 ›', m.sub, C.blue, 'b'); else if (sl.length > 1) X(h, undone(sl) + '건 남음', m.sub, C.dim);
    if (act) hit(h, '오늘 전체 보기', 'd|' + T + '|');
  }
  const det = !MO && XL && fitsDetail(sl, room, m);
  drawPlan(p, plan(secs, room, m, false, det), m, { tag: 1, detail: det, open: act });
  p.addSpacer(); foot(p, m, MO ? first : '');
}
// 잠금 화면 작은 위젯(글자만)
function vLock(w, fam) {
  const list = EV(T), l = undone(list), up = upcoming(14)[0];
  if (fam === 'accessoryCircular') { const t = w.addText(String(l)); t.font = Font.boldSystemFont(20); t.centerAlignText(); const s = w.addText('남은 일'); s.font = Font.systemFont(9); s.centerAlignText(); return; }
  const a = w.addText('남은 일 ' + l + (fam === 'accessoryInline' && up ? ' · ' + up.e.t : '')); a.font = Font.boldSystemFont(13); a.lineLimit = 1;
  if (fam === 'accessoryRectangular' && up) { const b = w.addText(rel(up.s) + title(up.e, '')); b.font = Font.systemFont(12); b.lineLimit = 2; }
}

// ---------- 고르기 ----------
function parse(p, fam) {
  let s = '';
  try { s = (p === null || p === undefined ? '' : String(p)).replace(/\s+/g, '').slice(0, 60); } catch (x) {}
  const o = { big: /크게|큰글/.test(s), ro: /보기만|버튼없/.test(s), h: 0, mine: false };
  const hh = s.match(/높이(\d{3})/); if (hh) o.h = +hh[1];
  const hit = [];
  MODES.forEach(m => m[1].forEach(k => { const i = s.indexOf(k); if (i >= 0) hit.push([i, m[0]]); }));
  hit.sort((a, b) => a[0] - b[0]);
  const names = hit.map(x => x[1]).filter((x, i, a) => a.indexOf(x) === i), other = names.filter(x => x !== '내것');
  let mode = other[0] || names[0] || '';
  o.mine = mode === '내것' || names.indexOf('내것') >= 0;
  const xl = fam === 'extraLargePortrait', lg = fam === 'large' || xl;
  if (!mode) mode = lg ? '업무판' : '오늘';
  if (fam === 'small' && (mode === '일주일' || mode === '업무판')) mode = '오늘';
  if (fam === 'medium' && mode === '업무판') mode = '일주일';
  if (lg && mode === '다음') mode = '오늘';
  o.mode = mode;
  return o;
}
// 위젯 크기(pt). 기기마다 달라 표로 잡고, 꽉 찬 화면은 아이콘 6줄 자리라 큰 칸 + (큰 칸 - 작은 칸)이다(15 Pro 실화면 약 557, 표 값 550).
function dims(fam, o) {
  let sw = 393, sh = 852;
  try { const z = Device.screenSize(); sw = Math.min(z.width, z.height); sh = Math.max(z.width, z.height); } catch (x) {}
  if (!(sw >= 320)) sw = 320; if (!(sh >= 480)) sh = 568;   // 엉뚱한 값이 와도 가장 작은 폰보다 작게 잡지 않는다
  const tb = { 440: [174, 372, 390], 430: [170, 364, 382], 428: [170, 364, 382], 414: [169, 360, 379], 402: [162, 346, 362], 393: [158, 338, 354], 390: [158, 338, 354], 375: [155, 329, 345], 360: [155, 329, 345], 320: [141, 292, 311] };
  let t = tb[Math.round(sw)];
  if (sw === 414 && sh < 800) t = [159, 348, 357];
  if (sw === 375 && sh < 700) t = [148, 321, 324];
  if (!t) { const mw = Math.round(Math.min(sw, 440) * .845); t = [Math.round(mw * .467), mw, Math.round(mw * 1.047)]; }
  const d = fam === 'small' ? [t[0], t[0]] : fam === 'medium' ? [t[1], t[0]] : fam === 'extraLargePortrait' ? [t[1], t[2] * 2 - t[0]] : [t[1], t[2]];
  if (fam === 'extraLargePortrait' && sw === 393) { d[0] = 344; d[1] = 556; }   // 사장님 15 Pro 실화면을 재어 맞춘 값(2026-12-29)
  if (o.h >= 120 && o.h <= 999) d[1] = o.h;
  return d;
}
function plain(msg, sub) {
  const w = new ListWidget(); w.url = APP; w.backgroundColor = C.bg;
  const t = w.addText(msg); t.font = Font.boldSystemFont(15); t.textColor = C.ink;
  if (sub) { w.addSpacer(4); const s = w.addText(sub); s.font = Font.systemFont(12); s.textColor = C.dim; }
  if (typeof w.addRefreshButton === 'function' && FAM !== 'small') { w.addSpacer(8); w.addRefreshButton('다시 읽기'); }
  return w;
}
async function make(fam, param, action) {
  fam = fam === 'extraLarge' ? 'large' : fam || 'large';
  NOW = Date.now(); T = ymd(0);
  const o = parse(param, fam);
  FAM = fam; XL = fam === 'extraLargePortrait'; BIG = o.big;
  st = rd('state') || {};
  // 폰은 버튼을 누르면 동작으로 한 번, 그리기로 또 한 번 돌린다. 그리기 때는 서버를 기다리지 않고 저장본으로 바로 그린다
  const tapped = !action && NOW >= st.tapAt && NOW - st.tapAt < 9e4;
  let how = tapped ? 'cache' : 'auto';
  if (action) {
    try { how = await act(action); } catch (x) { say('저장 안 됨'); }
    st.tapAt = Date.now(); wr('state', st);
    NOW = Date.now(); T = ymd(0);   // 서버를 기다리는 사이 자정이 지났을 수 있다
  }
  const cal = o.mode === '달력', nav = cal && !o.ro && (fam === 'large' || XL);
  MO = nav && live() && st.mo && st.mo !== T.slice(0, 7) ? st.mo : '';
  if (action) {   // 누름 실행은 저장만 하고, 그리기는 폰이 바로 이어서 돌리는 다음 실행에 맡긴다
    if (how === 'net') { const r = await load(!cal ? 'W' : MO ? 'N' + +MO.slice(5) : 'M', 'net'); if ((r.old || r.err) && !notice()) say('연결을 확인해 주세요'); st.tapAt = Date.now(); wr('state', st); }
    const q = new ListWidget(); q.backgroundColor = C.bg; return q;
  }
  D = (await Promise.all([load(!cal ? 'W' : MO ? 'N' + +MO.slice(5) : 'M', how)].concat(nav && !action && !tapped && !MO ? [ahead(1), ahead(-1)] : [])))[0];
  if (D.err) return plain(D.err, D.err.indexOf('막힌') === 0 ? '' : '저장해 둔 자료가 없습니다');
  index(o.mine && o.mode !== '사람별');
  const w = new ListWidget(); w.url = APP; w.backgroundColor = C.bg;
  const next = Date.parse(ymd(1) + 'T00:00:30Z') - KST;   // 자정이 지나면 바로 새 날짜로
  const home = nav && live() && (MO || st.day) ? (delMode() ? st.del + 121e3 : st.selAt + 20 * 6e4 + 5e3) : next;   // 넘겨 보던 화면은 20분 뒤 이번 달로
  w.refreshAfterDate = new Date(Math.min(NOW + (notice() ? 3 : 15) * 6e4, next, home));
  if (fam.indexOf('accessory') === 0) { vLock(w, fam); return w; }
  const d = dims(fam, o), px = fam === 'small' ? 12 : 14, py = fam === 'small' || fam === 'medium' ? 12 : XL ? 16 : 14;
  w.setPadding(py, px, py, px);
  const root = w.addStack(); root.layoutVertically();
  ACT = o.ro ? 'none' : typeof root.setAction === 'function' ? 'act' : typeof root.addButton === 'function' ? 'btn' : 'none';
  const iw = d[0] - px * 2 - 2, ih = d[1] - py * 2 - 2, m = metrics();
  IW = iw;
  ({ '오늘': vToday, '다음': vNext, '일주일': vWeek, '달력': vCal, '내것': vMine, '사람별': vPeople, '업무판': vBoard })[o.mode](root, iw, ih, m);
  return w;
}
async function safe(fam, param, action) {
  try { return await make(fam, param, action); }
  catch (x) { log('오류 ' + String(x && x.message || x).slice(0, 120)); return plain('위젯을 그리지 못했습니다', String(x && x.message || x).slice(0, 80)); }
}
// 앱에서 직접 실행: 묻지 않고 바로 업무판을 보여 준다(꽉 찬 크기가 안 되는 폰은 큰 칸)
async function show() {
  const big = FAMS[3], ios = parseInt(Device.systemVersion(), 10) || 0;
  if (ios >= 27) {
    const w = await safe(big[0], CALMODE, null);
    if (typeof w[big[2]] === 'function') return w[big[2]]();
  }
  return (await safe('large', CALMODE, null)).presentLarge();
}
if (config.runsInWidget) {
  const a = args.widgetAction, t0 = Date.now(), n = a ? '누름 ' + String(a.id).split('|').slice(0, 2).join('|') : '그리기';
  log(n + ' 시작 ' + config.widgetFamily);
  const w = await safe(config.widgetFamily, args.widgetParameter || CALMODE, a);
  Script.setWidget(w);
  log(n + ' 끝 ' + (Date.now() - t0) + 'ms 고른날=' + (st.day || '-') + ' 달=' + (MO || '-'));
} else await show();
Script.complete();