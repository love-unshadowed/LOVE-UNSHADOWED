// ==UserScript==
// @name         발췌 꾸미기
// @namespace    excerpt-styler
// @version      3.8.0
// @description  아무 사이트에서나 글을 드래그하면 깔끔한 발췌 이미지로 꾸며 저장하거나 복사해요.
// @match        *://*/*
// @grant        GM.getValue
// @grant        GM.setValue
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM.xmlHttpRequest
// @grant        GM_xmlhttpRequest
// @grant        GM_registerMenuCommand
// @connect      fonts.googleapis.com
// @connect      fonts.gstatic.com
// @connect      cdn.jsdelivr.net
// @connect      fastly.jsdelivr.net
// @run-at       document-idle
// @noframes
// ==/UserScript==

/* 발췌 꾸미기 v3 — 아무 사이트에서 드래그한 글을 깔끔한 발췌 이미지로
 * 같은 파일이 크롬/웨일/엣지/파이어폭스 확장프로그램과 유저스크립트 양쪽에서 동작해요.
 * 깃허브 버전: index.html 이 window.__TPX_APP__ = true 를 켜고 이 파일을 불러오면
 * 설치 없이 쓰는 전용 발췌기 페이지(앱 모드)로 열려요.
 */
(function () {
  'use strict';
  // 같은 페이지에서 두 번 켜지지 않게 (유저스크립트 샌드박스끼리도 보이도록 DOM에 표시)
  if (window.__TPX3__ || document.documentElement.hasAttribute('data-tpx3')) return;
  window.__TPX3__ = true;
  document.documentElement.setAttribute('data-tpx3', '');

  var KEY = 'tpx3';
  // 앱 모드: 깃허브 페이지(index.html)에서 열 때만 켜져요
  var APP = !!window.__TPX_APP__;
  // 디자인 테마: odinpure.js 같은 테마 파일이 window.__TPX_THEMES__ 에 등록해요
  var THEMES = window.__TPX_THEMES__ || {};
  function TH() { return (S.theme && THEMES[S.theme]) || null; }

  /* ============================== 기본값 ============================== */
  var FONTS = {
    'pretendard': { label: 'Pretendard', css: 'https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css', fb: "'Pretendard','Pretendard Variable','Apple SD Gothic Neo','Malgun Gothic',sans-serif", alt: 'noto-sans' },
    'noto-sans': { label: '본고딕', web: 'Noto Sans KR', fb: 'sans-serif' },
    'ibm-plex': { label: 'IBM Plex Sans KR', web: 'IBM Plex Sans KR', fb: 'sans-serif' },
    'gowun-dodum': { label: '고운돋움', web: 'Gowun Dodum', fb: 'sans-serif' },
    'noto-serif': { label: '본명조', web: 'Noto Serif KR', fb: 'serif' },
    'gowun-batang': { label: '고운바탕', web: 'Gowun Batang', fb: 'serif' },
    'nanum-myeongjo': { label: '나눔명조', web: 'Nanum Myeongjo', fb: 'serif' },
    'chosun': { label: '조선일보명조', file: 'https://fastly.jsdelivr.net/gh/projectnoonnu/noonfonts_one@1.0/Chosunilbo_myungjo.woff', fmt: 'woff', fb: 'serif', alt: 'noto-serif' },
    'hahmlet': { label: '함렡', web: 'Hahmlet', fb: 'serif' },
    'song-myung': { label: '송명', web: 'Song Myung', fb: 'serif' }
  };
  var FONT_W = { 'noto-sans': [100, 200, 300, 400, 500, 600, 700, 800, 900], 'ibm-plex': [100, 200, 300, 400, 500, 600, 700], 'gowun-dodum': [400], 'noto-serif': [200, 300, 400, 500, 600, 700, 800, 900], 'gowun-batang': [400, 700], 'nanum-myeongjo': [400, 700, 800], 'hahmlet': [100, 200, 300, 400, 500, 600, 700, 800, 900], 'song-myung': [400] };
  function fw(b) { var w = S.font.weight || 400; return b ? Math.min(900, Math.max(700, w + 300)) : w; }
  var FONT_ORDER = ['pretendard', 'noto-sans', 'ibm-plex', 'gowun-dodum', 'noto-serif', 'gowun-batang', 'nanum-myeongjo', 'chosun', 'hahmlet', 'song-myung'];

  var QUOTES = {
    curly: ['\u201C', '\u201D'], corner: ['\u300C', '\u300D'], wcorner: ['\u300E', '\u300F'], straight: ['"', '"'],
    single: ['\u2018', '\u2019'], dangle: ['\u300A', '\u300B'], angle: ['\u3008', '\u3009'], none: ['', '']
  };
  var QUOTE_ORDER = ['curly', 'corner', 'dangle', 'none'];
  function quoteOf() { var q = S.dia.quote; if (q === 'custom') return [S.dia.qOpen || '', S.dia.qClose || '']; return QUOTES[q] || QUOTES.curly; }
  var PALETTE = ['#2f6fd0', '#d14d72', '#1f8a64', '#b8730f', '#7a4cc2', '#c23b3b', '#0f8a9c', '#5f6b20'];
  var SWATCH = ['#111114', '#55555e', '#a3a3ad', '#ffffff', '#c23b3b', '#d14d72', '#b8730f', '#1f8a64', '#2f6fd0', '#7a4cc2'];
  var HILITE = ['', '#fff1a8', '#ffd9e2', '#d6ecff', '#dff3e4', '#ece4ff'];
  var BG_SWATCH = ['#ffffff', '#faf7f0', '#f4f4f6', '#f1ece4', '#eef3f9', '#f9eef1', '#1b1b1f'];

  function K(color, b, i) { return { color: color, px: 0, font: '', b: !!b, i: !!i, u: false }; }
  var DEFAULTS = {
    template: 'novel', theme: '',
    width: 520, pad: 44, scale: 2, ratio: 'free', valign: 'top',
    font: { family: 'pretendard', weight: 400, size: 15, lh: 1.9, gap: 1, ls: -0.2, sx: 100, indent: 1, align: 'justify', wrap: 'char', emoji: 'twemoji' },
    st: {
      narr: K('#3a3a40'), dia: K('#111114', true), note: K('#a3a3ad'), act: K('#8e8e98', false, true),
      name: K('#55555e', true), title: K('#111114', true), sub: K('#a3a3ad'), header: K('#b0b0b8'), footer: K('#b0b0b8'), deco: K('#b4b4bc')
    },
    dia: { nameShow: 'top', nameStyle: 'dot', quote: 'curly', qOpen: '\u2018', qClose: '\u2019', notePos: 'below', act: 'italic', charColor: false, blockIndent: false, alt: false, group: true, groupGap: true },
    avatar: { radius: 50 },
    msg: { radius: 16, other: '#f2f2f4', otherText: '#111114', mine: '#111114', mineText: '#ffffff', name: true, avatar: true },
    bg: { type: 'solid', color: '#ffffff', c1: '#fdfbf6', c2: '#e9eef7', angle: 160, gtype: 'linear', fit: 'cover', pos: 4, size: 100, blur: 0, bright: 100, ov: '#ffffff', ovA: 0 },
    head: { title: '', titleOn: true, sub: 'with {캐릭터}', subOn: false, header: '', headerOn: false, footer: '{사이트} \u00B7 {날짜}', footerOn: false, align: 'left', deco: 'none', decoText: '❦', gapHead: 1.6, gapSub: 0.3, gapDeco: 0.7, gapBody: 2.2, gapFoot: 2.2 },
    script: { nameAlign: 'left', line: true, autoW: true, nameW: 4 },
    repl: [],
    chars: [],
    ui: { pill: true, zoom: 0, split: 0, swatch: SWATCH.slice(), hilite: HILITE.slice(1) }
  };
  var DEF_RATIO = { narr: 1, dia: 1, note: 0.8, act: 1, name: 0.75, title: 1.25, sub: 0.8, header: 0.72, footer: 0.72, deco: 0.8 };
  var KIND_LABEL = { narr: '지문', dia: '대사', note: '괄호', act: '별표', name: '이름', title: '제목', sub: '출처', header: '머리글', footer: '바닥글', deco: '장식' };

  /* ============================== 유틸 ============================== */
  function isObj(o) { return o && typeof o === 'object' && !Array.isArray(o); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function merge(def, obj) {
    var out = clone(def);
    if (!isObj(obj)) return out;
    for (var k in obj) {
      if (!(k in def)) continue;
      if (isObj(def[k])) out[k] = merge(def[k], obj[k]);
      else out[k] = obj[k];
    }
    return out;
  }
  function getP(o, p) { return p.split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); }
  function setP(o, p, v) { var ks = p.split('.'); var last = ks.pop(); var t = ks.reduce(function (a, k) { return a[k]; }, o); t[last] = v; }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function hexA(hex, a) {
    var h = String(hex || '#000000').replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16) || 0;
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  function mix(hex, a) {
    var h = String(hex || '#000000').replace('#', '');
    if (h.length === 3) h = h.split('').map(function (c) { return c + c; }).join('');
    var n = parseInt(h, 16) || 0, f = function (v) { return Math.round(v * a + 255 * (1 - a)); };
    var r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  function round(v, d) { var m = Math.pow(10, d); return Math.round(v * m) / m; }

  /* ============================== 저장 ============================== */
  var hasChrome = false;
  try { hasChrome = typeof chrome !== 'undefined' && !!(chrome.storage && chrome.storage.local && chrome.runtime && chrome.runtime.id); } catch (e) {}
  var hasGM4 = typeof GM !== 'undefined' && GM && GM.getValue;
  var hasGM = typeof GM_getValue === 'function';
  function storeGet(key, cb) {
    try {
      if (hasChrome) return chrome.storage.local.get(key, function (r) { cb(r && r[key]); });
      if (hasGM4) return GM.getValue(key).then(cb, function () { cb(null); });
      if (hasGM) return cb(GM_getValue(key));
      cb(localStorage.getItem(key));
    } catch (e) { cb(null); }
  }
  function storeSet(key, val) {
    try {
      if (hasChrome) { var o = {}; o[key] = val; return chrome.storage.local.set(o); }
      if (hasGM4) return GM.setValue(key, val);
      if (hasGM) return GM_setValue(key, val);
      localStorage.setItem(key, val);
    } catch (e) { toast('저장 공간이 부족해요. 배경 이미지를 줄여주세요'); }
  }
  function parseRaw(raw) { try { return raw ? (typeof raw === 'string' ? JSON.parse(raw) : raw) : null; } catch (e) { return null; } }

  var S = clone(DEFAULTS);
  var OV = {};      // 문단별: 화자 / 지문·대사 바꾸기
  var RICH = {};    // 고른 글자 꾸미기: { '3:t': [{s,e,st}] }
  var TEXT = '';
  var ORDER = [];   // 문단 순서 (드래그로 옮긴 것)
  var BGIMG = { src: '', w: 0, h: 0 };
  var IMGS = [];    // 본문 사진: {id, after, w, h, size, zoom, px, py, r, cap}
  var IMGSRC = {};  // 사진 데이터 (id → dataURL)
  var saveT;
  var saveDirty = false;
  function saveNow() {
    clearTimeout(saveT); if (!saveDirty) return; saveDirty = false;
    storeSet(KEY + '-s', JSON.stringify(S));
    var srcs = {}; IMGS.forEach(function (m) { if (IMGSRC[m.id]) srcs[m.id] = IMGSRC[m.id]; });
    storeSet(KEY + '-doc', JSON.stringify({ text: TEXT, ov: OV, rich: RICH, order: ORDER, imgs: IMGS, isrc: srcs }));
  }
  function save() { saveDirty = true; clearTimeout(saveT); saveT = setTimeout(saveNow, 200); }
  function saveBg() { storeSet(KEY + '-bg', JSON.stringify(BGIMG)); }

  /* ============================== 글 나누기 ============================== */
  var QUOTE_RE = /(["\u201C\u201D\u300C\u300E])([^"\u201C\u201D\u300C\u300D\u300E\u300F]*)(["\u201C\u201D\u300D\u300F])/g;
  var PAREN_RE = /([(\uFF08][^()\uFF08\uFF09]*[)\uFF09])/g;
  var PAREN_ONLY = /^[(\uFF08][^()\uFF08\uFF09]*[)\uFF09]$/;
  // 이름: 대사 / 이름|대사 / [이름] 대사
  var SP_COLON = /^([^\s:\uFF1A|\uFF5C"\u201C\u201D\u300C\u300E()*\[\]]{1,15}(?:\s[^\s:\uFF1A|\uFF5C"\u201C\u201D()*]{1,10})?)\s*[:\uFF1A|\uFF5C]\s*(.+)$/;
  var SP_BRACKET = /^[\[\u3010]([^\]\u3011]{1,20})[\]\u3011]\s*[:\uFF1A|]?\s*(.+)$/;

  function splitNotes(text) {
    var notes = [];
    var main = text.replace(PAREN_RE, function (m) { notes.push(m.trim()); return ' '; });
    return { main: main.replace(/\s{2,}/g, ' ').trim(), notes: notes };
  }
  function charByName(n) {
    if (!n) return null;
    for (var i = 0; i < S.chars.length; i++) if (S.chars[i].name === n) return S.chars[i];
    return null;
  }
  function isRight(sp) {
    var c = charByName(sp);
    if (c) return c.side === 'right';
    return /^(나|유저|user|\{\{user\}\}|me)$/i.test(sp || '');
  }
  function stripQuotes(t) { return t.replace(/^["\u201C\u300C\u300E]|["\u201D\u300D\u300F]$/g, ''); }

  function parse(text) {
    var out = [], curLine = 0;
    (S.repl || []).forEach(function (r) { if (r && r.from && !r.mode) text = String(text || '').split(r.from).join(r.to || ''); });
    var lines = String(text || '').replace(/\r/g, '').split('\n');
    function pushNarr(t, src, a, b) {
      if (PAREN_ONLY.test(t) && out.length && out[out.length - 1].type === 'dia') { out[out.length - 1].notes.push(t); return; }
      out.push({ type: 'narr', text: t, notes: [], line: curLine, src: src, a: a, b: b });
    }
    lines.forEach(function (raw, li) {
      var t = raw.trim();
      if (!t) return;
      var full = t;
      var speaker = '', m;
      if ((m = t.match(SP_BRACKET))) { speaker = m[1].trim(); t = m[2].trim(); }
      else if ((m = t.match(SP_COLON)) && !/^\d+$/.test(m[1]) && !/^(https?|www)/i.test(m[1])) { speaker = m[1].trim(); t = m[2].trim(); }
      else {
        for (var i = 0; i < S.chars.length; i++) {
          var nm = S.chars[i].name;
          if (nm && t.indexOf(nm) === 0 && /^\s*["\u201C\u300C\u300E]/.test(t.slice(nm.length))) { speaker = nm; t = t.slice(nm.length).trim(); break; }
        }
      }
      if (PAREN_ONLY.test(t) && !speaker && out.length && out[out.length - 1].type === 'dia') { out[out.length - 1].notes.push(t); return; }
      curLine = li;
      QUOTE_RE.lastIndex = 0;
      if (!QUOTE_RE.test(t)) {
        if (speaker) { var sn = splitNotes(t); out.push({ type: 'dia', speaker: speaker, text: sn.main, notes: sn.notes, named: true, line: curLine, raw: full }); }
        else pushNarr(t);
        return;
      }
      QUOTE_RE.lastIndex = 0;
      var last = 0, mm, bufA = -1, pre0 = speaker ? full.slice(0, full.length - t.length) : '';
      while ((mm = QUOTE_RE.exec(t))) {
        var st0 = bufA >= 0 ? bufA : last, end = mm.index + mm[0].length;
        var before = t.slice(st0, mm.index).trim(), postC = t.charAt(end);
        // 문장 속에 낀 따옴표(“오렌지 마멀레이드”라고 …)는 대사로 떼지 않고 지문 안에 그대로
        if (!speaker && ((before && !/[.!?\u2026\u3002\u300D\u300F\u201D"~)\]]$/.test(before)) || /[0-9A-Za-z\uAC00-\uD7A3]/.test(postC))) {
          if (bufA < 0) bufA = st0; last = end; continue;
        }
        if (before) pushNarr(before, t, st0, mm.index);
        bufA = -1;
        var sn2 = splitNotes(mm[2]);
        out.push({ type: 'dia', speaker: speaker, text: sn2.main, notes: sn2.notes, named: !!speaker, line: curLine, raw: pre0 + mm[0], src: t, a: mm.index, b: end }); pre0 = '';
        last = end;
      }
      var a0 = bufA >= 0 ? bufA : last, after = t.slice(a0).trim();
      if (after) pushNarr(after, t, a0, t.length);
          });
    out.forEach(function (it, i) {
      var o = OV[i]; if (!o) return;
      if (o.type === 'narr' && it.type === 'dia') {
        var Q = quoteOf();
        it.type = 'narr'; it.text = it.raw ? it.raw + it.notes.filter(function (nt) { return it.raw.indexOf(nt) < 0; }).map(function (nt) { return ' ' + nt; }).join('') : (it.text ? Q[0] + it.text + Q[1] : '') + (it.notes.length ? ' ' + it.notes.join(' ') : ''); it.notes = []; it.conv = true;
      } else if (o.type === 'dia' && it.type === 'narr') {
        var sn3 = splitNotes(stripQuotes(it.text));
        it.type = 'dia'; it.text = sn3.main; it.notes = sn3.notes; it.speaker = '';
      }
      if (o.speaker && it.type === 'dia') { it.speaker = o.speaker; it.named = true; }
    });
    // 같은 줄에서 쪼개진 지문끼리는 다시 한 문단으로 (번호는 그대로 두고 뒤 조각만 숨김)
    var host = null;
    out.forEach(function (it, i) {
      var h = host;
      if (h && it.type === 'narr' && h.type === 'narr' && it.src != null && h.src === it.src && h.line === it.line && (it.conv || h.conv || h.convRun)) {
        h.text = it.src.slice(h.a, it.b).trim(); h.b = it.b; h.convRun = true; it.gone = true; return;
      }
      host = it;
    });
    // 직접 합치기: 위 문단에 붙이기
    var prev = null;
    out.forEach(function (it, i) {
      if (it.gone) return;
      if (prev && OV[i] && OV[i].join) {
        var add = it.type === 'dia' && prev.type === 'narr' ? (it.raw || it.text) : it.text;
        prev.text = (prev.text + ' ' + add).trim();
        if (it.notes && it.notes.length) prev.notes = (prev.notes || []).concat(it.notes);
        it.gone = true; prev.joined = (prev.joined || []).concat([i]); return;
      }
      prev = it;
    });
    var first = '', lastSp = '', firstReg = '';
    out.forEach(function (it) { if (!first && it.type === 'dia' && it.speaker && !isRight(it.speaker)) first = it.speaker; });
    S.chars.forEach(function (c) { if (!firstReg && c.side !== 'right' && c.name) firstReg = c.name; });
    var hist = [], lastDia = '';
    var other = function (not) {
      for (var h = hist.length - 1; h >= 0; h--) if (hist[h] !== not) return hist[h];
      for (var c = 0; c < S.chars.length; c++) if (S.chars[c].name && S.chars[c].name !== not) return S.chars[c].name;
      for (var q = 0; q < out.length; q++) if (out[q].type === 'dia' && out[q].named && out[q].speaker && out[q].speaker !== not) return out[q].speaker;
      return not;
    };
    out.forEach(function (it, i) {
      it.i = i;
      if (it.type !== 'dia' || it.gone) return;
      if (it.speaker) { if (!isRight(it.speaker)) lastSp = it.speaker; }
      else if (S.dia.alt && lastDia) it.speaker = other(lastDia);
      else it.speaker = lastSp || first || firstReg || '';
      if (it.speaker) { lastDia = it.speaker; hist.push(it.speaker); }
    });
    return out;
  }
  function namesInText() {
    var seen = {}, list = [], keep = OV;
    OV = {};
    var its = parse(TEXT);
    OV = keep;
    its.forEach(function (it) {
      if (it.type === 'dia' && it.named && it.speaker && !seen[it.speaker]) { seen[it.speaker] = 1; list.push(it.speaker); }
    });
    return list;
  }

  /* ============================== 글꼴 ============================== */
  function b64ToBuf(b64) { var bin = atob(b64); var u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u.buffer; }
  function bufToB64(buf) { var s = ''; var u = new Uint8Array(buf); for (var i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
  function netFetch(url, binary) {
    return new Promise(function (resolve, reject) {
      function pageFetch() {
        fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return binary ? r.arrayBuffer() : r.text(); }).then(resolve, reject);
      }
      try {
        if (hasChrome && chrome.runtime.sendMessage) {
          chrome.runtime.sendMessage({ type: 'tpx-fetch', url: url, binary: !!binary }, function (r) {
            if (chrome.runtime.lastError || !r || r.error) return pageFetch();
            resolve(binary ? b64ToBuf(r.data) : r.data);
          });
          return;
        }
      } catch (e) {}
      var x = (typeof GM !== 'undefined' && GM && GM.xmlHttpRequest) || (typeof GM_xmlhttpRequest === 'function' ? GM_xmlhttpRequest : null);
      if (x) {
        try {
          x({ method: 'GET', url: url, responseType: binary ? 'arraybuffer' : 'text',
            onload: function (r) { if (r.status >= 200 && r.status < 300) resolve(binary ? r.response : r.responseText); else pageFetch(); },
            onerror: pageFetch });
          return;
        } catch (e) {}
      }
      pageFetch();
    });
  }
  var fontFaces = {}, fontChunk = {}, fontFail = {}, fontBusy = {};
  function parseRanges(s) {
    return (s || 'U+0-10FFFF').split(',').map(function (p) {
      p = p.trim().replace(/^U\+/i, '');
      if (p.indexOf('?') >= 0) return [parseInt(p.replace(/\?/g, '0'), 16), parseInt(p.replace(/\?/g, 'F'), 16)];
      var ab = p.split('-'); return [parseInt(ab[0], 16), parseInt(ab[1] || ab[0], 16)];
    });
  }
  function rangeStr(rs) { return rs.map(function (r) { return 'U+' + r[0].toString(16) + (r[1] !== r[0] ? '-' + r[1].toString(16) : ''); }).join(','); }
  function parseCss(css, base) {
    var faces = [];
    css.replace(/@font-face\s*{([^}]*)}/g, function (_, body) {
      var src = (body.match(/url\(([^)]+)\)/) || [])[1];
      if (!src) return;
      src = src.replace(/['"]/g, '');
      try { src = new URL(src, base).href; } catch (e) {}
      var w = ((body.match(/font-weight:\s*([\d ]+)/) || [])[1] || '400').trim().split(/\s+/).map(Number);
      faces.push({ url: src, ranges: parseRanges((body.match(/unicode-range:\s*([^;]+);?/) || [])[1]), ws: w, style: (body.match(/font-style:\s*(\w+)/) || [])[1] || 'normal' });
    });
    if (!faces.length) throw new Error('no faces');
    var byUrl = {}, merged = [];
    faces.forEach(function (fc) {
      var k = fc.url + '|' + fc.style;
      if (!byUrl[k]) { byUrl[k] = fc; merged.push(fc); } else byUrl[k].ws = byUrl[k].ws.concat(fc.ws);
    });
    merged.forEach(function (fc) {
      var lo = Math.min.apply(null, fc.ws), hi = Math.max.apply(null, fc.ws);
      fc.weight = lo === hi ? String(lo) : lo + ' ' + hi;
    });
    return merged;
  }
  function wantW(key) {
    var av = FONT_W[key]; if (!av) return [];
    var near = function (w) { return av.reduce(function (a, b) { return Math.abs(b - w) < Math.abs(a - w) ? b : a; }); };
    var out = [near(400), near(700), near(fw(false)), near(fw(true))];
    return out.filter(function (w, n) { return out.indexOf(w) === n; }).sort(function (a, b) { return a - b; });
  }
  function loadFaces(key) {
    var ws = wantW(key), ck = key + '|' + ws.join(';');
    if (fontFaces[ck]) return Promise.resolve(fontFaces[ck]);
    var f = FONTS[key];
    var p;
    if (f.file) p = Promise.resolve([{ url: f.file, ranges: [[0, 0x10FFFF]], weight: '100 900', style: 'normal', fmt: f.fmt }]);
    else if (f.css) p = netFetch(f.css, false).then(function (css) { return parseCss(css, f.css); });
    else {
      var name = f.web.replace(/ /g, '+'), base = 'https://fonts.googleapis.com/css2?family=' + name;
      p = netFetch(base + ':wght@' + (ws.length ? ws.join(';') : '400;700') + '&display=swap', false).then(function (c) { return parseCss(c, base); })
        .catch(function () { return netFetch(base + ':wght@400;700&display=swap', false).then(function (c) { return parseCss(c, base); }); })
        .catch(function () { return netFetch(base + '&display=swap', false).then(function (c) { return parseCss(c, base); }); });
    }
    return p.then(function (faces) { fontFaces[ck] = faces; return faces; });
  }
  function fam(key) { return 'tpxf-' + key; }
  function realKey(key) { var f = FONTS[key]; if (!f) return 'pretendard'; return fontFail[key] && f.alt ? f.alt : key; }
  function familyCss(key) {
    key = realKey(key || S.font.family);
    var f = FONTS[key];
    return "'" + fam(key) + "'," + (f.fb || 'sans-serif');
  }
  function usedFontKeys() {
    var keys = [S.font.family].concat((TH() && TH().fonts) || []);
    for (var g in S.st) if (S.st[g].font) keys.push(S.st[g].font);
    for (var r in RICH) RICH[r].forEach(function (sp) { if (sp.st.font) keys.push(sp.st.font); });
    keys = keys.map(realKey);
    return keys.filter(function (k, i) { return FONTS[k] && keys.indexOf(k) === i; });
  }
  function codepoints(text) {
    var set = {};
    Array.from(String(text)).forEach(function (ch) { set[ch.codePointAt(0)] = 1; });
    return Object.keys(set).map(Number);
  }
  function ensureFonts(text, keys) {
    var cps = codepoints(text + '0123456789.,!?…“”');
    return Promise.all((keys || usedFontKeys()).map(function (key) {
      if (fontFail[key]) return Promise.resolve();
      return loadFaces(key).then(function (faces) {
        var need = faces.filter(function (fc) {
          var id = fc.url + '|' + fc.weight + '|' + fc.style;
          if (fontChunk[id] || fontBusy[id]) return false;
          return cps.some(function (cp) { return fc.ranges.some(function (r) { return cp >= r[0] && cp <= r[1]; }); });
        });
        return Promise.all(need.map(function (fc) {
          var id = fc.url + '|' + fc.weight + '|' + fc.style;
          fontBusy[id] = netFetch(fc.url, true).then(function (buf) {
            var ff = new FontFace(fam(key), buf, { weight: fc.weight, style: fc.style, unicodeRange: rangeStr(fc.ranges) });
            document.fonts.add(ff);
            fontChunk[id] = { key: key, b64: bufToB64(buf), fc: fc };
            return ff.load().catch(function () {});
          });
          return fontBusy[id];
        }));
      }).catch(function () {
        fontFail[key] = true;
        if (FONTS[key].alt) { render(); return ensureFonts(text); }
      });
    }));
  }
  function embeddedFontCss() {
    var keys = usedFontKeys(), css = '';
    for (var u in fontChunk) {
      var c = fontChunk[u];
      if (keys.indexOf(c.key) < 0) continue;
      var fmt = c.fc.fmt || 'woff2';
      css += "@font-face{font-family:'" + fam(c.key) + "';font-weight:" + c.fc.weight + ';font-style:' + c.fc.style + ';src:url(data:font/' + fmt + ';base64,' + c.b64 + ") format('" + fmt + "');unicode-range:" + rangeStr(c.fc.ranges) + ';}\n';
    }
    return css;
  }

  /* ============================== 그리기 ============================== */
  function segs(text) {
    var out = [], re = /\*\*([^*]+)\*\*|\*([^*]+)\*/g, last = 0, m;
    text = String(text || '');
    while ((m = re.exec(text))) {
      if (m.index > last) out.push({ t: text.slice(last, m.index) });
      out.push(m[1] != null ? { t: m[1], bold: 1 } : { t: m[2], act: 1 });
      last = re.lastIndex;
    }
    if (last < text.length) out.push({ t: text.slice(last) });
    return out;
  }
  function displayText(text) { return segs(text).map(function (s) { return s.t; }).join(''); }
  function richCss(st) {
    var c = '', dec = [];
    if (st.color) c += 'color:' + st.color + ';';
    if (st.hl) c += 'background:' + st.hl + ';';
    if (st.b) c += 'font-weight:' + fw(true) + ';';
    if (st.i) c += 'font-style:italic;';
    if (st.u) dec.push('underline');
    if (st.s) dec.push('line-through');
    if (dec.length) c += 'text-decoration:' + dec.join(' ') + ';';
    if (st.px) c += 'font-size:' + st.px + 'px;';
    if (st.font) c += 'font-family:' + familyCss(st.font).replace(/'/g, '&#39;') + ';';
    return c;
  }
  var CEN_LABEL = { blur: '흐림', mosaic: '모자이크', bar: '검은 줄', circle: '○○○' };
  function hideSpans(full) {
    var out = [];
    (S.repl || []).forEach(function (r) {
      if (!r || !r.from || !r.mode) return;
      var at = 0, k;
      while ((k = full.indexOf(r.from, at)) >= 0) { out.push({ s: k, e: k + r.from.length, st: { cen: r.mode } }); at = k + r.from.length; }
    });
    return out;
  }
  /* ---------- 이모지: 트위터식(Twemoji) 그림으로 ---------- */
  var EMJ = {}, EMJ_BUSY = {}, EMJ_FAIL = {};
  var EMJ_RE;
  try { EMJ_RE = new RegExp('[0-9#*]\\uFE0F?\\u20E3|\\p{Regional_Indicator}{2}|\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})*(?:\\u200D\\p{Extended_Pictographic}(?:\\uFE0F|\\p{Emoji_Modifier})*)*', 'gu'); } catch (e) { EMJ_RE = null; }
  var EMJ_PRES; try { EMJ_PRES = new RegExp('^\\p{Emoji_Presentation}', 'u'); } catch (e) { EMJ_PRES = /^$/; }
  function emjCode(t) {
    var src = t.indexOf('\u200D') < 0 ? t.replace(/\uFE0F/g, '') : t, out = [];
    for (var ch of src) out.push(ch.codePointAt(0).toString(16));
    return out.join('-');
  }
  function emjIs(m) { return /[\uFE0F\u20E3\u200D]/.test(m) || /[\uD83C][\uDFFB-\uDFFF]/.test(m) || Array.from(m).length > 1 || EMJ_PRES.test(m); }
  function emjUrl(code) { return 'https://cdn.jsdelivr.net/gh/jdecked/twemoji@latest/assets/svg/' + code + '.svg'; }
  function emjLoad(code) {
    if (EMJ[code] || EMJ_FAIL[code]) return Promise.resolve();
    if (EMJ_BUSY[code]) return EMJ_BUSY[code];
    EMJ_BUSY[code] = netFetch(emjUrl(code), false).then(function (svg) {
      if (!/<svg/i.test(svg)) throw new Error('not svg');
      EMJ[code] = 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg)));
    }).catch(function () { EMJ_FAIL[code] = true; });
    return EMJ_BUSY[code];
  }
  var emjT;
  function emo(piece) {
    if (!EMJ_RE || S.font.emoji === 'native') return esc(piece.replace(/([0-9#*])\u20E3/g, '$1\uFE0F\u20E3'));
    var out = '', last = 0, m, pend = false;
    EMJ_RE.lastIndex = 0;
    while ((m = EMJ_RE.exec(piece))) {
      var t = m[0]; if (!emjIs(t)) continue;
      out += esc(piece.slice(last, m.index)); last = m.index + t.length;
      var code = emjCode(t);
      if (EMJ[code]) out += '<span class="emj on" style="background-image:url(' + EMJ[code] + ')"><span>' + esc(t) + '</span></span>';
      else { if (!EMJ_FAIL[code]) { pend = true; emjLoad(code); } out += '<span class="emj" data-e="' + code + '">' + esc(t.replace(/([0-9#*])\u20E3/, '$1\uFE0F\u20E3')) + '</span>'; }
    }
    if (pend) { clearTimeout(emjT); emjT = setTimeout(function () { Promise.all(Object.keys(EMJ_BUSY).map(function (k) { return EMJ_BUSY[k]; })).then(function () { if (typeof render === 'function') render(); }); }, 30); }
    return out + esc(piece.slice(last));
  }
  function emjReady(node) {
    var els = node.querySelectorAll('.emj[data-e]');
    return Promise.all(Array.prototype.map.call(els, function (el) {
      var code = el.getAttribute('data-e');
      return emjLoad(code).then(function () { if (EMJ[code]) { el.classList.add('on'); el.style.backgroundImage = 'url(' + EMJ[code] + ')'; el.innerHTML = '<span>' + el.innerHTML + '</span>'; } });
    }));
  }
  function rich(text, key) {
    var sg = segs(text), spans = hideSpans(sg.map(function (x) { return x.t; }).join('')).concat(RICH[key] || []);
    var cuts = {}, pos = 0;
    cuts[0] = 1;
    sg.forEach(function (s) { s.s = pos; pos += s.t.length; s.e = pos; cuts[pos] = 1; });
    spans.forEach(function (sp) { if (sp.s < pos) cuts[sp.s] = 1; if (sp.e <= pos) cuts[sp.e] = 1; });
    var pts = Object.keys(cuts).map(Number).sort(function (a, b) { return a - b; });
    var html = '';
    for (var k = 0; k < pts.length - 1; k++) {
      var a = pts[k], b = pts[k + 1];
      if (a >= b) continue;
      var seg = null;
      for (var j = 0; j < sg.length; j++) if (a >= sg[j].s && b <= sg[j].e) { seg = sg[j]; break; }
      if (!seg) continue;
      var piece = seg.t.slice(a - seg.s, b - seg.s), st = {};
      spans.forEach(function (sp) { if (sp.s <= a && sp.e >= b) for (var q in sp.st) st[q] = sp.st[q]; });
      var css = richCss(st), cls = seg.act ? 'act k-act' : (seg.bold ? 'bb' : '');
      if (st.cen) { cls = (cls ? cls + ' ' : '') + 'cen cen-' + st.cen; if (st.cen === 'circle') piece = piece.replace(/\S/g, '\u25CB'); }
      html += (cls || css) ? '<span' + (cls ? ' class="' + cls + '"' + (seg.act ? ' data-k="act"' : '') : '') + (css ? ' style="' + css + '"' : '') + '>' + emo(piece) + '</span>' : emo(piece);
    }
    return '<span class="f" data-f="' + key + '">' + html + '</span>';
  }

  function charColor(sp) {
    var c = charByName(sp);
    if (c && c.color) return c.color;
    var h = 0; String(sp || '').split('').forEach(function (ch) { h = (h * 31 + ch.charCodeAt(0)) >>> 0; });
    return PALETTE[h % PALETTE.length];
  }
  function avatarHtml(sp, size) {
    var c = charByName(sp), col = charColor(sp);
    var st = 'width:' + size + 'px;height:' + size + 'px;border-radius:' + S.avatar.radius + '%;flex:0 0 ' + size + 'px;';
    if (c && c.img) return '<span class="av" style="' + st + 'background:url(' + c.img + ') center/cover"></span>';
    return '<span class="av" style="' + st + 'background:' + col + ';font-size:' + Math.round(size * 0.42) + 'px">' + esc(Array.from(sp || '?')[0]) + '</span>';
  }
  function nameHtml(sp, i, inline) {
    if (!sp) return '';
    var col = charColor(sp), s = S.dia.nameStyle, ch = charByName(sp), tag = inline ? 'span' : 'div';
    var nc = ch && ch.nameColor ? ch.nameColor : '';
    var nm = nc ? '<span style="color:' + nc + '">' + esc(sp) + '</span>' : esc(sp);
    var inner;
    if (s === 'dot') inner = '<span class="nd" style="background:' + col + '"></span>' + nm;
    else if (s === 'pill') inner = '<span class="np" style="color:' + (nc || col) + ';background:' + mix(col, 0.13) + '">' + esc(sp) + '</span>';
    else if (s === 'bar') inner = nm + '<span class="nb">|</span>';
    else if (s === 'under') inner = '<span class="nu" style="border-color:' + col + '">' + nm + '</span>';
    else inner = nm;
    return '<' + tag + ' class="nm k-name ns-' + s + (inline ? ' inl' : '') + '" data-k="name" data-i="' + i + '">' + inner + '</' + tag + '>';
  }
  function notesHtml(it, inline) {
    if (!it.notes.length) return '';
    var h = it.notes.map(function (n, j) { return rich(n, it.i + ':n' + j); }).join(' ');
    return inline ? ' <span class="note k-note inl" data-k="note" data-i="' + it.i + '">' + h + '</span>'
      : '<div class="note k-note" data-k="note" data-i="' + it.i + '">' + h + '</div>';
  }
  function placeholders(s, items) {
    if (!s) return '';
    var names = [];
    items.forEach(function (it) { if (it.type === 'dia' && it.speaker && !isRight(it.speaker) && names.indexOf(it.speaker) < 0) names.push(it.speaker); });
    var d = new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return s.replace(/\{캐릭터\}/g, names.join(', ')).replace(/\{날짜\}/g, d.getFullYear() + '.' + p(d.getMonth() + 1) + '.' + p(d.getDate())).replace(/\{사이트\}/g, location.hostname.replace(/^www\./, '')).replace(/\{페이지제목\}/g, (document.title || '').trim()).replace(/\{페이지\}/g, PAGE_STR).replace(/\{글자수\}/g, s.indexOf('{글자수}') >= 0 ? charCount().toLocaleString() : '');
  }
  var PAGE_STR = '';
  function headField(k, txt) { return '<div class="h-' + k + ' k-' + k + '" data-k="' + k + '">' + rich(txt, 'h:' + k) + '</div>'; }

  function imgAr(m) { return m.ar || m.h / m.w; }
  function imgWp(m) { return m.wp || { full: 100, half: 62, small: 38 }[m.size || 'full']; }
  function imgSizePct(m) { var ia = m.h / m.w, ar = imgAr(m); return (ar > ia ? ar / ia : 1) * (m.zoom || 100); }
  function charCount() { var n = 0; arranged().forEach(function (it) { if (it.type !== 'img') n += displayText((it.text || '') + (it.notes || []).join('')).replace(/\s/g, '').length; }); return n; }
  function renderItems(items) {
    var T = S.template, Q = quoteOf(), show = S.dia.nameShow, np = S.dia.notePos;
    return items.map(function (it, n) {
      var i = it.i, pv = items[n - 1];
      var cont = S.dia.group && it.type === 'dia' && pv && pv.type === 'dia' && it.speaker && pv.speaker === it.speaker;
      if (it.type === 'img') {
        var m = it.img, src = IMGSRC[m.id] || '';
        return '<div class="pimg-w" style="width:' + imgWp(m) + '%"><div class="pimg k-img" data-k="img" data-i="' + i + '" style="padding-top:' + round(imgAr(m) * 100, 3) + '%;border-radius:' + (m.r || 0) + 'px;background-image:url(' + src + ');background-size:' + round(imgSizePct(m), 2) + '% auto;background-position:' + (m.px == null ? 50 : m.px) + '% ' + (m.py == null ? 50 : m.py) + '%"></div>' + (m.cap ? '<div class="pcap">' + esc(m.cap) + '</div>' : '') + '</div>';
      }
      if (it.type === 'narr') {
        var cls = T === 'messenger' ? 'sys' : (T === 'subtitle' ? 'snarr' : (T === 'script' ? 'scn' : 'narr'));
        return '<div class="' + cls + ' k-narr" data-k="narr" data-i="' + i + '">' + rich(it.text, i + ':t') + '</div>';
      }
      var sp = it.speaker, chr = charByName(sp), ccol = S.dia.charColor && sp ? ' style="color:' + ((chr && chr.diaColor) || charColor(sp)) + '"' : '';
      var quoted = T === 'novel' || (T === 'subtitle' && S.dia.quote !== 'none' && false);
      var body = it.text ? (quoted ? '<span class="q">' + Q[0] + '</span>' + rich(it.text, i + ':t') + '<span class="q">' + Q[1] + '</span>' : rich(it.text, i + ':t')) : '';
      if (T === 'messenger') {
        var right = isRight(sp);
        var bst = (chr && chr.bub ? 'background:' + chr.bub + ';' : '') + (chr && chr.bubText ? 'color:' + chr.bubText + ';' : '') + (S.dia.charColor && !(chr && chr.bubText) && sp ? 'color:' + ((chr && chr.diaColor) || charColor(sp)) + ';' : '');
        var bub = '<div class="bub k-dia" data-k="dia" data-i="' + i + '"' + (bst ? ' style="' + bst + '"' : '') + '>' + body + notesHtml(it, true) + '</div>';
        if (right) return '<div class="mrow me">' + bub + '</div>';
        var mnc = chr && chr.nameColor ? ' style="color:' + chr.nameColor + '"' : '';
        return '<div class="mrow">' + (S.msg.avatar ? (cont ? '<span class="avs" style="flex:0 0 34px"></span>' : avatarHtml(sp, 34)) : '') + '<div class="mcol">' + (S.msg.name && sp && !cont ? '<div class="mname k-name" data-k="name" data-i="' + i + '"' + mnc + '>' + esc(sp) + '</div>' : '') + bub + '</div></div>';
      }
      if (T === 'script') {
        return '<div class="srow"><span class="sn">' + (sp && !cont ? '<span class="k-name" data-k="name" data-i="' + i + '"' + (chr && chr.nameColor ? ' style="color:' + chr.nameColor + '"' : '') + '>' + esc(sp) + '</span>' : '') + '</span><span class="sb"><span class="k-dia" data-k="dia" data-i="' + i + '"' + ccol + '>' + body + '</span>' + notesHtml(it, true) + '</span></div>';
      }
      var line = '<span class="k-dia" data-k="dia" data-i="' + i + '"' + ccol + '>' + body + '</span>';
      if (T === 'subtitle') {
        var nmS = show !== 'none' && sp && !cont ? '<span class="k-name sname" data-k="name" data-i="' + i + '">' + esc(sp) + '</span>' : '';
        if (show === 'front' && nmS) nmS += ' ';
        return '<div class="sline">' + (show === 'top' ? (nmS ? '<div>' + nmS + '</div>' : '') : '') + (np === 'above' ? notesHtml(it) : '') + '<div>' + (show === 'front' ? nmS : '') + line + (np === 'inline' ? notesHtml(it, true) : '') + '</div>' + (np === 'below' ? notesHtml(it) : '') + '</div>';
      }
      // 소설
      var avatarMode = S.dia.nameStyle === 'avatar' && show !== 'none' && sp;
      var front = show === 'front' && !avatarMode && !cont ? nameHtml(sp, i, true) : '';
      var top = show === 'top' && !avatarMode && !cont ? nameHtml(sp, i, false) : '';
      var inner = top + (np === 'above' ? notesHtml(it) : '') + '<div class="dl">' + front + line + (np === 'inline' ? notesHtml(it, true) : '') + '</div>' + (np === 'below' ? notesHtml(it) : '');
      if (avatarMode) return '<div class="dia avrow">' + (cont ? '<span class="avs" style="flex:0 0 30px"></span>' : avatarHtml(sp, 30)) + '<div class="avb">' + inner + '</div></div>';
      return '<div class="dia">' + inner + '</div>';
    }).map(function (h, n) {
      var it = items[n], pv = items[n - 1];
      if (S.dia.group && it.type === 'dia' && pv && pv.type === 'dia' && it.speaker && pv.speaker === it.speaker) h = h.replace(/^<(\w+) class="/, '<$1 class="cont ');
      return h.replace(/^<(\w+)/, '<$1 data-blk="' + it.i + '"');
    }).join('');
  }
  var nameColEm = 3;
  var RATIOS = { '1:1': 1, '4:5': 1.25, '3:4': 4 / 3, '9:16': 16 / 9, '3:2': 2 / 3, '4:3': 3 / 4, '16:9': 9 / 16 };
  function arranged() {
    var items = parse(TEXT);
    var ord = ORDER.length === items.length ? ORDER : items.map(function (it) { return it.i; });
    var list = ord.map(function (i) { return items[i]; }).filter(function (it) { return it && !it.gone && !(OV[it.i] && OV[it.i].hide); });
    IMGS.forEach(function (m) {
      var node = { type: 'img', i: 'p' + m.id, img: m }, at = -1;
      if (m.after === -1) at = 0;
      else for (var q = 0; q < list.length; q++) if (list[q].i === m.after) { at = q + 1; break; }
      if (at < 0) at = list.length;
      while (at < list.length && list[at].type === 'img' && IMGS.indexOf(list[at].img) < IMGS.indexOf(m)) at++;
      list.splice(at, 0, node);
    });
    return list;
  }
  function hiddenCount() { var n = 0; for (var k in OV) if (OV[k].hide) n++; return n; }
  function pageHeight() { return RATIOS[S.ratio] ? Math.round(S.width * RATIOS[S.ratio]) : 0; }
  // pages: [[items...], ...] (없으면 한 장)
  function footEvery() { return !!((pageHeight() || hasBreaks()) && S.head.footerOn && /\{페이지\}/.test(S.head.footer || '')); }
  function renderOutput(pages) {
    var all = parse(TEXT), items = arranged(), H = S.head;
    nameColEm = 2;
    items.forEach(function (it) { if (it.type === 'dia' && it.speaker) nameColEm = Math.max(nameColEm, Array.from(it.speaker).length); });
    nameColEm = Math.min(nameColEm, 8);
    if (!S.script.autoW) nameColEm = S.script.nameW;
    pages = pages || [items];
    var ph = pageHeight(), total = pages.length, every = footEvery();
    var deco = function (cls, inner) { return '<div class="' + cls + ' k-deco" data-k="deco">' + inner + '</div>'; };
    PAGE_STR = ph || total > 1 ? '1 / ' + total : '';
    var top = '';
    var title = H.titleOn ? placeholders(H.title, all) : '', sub = H.subOn ? placeholders(H.sub, all) : '';
    var hasHd = !!(title || sub);
    if (H.headerOn && H.header) top += '<div class="h-header k-header' + (hasHd ? '' : ' solo') + '" data-k="header">' + rich(placeholders(H.header, all), 'h:header') + '</div>';
    if (hasHd) {
      var dk = H.deco;
      var below = { line: '<div class="dline"></div>', long: '<div class="dlong"></div>', dot: deco('ddot', '· · ·'), star: deco('ddot', '✦'), custom: deco('dcus', esc(H.decoText)) }[dk] || '';
      var above = dk === 'quote' ? deco('dq', '“') : dk === 'customTop' ? deco('dcus dtop', esc(H.decoText)) : '';
      top += '<div class="hd deco-' + dk + '">' + above + (title ? headField('title', title) : '') + (sub ? headField('sub', sub) : '') + below + '</div>';
    }
    return pages.map(function (pg, n) {
      PAGE_STR = ph || total > 1 ? (n + 1) + ' / ' + total : '';
      var bot = H.footerOn && H.footer && (every || n === total - 1) ? headField('footer', placeholders(H.footer, all)) : '';
      var body = pg.length ? renderItems(pg) : (n === 0 && !items.length ? '<div class="narr empty">미리보기에 보일 글이 없어요. 페이지에서 글을 드래그하거나 ‘글’ 탭에 붙여넣어 주세요.</div>' : '');
      var th = TH();
      return '<div class="tpx-out t-' + S.template + (ph ? ' fixed' : '') + (th ? ' th-' + S.theme : '') + '" data-page="' + n + '">' + (th ? th.html : (S.bg.type === 'image' && BGIMG.src ? '<div class="bgl"></div>' : '') + (S.bg.type === 'image' && S.bg.ovA ? '<div class="ovl"></div>' : '')) + '<div class="tx"><div class="sx">' + (n === 0 ? top : '') + '<div class="body">' + body + '</div>' + bot + '</div></div></div>';
    }).join('');
  }
  function hasBreaks() { for (var k in OV) if (OV[k].brk && !OV[k].hide) return true; return false; }
  // 정해진 비율보다 길면 문단 단위로 나누기 (out = 한 장으로 그려둔 노드)
  function paginate(out) {
    var ph = pageHeight(), items = arranged();
    var brks = hasBreaks();
    if (!out || (!ph && !brks)) return null;
    var tx = out.querySelector('.tx'), sx = out.querySelector('.sx'), body = out.querySelector('.body');
    var tcs = getComputedStyle(tx), avail = ph ? ph - (parseFloat(tcs.paddingTop) + parseFloat(tcs.paddingBottom)) : Infinity;
    if (ph && tx.offsetHeight <= ph && !brks) return null;
    var topH = body.offsetTop, bots = sx.offsetHeight - body.offsetTop - body.offsetHeight;
    var blks = Array.prototype.filter.call(body.children, function (c) { return c.hasAttribute('data-blk'); });
    var map = {}; items.forEach(function (it) { map[it.i] = it; });
    var every = footEvery(), availP = avail - (every ? bots : 0);
    var pages = [], cur = [], start = 0, first = true;
    blks.forEach(function (el, n) {
      var bottom = el.offsetTop + el.offsetHeight;
      var h = bottom - start + (first ? topH : 0);
      var bi = el.getAttribute('data-blk');
      if (cur.length && (h > availP || (OV[bi] && OV[bi].brk))) { pages.push(cur); cur = []; start = el.offsetTop; first = false; }
      cur.push(map[el.getAttribute('data-blk')]);
    });
    if (cur.length) pages.push(cur);
    var lastStart = start, lastH = body.offsetHeight - lastStart + bots + (first ? topH : 0);
    if (pages.length > 1 && lastH > avail && !(OV[pages[pages.length - 1].slice(-1)[0].i] || {}).brk && pages[pages.length - 1].length > 1) {
      var lp = pages.pop(); pages.push(lp.slice(0, -1)); pages.push(lp.slice(-1));
    }
    return pages.length > 1 ? pages : null;
  }

  function kcss(k) {
    var g = S.st[k], ratio = DEF_RATIO[k];
    var px = g.px || Math.round(S.font.size * ratio);
    var c = 'color:' + g.color + ';font-size:' + px + 'px;font-weight:' + fw(g.b) + ';font-style:' + (g.i ? 'italic' : 'normal') + ';text-decoration:' + (g.u ? 'underline' : 'none') + ';';
    if (g.font) c += 'font-family:' + familyCss(g.font) + ';';
    return c;
  }
  function kpx(k) { return S.st[k].px || Math.round(S.font.size * DEF_RATIO[k]); }
  function bgCss() {
    if (TH()) return TH().bg;
    var b = S.bg;
    if (b.type === 'gradient') return b.gtype === 'radial' ? 'radial-gradient(circle at 50% 30%,' + b.c1 + ',' + b.c2 + ')' : 'linear-gradient(' + b.angle + 'deg,' + b.c1 + ',' + b.c2 + ')';
    if (b.type === 'image') return b.color;
    return b.color;
  }
  var POS = ['left top', 'center top', 'right top', 'left center', 'center center', 'right center', 'left bottom', 'center bottom', 'right bottom'];
  function outputCss() {
    var F = S.font, b = S.bg, sx = F.sx / 100, gap = F.gap + 'em', ind = F.indent + 'em';
    var al = F.align;
    var c = '';
    c += '.tpx-out{position:relative;box-sizing:border-box;width:' + S.width + 'px;overflow:hidden;background:' + bgCss() + ';font-family:' + familyCss(F.family) + ';font-size:' + F.size + 'px;font-weight:' + fw(false) + ';line-height:' + F.lh + ';letter-spacing:' + F.ls + 'px;word-break:' + (F.wrap === 'word' ? 'keep-all' : 'normal') + ';overflow-wrap:break-word;-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility;-webkit-text-size-adjust:100%;text-size-adjust:100%;}\n.tpx-out *{-webkit-text-size-adjust:100%;text-size-adjust:100%;}\n';
    c += '.tpx-out *{box-sizing:border-box;margin:0;padding:0;font-family:inherit;}\n';
    c += '.tpx-out .tx{position:relative;padding:' + S.pad + 'px;width:100%;}\n';
    c += '.tpx-out.fixed{min-height:' + pageHeight() + 'px;display:flex;flex-direction:column;justify-content:' + (S.valign === 'center' ? 'center' : 'flex-start') + ';}\n';
    c += '.tpx-out .body{position:relative;}\n';
    c += '.tpx-out .sx{position:relative;width:' + (100 / sx) + '%;transform:scaleX(' + sx + ');transform-origin:0 0;}\n';
    if (b.type === 'image' && BGIMG.src) {
      var size = b.fit === 'cover' ? 'cover' : b.fit === 'contain' ? 'contain' : b.fit === 'repeat' ? (b.size * 0.4) + '% auto' : (BGIMG.w ? Math.round(BGIMG.w * b.size / 100 / 2) + 'px auto' : 'auto');
      var sc = (b.fit === 'cover' || b.fit === 'contain') && b.size !== 100 ? 'transform:scale(' + (b.size / 100) + ');' : '';
      c += '.tpx-out .bgl{position:absolute;inset:' + (-b.blur * 2) + 'px;background-image:url(' + BGIMG.src + ');background-size:' + size + ';background-repeat:' + (b.fit === 'repeat' ? 'repeat' : 'no-repeat') + ';background-position:' + POS[b.pos] + ';filter:blur(' + b.blur + 'px) brightness(' + b.bright + '%);' + sc + '}\n';
      c += '.tpx-out .ovl{position:absolute;inset:0;background:' + hexA(b.ov, b.ovA / 100) + ';}\n';
    }
    ['narr', 'dia', 'note', 'name', 'title', 'sub', 'header', 'footer'].forEach(function (k) { c += '.tpx-out .k-' + k + '{' + kcss(k) + '}\n'; });
    var act = S.dia.act, ga = S.st.act;
    c += '.tpx-out .act{color:' + ga.color + ';font-size:' + (ga.px ? ga.px + 'px' : 'inherit') + ';font-weight:' + (ga.b ? fw(true) : 'inherit') + ';' + (ga.font ? 'font-family:' + familyCss(ga.font) + ';' : '') + (act === 'italic' ? 'font-style:italic;' : act === 'dim' ? 'opacity:.6;font-style:normal;' : act === 'hide' ? 'display:none;' : 'font-style:normal;color:inherit;') + (ga.u ? 'text-decoration:underline;' : '') + '}\n';
    c += '.tpx-out .bb{font-weight:' + fw(true) + ';}\n';
    c += '.tpx-out .q{font-weight:inherit;}\n';
    var HD = S.head, gp = function (v) { return round(v * F.size, 1) + 'px'; }, dc = S.st.deco.color;
    c += '.tpx-out .h-header{text-align:' + HD.align + ';margin-bottom:' + gp(HD.gapHead) + ';line-height:1.45;}\n';
    c += '.tpx-out .h-header.solo{margin-bottom:' + gp(HD.gapBody) + ';}\n';
    c += '.tpx-out .h-footer{text-align:' + HD.align + ';margin-top:' + gp(HD.gapFoot) + ';line-height:1.45;}\n';
    c += '.tpx-out .hd{text-align:' + HD.align + ';margin-bottom:' + gp(HD.gapBody) + ';line-height:1.45;}\n';
    c += '.tpx-out .hd .h-sub{margin-top:' + gp(HD.gapSub) + ';}\n';
    c += '.tpx-out .k-deco{' + kcss('deco') + 'line-height:1.3;}\n';
    c += '.tpx-out .dlong{height:1px;background:' + dc + ';margin-top:' + gp(HD.gapDeco) + ';}\n';
    c += '.tpx-out .dline{width:22px;height:1px;background:' + dc + ';margin-top:' + gp(HD.gapDeco) + ';display:inline-block;vertical-align:top;}\n';
    c += '.tpx-out .ddot{margin-top:' + gp(HD.gapDeco) + ';letter-spacing:.2em;}\n';
    c += '.tpx-out .dcus{margin-top:' + gp(HD.gapDeco) + ';white-space:pre-wrap;letter-spacing:0;}\n';
    c += '.tpx-out .dcus.dtop{margin:0 0 ' + gp(HD.gapDeco) + ';}\n';
    c += '.tpx-out .dq{font-family:Georgia,serif;font-size:' + round(kpx('deco') * 3, 1) + 'px;line-height:.8;margin-bottom:' + gp(HD.gapDeco) + ';}\n';
    c += '.tpx-out .body{text-align:' + al + ';}\n';
    c += '.tpx-out .narr,.tpx-out .dia{margin-bottom:' + gap + ';}\n';
    c += '.tpx-out .body>:last-child{margin-bottom:0;}\n';
    c += '.tpx-out .narr{text-indent:' + ind + ';}\n';
    c += '.tpx-out .dia{padding-left:' + (S.dia.blockIndent ? ind : '0') + ';}\n';
    c += '.tpx-out .dia .dl{text-indent:0;}\n';
    c += '.tpx-out .dia .nm{line-height:1.5;margin-bottom:.25em;}\n';
    c += '.tpx-out .dia .note{line-height:1.6;}\n';
    c += '.tpx-out .note.inl{display:inline;padding:0;vertical-align:' + round((kpx('dia') - kpx('note')) * 0.36, 1) + 'px;}\n';
    c += '.tpx-out .nm,.tpx-out .np,.tpx-out .nu,.tpx-out .av,.tpx-out .bub,.tpx-out .mname{text-indent:0;}\n';
    c += '.tpx-out .nm.inl{display:inline;margin-right:.45em;padding:0;}\n';
    c += '.tpx-out .nd{display:inline-block;width:.5em;height:.5em;border-radius:50%;margin-right:.45em;vertical-align:.12em;}\n';
    c += '.tpx-out .np{display:inline-block;border-radius:999px;padding:0 .75em;line-height:1.7;font-size:.95em;}\n';
    c += '.tpx-out .nb{margin-left:.55em;color:#d0d0d6;font-weight:400;}\n';
    c += '.tpx-out .nu{border-bottom:2px solid;padding-bottom:1px;}\n';
    c += '.tpx-out .av{display:inline-flex;align-items:center;justify-content:center;color:#fff;font-weight:600;line-height:1;}\n';
    var lineH = kpx('dia') * F.lh;
    c += '.tpx-out .avrow{display:flex;align-items:flex-start;gap:12px;}\n';
    c += '.tpx-out .avrow>.av{margin-top:' + round((lineH - 30) / 2, 1) + 'px;}\n';
    c += '.tpx-out .avrow .avb{flex:1;min-width:0;}\n.tpx-out .avrow .dl,.tpx-out .avrow .note{text-indent:0;padding-left:0;}\n';
    // 대본
    var dLine = round(kpx('dia') * F.lh, 1);
    c += '.tpx-out .srow{display:flex;align-items:stretch;gap:14px;margin-bottom:' + gap + ';text-indent:0;}\n';
    c += '.tpx-out .srow .sn{position:relative;flex:0 0 calc(' + (nameColEm * 1.05) + 'em + 15px);' + (S.script.line ? 'border-right:1px solid #e3e3e7;' : '') + 'padding-right:14px;text-align:' + S.script.nameAlign + ';line-height:' + dLine + 'px;}\n';
    if (S.script.line) c += '.tpx-out .srow.cont .sn:before{content:"";position:absolute;right:-1px;bottom:100%;height:' + round(F.gap * F.size + 2, 1) + 'px;border-right:1px solid #e3e3e7;}\n';
    c += '.tpx-out .scn{margin-bottom:' + gap + ';text-indent:' + ind + ';}\n';
    c += '.tpx-out .srow .sb{flex:1;min-width:0;}\n';
    // 메신저
    c += '.tpx-out.t-messenger .body{text-align:left;}\n';
    c += '.tpx-out .mrow{display:flex;gap:9px;align-items:flex-start;margin-bottom:' + (F.gap * 0.7) + 'em;}\n';
    c += '.tpx-out .mrow.me{justify-content:flex-end;}\n';
    c += '.tpx-out .mcol{display:flex;flex-direction:column;align-items:flex-start;max-width:76%;min-width:0;}\n';
    c += '.tpx-out .mname{margin-bottom:3px;line-height:1.4;}\n';
    c += '.tpx-out .bub{padding:.55em .95em;border-radius:' + S.msg.radius + 'px;background:' + S.msg.other + ';color:' + S.msg.otherText + ';line-height:1.6;text-align:left;}\n';
    c += '.tpx-out .me .bub{background:' + S.msg.mine + ';color:' + S.msg.mineText + ';max-width:76%;}\n';
    c += '.tpx-out .bub .note{color:inherit;opacity:.6;}\n';
    c += '.tpx-out .sys{text-align:center;margin:' + (F.gap * 0.9) + 'em 0;}\n';
    // 자막
    c += '.tpx-out.t-subtitle .body{text-align:center;}\n';
    c += '.tpx-out .sline{margin-bottom:' + (F.gap * 1.2) + 'em;}\n.tpx-out .snarr{margin-bottom:' + (F.gap * 1.2) + 'em;opacity:.85;}\n';
    c += '.tpx-out .sname{opacity:.8;}\n';
    c += '.tpx-out .avs{display:block;}\n';
    c += '.tpx-out .cen{text-decoration:none;}\n';
    c += '.tpx-out .emj.on{display:inline-block;width:1.15em;height:1.15em;vertical-align:-0.2em;background-position:center;background-size:contain;background-repeat:no-repeat;overflow:hidden;white-space:nowrap;text-indent:0;line-height:1.15em;margin:0 .04em;}.tpx-out .emj.on>span{opacity:0;}\n';
    c += '.tpx-out .cen-blur{filter:blur(.3em);display:inline-block;text-indent:0;}\n';
    c += '.tpx-out .cen-bar,.tpx-out .cen-mosaic{color:transparent!important;display:inline-block;height:1em;line-height:1em;vertical-align:-0.12em;text-indent:0;border-radius:1px;overflow:hidden;}\n';
    c += '.tpx-out .cen-bar{background:#111114!important;}\n';
    c += '.tpx-out .cen-mosaic{background:repeating-conic-gradient(#c3c3ca 0 25%,#e3e3e8 0 50%) 0 0/.5em .5em!important;}\n';
    c += '.tpx-out .pimg-w{margin:0 auto ' + gap + ';text-indent:0;}\n';
    c += '.tpx-out .ps-full{width:100%;}.tpx-out .ps-half{width:62%;}.tpx-out .ps-small{width:38%;}\n';
    c += '.tpx-out .pimg{width:100%;height:0;background-color:#f1f1f3;background-repeat:no-repeat;}\n';
    c += '.tpx-out .pcap{font-size:' + kpx('note') + 'px;color:' + S.st.note.color + ';text-align:center;margin-top:.5em;line-height:1.5;}\n';
    if (S.dia.groupGap) {
      var pg0 = S.template === 'messenger' ? F.gap * 0.7 : S.template === 'subtitle' ? F.gap * 1.2 : F.gap;
      c += '.tpx-out .body>.cont{margin-top:' + round(-pg0 * F.size * 0.65, 1) + 'px;}\n';
    }
    c += '.tpx-out .empty{color:#b0b0b8;text-indent:0;}\n';
    if (TH()) c += TH().css(S);
    return c;
  }

  /* ============================== 이미지 ============================== */
  function renderToBlob(node) {
    return Promise.all([ensureFonts(node.textContent), emjReady(node)]).then(function () {
      return new Promise(function (resolve, reject) {
        var w = Math.ceil(node.offsetWidth), h = Math.ceil(node.offsetHeight);
        var scale = Math.min(S.scale, 16000 / h, Math.sqrt(16000000 / (w * h)));
        var XHTML = 'http://www.w3.org/1999/xhtml';
        var wrap = document.createElementNS(XHTML, 'div');
        var st = document.createElementNS(XHTML, 'style');
        st.textContent = embeddedFontCss() + outputCss();
        wrap.appendChild(st);
        var cl = node.cloneNode(true);
        Array.prototype.forEach.call(cl.querySelectorAll('.sel,.selk'), function (e) { e.classList.remove('sel'); e.classList.remove('selk'); });
        wrap.appendChild(cl);
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '"><foreignObject x="0" y="0" width="100%" height="100%">' + new XMLSerializer().serializeToString(wrap) + '</foreignObject></svg>';
        var img = new Image();
        img.onload = function () {
          setTimeout(function () {
            try {
              var c = document.createElement('canvas');
              c.width = Math.floor(w * scale); c.height = Math.floor(h * scale);
              var ctx = c.getContext('2d');
              ctx.scale(scale, scale);
              ctx.drawImage(img, 0, 0, w, h);
              c.toBlob(function (b) { b ? resolve(b) : reject(new Error('blob')); }, 'image/png');
            } catch (e) { reject(e); }
          }, 120);
        };
        img.onerror = function () { reject(new Error('img')); };
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      });
    });
  }
  function downloadBlob(blob, name) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  function fileName(ext, n, d) {
    d = d || new Date();
    var p = function (x) { return (x < 10 ? '0' : '') + x; };
    var t = S.head.titleOn && S.head.title ? placeholders(S.head.title, parse(TEXT)) : '';
    t = t.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '').replace(/\s+/g, '').slice(0, 40);
    return (t || d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '_' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds())) + (n ? '_' + n : '') + '.' + ext;
  }
  function resizeImage(file, max, square, cb) {
    var rd = new FileReader();
    rd.onload = function () {
      var im = new Image();
      im.onload = function () {
        var c = document.createElement('canvas'), ctx = c.getContext('2d');
        if (square) {
          c.width = c.height = max; var m = Math.min(im.width, im.height);
          ctx.drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, max, max);
        } else {
          var k = Math.min(1, max / Math.max(im.width, im.height));
          c.width = Math.round(im.width * k); c.height = Math.round(im.height * k);
          ctx.drawImage(im, 0, 0, c.width, c.height);
        }
        cb(c.toDataURL('image/jpeg', 0.86), c.width, c.height);
      };
      im.src = rd.result;
    };
    rd.readAsDataURL(file);
  }

  /* ============================== 화면 ============================== */
  var UI_CSS = [
    ':host{all:initial;-webkit-text-size-adjust:100%!important;text-size-adjust:100%!important;}',
    '*{-webkit-text-size-adjust:100%!important;text-size-adjust:100%!important;}',
    '*{box-sizing:border-box;}',
    'button,input,textarea,select{font:inherit;color:inherit;}',
    'button{cursor:pointer;background:none;border:none;padding:0;}',
    '.ov{position:fixed;inset:0;z-index:2147483646;display:none;flex-direction:column;background:#fff;color:#111114;font-family:"tpxf-pretendard",Pretendard,"Pretendard Variable",-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",sans-serif;font-size:14px;letter-spacing:-0.01em;line-height:1.45;-webkit-font-smoothing:antialiased;}',
    '.ov.on{display:flex;}',
    /* 앱 모드: 닫기 · 선택한 글 가져오기 버튼은 쓸 일이 없어서 숨겨요 */
    '.ov.app [data-a="close"],.ov.app [data-a="grab"]{display:none;}',
    /* 디자인 바꾸기 버튼 (기본 ↔ 프라이빗) */
    '.thb{height:30px;padding:0 11px;margin-right:auto;border:1px solid #e6e6e9;border-radius:999px;font-size:12.5px;color:#8e8e98;display:inline-flex;align-items:center;gap:6px;white-space:nowrap;}',
    '.thb:before{content:"";width:7px;height:7px;border-radius:50%;background:#d6d6db;}',
    '.thb.on{background:#f3f3f1;border-color:#cfcfd2;color:#111114;font-weight:600;}',
    '.thb.on:before{background:#ffc21a;box-shadow:0 0 0 2px #fff1bd;}',
    '.logo,.thb{white-space:nowrap;flex-shrink:0;}',
    '.top{height:56px;flex:0 0 56px;display:flex;align-items:center;gap:8px;padding:0 16px 0 22px;border-bottom:1px solid #f0f0f2;}',
    '.logo{font-weight:700;font-size:15px;margin-right:auto;}',
    '.btn{height:36px;padding:0 14px;border:1px solid #e6e6e9;border-radius:9px;font-size:13.5px;display:inline-flex;align-items:center;gap:7px;white-space:nowrap;}',
    '.btn:hover{border-color:#cfcfd5;}',
    '.btn.pri{background:#111114;border-color:#111114;color:#fff;font-weight:600;}',
    '.ico{width:36px;height:36px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;color:#888;}',
    '.ico:hover{background:#f6f6f7;}',
    '.ico:disabled{opacity:.3;cursor:default;background:none;}',
    '.main{flex:1;display:flex;min-height:0;}',
    '.stage,.pane,.subb,.sbody,.rail,.pop{overscroll-behavior:contain;}',
    '.stage{flex:1;min-width:0;position:relative;background:#fafafa;overflow:auto;display:flex;flex-direction:column;align-items:center;padding:44px 24px 60px;}',
    '.pvw{transform-origin:top center;}',
    '.pv{display:flex;flex-direction:column;gap:18px;}',
    '.pv .tpx-out{box-shadow:0 0 0 1px #ececef;}',
    '.hdl{position:absolute;z-index:4;display:none;flex-direction:column;gap:2px;}',
    '.hdl.on{display:flex;}',
    '.hdl button{width:26px;height:26px;border-radius:7px;color:#a2a2ab;display:flex;align-items:center;justify-content:center;background:#fff;border:1px solid #ececef;}',
    '.hdl button:hover{color:#111114;border-color:#cfcfd5;}',
    '.hdl .drag{cursor:grab;touch-action:none;}',
    '.dropl{position:absolute;z-index:4;height:2px;background:#3c6eff;border-radius:1px;display:none;pointer-events:none;}',
    '.dropl.on{display:block;}',
    '.pv .dragging{opacity:.35;}',
    '.pgsep{display:flex;align-items:center;gap:10px;font-size:11.5px;color:#a2a2ab;margin:-4px 0;}',
    '.pgsep:before,.pgsep:after{content:"";flex:1;border-top:1px dashed #d6d6dc;}',
    '.pgsep button{color:#3c6eff;font-size:11.5px;}',
    '.hdl button.on{color:#3c6eff;border-color:#3c6eff;}',
    '.hidn{margin-top:8px;font-size:12px;color:#3c6eff;}',
    '.pv [data-k]{cursor:pointer;}',
    '.pv [data-k]:hover{outline:1px dashed #c9d6ff;outline-offset:2px;}',
    '.pv .sel{outline:1.5px solid #3c6eff!important;outline-offset:3px;border-radius:2px;}',
    '.pv .pimg.sel{cursor:grab;touch-action:none;}',
    '*{scrollbar-width:thin;scrollbar-color:#dcdce1 transparent;}',
    '::-webkit-scrollbar{width:6px;height:6px;}',
    '::-webkit-scrollbar-track{background:transparent;}',
    '::-webkit-scrollbar-thumb{background:#dcdce1;border-radius:3px;}',
    '::-webkit-scrollbar-thumb:hover{background:#b8b8c0;}',
    '::-webkit-scrollbar-corner{background:transparent;}',
    '.crh{position:absolute;z-index:4;display:none;background:#fff;border:1.5px solid #3c6eff;border-radius:3px;touch-action:none;}',
    '.crh.on{display:block;}',
    '.crh.hy{width:34px;height:8px;cursor:ns-resize;}',
    '.crh.hx{width:8px;height:34px;cursor:ew-resize;}',
    '.pv ::selection{background:rgba(60,110,255,.22);}',
    '.hint{margin-top:14px;font-size:12px;color:#a2a2ab;text-align:center;}',
    '.side{order:-1;width:350px;flex:0 0 350px;border-right:1px solid #f0f0f2;display:flex;min-height:0;position:relative;overflow:hidden;}',
    '.rail{width:60px;flex:0 0 60px;border-right:1px solid #f0f0f2;padding:10px 0 20px;overflow-y:auto;overflow-x:hidden;}',
    '.rail button{display:block;width:100%;height:38px;font-size:12.5px;color:#9a9aa4;white-space:nowrap;}',
    '.rail button:hover{color:#111114;}',
    '.rail button.on{color:#111114;font-weight:700;}',
    '.rail .rs{height:1px;background:#f0f0f2;margin:6px 12px;}',
    '.sbody{flex:1;min-width:0;display:flex;flex-direction:column;position:relative;overflow:hidden;}',
    '.ptl{font-size:16px;font-weight:700;margin:0 0 16px;}',
    '.trow{display:flex;align-items:center;justify-content:space-between;width:100%;text-align:left;padding:12px 0;border-bottom:1px solid #f1f1f3;}',
    '.trow .tn{font-size:14.5px;font-weight:500;}',
    '.trow .td{font-size:12px;color:#a2a2ab;margin-top:2px;}',
    '.trow .ck{color:#111114;font-weight:700;}',
    '.trow.on .tn{font-weight:700;}',
    '.pane{flex:1;overflow-y:auto;overflow-x:hidden;padding:20px 20px 40px;display:none;}',
    '.pane.on{display:block;}',
    '.lbl{font-size:12px;color:#a2a2ab;margin:20px 0 8px;}',
    '.lbl:first-child{margin-top:0;}',
    /* 세그먼트 */
    '.seg{display:grid;grid-auto-columns:minmax(0,1fr);grid-auto-flow:column;border-bottom:1px solid #ececef;}',
    '.seg button{height:34px;font-size:13px;color:#9a9aa4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 2px;}',
    '.seg button:hover{color:#111114;}',
    '.seg button.on{color:#111114;font-weight:600;box-shadow:inset 0 -1.5px 0 #111114;}',
    '.seg.sm button{height:30px;font-size:12.5px;}',
    /* 숫자 격자 */
    '.grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));column-gap:14px;}',
    '.grid.c4{grid-template-columns:repeat(4,minmax(0,1fr));}',
    '.grid.c2{grid-template-columns:repeat(2,minmax(0,1fr));}',
    '.grid.c1{grid-template-columns:minmax(0,1fr);}',
    '.cell{border-bottom:1px solid #f1f1f3;padding:7px 0 5px;text-align:center;min-width:0;}',
    '.cell .cl{font-size:11px;color:#9a9aa4;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    '.stp{display:flex;align-items:center;justify-content:space-between;height:26px;}',
    '.stp button{width:22px;height:26px;color:#b0b0b8;font-size:15px;flex:0 0 22px;}',
    '.stp button:hover{color:#111114;}',
    '.stp input{width:100%;min-width:0;border:none;outline:none;background:none;text-align:center;font-weight:600;font-size:13.5px;padding:0;}',
    '.stp input:focus{box-shadow:inset 0 -1.5px 0 #3c6eff;}',
    '.unit{font-size:10.5px;color:#b0b0b8;margin-left:-2px;}',
    /* 세부 설정 링크 */
    '.links{display:grid;grid-template-columns:minmax(0,1fr);}',
    '.link{display:flex;align-items:center;justify-content:space-between;gap:6px;text-align:left;padding:10px 0;border-bottom:1px solid #f0f0f2;min-width:0;}',
    '.link .lt{min-width:0;}',
    '.link .ll{font-size:11.5px;color:#9a9aa4;}',
    '.link .lv{font-size:13.5px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}',
    '.link .chev{color:#c0c0c8;flex:0 0 auto;}',
    '.link:hover .chev{color:#111114;}',
    '.link.wide{grid-column:1/-1;}',
    /* 세부 패널 */
    '.sub{position:absolute;inset:0;background:#fff;display:none;flex-direction:column;z-index:3;}',
    '.sub.on{display:flex;}',
    '.subh{height:50px;flex:0 0 50px;display:flex;align-items:center;gap:8px;padding:0 16px;border-bottom:1px solid #f0f0f2;font-weight:600;}',
    '.subb{flex:1;overflow-y:auto;overflow-x:hidden;padding:16px 24px 40px;}',
    '.row{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:42px;border-bottom:1px solid #f4f4f6;}',
    '.row>span:first-child{color:#33333b;white-space:nowrap;}',
    '.chips{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;}',
    '.chip{height:34px;border:1px solid #ececef;border-radius:8px;font-size:13.5px;color:#55555e;white-space:nowrap;overflow:hidden;}',
    '.chip.on{border-color:#111114;color:#111114;font-weight:600;}',
    '.fl{display:flex;flex-direction:column;}',
    '.fl button{display:flex;align-items:center;justify-content:space-between;text-align:left;padding:11px 0;border-bottom:1px solid #f4f4f6;}',
    '.fl .fs{font-size:17px;}',
    '.fl .fn{font-size:11.5px;color:#9a9aa4;}',
    '.fl .ck{color:#111114;font-weight:700;}',
    '.sw{display:grid;grid-template-columns:repeat(8,minmax(0,1fr));gap:6px;}',
    '.sw button{aspect-ratio:1;border-radius:50%;border:1px solid #e0e0e5;}',
    '.sw button.on{box-shadow:0 0 0 2px #fff,0 0 0 3.5px #111114;}',
    '.colr{display:inline-flex;align-items:center;gap:7px;font-size:13px;font-weight:500;}',
    '.colr input[type=color]{width:22px;height:22px;border:1px solid #e0e0e5;border-radius:50%;padding:0;overflow:hidden;cursor:pointer;background:none;}',
    'input[type=color]::-webkit-color-swatch-wrapper{padding:0;}input[type=color]::-webkit-color-swatch{border:none;border-radius:50%;}input[type=color]::-moz-color-swatch{border:none;border-radius:50%;}',
    '.tin{width:100%;height:38px;border:1px solid #ececef;border-radius:9px;padding:0 12px;outline:none;font-size:13.5px;margin-top:8px;}',
    '.tin:focus{border-color:#111114;}',
    '.tok{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px;}',
    '.tok button{font-size:12px;color:#55555e;border:1px solid #ececef;border-radius:6px;padding:2px 8px;}',
    '.tg{width:36px;height:22px;border-radius:11px;background:#e2e2e6;position:relative;flex:0 0 36px;transition:background .15s;}',
    '.tg::after{content:"";position:absolute;top:2px;left:2px;width:18px;height:18px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.18);transition:left .15s;}',
    '.tg.on{background:#111114;}.tg.on::after{left:16px;}',
    '.item{padding:12px 0;border-bottom:1px solid #f4f4f6;}',
    '.ih{display:flex;align-items:center;justify-content:space-between;}',
    '.posg{display:inline-grid;grid-template-columns:repeat(3,14px);gap:4px;}',
    '.posg button{width:14px;height:14px;border-radius:50%;background:#e2e2e6;}',
    '.posg button.on{background:#111114;}',
    '.bgth{display:flex;align-items:center;gap:12px;margin:14px 0;}',
    '.bgth .th{width:44px;height:44px;border-radius:8px;border:1px solid #ececef;background:#fafafa center/cover;}',
    '.txtb{color:#3c6eff;font-size:13px;}',
    '.muted{font-size:12px;color:#a2a2ab;line-height:1.6;}',
    /* 글 탭 */
    'textarea.ta{width:100%;height:340px;border:1px solid #ececef;border-radius:10px;padding:14px;resize:vertical;outline:none;font-size:13.5px;line-height:1.7;}',
    'textarea.ta:focus{border-color:#111114;}',
    '.acts{display:flex;flex-wrap:wrap;gap:6px 14px;margin-top:10px;}',
    '.acts button{font-size:13px;color:#55555e;}',
    '.acts button:hover{color:#111114;}',
    '.rp{display:flex;align-items:center;gap:6px;margin-top:6px;}',
    '.rp .tin{margin:0;flex:1;min-width:0;height:34px;border:none;border-bottom:1px solid #ececef;border-radius:0;padding:0 2px;}',
    '.rp .tin:focus{border-color:#111114;}',
    '.rp .rpm{flex:0 0 auto;height:34px;border:none;border-bottom:1px solid #ececef;background:none;font-size:12.5px;color:#55555e;outline:none;cursor:pointer;}',
    '.rp .rpx{flex:0 0 0;}',
    '.rp span{color:#b0b0b8;}',
    '.rp .del{color:#c0c0c8;width:24px;height:24px;flex:0 0 24px;}',
    '.zm{display:inline-flex;align-items:center;margin-right:6px;font-size:12.5px;color:#55555e;}',
    '.zm button{height:30px;min-width:28px;border-radius:8px;padding:0 6px;}',
    '.zm button:hover{background:#f6f6f7;}',
    '.zm .zv{min-width:48px;}',
    '.tip{position:absolute;top:12px;left:50%;transform:translateX(-50%);z-index:5;background:#fff;border:1px solid #e6e6e9;border-radius:10px;padding:12px 16px;font-size:12.5px;line-height:1.75;color:#33333b;box-shadow:0 6px 24px rgba(0,0,0,.06);width:min(360px,calc(100% - 24px));}',
    '.tip b{font-weight:600;color:#111114;}',
    '.tip .tok2{display:flex;justify-content:flex-end;margin-top:6px;}',
    /* 캐릭터 */
    '.obtn{width:100%;height:42px;border:1px solid #e3e3e7;border-radius:10px;font-weight:500;display:flex;align-items:center;justify-content:center;gap:8px;}',
    '.found{display:flex;flex-wrap:wrap;gap:6px;}',
    '.found button{height:30px;border:1px dashed #cfcfd6;border-radius:999px;padding:0 12px;font-size:13px;color:#33333b;}',
    '.cr{display:flex;align-items:center;gap:10px;height:54px;border-bottom:1px solid #f4f4f6;}',
    '.cr .avb{cursor:pointer;flex:0 0 auto;display:flex;}',
    '.side .av{display:inline-flex;align-items:center;justify-content:center;color:#fff;font-weight:600;line-height:1;}',
    '.txtb{white-space:nowrap;}',
    '.cr input[type=text]{flex:1;min-width:0;border:none;outline:none;font-weight:500;padding:4px 0;}',
    '.cr input[type=text]:focus{box-shadow:inset 0 -1.5px 0 #111114;}',
    '.cr .side2{font-size:12.5px;color:#8a8a94;white-space:nowrap;}',
    '.cr .del{color:#c0c0c8;width:24px;height:24px;}',
    '.cr .del:hover{color:#c23b3b;}',
    /* 툴바 */
    '.tb{position:absolute;z-index:5;display:none;align-items:center;flex-wrap:wrap;gap:2px;background:#fff;border:1px solid #e6e6e9;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.08);padding:4px;font-size:13px;max-width:calc(100% - 16px);}',
    '.tb.on{display:flex;}',
    '.tb .tl{font-size:12px;color:#8a8a94;padding:0 8px;white-space:nowrap;}',
    '.tb .dv{width:1px;height:18px;background:#ececef;margin:0 2px;}',
    '.tb button{height:32px;min-width:32px;border-radius:8px;padding:0 8px;display:inline-flex;align-items:center;justify-content:center;gap:6px;white-space:nowrap;color:#33333b;}',
    '.tb button:hover{background:#f6f6f7;}',
    '.tb button.on{background:#f0f0f2;color:#111114;}',
    '.tb .tsz{display:inline-flex;align-items:center;}',
    '.tb .tsz button{min-width:26px;padding:0;color:#999;}',
    '.tb .tsz span{width:30px;text-align:center;font-weight:600;}',
    '.tb .dot{width:16px;height:16px;border-radius:50%;border:1px solid rgba(0,0,0,.12);}',
    '.tb .hlb{width:16px;height:10px;border-radius:3px;border:1px solid #e0d38a;background:#fff1a8;}',
    '.tb .mini{width:18px;height:18px;border-radius:50%;color:#fff;font-size:9.5px;display:inline-flex;align-items:center;justify-content:center;}',
    '.tb .who{display:inline-flex;gap:3px;align-items:center;}',
    '.tb .who button{min-width:0;width:26px;height:26px;padding:0;border-radius:50%;color:#fff;font-size:11px;font-weight:600;opacity:.45;}',
    '.tb .who button.on{opacity:1;box-shadow:0 0 0 2px #fff,0 0 0 3.5px #111114;}',
    '.tb .who button:hover{opacity:1;background:inherit;}',
    '.tb .who .more{background:none;color:#8a8a94;opacity:1;width:auto;min-width:26px;padding:0 8px;margin-left:4px;border-radius:8px;font-size:12.5px;}',
    '.tb .tbx{display:none;}',
    '.sw .rm{position:relative;}',
    '.sw .rm::after{content:"\\00D7";position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#fff;font-size:14px;text-shadow:0 0 3px rgba(0,0,0,.6);}',
    '.edbox{position:absolute;z-index:6;border:1.5px solid #3c6eff;border-radius:8px;background:#fff;box-shadow:0 6px 24px rgba(0,0,0,.08);padding:8px;}',
    '.edbox textarea{width:100%;border:none;outline:none;resize:vertical;font-size:14px;line-height:1.7;min-height:60px;}',
    '.edbox .eh{display:flex;justify-content:space-between;font-size:11.5px;color:#a2a2ab;margin-top:4px;}',
    /* 팝오버 */
    '.pop{position:fixed;z-index:2147483647;display:none;background:#fff;border:1px solid #e6e6e9;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.10);padding:8px;max-height:60vh;overflow-y:auto;overflow-x:hidden;font-family:"tpxf-pretendard",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;font-size:14px;color:#111114;}',
    '.pop.on{display:block;}',
    '.cpk{padding:10px;width:min(300px,calc(100vw - 16px));box-sizing:border-box;}',
    '.cpk .cpg{display:grid;grid-template-columns:repeat(13,1fr);gap:3px;}',
    '.cpk .cpg button{aspect-ratio:1;width:100%;border-radius:4px;border:1px solid rgba(0,0,0,.06);padding:0;}',
    '.cpk .cpg button.on{outline:2px solid #111114;outline-offset:1px;}',
    '.cpk .cpl{font-size:12px;color:#8a8a93;margin:10px 0 6px;}',
    '.cpk .cpb{display:flex;align-items:center;gap:8px;margin-top:10px;padding-top:10px;border-top:1px solid #f0f0f2;}',
    '.cpk .cpn{width:24px;height:24px;border-radius:50%;border:1px solid #e0e0e5;flex:none;}',
    '.cpk input[type=text]{flex:1;min-width:0;height:32px;border:none;border-bottom:1px solid #e6e6e9;padding:0 2px;outline:none;font-size:14px;font-family:inherit;letter-spacing:.02em;}',
    '.cpk .txtb{font-size:12px;color:#8a8a93;white-space:nowrap;}',
    '.pop .pi{display:flex;align-items:center;gap:8px;width:100%;text-align:left;padding:8px 10px;border-radius:8px;white-space:nowrap;}',
    '.pop .pi:hover{background:#f6f6f7;}',
    '.pop .pi.on{font-weight:600;}',
    '.pop .pdv{height:1px;background:#f0f0f2;margin:4px 0;}',
    '.pop .sw{grid-template-columns:repeat(5,26px);gap:8px;padding:4px;}',
    '.pop .sw button{width:26px;height:26px;}',
    '.pop .pin{display:flex;gap:6px;padding:4px;}',
    '.pop .pin input[type=text]{flex:1;min-width:0;height:32px;border:1px solid #ececef;border-radius:8px;padding:0 10px;outline:none;}',
    /* 기타 */
    '.toast{position:fixed;left:50%;bottom:28px;transform:translate(-50%,20px);background:#111114;color:#fff;border-radius:10px;padding:10px 16px;font-size:13px;opacity:0;pointer-events:none;transition:.2s;z-index:2147483647;white-space:nowrap;font-family:"tpxf-pretendard",Pretendard,-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;}',
    '.toast.on{opacity:1;transform:translate(-50%,0);}',
    '.pill{position:fixed;z-index:2147483645;display:none;height:32px;padding:0 13px;border-radius:999px;background:#111114;color:#fff;font:600 13px/32px "tpxf-pretendard",Pretendard,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.18);cursor:pointer;letter-spacing:-0.01em;}',
    '.pill.on{display:block;}',
    '.chips.q5{grid-template-columns:repeat(5,minmax(0,1fr));}',
    '.qin{display:flex;align-items:center;gap:10px;margin:10px 0 4px;}',
    '.qin input{width:56px;height:32px;border:none;border-bottom:1px solid #e6e6e9;text-align:center;font-size:16px;outline:none;font-family:inherit;background:none;}',
    '.qin input:focus{border-bottom-color:#111114;}',
    '.qin span{color:#b0b0b8;font-size:13px;}',
    '.split{display:none;}',
    '.reset{margin-top:26px;font-size:12px;color:#b0b0b8;}',
    '.reset:hover{color:#55555e;}',
    /* 모바일 */
    '@media (max-width:760px){',
    '.top{padding:0 8px 0 14px;height:52px;flex-basis:52px;}',
    '.btn{height:34px;padding:0 11px;font-size:13px;}',
    '.thb{height:28px;padding:0 9px;font-size:12px;gap:5px;}',
    '.btn .bt{display:none;}',
    '.main{flex-direction:column;}',
    '.stage{flex:0 0 40%;padding:14px 12px 16px;}',
    '.split{display:flex;flex:0 0 18px;align-items:center;justify-content:center;border-top:1px solid #ececef;background:#fff;touch-action:none;cursor:row-resize;}',
    '.split i{width:36px;height:4px;border-radius:2px;background:#dcdce1;}',
    '.split.on i{background:#8a8a93;}',
    '.hint{display:none;}',
    '.zm{display:none;}',
    '.tb .tbx{display:inline-flex;color:#8a8a94;}',
    '.side{flex:1 1 auto;border-right:none;}',
    '.side{order:0;width:auto;}',
    '.rail{width:54px;flex-basis:54px;}',
    '.pane,.subb{padding:14px 16px 90px;}',
    '.tb{position:fixed;left:0!important;right:0;bottom:auto;max-width:none;flex-direction:column;align-items:stretch;flex-wrap:nowrap;gap:0;border:none;border-bottom:1px solid #ececef;border-radius:0;box-shadow:none;padding:4px 8px;z-index:8;}',
    '.tb .tr{display:flex;align-items:center;gap:2px;min-width:0;}',
    '.tb .tr + .tr{border-top:1px solid #f4f4f6;}',
    '.tb .sp{flex:1;}',
    '.tb button{height:40px;min-width:34px;padding:0 6px;}',
    '.tb .tfn{max-width:100px;overflow:hidden;text-overflow:ellipsis;justify-content:flex-start;}',
    '.tb .tsz button{min-width:30px;}',
    '.ov.tbon .side{padding-top:var(--tbh,90px);}',
    'textarea.ta{height:200px;}',
    '}'
  ].join('\n');

  var PRESETS = [];
  var host, root, E = {}, SEL = null, curTab = 'font', curSub = '', subParent = '', lastSel = '';
  var I = {
    copy: '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><rect x="4" y="4" width="8.5" height="8.5" rx="1.5" stroke="currentColor" fill="none" stroke-width="1.3"/><path d="M2 10V3a1.5 1.5 0 0 1 1.5-1.5H10" stroke="currentColor" fill="none" stroke-width="1.3"/></svg>',
    save: '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 1.5v8M3.5 6l3.5 3.5L10.5 6M2 12.5h10" stroke="currentColor" fill="none" stroke-width="1.4"/></svg>',
    x: '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 2l10 10M12 2L2 12" stroke="currentColor" stroke-width="1.5" fill="none"/></svg>',
    back: '<svg width="8" height="13" viewBox="0 0 8 13" aria-hidden="true"><path d="M6.5 1.5l-5 5 5 5" stroke="#555" fill="none" stroke-width="1.5"/></svg>',
    chev: '<svg class="chev" width="6" height="10" viewBox="0 0 6 10" aria-hidden="true"><path d="M1 1l4 4-4 4" stroke="currentColor" fill="none" stroke-width="1.3"/></svg>',
    down: '<svg width="8" height="5" viewBox="0 0 8 5" aria-hidden="true"><path d="M1 1l3 3 3-3" stroke="#999" fill="none"/></svg>',
    undo: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M5.5 3.5L2.5 6.5l3 3M2.8 6.5H10a3.5 3.5 0 0 1 0 7H7" stroke="currentColor" fill="none" stroke-width="1.4"/></svg>',
    redo: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10.5 3.5l3 3-3 3M13.2 6.5H6a3.5 3.5 0 0 0 0 7h3" stroke="currentColor" fill="none" stroke-width="1.4"/></svg>',
    grip: '<svg width="10" height="14" viewBox="0 0 10 14" aria-hidden="true"><g fill="currentColor"><circle cx="3" cy="3" r="1.2"/><circle cx="7" cy="3" r="1.2"/><circle cx="3" cy="7" r="1.2"/><circle cx="7" cy="7" r="1.2"/><circle cx="3" cy="11" r="1.2"/><circle cx="7" cy="11" r="1.2"/></g></svg>',
    eye: '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 8s2.4-4.5 6.5-4.5S14.5 8 14.5 8 12.1 12.5 8 12.5 1.5 8 1.5 8z" stroke="currentColor" fill="none" stroke-width="1.3"/><path d="M2.5 13.5l11-11" stroke="currentColor" stroke-width="1.3"/></svg>',
    photo: '<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><rect x="2" y="3" width="12" height="10" rx="2" stroke="currentColor" fill="none" stroke-width="1.3"/><circle cx="6" cy="7" r="1.2" fill="currentColor"/><path d="M3 12l3.5-3 2.5 2 2-1.5 2 2" stroke="currentColor" fill="none" stroke-width="1.3"/></svg>',
    cut: '<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><g stroke="currentColor" fill="none" stroke-width="1.3"><circle cx="4" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><path d="M5.4 10.6L12 2M10.6 10.6L4 2"/></g></svg>',
    join: '<svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true"><g stroke="currentColor" fill="none" stroke-width="1.3"><path d="M3 2.5h10M3 13.5h10"/><path d="M8 4.5v7M5.5 6.5L8 4.5l2.5 2"/></g></svg>',
    search: '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="6" cy="6" r="4.3" stroke="currentColor" fill="none" stroke-width="1.4"/><path d="M9.3 9.3L13 13" stroke="currentColor" stroke-width="1.4"/></svg>'
  };

  /* ---------- 숫자 칸 ---------- */
  var STEPS = {
    'font.size': { l: '크기', min: 9, max: 40, st: 1, d: 0 },
    'font.weight': { l: '굵기', min: 100, max: 900, st: 100, d: 0 },
    'font.lh': { l: '줄 간격', min: 1, max: 3.5, st: 0.05, d: 2 },
    'font.gap': { l: '문단 간격', min: 0, max: 4, st: 0.1, d: 1 },
    'font.ls': { l: '자간', min: -3, max: 10, st: 0.1, d: 1 },
    'font.sx': { l: '장평', min: 50, max: 200, st: 1, d: 0, u: '%' },
    'font.indent': { l: '들여쓰기', min: 0, max: 6, st: 0.5, d: 1, u: '칸' },
    'width': { l: '너비', min: 240, max: 1400, st: 10, d: 0 },
    'pad': { l: '여백', min: 0, max: 200, st: 2, d: 0 },
    'scale': { l: '화질', min: 1, max: 4, st: 1, d: 0, u: '배' },
    'avatar.radius': { l: '둥글기', min: 0, max: 50, st: 5, d: 0, u: '%' },
    'msg.radius': { l: '말풍선 둥글기', min: 0, max: 30, st: 1, d: 0 },
    'bg.angle': { l: '방향', min: 0, max: 360, st: 5, d: 0, u: '°' },
    'bg.size': { l: '크기', min: 10, max: 400, st: 5, d: 0, u: '%' },
    'bg.blur': { l: '흐림', min: 0, max: 30, st: 1, d: 0 },
    'bg.bright': { l: '밝기', min: 20, max: 200, st: 5, d: 0, u: '%' },
    'bg.ovA': { l: '진하기', min: 0, max: 100, st: 5, d: 0, u: '%' },
    'head.gapHead': { l: '머리글 ↔ 제목', min: 0, max: 8, st: 0.1, d: 1 },
    'head.gapSub': { l: '제목 ↔ 출처', min: 0, max: 4, st: 0.1, d: 1 },
    'head.gapDeco': { l: '장식 ↔ 글', min: 0, max: 6, st: 0.1, d: 1 },
    'head.gapBody': { l: '위 ↔ 본문', min: 0, max: 8, st: 0.1, d: 1 },
    'head.gapFoot': { l: '본문 ↔ 바닥글', min: 0, max: 8, st: 0.1, d: 1 },
    'script.nameW': { l: '이름 칸 폭 (글자 수)', min: 1, max: 12, st: 0.5, d: 1 }
  };
  ['narr', 'dia', 'note', 'act', 'name', 'title', 'sub', 'header', 'footer', 'deco'].forEach(function (k) { STEPS['px.' + k] = { l: KIND_LABEL[k], min: 6, max: 60, st: 1, d: 1 }; });
  function stepVal(path) { if (path.indexOf('px.') === 0) return kpx(path.slice(3)); if (path === 'script.nameW' && S.script.autoW) return nameColEm; return getP(S, path); }
  function stepSet(path, v) {
    var d = STEPS[path]; v = Math.max(d.min, Math.min(d.max, round(v, d.d)));
    if (path === 'font.size' && S.font.size && v !== S.font.size) {
      var k = v / S.font.size;
      for (var g in S.st) if (S.st[g].px) S.st[g].px = round(S.st[g].px * k, 1);
      for (var r in RICH) RICH[r].forEach(function (sp) { if (sp.st.px) sp.st.px = round(sp.st.px * k, 1); });
    }
    if (path === 'script.nameW') S.script.autoW = false;
    if (path.indexOf('px.') === 0) S.st[path.slice(3)].px = v; else setP(S, path, v);
  }
  function cell(path, label) {
    var d = STEPS[path], v = stepVal(path);
    return '<div class="cell"><div class="cl">' + (label || d.l) + '</div><div class="stp"><button data-step="' + path + '" data-d="-1" aria-label="줄이기">−</button><input data-stepv="' + path + '" value="' + v + '" inputmode="decimal" aria-label="' + (label || d.l) + '">' + (d.u ? '<span class="unit">' + d.u + '</span>' : '') + '<button data-step="' + path + '" data-d="1" aria-label="늘리기">+</button></div></div>';
  }
  function grid(paths, cols) { return '<div class="grid' + (cols ? ' c' + cols : '') + '">' + paths.map(function (p) { return cell(p); }).join('') + '</div>'; }
  function seg(path, opts, sm) {
    var v = getP(S, path);
    return '<div class="seg' + (sm ? ' sm' : '') + '">' + opts.map(function (o) { return '<button data-set="' + path + '" data-v="' + o[0] + '"' + (String(v) === String(o[0]) ? ' class="on"' : '') + '>' + o[1] + '</button>'; }).join('') + '</div>';
  }
  function link(sub, label, val, wide) { return '<button class="link' + (wide ? ' wide' : '') + '" data-open="' + sub + '"><span class="lt"><div class="ll">' + label + '</div><div class="lv">' + esc(val) + '</div></span>' + I.chev + '</button>'; }
  function colorIn(path) { var v = getP(S, path); return '<label class="colr"><input type="color" data-bind="' + path + '" value="' + v + '">' + '<span>' + String(v).toUpperCase() + '</span></label>'; }
  function colorCell(path, label) { var v = getP(S, path); return '<div class="cell"><div class="cl">' + (label || '색') + '</div><div class="stp" style="justify-content:center"><label class="colr"><input type="color" data-bind="' + path + '" value="' + v + '"><span>' + String(v).toUpperCase() + '</span></label></div></div>'; }
  function tog(path) { return '<button class="tg' + (getP(S, path) ? ' on' : '') + '" data-tog="' + path + '" aria-label="켜기"></button>'; }

  /* ---------- 탭 내용 ---------- */
  var NAME_SHOW = { none: '안 함', top: '대사 위', front: '대사 앞' };
  var NAME_STYLE = { dot: '점', pill: '알약', bar: '이름 |', under: '밑줄', avatar: '프사' };
  var NOTE_POS = { below: '대사 아래', above: '대사 위', inline: '대사 옆' };
  var SECS = [['text', '글'], ['chars', '인물'], 0, ['tpl', '양식'], ['font', '글자'], ['dia', '대사'], ['head', '제목'], ['gap', '간격'], ['bg', '배경'], ['img', '이미지'], 0, ['saved', '저장함']];
  var SEC_TITLE = { tpl: '양식', font: '글자', dia: '대사 · 이름', head: '제목 · 머리글', gap: '간격', bg: '배경', img: '이미지', saved: '저장함' };
  function railHtml() { return SECS.map(function (x) { return x ? '<button data-tab="' + x[0] + '">' + x[1] + '</button>' : '<div class="rs"></div>'; }).join(''); }
  function isStyleTab(t) { return t !== 'text' && t !== 'chars'; }
  function buildStyle() {
    var k = isStyleTab(curTab) ? curTab : 'font', h = '<div class="ptl">' + SEC_TITLE[k] + '</div>';
    if (k === 'tpl') {
      h += [['novel', '소설', '따옴표 대사, 이름은 대사 위나 앞'], ['script', '대본', '왼쪽 이름 칸 + 대사'], ['messenger', '메신저', '말풍선, 나는 오른쪽'], ['subtitle', '자막', '가운데 정렬, 짧은 줄']].map(function (o) {
        return '<button class="trow' + (S.template === o[0] ? ' on' : '') + '" data-set="template" data-v="' + o[0] + '"><span><div class="tn">' + o[1] + '</div><div class="td">' + o[2] + '</div></span>' + (S.template === o[0] ? '<span class="ck">✓</span>' : '') + '</button>';
      }).join('');
      h += '<div class="muted" style="margin-top:12px">양식마다 「대사」 메뉴에 나오는 설정이 달라져요.</div>';
    } else if (k === 'font') {
      h += '<div class="links">' + link('font', '글꼴', FONTS[S.font.family].label, true) + '</div>';
      h += '<div style="height:8px"></div>' + grid(['font.size', 'font.weight', 'font.lh', 'font.gap', 'font.ls', 'font.sx', 'font.indent']).replace(/<\/div>$/, '<div class="cell"></div><div class="cell"></div></div>');
      if (FONT_W[S.font.family] && FONT_W[S.font.family].length < 3) h += '<div class="muted" style="margin-top:6px">' + FONTS[S.font.family].label + '은(는) 굵기가 ' + FONT_W[S.font.family].join(' · ') + '만 있어서 가까운 굵기로 보여요.</div>';
      h += '<div class="lbl">정렬</div>' + seg('font.align', [['justify', '양쪽'], ['left', '왼쪽'], ['center', '가운데']]);
      h += '<div class="lbl">줄바꿈</div>' + seg('font.wrap', [['word', '단어 단위'], ['char', '글자 단위']]);
      h += '<div class="lbl">이모지</div>' + seg('font.emoji', [['twemoji', '트위터 모양'], ['native', '기기 기본']]);
    } else if (k === 'img') {
      h += '<div class="lbl">비율</div>' + seg('ratio', [['free', '자유'], ['1:1', '1:1'], ['4:5', '4:5'], ['3:4', '3:4'], ['9:16', '9:16']], true);
      h += '<div style="height:4px"></div>' + seg('ratio', [['3:2', '가로 3:2'], ['4:3', '가로 4:3'], ['16:9', '가로 16:9']], true);
      if (S.ratio !== 'free') h += '<div style="height:4px"></div>' + seg('valign', [['top', '글 위에서 시작'], ['center', '글 가운데']], true);
      h += '<div class="muted" style="margin:8px 0 2px">' + (S.ratio !== 'free' ? '글이 길면 여러 장으로 나눠져요. ' : '') + '문단 왼쪽 가위로 원하는 곳에서 다음 장으로 끊을 수 있어요. 바닥글에 {페이지}를 넣으면 장 번호가 들어가요.</div>';
      h += '<div class="lbl">크기</div>' + grid(['width', 'pad', 'scale']);
    } else if (k === 'saved') {
      h += '<button class="obtn" data-a="psave">지금 꾸미기 저장</button>';
      if (PRESETS.length) h += '<div style="margin-top:6px">' + PRESETS.map(function (pr, i) { return '<div class="row"><span style="overflow:hidden;text-overflow:ellipsis">' + esc(pr.name) + '</span><span style="display:flex;gap:14px;flex:0 0 auto"><button class="txtb" data-pload="' + i + '">불러오기</button><button class="txtb" style="color:#b0b0b8" data-pdel="' + i + '">지우기</button></span></div>'; }).join('') + '</div>';
      else h += '<div class="muted" style="margin-top:10px">지금 꾸민 모양을 이름 붙여 저장해두고 언제든 불러와요.</div>';
      h += '<div class="acts" style="margin-top:14px"><button data-a="pexport">파일로 내보내기</button><button data-a="pimport">파일 불러오기</button></div>';
      h += '<button class="reset" data-a="reset">꾸미기 처음으로 되돌리기</button>';
    } else {
      h += subBody(k) || '';
    }
    var keep = E.style.getAttribute('data-s') === k ? E.style.scrollTop : 0;
    E.style.innerHTML = h; E.style.setAttribute('data-s', k); E.style.scrollTop = keep;
  }
  function buildText() {
    E.text.innerHTML = '<textarea class="ta" placeholder="꾸밀 글을 붙여넣어 주세요.\n\n이름: 대사 / 이름 | 대사 / [이름] 대사 형태면 말하는 사람을 알아서 찾아요.\n*행동* 은 별표, (괄호)는 작게 보여요."></textarea>' +
      '<div class="acts"><button data-a="grab">선택한 글 가져오기</button><button data-a="paste">붙여넣기</button><button data-a="clear">지우기</button><button data-a="resetov">화자·글자 꾸미기 되돌리기</button></div>' +
      '<div class="lbl" style="margin-top:24px">바꾸기 · 가리기</div><div class="repl"></div>';
    E.ta = E.text.querySelector('textarea');
    buildRepl();
    E.ta.value = TEXT;
  }
  function buildRepl() {
    var el = E.text.querySelector('.repl'); if (!el) return;
    var MODES = [['', '바꾸기'], ['blur', '흐림'], ['mosaic', '모자이크'], ['bar', '검은 줄'], ['circle', '○○○']];
    var h = (S.repl || []).map(function (r, i) {
      return '<div class="rp"><input class="tin" data-rp="' + i + ':from" value="' + esc(r.from) + '" placeholder="원래 글자">' +
        '<select class="rpm" data-rpm="' + i + '" aria-label="방식">' + MODES.map(function (m) { return '<option value="' + m[0] + '"' + ((r.mode || '') === m[0] ? ' selected' : '') + '>' + m[1] + '</option>'; }).join('') + '</select>' +
        (r.mode ? '<span class="rpx"></span>' : '<input class="tin" data-rp="' + i + ':to" value="' + esc(r.to) + '" placeholder="바꿀 글자">') +
        '<button class="del" data-rpdel="' + i + '" aria-label="지우기">' + I.x + '</button></div>';
    }).join('');
    h += '<button class="txtb" style="padding:10px 0" data-a="rpadd">+ 추가</button>';
    h += '<div class="muted">글은 그대로 두고 이미지에서만 바뀌거나 가려져요. 예: {{user}} → 나, 실명 → 흐림. 다른 사이트에서도 계속 적용돼요.</div>';
    el.innerHTML = h;
  }
  function buildChars() {
    var found = namesInText().filter(function (n) { return !charByName(n); });
    var h = '<button class="obtn" data-a="detect">' + I.search + '글에서 이름 찾기</button>';
    h += '<div class="muted" style="margin:8px 0 4px">이름: 대사 · 이름 | 대사 · [이름] 대사 형태를 찾아요</div>';
    if (found.length) h += '<div class="lbl">찾은 이름 · 눌러서 추가</div><div class="found">' + found.map(function (n) { return '<button data-addname="' + esc(n) + '">+ ' + esc(n) + '</button>'; }).join('') + '</div>';
    h += '<div class="lbl">등록된 캐릭터 · 눌러서 색·프사 설정</div>';
    if (!S.chars.length) h += '<div class="muted">아직 없어요. 이름을 찾거나 직접 추가해 주세요.</div>';
    S.chars.forEach(function (c, i) {
      h += '<div class="cr"><span class="avb" data-avatar="' + i + '" title="프사 바꾸기">' + avatarHtml(c.name || '?', 32) + '</span>' +
        '<input type="text" data-cname="' + i + '" value="' + esc(c.name) + '" placeholder="이름">' +
        '<button class="side2" data-cside="' + i + '">' + (c.side === 'right' ? '오른쪽 · 나' : '왼쪽') + '</button>' +
        '<button class="ico" style="width:28px;height:28px" data-open="char:' + i + '" aria-label="자세히">' + I.chev + '</button>' +
        '<button class="del" data-cdel="' + i + '" aria-label="지우기">' + I.x + '</button></div>';
    });
    h += '<button class="txtb" style="padding:14px 0" data-a="addchar">+ 직접 추가</button>';
    h += '<div class="lbl">프사 모양 (모두 똑같이)</div>';
    h += '<div style="display:flex;align-items:center;gap:14px"><div style="flex:1">' + grid(['avatar.radius'], 1) + '</div><div style="display:flex;gap:6px">' + (S.chars.length ? S.chars.slice(0, 4) : [{ name: '민' }, { name: '서' }]).map(function (c) { return avatarHtml(c.name || '?', 30); }).join('') + '</div></div>';
    h += '<div class="lbl">말하는 사람 빨리 바꾸기</div><div class="muted">미리보기에서 대사를 누르고 툴바의 동그라미를 누르거나 숫자키 1~9를 누르면 바로 바뀌고, 다음 대사로 넘어가요.</div>';
    E.chars.innerHTML = h;
  }
  function subBody(k) {
    var b = '';
    if (k === 'font') {
      b = '<div class="fl">' + FONT_ORDER.map(function (k) {
        return '<button data-set="font.family" data-v="' + k + '"><span><div class="fn">' + FONTS[k].label + '</div><div class="fs" style="font-family:' + familyCss(k).replace(/"/g, '&quot;') + '">비가 내렸다. “같이 쓰자.”</div></span>' + (S.font.family === k ? '<span class="ck">✓</span>' : '') + '</button>';
      }).join('') + '</div>';
      ensurePreviewFonts();
    } else if (k === 'dia') {
      if (S.template === 'messenger') {
        b += '<div class="row"><span>이름 보이기</span>' + tog('msg.name') + '</div>';
        b += '<div class="row"><span>프사 보이기</span>' + tog('msg.avatar') + '</div>';
        b += '<div class="row"><span>대사를 캐릭터 색으로</span>' + tog('dia.charColor') + '</div>';
        b += '<div class="lbl">말풍선 기본 색</div>';
        b += '<div class="row"><span>상대</span><span style="display:flex;gap:12px">' + colorIn('msg.other') + colorIn('msg.otherText') + '</span></div>';
        b += '<div class="row"><span>나</span><span style="display:flex;gap:12px">' + colorIn('msg.mine') + colorIn('msg.mineText') + '</span></div>';
        b += '<div class="muted" style="margin-top:6px">캐릭터마다 다른 말풍선 색은 캐릭터 탭에서 정해요.</div>';
        b += '<div style="height:10px"></div>' + grid(['msg.radius'], 2);
      } else if (S.template === 'script') {
        b += '<div class="lbl">이름 칸</div>' + seg('script.nameAlign', [['left', '왼쪽 정렬'], ['right', '오른쪽 정렬']]);
        b += '<div style="height:10px"></div><div class="grid c2">' + cell('script.nameW') + '<div class="cell"><div class="cl">제일 긴 이름에 맞추기</div><div class="stp" style="justify-content:center">' + (S.script.autoW ? '<span style="font-size:13px;font-weight:600">자동 ✓</span>' : '<button class="txtb" data-tog="script.autoW">자동으로</button>') + '</div></div></div>';
        b += '<div class="row"><span>이름 옆 구분선</span>' + tog('script.line') + '</div>';
        b += '<div class="row"><span>대사를 캐릭터 색으로</span>' + tog('dia.charColor') + '</div>';
        b += '<div class="muted" style="margin-top:6px">대본은 이름이 늘 왼쪽 칸에 들어가고, 괄호는 대사 옆에 붙어요.</div>';
      } else if (S.template === 'subtitle') {
        b += '<div class="lbl">이름</div>' + seg('dia.nameShow', [['none', '안 함'], ['top', '대사 위'], ['front', '대사 앞']]);
        b += '<div class="lbl">괄호 ( ) 위치</div>' + seg('dia.notePos', [['below', '대사 아래'], ['above', '대사 위'], ['inline', '대사 옆']]);
        b += '<div class="row" style="margin-top:8px"><span>대사를 캐릭터 색으로</span>' + tog('dia.charColor') + '</div>';
      } else {
        b += '<div class="lbl">이름</div>' + seg('dia.nameShow', [['none', '안 함'], ['top', '대사 위'], ['front', '대사 앞']]);
        b += '<div style="height:8px"></div>' + seg('dia.nameStyle', [['dot', '점'], ['pill', '알약'], ['bar', '이름 |'], ['under', '밑줄'], ['avatar', '프사']], true);
        var qIsC = QUOTE_ORDER.indexOf(S.dia.quote) < 0;
        if (qIsC && S.dia.quote !== 'custom' && QUOTES[S.dia.quote]) { S.dia.qOpen = QUOTES[S.dia.quote][0]; S.dia.qClose = QUOTES[S.dia.quote][1]; S.dia.quote = 'custom'; }
        b += '<div class="lbl">따옴표</div><div class="chips q5">' + QUOTE_ORDER.map(function (q) { var Q = QUOTES[q]; return '<button class="chip' + (S.dia.quote === q ? ' on' : '') + '" data-set="dia.quote" data-v="' + q + '">' + (q === 'none' ? '없음' : Q[0] + ' ' + Q[1]) + '</button>'; }).join('') +
          '<button class="chip' + (qIsC ? ' on' : '') + '" data-set="dia.quote" data-v="custom">직접</button></div>';
        if (qIsC) b += '<div class="qin"><input type="text" maxlength="3" data-bind="dia.qOpen" value="' + esc(S.dia.qOpen || '') + '" placeholder="여는"><span>글</span><input type="text" maxlength="3" data-bind="dia.qClose" value="' + esc(S.dia.qClose || '') + '" placeholder="닫는"></div>';
        b += '<div class="lbl">괄호 ( ) 위치</div>' + seg('dia.notePos', [['below', '대사 아래'], ['above', '대사 위'], ['inline', '대사 옆']]);
        b += '<div class="row" style="margin-top:8px"><span>대사 칸 통째로 들여쓰기</span>' + tog('dia.blockIndent') + '</div>';
        b += '<div class="row"><span>대사를 캐릭터 색으로</span>' + tog('dia.charColor') + '</div>';
      }
      b += '<div class="lbl">같은 사람이 이어서 말할 때</div>';
      b += '<div class="row"><span>이름은 첫 대사에만</span>' + tog('dia.group') + '</div>';
      b += '<div class="row"><span>대사끼리 촘촘하게 묶기</span>' + tog('dia.groupGap') + '</div>';
      b += '<div class="row"><span>이름 없는 대사는 두 사람 번갈아</span>' + tog('dia.alt') + '</div>';
      b += '<div class="lbl">별표 *행동*</div>' + seg('dia.act', [['italic', '기울임'], ['dim', '흐리게'], ['plain', '그대로'], ['hide', '지우기']]);
      b += '<div class="lbl">크기</div>' + grid(['px.narr', 'px.dia', 'px.name', 'px.note', 'px.act']).replace(/<\/div>$/, '<div class="cell"></div></div>');
    } else if (k.indexOf('char:') === 0) {
      var ci = +k.slice(5), C = S.chars[ci];
      if (!C) return null;
      var cc = function (prop, label, def) {
        var v = C[prop] || '';
        return '<div class="row"><span>' + label + '</span><span style="display:flex;align-items:center;gap:10px"><label class="colr"><input type="color" data-cprop="' + ci + ':' + prop + '" value="' + (v || def) + '"><span>' + (v ? v.toUpperCase() : '기본') + '</span></label>' + (v ? '<button class="txtb" style="color:#b0b0b8;font-size:12px" data-creset="' + ci + ':' + prop + '">기본</button>' : '') + '</span></div>';
      };
      b += '<div style="display:flex;align-items:center;gap:14px;margin-bottom:10px"><span class="avb" data-avatar="' + ci + '" style="cursor:pointer">' + avatarHtml(C.name || '?', 52) + '</span><div><div style="font-weight:600;font-size:15px">' + esc(C.name || '이름 없음') + '</div><div style="display:flex;gap:12px;margin-top:4px"><button class="txtb" data-avatar="' + ci + '">사진 넣기</button>' + (C.img ? '<button class="txtb" style="color:#b0b0b8" data-cimgdel="' + ci + '">사진 빼기</button>' : '') + '</div></div></div>';
      b += '<div class="lbl">위치</div><div class="seg"><button data-cside2="' + ci + ':left"' + (C.side !== 'right' ? ' class="on"' : '') + '>왼쪽 (상대)</button><button data-cside2="' + ci + ':right"' + (C.side === 'right' ? ' class="on"' : '') + '>오른쪽 (나)</button></div>';
      b += '<div class="lbl">색</div>';
      b += cc('color', '대표 색', C.color || charColor(C.name));
      b += cc('nameColor', '이름 글씨', S.st.name.color);
      b += cc('diaColor', '대사 글씨', C.color || charColor(C.name));
      b += '<div class="muted" style="margin:4px 0 6px">대표 색은 점·알약·밑줄·프사에 써요. 대사 글씨 색은 ‘대사를 캐릭터 색으로’를 켰을 때 써요.</div>';
      b += '<div class="lbl">메신저 말풍선</div>';
      b += cc('bub', '말풍선 배경', C.side === 'right' ? S.msg.mine : S.msg.other);
      b += cc('bubText', '말풍선 글씨', C.side === 'right' ? S.msg.mineText : S.msg.otherText);
    } else if (k === 'bg') {
      var B = S.bg;
      b += seg('bg.type', [['solid', '단색'], ['gradient', '그라데이션'], ['image', '이미지']]);
      if (B.type === 'solid') {
        b += '<div class="sw" style="margin:16px 0 8px">' + BG_SWATCH.map(function (c) { return '<button data-set="bg.color" data-v="' + c + '" style="background:' + c + '"' + (B.color.toLowerCase() === c ? ' class="on"' : '') + ' aria-label="' + c + '"></button>'; }).join('') + '</div>';
        b += '<div class="row"><span>직접 고르기</span>' + colorIn('bg.color') + '</div>';
      } else if (B.type === 'gradient') {
        b += '<div style="height:40px;border-radius:9px;border:1px solid #ececef;margin:16px 0 6px;background:' + bgCss() + '"></div>';
        b += '<div class="row"><span>시작 색</span>' + colorIn('bg.c1') + '</div><div class="row"><span>끝 색</span>' + colorIn('bg.c2') + '</div>';
        b += '<div style="height:10px"></div>' + seg('bg.gtype', [['linear', '직선'], ['radial', '원형']], true);
        b += '<div style="height:10px"></div>' + grid(['bg.angle'], 2);
      } else {
        b += '<div class="bgth"><div class="th" style="' + (BGIMG.src ? 'background-image:url(' + BGIMG.src + ')' : '') + '"></div><div style="flex:1;font-size:13px;color:#55555e">' + (BGIMG.src ? '배경 이미지' : '이미지를 골라주세요') + '</div><button class="txtb" data-a="bgimg">' + (BGIMG.src ? '바꾸기' : '고르기') + '</button>' + (BGIMG.src ? '<button class="txtb" style="color:#a2a2ab" data-a="bgdel">빼기</button>' : '') + '</div>';
        b += '<div class="lbl">채우기</div>' + seg('bg.fit', [['cover', '꽉 채우기'], ['contain', '맞추기'], ['repeat', '바둑판'], ['auto', '원본']], true);
        b += '<div class="row" style="margin-top:6px"><span>위치</span><span class="posg">' + POS.map(function (p, i) { return '<button data-set="bg.pos" data-v="' + i + '" data-num="1"' + (B.pos === i ? ' class="on"' : '') + ' aria-label="' + p + '"></button>'; }).join('') + '</span></div>';
        b += '<div style="height:10px"></div>' + grid(['bg.size', 'bg.blur', 'bg.bright']);
        b += '<div class="lbl">오버레이</div><div class="row"><span>색</span>' + colorIn('bg.ov') + '</div><div style="height:10px"></div>' + grid(['bg.ovA'], 2);
        b += '<div class="row" style="margin-top:10px"><span>이미지 없는 곳 색</span>' + colorIn('bg.color') + '</div>';
      }
    } else if (k === 'head') {
      var H = S.head;
      var it = function (key, label, ph) {
        var toks = ['{캐릭터}', '{날짜}', '{사이트}', '{페이지제목}', '{글자수}'];
        if (key === 'footer') toks.push('{페이지}');
        return '<div class="item"><div class="ih"><span>' + label + '</span>' + tog('head.' + key + 'On') + '</div>' + (H[key + 'On'] ? '<input class="tin" data-bind="head.' + key + '" value="' + esc(H[key]) + '" placeholder="' + ph + '"><div class="tok">' + toks.map(function (t) { return '<button data-tok="head.' + key + '" data-v="' + t + '">' + t + '</button>'; }).join('') + '</div><div style="height:10px"></div><div class="grid c2">' + cell('px.' + key, '크기') + colorCell('st.' + key + '.color') + '</div>' : '') + '</div>';
      };
      b += it('title', '제목', '예: 비 오는 날') + it('sub', '출처', '예: with {캐릭터}') + it('header', '머리글', '맨 위 작은 글') + it('footer', '바닥글', '맨 아래 작은 글');
      b += '<div class="lbl">정렬</div>' + seg('head.align', [['left', '왼쪽'], ['center', '가운데'], ['right', '오른쪽']]);
      b += '<div class="lbl">제목 장식</div><div class="chips">' + [['none', '없음'], ['line', '짧은 선'], ['long', '긴 선'], ['dot', '· · ·'], ['star', '✦'], ['quote', '“ 따옴표'], ['custom', '내 글자 ↓'], ['customTop', '내 글자 ↑']].map(function (o) { return '<button class="chip' + (H.deco === o[0] ? ' on' : '') + '" data-set="head.deco" data-v="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div>';
      if (H.deco === 'custom' || H.deco === 'customTop') b += '<input class="tin" style="margin-top:10px" data-bind="head.decoText" value="' + esc(H.decoText) + '" placeholder="예: ❦  — ✿ —  ♡">';
      if (H.deco !== 'none') b += '<div style="height:10px"></div><div class="grid c2">' + (H.deco === 'line' || H.deco === 'long' ? '' : cell('px.deco', '크기')) + colorCell('st.deco.color') + '</div>';
      b += '<div class="links" style="margin-top:14px">' + link('gap', '간격', '머리글 · 제목 · 출처 · 장식 · 본문 · 바닥글', true) + '</div>';
    } else if (k === 'gap') {
      var G = S.head, hasT = (G.titleOn && G.title) || (G.subOn && G.sub), cells = [];
      if (G.headerOn && G.header && hasT) cells.push('head.gapHead');
      if (G.titleOn && G.title && G.subOn && G.sub) cells.push('head.gapSub');
      if (hasT && G.deco !== 'none') cells.push('head.gapDeco');
      if (hasT || (G.headerOn && G.header)) cells.push('head.gapBody');
      if (G.footerOn && G.footer) cells.push('head.gapFoot');
      b += '<div class="lbl">제목 · 머리글</div>';
      b += cells.length ? '<div class="grid c2">' + cells.map(function (p) { return cell(p, p === 'head.gapBody' && !hasT ? '머리글 ↔ 본문' : ''); }).join('') + (cells.length % 2 ? '<div class="cell"></div>' : '') + '</div>' : '<div class="muted">제목·출처·머리글·바닥글을 켜면 여기서 간격을 조절할 수 있어요.</div>';
      b += '<div class="lbl">본문</div>' + grid(['font.lh', 'font.gap'], 2);
      b += '<div class="muted" style="margin-top:8px">숫자는 본문 글자 크기의 몇 배인지예요.</div>';
    }
    return b;
  }
  function buildSub() {
    if (!curSub) { E.sub.classList.remove('on'); return; }
    var title = curSub.indexOf('char:') === 0 ? '캐릭터' : { font: '글꼴' }[curSub] || '';
    var b = subBody(curSub);
    if (b === null) { curSub = ''; E.sub.classList.remove('on'); return; }
    var keep = E.sub.classList.contains('on') && E.sub.getAttribute('data-s') === curSub ? E.sub.querySelector('.subb').scrollTop : 0;
    E.sub.innerHTML = '<div class="subh"><button class="ico" style="width:30px;height:30px" data-a="subback" aria-label="뒤로">' + I.back + '</button>' + title + '</div><div class="subb">' + b + '</div>';
    E.sub.setAttribute('data-s', curSub);
    E.sub.classList.add('on');
    E.sub.querySelector('.subb').scrollTop = keep;
  }
  var pvFontsAsked = false;
  function ensurePreviewFonts() {
    if (pvFontsAsked) return; pvFontsAsked = true;
    FONT_ORDER.forEach(function (k) {
      var save0 = S.font.family; S.font.family = k;
      ensureFonts('비가 내렸다. 같이 쓰자.');
      S.font.family = save0;
    });
  }
  function rebuild() {
    setTimeout(loadUIFont, 0);
    if (isStyleTab(curTab)) buildStyle();
    if (curTab === 'chars') buildChars();
    buildSub();
  }
  function setTab(t) {
    curTab = t;
    if (SEL && E.tb) hideTb();
    Array.prototype.forEach.call(E.tabs.children, function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === t); });
    E.text.classList.toggle('on', t === 'text'); E.chars.classList.toggle('on', t === 'chars'); E.style.classList.toggle('on', isStyleTab(t));
    if (isStyleTab(t)) E.style.scrollTop = 0;
    curSub = ''; rebuild();
  }

  /* ---------- 미리보기 ---------- */
  var cssEl;
  var fontCount = 0;
  function render() {
    if (!E.pv) return;
    if (E.thb) E.thb.classList.toggle('on', !!TH());
    var html = renderOutput();
    cssEl.textContent = outputCss();
    E.pv.innerHTML = html;
    var pages = paginate(E.pv.querySelector('.tpx-out'));
    if (pages) E.pv.innerHTML = renderOutput(pages);
    var outs = E.pv.querySelectorAll('.tpx-out');
    if (outs.length > 1) Array.prototype.forEach.call(outs, function (o, n) {
      o.setAttribute('data-pn', (n + 1) + '/' + outs.length);
      if (!n) return;
      var fb = o.querySelector('[data-blk]'), fi = fb ? fb.getAttribute('data-blk') : null, forced = fi != null && OV[fi] && OV[fi].brk;
      var sep = document.createElement('div'); sep.className = 'pgsep';
      sep.innerHTML = '<span>' + (n + 1) + '장' + (forced ? ' · 직접 나눔' : '') + '</span>' + (forced ? '<button data-unbrk="' + fi + '">합치기</button>' : '');
      o.parentNode.insertBefore(sep, o);
    });
    fitPreview();
    var hc = hiddenCount();
    E.hidn.style.display = hc ? '' : 'none';
    E.hidn.textContent = '숨긴 문단 ' + hc + '개 다시 보이기';
    E.hdl.classList.remove('on');
    ensureFonts(E.pv.textContent).then(function () {
      var fc = Object.keys(fontChunk).length;
      if (fc !== fontCount) { fontCount = fc; if (S.ratio !== 'free') render(); }
    });
    if (SEL) restoreSel();
    snap();
  }
  function fitK() { return Math.min(1, (E.stage.clientWidth - 24) / S.width); }
  function fitPreview() {
    var k = S.ui.zoom ? S.ui.zoom / 100 : fitK();
    var w = S.width, h = E.pv.offsetHeight;
    E.pvw.style.transformOrigin = 'top left';
    E.pvw.style.transform = k !== 1 ? 'scale(' + k + ')' : '';
    E.pvw.style.marginRight = (w * k - w) + 'px';
    E.pvw.style.marginBottom = (h * k - h) + 'px';
    E.stage.style.alignItems = w * k > E.stage.clientWidth - 24 ? 'flex-start' : 'center';
    if (E.zv) E.zv.textContent = S.ui.zoom ? S.ui.zoom + '%' : '맞춤';
  }
  function changed(rb) { save(); render(); if (rb) rebuild(); }
  function outNode() { return E.pv.querySelector('.tpx-out'); }
  function outNodes() { return Array.prototype.slice.call(E.pv.querySelectorAll('.tpx-out')); }

  /* ---------- 되돌리기 ---------- */
  var UNDO = [], REDO = [], lastSnap = null, lastSnapT = 0, restoring = false;
  function stateStr() { return JSON.stringify({ S: S, OV: OV, RICH: RICH, TEXT: TEXT, ORDER: ORDER, IMGS: IMGS }); }
  function snap() {
    if (restoring) return;
    var cur = stateStr();
    if (lastSnap === null) { lastSnap = cur; return; }
    if (cur === lastSnap) return;
    var now = Date.now();
    if (now - lastSnapT > 700 || !UNDO.length) { UNDO.push(lastSnap); if (UNDO.length > 100) UNDO.shift(); }
    lastSnapT = now;
    REDO = []; lastSnap = cur; undoBtns();
  }
  function applyState(str) {
    var o = JSON.parse(str);
    restoring = true;
    S = o.S; OV = o.OV; RICH = o.RICH; TEXT = o.TEXT; ORDER = o.ORDER || []; IMGS = o.IMGS || [];
    if (E.ta) E.ta.value = TEXT;
    hideTb(); save(); render(); rebuild();
    restoring = false; lastSnap = str; lastSnapT = 0; undoBtns();
  }
  function undo() { if (!UNDO.length) return; REDO.push(stateStr()); applyState(UNDO.pop()); }
  function redo() { if (!REDO.length) return; UNDO.push(stateStr()); applyState(REDO.pop()); }
  function undoBtns() { if (!E.undo) return; E.undo.disabled = !UNDO.length; E.redo.disabled = !REDO.length; }

  /* ---------- 글자 꾸미기 툴바 ---------- */
  function selObj() { return root.getSelection ? root.getSelection() : window.getSelection(); }
  function elOf(n) { return n && n.nodeType === 3 ? n.parentNode : n; }
  function fieldOf(n) { var e = elOf(n); return e && e.closest ? e.closest('.f') : null; }
  function offsetIn(fEl, node, off) { var r = document.createRange(); r.setStart(fEl, 0); r.setEnd(node, off); return r.toString().length; }
  function rangeAt(fEl, s, e) {
    var w = document.createTreeWalker(fEl, NodeFilter.SHOW_TEXT), n, pos = 0, r = document.createRange(), started = false;
    while ((n = w.nextNode())) {
      var len = n.data.length;
      if (!started && s <= pos + len) { r.setStart(n, s - pos); started = true; }
      if (started && e <= pos + len) { r.setEnd(n, e - pos); return r; }
      pos += len;
    }
    return started ? r : null;
  }
  function pick(target) {
    var sel = selObj();
    if (sel && !sel.isCollapsed && sel.rangeCount) {
      var r = sel.getRangeAt(0), a = fieldOf(r.startContainer), b = fieldOf(r.endContainer);
      var parts = [];
      if ((a || b) && (E.pv.contains(a || b))) {
        Array.prototype.forEach.call(E.pv.querySelectorAll('.f'), function (fe) {
          if (!r.intersectsNode(fe)) return;
          var ps = fe.contains(r.startContainer) || fe === r.startContainer ? offsetIn(fe, r.startContainer, r.startOffset) : 0;
          var pe = fe.contains(r.endContainer) || fe === r.endContainer ? offsetIn(fe, r.endContainer, r.endOffset) : fe.textContent.length;
          if (pe > ps) parts.push({ f: fe.getAttribute('data-f'), s: ps, e: pe, el: fe });
        });
      }
      if (parts.length > 1) {
        var p0 = parts[0], k0 = p0.el.closest('[data-k]'), st0 = {};
        (RICH[p0.f] || []).forEach(function (sp) { if (sp.s <= p0.s && sp.e >= p0.e) for (var q in sp.st) st0[q] = sp.st[q]; });
        SEL = { mode: 'part', f: p0.f, s: p0.s, e: p0.e, k: k0 ? k0.getAttribute('data-k') : 'narr', st: st0, parts: parts.map(function (x) { return { f: x.f, s: x.s, e: x.e }; }) };
        clearMarks(); showTb(r.getBoundingClientRect());
        return;
      }
      if (a && a === b && E.pv.contains(a)) {
        var s = offsetIn(a, r.startContainer, r.startOffset), e = offsetIn(a, r.endContainer, r.endOffset);
        if (e > s) {
          var kEl = elOf(r.startContainer).closest('[data-k]');
          var f = a.getAttribute('data-f'), st = {};
          (RICH[f] || []).forEach(function (sp) { if (sp.s <= s && sp.e >= e) for (var q in sp.st) st[q] = sp.st[q]; });
          SEL = { mode: 'part', f: f, s: s, e: e, k: kEl ? kEl.getAttribute('data-k') : 'narr', st: st };
          clearMarks(); showTb(r.getBoundingClientRect());
          return;
        }
      }
    }
    var el = target && target.closest ? target.closest('[data-k]') : null;
    if (!el || !E.pv.contains(el)) { hideTb(); return; }
    SEL = { mode: 'kind', k: el.getAttribute('data-k'), i: el.getAttribute('data-i') };
    clearMarks(); el.classList.add('sel');
    showHdl(el.closest('[data-blk]'));
    showTb(el.getBoundingClientRect());
  }
  function clearMarks() { Array.prototype.forEach.call(E.pv.querySelectorAll('.sel'), function (x) { x.classList.remove('sel'); }); }
  function restoreSel() {
    if (!SEL) return;
    if (SEL.mode === 'kind') {
      var q = '[data-k="' + SEL.k + '"]' + (SEL.i != null ? '[data-i="' + SEL.i + '"]' : '');
      var el = E.pv.querySelector(q);
      if (!el) { hideTb(); return; }
      el.classList.add('sel');
      placeTb(el.getBoundingClientRect());
      if (SEL.k === 'img') cropHandles(el);
    } else {
      var f = E.pv.querySelector('[data-f="' + SEL.f + '"]');
      var r = f && rangeAt(f, SEL.s, SEL.e);
      if (r && SEL.parts && SEL.parts.length > 1) { var lp = SEL.parts[SEL.parts.length - 1], lf = E.pv.querySelector('[data-f="' + lp.f + '"]'), lr = lf && rangeAt(lf, lp.s, lp.e); if (lr) r.setEnd(lr.endContainer, lr.endOffset); }
      if (!r) { hideTb(); return; }
      try { var sel = selObj(); sel.removeAllRanges(); sel.addRange(r); } catch (e) {}
      placeTb(r.getBoundingClientRect());
    }
  }
  function hideTb() { SEL = null; cropHandles(null); E.tb.classList.remove('on'); if (E.ov) E.ov.classList.remove('tbon'); hidePop(); if (E.pv) clearMarks(); }
  function curStyle() {
    var k = SEL.k === 'act' ? 'act' : SEL.k, g = S.st[k] || S.st.narr;
    var base = { font: g.font, px: kpx(k), color: g.color, b: g.b, i: k === 'act' ? S.dia.act === 'italic' || g.i : g.i, u: g.u, s: false, hl: '' };
    if (SEL.mode === 'part') for (var q in SEL.st) base[q] = SEL.st[q];
    return base;
  }
  function itemsNow() { return parse(TEXT); }
  function imgById(i) { for (var n = 0; n < IMGS.length; n++) if ('p' + IMGS[n].id === String(i)) return IMGS[n]; return null; }
  function showTb(rect) {
    if (SEL.k === 'img') return showImgTb(rect);
    var c = curStyle(), h = '', part = SEL.mode === 'part', mob = window.innerWidth <= 760;
    h += '<span class="tl">' + (part ? '고른 글자' : KIND_LABEL[SEL.k] + ' 전체') + '</span><span class="dv"></span>';
    if (!part && SEL.i != null && SEL.i !== '') {
      var it = itemsNow()[+SEL.i];
      if (it) {
        var nl = speakerList().slice(0, mob ? 5 : 9);
        h += '<span class="who">' + nl.map(function (n, j) { return '<button data-who="' + esc(n) + '" title="' + esc(n) + ' (' + (j + 1) + ')" style="background:' + charColor(n) + '"' + (it.type === 'dia' && it.speaker === n ? ' class="on"' : '') + '>' + esc(Array.from(n)[0]) + '</button>'; }).join('') +
          '<button class="more" data-tb="who" title="더 보기">' + (it.type === 'dia' ? (nl.length ? '⋯' : '말하는 사람') : '지문 ▾') + '</button></span><span class="dv"></span>';
      }
    }
    var head = h; h = '';
    h += '<button data-tb="font" class="tfn">' + esc(c.font ? FONTS[c.font].label : FONTS[S.font.family].label) + I.down + '</button><span class="dv"></span>';
    h += '<span class="tsz"><button data-tb="sz" data-d="-1" aria-label="작게">−</button><span>' + c.px + '</span><button data-tb="sz" data-d="1" aria-label="크게">+</button></span><span class="dv"></span>';
    h += '<button data-tb="color" aria-label="글자 색"><span class="dot" style="background:' + c.color + '"></span></button>';
    if (part) h += '<button data-tb="hl" aria-label="형광펜"><span class="hlb" style="background:' + (c.hl || '#fff') + '"></span></button>';
    h += '<button data-tb="b" class="' + (c.b ? 'on' : '') + '" style="font-weight:700" aria-label="굵게">B</button>';
    h += '<button data-tb="i" class="' + (c.i ? 'on' : '') + '" style="font-style:italic" aria-label="기울임">I</button>';
    h += '<button data-tb="u" class="' + (c.u ? 'on' : '') + '" style="text-decoration:underline" aria-label="밑줄">U</button>';
    if (part) h += '<button data-tb="s" class="' + (c.s ? 'on' : '') + '" style="text-decoration:line-through" aria-label="취소선">S</button>';
    var extra = part ? '<button data-tb="cen"' + (c.cen ? ' class="on"' : '') + '>' + (c.cen ? CEN_LABEL[c.cen] : '가리기') + I.down + '</button><span class="dv"></span><button data-tb="clear" style="color:#8a8a94;font-size:12.5px">원래대로</button>' : '';
    if (mob) h = '<div class="tr">' + head.replace(/<span class="dv"><\/span>$/, '') + (extra ? '<span class="dv"></span>' + extra : '') + '<span class="sp"></span><button class="tbx" data-a="tbclose">완료</button></div><div class="tr">' + h + '</div>';
    else h = head + h + (extra ? '<span class="dv"></span>' + extra : '');
    E.tb.innerHTML = h;
    E.tb.classList.add('on'); E.ov.classList.add('tbon');
    if (rect) placeTb(rect);
  }
  function showImgTb(rect) {
    var m = imgById(SEL.i); if (!m) { hideTb(); return; }
    var h = '<span class="tl">사진</span><span class="dv"></span>';
    var wp = imgWp(m);
    h += [['full', '꽉', 100], ['half', '반', 62], ['small', '작게', 38]].map(function (o) { return '<button data-tb="imsize" data-v="' + o[0] + '"' + (wp === o[2] ? ' class="on"' : '') + '>' + o[1] + '</button>'; }).join('');
    var mob = window.innerWidth <= 760;
    if (mob) h = '<div class="tr">' + h + '<span class="sp"></span><button class="tbx" data-a="tbclose">완료</button></div><div class="tr">'; else h += '<span class="dv"></span>';
    h += '<button data-tb="imcrop"' + (m.ar ? ' class="on"' : '') + '>자르기' + I.down + '</button>';
    h += '<span class="dv"></span><span class="tsz" title="확대 (휠 · 두 손가락)"><button data-tb="imzoom" data-d="-10" aria-label="축소">−</button><span style="width:44px">' + (m.zoom || 100) + '%</span><button data-tb="imzoom" data-d="10" aria-label="확대">+</button></span>';
    h += '<span class="dv"></span><span class="tsz" title="모서리 둥글기"><button data-tb="imrad" data-d="-2" aria-label="덜 둥글게">−</button><span style="width:auto;padding:0 4px;font-weight:400;color:#55555e">둥글기 ' + (m.r || 0) + '</span><button data-tb="imrad" data-d="2" aria-label="더 둥글게">+</button></span>';
    h += '<span class="dv"></span><button data-tb="imcap"' + (m.cap ? ' class="on"' : '') + '>설명</button><button data-tb="imdel" style="color:#8a8a94">빼기</button>';
    if (mob) h += '</div>';
    E.tb.innerHTML = h;
    E.tb.classList.add('on'); E.ov.classList.add('tbon');
    if (rect) placeTb(rect);
    cropHandles(E.pv.querySelector('.pimg[data-i="' + SEL.i + '"]'));
  }
  function cropHandles(el) {
    if (!E.crb) return;
    if (!el) { E.crb.classList.remove('on'); E.crr.classList.remove('on'); return; }
    var r = el.getBoundingClientRect(), sr = E.stage.getBoundingClientRect();
    E.crb.style.left = (r.left - sr.left + E.stage.scrollLeft + r.width / 2 - 17) + 'px';
    E.crb.style.top = (r.bottom - sr.top + E.stage.scrollTop - 4) + 'px';
    E.crr.style.left = (r.right - sr.left + E.stage.scrollLeft - 4) + 'px';
    E.crr.style.top = (r.top - sr.top + E.stage.scrollTop + r.height / 2 - 17) + 'px';
    E.crb.classList.add('on'); E.crr.classList.add('on');
  }
  function cropDrag(e, axis) {
    e.preventDefault(); e.stopPropagation();
    var m = SEL && SEL.k === 'img' ? imgById(SEL.i) : null; if (!m) return;
    var el = E.pv.querySelector('.pimg[data-i="' + SEL.i + '"]'); if (!el) return;
    var r0 = el.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY, wp0 = imgWp(m), wrap = el.parentNode;
    var mv = function (ev) {
      if (axis === 'y') { m.ar = round(Math.max(0.2, Math.min(3, (r0.height + ev.clientY - y0) / r0.width)), 4); el.style.paddingTop = round(m.ar * 100, 3) + '%'; }
      else { m.wp = Math.round(Math.max(15, Math.min(100, wp0 * (r0.width + 2 * (ev.clientX - x0)) / r0.width))); wrap.style.width = m.wp + '%'; if (m.ar == null) m.ar = round(m.h / m.w, 4); }
      el.style.backgroundSize = round(imgSizePct(m), 2) + '% auto';
      cropHandles(el);
    };
    var upf = function () { document.removeEventListener('pointermove', mv, true); document.removeEventListener('pointerup', upf, true); changed(false); restoreSel(); showImgTb(); };
    document.addEventListener('pointermove', mv, true); document.addEventListener('pointerup', upf, true);
  }
  function popCrop(anchor) {
    var m = imgById(SEL.i); if (!m) return;
    var cur = m.ar ? round(m.ar, 3) : 0, h = '';
    [['', '원본'], [1, '1:1'], [0.75, '4:3'], [round(4 / 3, 3), '3:4'], [0.5625, '16:9']].forEach(function (o) {
      var on = o[0] === '' ? !m.ar : round(Number(o[0]), 3) === cur;
      h += '<button class="pi' + (on ? ' on' : '') + '" data-pcrop="' + o[0] + '">' + o[1] + '</button>';
    });
    h += '<div class="pdv"></div><div class="muted" style="padding:4px 10px;white-space:normal;width:190px">사진 아래·오른쪽 파란 손잡이를 끌면 직접 자를 수 있어요</div>';
    showPop(anchor, h, 'crop');
  }
  function imgDo(k, b) {
    var m = imgById(SEL.i); if (!m) return;
    if (k === 'imsize') { m.size = b.getAttribute('data-v'); delete m.wp; }
    else if (k === 'imcrop') { popCrop(b); return; }
    else if (k === 'imzoom') { m.zoom = Math.max(100, Math.min(400, (m.zoom || 100) + Number(b.getAttribute('data-d')))); if (m.zoom === 100) { m.px = 50; m.py = 50; } }
    else if (k === 'imrad') m.r = Math.max(0, Math.min(60, (m.r || 0) + Number(b.getAttribute('data-d'))));
    else if (k === 'imcap') { showPop(b, '<div class="pin" style="width:240px"><input type="text" data-pcap placeholder="사진 아래 작은 글" value="' + esc(m.cap || '') + '"></div>', 'cap'); var ci = E.pop.querySelector('input'); if (ci) ci.focus(); return; }
    else if (k === 'imdel') { IMGS.splice(IMGS.indexOf(m), 1); hideTb(); changed(false); toast('사진을 뺐어요. Ctrl+Z로 되살려요'); return; }
    changed(false); restoreSel(); showImgTb();
  }
  function popCen(anchor) {
    var c = curStyle().cen || '', h = '';
    [['blur', '흐림'], ['mosaic', '모자이크'], ['bar', '검은 줄'], ['circle', '○○○로']].forEach(function (o) { h += '<button class="pi' + (c === o[0] ? ' on' : '') + '" data-pcen="' + o[0] + '">' + o[1] + '</button>'; });
    if (c) h += '<button class="pi" data-pcen="" style="color:#8a8a94">가리지 않기</button>';
    h += '<div class="pdv"></div><button class="pi" data-pcenall style="color:#3c6eff">이 단어 항상 가리기</button>';
    showPop(anchor, h, 'cen');
  }
  function placeTb(rect) {
    if (window.innerWidth <= 760) { var sd = root.querySelector('.side').getBoundingClientRect(); E.tb.style.left = ''; E.tb.style.top = sd.top + 'px'; E.ov.style.setProperty('--tbh', E.tb.offsetHeight + 'px'); return; }
    var sr = E.stage.getBoundingClientRect(), tw = E.tb.offsetWidth, th = E.tb.offsetHeight;
    var top = rect.top - sr.top + E.stage.scrollTop - th - 12;
    if (rect.top - th - 12 < sr.top) top = rect.bottom - sr.top + E.stage.scrollTop + 12;
    var left = rect.left + rect.width / 2 - sr.left - tw / 2;
    left = Math.max(8, Math.min(left, E.stage.clientWidth - tw - 8));
    E.tb.style.top = top + 'px'; E.tb.style.left = left + 'px';
  }
  function tbApply(prop, val) {
    if (!SEL) return;
    if (SEL.mode === 'kind') {
      var g = S.st[SEL.k];
      if (SEL.k === 'act' && prop === 'i') { S.dia.act = val ? 'italic' : 'plain'; }
      else g[prop] = val;
    } else {
      SEL.st[prop] = val;
      (SEL.parts || [SEL]).forEach(function (P) {
        var arr = RICH[P.f] = RICH[P.f] || [], last = arr[arr.length - 1];
        if (last && last.s === P.s && last.e === P.e && Object.keys(last.st).length === 1 && prop in last.st) last.st[prop] = val;
        else { var o = {}; o[prop] = val; arr.push({ s: P.s, e: P.e, st: o }); }
      });
    }
    changed(false); showTb();
    if (SEL.mode === 'kind' && E.sub.classList.contains('on')) buildSub();
  }
  function tbClear() {
    (SEL.parts || [SEL]).forEach(function (P) {
      var arr = RICH[P.f] || [], out = [], s = P.s, e = P.e;
      arr.forEach(function (sp) {
        if (sp.e <= s || sp.s >= e) { out.push(sp); return; }
        if (sp.s < s) out.push({ s: sp.s, e: s, st: sp.st });
        if (sp.e > e) out.push({ s: e, e: sp.e, st: sp.st });
      });
      RICH[P.f] = out;
    });
    SEL.st = {};
    changed(false); showTb();
  }

  /* ---------- 색 고르기 (터치 기기: 폰 기본 색 창은 8색뿐이라 자체 팔레트) ---------- */
  var cpFor = null;
  function cpTouch() { try { return matchMedia('(pointer:coarse)').matches; } catch (e) { return false; } }
  function hslHex(h, s, l) {
    s /= 100; l /= 100;
    var f = function (n) { var k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l), c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return ('0' + Math.round(c * 255).toString(16)).slice(-2); };
    return '#' + f(0) + f(8) + f(4);
  }
  var CP_GRID = (function () {
    var rows = [], hues = [0, 20, 38, 52, 90, 140, 170, 195, 215, 240, 270, 300, 330], ls = [92, 82, 68, 55, 42, 30];
    rows.push(['#ffffff', '#f2f2f4', '#dcdce1', '#b0b0b8', '#8a8a93', '#6b6b74', '#4a4a52', '#2e2e34', '#1c1c21', '#111114', '#000000', '#fdf6ec', '#f5efe6']);
    ls.forEach(function (l) { rows.push(hues.map(function (h) { return hslHex(h, l > 85 ? 80 : 72, l); })); });
    return rows;
  })();
  function hideCp() { E.cp.classList.remove('on'); cpFor = null; }
  function cpHtml(cur) {
    var h = '<div class="cpg">';
    CP_GRID.forEach(function (r) { r.forEach(function (c) { h += '<button data-cpv="' + c + '" style="background:' + c + '"' + (c === cur ? ' class="on"' : '') + '></button>'; }); });
    h += '</div>';
    var mine = (S.ui.swatch || []).concat(S.ui.hilite || []).filter(function (c, i, a) { return c && a.indexOf(c) === i; });
    if (mine.length) { h += '<div class="cpl">내 색</div><div class="cpg">'; mine.forEach(function (c) { h += '<button data-cpv="' + c + '" style="background:' + c + '"></button>'; }); h += '</div>'; }
    h += '<div class="cpb"><span class="cpn" style="background:' + cur + '"></span><input type="text" data-cphex value="' + cur.toUpperCase() + '" maxlength="7" spellcheck="false" autocapitalize="off"><button class="txtb" data-cpsys>기본 색 창</button></div>';
    return h;
  }
  function openCp(inp) {
    if (cpFor === inp && E.cp.classList.contains('on')) { hideCp(); return; }
    cpFor = inp; inp._key = cpKey(inp);
    var cur = (inp.value || '#000000').toLowerCase();
    E.cp.innerHTML = cpHtml(cur); E.cp.classList.add('on');
    var r = inp.getBoundingClientRect(), pw = E.cp.offsetWidth, ph = E.cp.offsetHeight;
    E.cp.style.left = Math.max(8, Math.min(r.left - pw / 2 + r.width / 2, window.innerWidth - pw - 8)) + 'px';
    var top = r.bottom + 6; if (top + ph > window.innerHeight - 8) top = Math.max(8, r.top - ph - 6);
    E.cp.style.top = top + 'px';
  }
  var CP_ATTRS = ['data-bind', 'data-cprop', 'data-pcc', 'data-phc', 'data-ccolor'];
  function cpKey(inp) { for (var n = 0; n < CP_ATTRS.length; n++) if (inp.hasAttribute(CP_ATTRS[n])) return '[' + CP_ATTRS[n] + '="' + inp.getAttribute(CP_ATTRS[n]) + '"]'; return ''; }
  function cpSet(c, close) {
    var inp = cpFor;
    if (inp && !inp.isConnected && cpFor._key) { var re = root.querySelector('input[type=color]' + cpFor._key); if (re) { re._key = cpFor._key; cpFor = inp = re; } }
    if (!inp || !/^#[0-9a-f]{6}$/i.test(c)) return;
    c = c.toLowerCase(); inp.value = c;
    inp.dispatchEvent(new Event('input', { bubbles: true }));
    inp.dispatchEvent(new Event('change', { bubbles: true }));
    if (close) hideCp();
    else { var n = E.cp.querySelector('.cpn'); if (n) n.style.background = c; [].forEach.call(E.cp.querySelectorAll('[data-cpv]'), function (b) { b.classList.toggle('on', b.getAttribute('data-cpv') === c); }); }
  }
  function cpCapture(e) {
    var t = e.composedPath ? e.composedPath()[0] : e.target;
    if (!t || t.tagName !== 'INPUT' || t.type !== 'color') return;
    if (t._sys) { t._sys = 0; return; }
    if (!cpTouch()) return;
    e.preventDefault(); e.stopImmediatePropagation();
    openCp(t);
  }

  /* ---------- 팝오버 ---------- */
  var popFor = '';
  function hidePop() { if (E.pop) { E.pop.classList.remove('on'); popFor = ''; } }
  function showPop(anchor, html, id) {
    if (popFor === id && E.pop.classList.contains('on')) { hidePop(); return; }
    popFor = id;
    E.pop.innerHTML = html; E.pop.classList.add('on');
    var r = anchor.getBoundingClientRect(), pw = E.pop.offsetWidth, ph = E.pop.offsetHeight;
    var left = Math.max(8, Math.min(r.left, window.innerWidth - pw - 8));
    var top = r.bottom + 6;
    if (top + ph > window.innerHeight - 8) top = Math.max(8, r.top - ph - 6);
    E.pop.style.left = left + 'px'; E.pop.style.top = top + 'px';
  }
  function speakerList() {
    var names = S.chars.map(function (c) { return c.name; }).filter(Boolean);
    namesInText().forEach(function (n) { if (names.indexOf(n) < 0) names.push(n); });
    return names;
  }
  function popWho(anchor) {
    var it = itemsNow()[+SEL.i]; if (!it) return;
    var names = S.chars.map(function (c) { return c.name; }).filter(Boolean);
    namesInText().forEach(function (n) { if (names.indexOf(n) < 0) names.push(n); });
    var h = '';
    if (it.type === 'narr') h += '<div class="muted" style="padding:4px 10px">대사로 바꾸기</div>';
    names.forEach(function (n) { h += '<button class="pi' + (it.speaker === n && it.type === 'dia' ? ' on' : '') + '" data-who="' + esc(n) + '"><span class="mini" style="width:18px;height:18px;border-radius:50%;background:' + charColor(n) + ';color:#fff;font-size:9.5px;display:inline-flex;align-items:center;justify-content:center">' + esc(Array.from(n)[0]) + '</span>' + esc(n) + '</button>'; });
    h += '<div class="pin"><input type="text" data-whonew placeholder="새 이름"><button class="txtb" data-whoadd>추가</button></div>';
    if (it.type === 'dia') h += '<div class="pdv"></div><button class="pi" data-whotype="narr">지문으로 바꾸기</button>';
    else if (!names.length) h += '<div class="pdv"></div><button class="pi" data-whotype="dia">대사로 바꾸기</button>';
    showPop(anchor, h, 'who');
  }
  function setWho(name) {
    var i = +SEL.i, o = OV[i] || {};
    o.speaker = name; if (o.type === 'narr') delete o.type;
    var it = itemsNow()[i];
    if (it && it.type === 'narr') o.type = 'dia';
    OV[i] = o;
    if (SEL.k === 'narr') SEL.k = 'dia';
    hidePop(); changed(false);
    var its = itemsNow(), nx = -1;
    for (var j = i + 1; j < its.length; j++) if (its[j].type === 'dia') { nx = j; break; }
    if (nx >= 0 && SEL.k === 'dia') { clearMarks(); SEL.i = String(nx); }
    restoreSel(); showTb();
    if (curTab === 'chars') buildChars();
  }
  function popFont(anchor) {
    var c = curStyle(), h = '';
    if (SEL.mode === 'kind') h += '<button class="pi' + (!c.font ? ' on' : '') + '" data-pf="">기본 글꼴 따르기</button><div class="pdv"></div>';
    FONT_ORDER.forEach(function (k) { h += '<button class="pi' + (c.font === k ? ' on' : '') + '" data-pf="' + k + '" style="font-family:' + familyCss(k).replace(/"/g, '&quot;') + '">' + FONTS[k].label + '</button>'; });
    ensurePreviewFonts();
    showPop(anchor, h, 'font');
  }
  var palEdit = false;
  function popColor(anchor, hl, keep) {
    var c = curStyle(), pal = hl ? S.ui.hilite : S.ui.swatch, cur = hl ? c.hl : c.color, h = '<div class="sw">';
    if (hl) h += '<button data-ph="" style="background:#fff;background-image:linear-gradient(135deg,transparent 46%,#d33 46%,#d33 54%,transparent 54%)" aria-label="없음"></button>';
    pal.forEach(function (col, j) {
      h += '<button ' + (palEdit ? 'data-prm="' + (hl ? 'h' : 'c') + ':' + j + '" class="rm"' : (hl ? 'data-ph' : 'data-pc') + '="' + col + '"' + (cur === col ? ' class="on"' : '')) + ' style="background:' + col + '" aria-label="' + col + '"></button>';
    });
    h += '</div><div class="pin" style="align-items:center;justify-content:space-between"><label class="colr" style="padding:2px 4px"><input type="color" ' + (hl ? 'data-phc' : 'data-pcc') + ' value="' + (cur || (hl ? '#fff1a8' : '#111114')) + '">직접</label>' +
      '<span style="display:flex;gap:10px"><button class="txtb" data-padd="' + (hl ? 'h' : 'c') + '">+ 지금 색 담기</button><button class="txtb" style="color:#8a8a94" data-pedit="' + (hl ? 'h' : 'c') + '">' + (palEdit ? '완료' : '편집') + '</button></span></div>';
    if (keep) { E.pop.innerHTML = h; return; }
    showPop(anchor, h, hl ? 'hl' : 'color');
  }

  /* ---------- 동작 ---------- */
  function addChar(name, side) {
    var used = S.chars.map(function (c) { return c.color; }), free = PALETTE.filter(function (c) { return used.indexOf(c) < 0; });
    S.chars.push({ name: name || '', color: free.length ? free[0] : PALETTE[S.chars.length % PALETTE.length], img: '', side: side || (isRight(name) ? 'right' : 'left') });
  }
  function pickFile(accept, cb) {
    var fi = document.createElement('input'); fi.type = 'file'; fi.accept = accept;
    fi.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
    fi.addEventListener('change', function () { var f = fi.files && fi.files[0]; if (f) cb(f); fi.remove(); });
    (document.body || document.documentElement).appendChild(fi);
    fi.click();
  }
  var isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  function doAction(a) {
    if (a === 'close') closePanel();
    else if (a === 'theme') { S.theme = TH() ? '' : Object.keys(THEMES)[0]; changed(false); toast(S.theme ? '프라이빗 디자인으로 바꿨어요' : '기본 디자인으로 바꿨어요'); }
    else if (a === 'subback') { curSub = subParent; subParent = ''; buildSub(); if (isStyleTab(curTab)) buildStyle(); }
    else if (a === 'grab') {
      var g = pageSelection() || lastSel;
      if (g) { setText(g); toast('선택한 글을 가져왔어요'); } else toast('먼저 페이지에서 글을 드래그해 주세요');
    } else if (a === 'paste') {
      if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(function (t) { setText(t); }, function () { E.ta.focus(); toast('길게 눌러서 붙여넣어 주세요'); });
      else { E.ta.focus(); toast('길게 눌러서 붙여넣어 주세요'); }
    } else if (a === 'clear') setText('');
    else if (a === 'resetov') { OV = {}; RICH = {}; ORDER = []; hideTb(); changed(false); toast('되돌렸어요'); }
    else if (a === 'undo') undo();
    else if (a === 'zin' || a === 'zout') {
      var z = S.ui.zoom || Math.round(fitK() * 100 / 10) * 10;
      S.ui.zoom = Math.max(30, Math.min(250, z + (a === 'zin' ? 10 : -10))); save(); fitPreview(); hideTb();
    }
    else if (a === 'zfit') { S.ui.zoom = 0; save(); fitPreview(); hideTb(); }
    else if (a === 'rpadd') { S.repl.push({ from: '', to: '', mode: '' }); save(); buildRepl(); var rps = E.text.querySelectorAll('[data-rp$=":from"]'); if (rps.length) rps[rps.length - 1].focus(); }
    else if (a === 'tipok') { E.tip.remove(); E.tip = null; tipSeen = true; storeSet(KEY + '-tip', '1'); }
    else if (a === 'redo') redo();
    else if (a === 'unhide') { for (var hk in OV) delete OV[hk].hide; changed(false); }
    else if (a === 'tbclose') hideTb();
    else if (a === 'detect') {
      var n = 0;
      namesInText().forEach(function (nm) { if (!charByName(nm)) { addChar(nm); n++; } });
      changed(true); toast(n ? n + '명 등록했어요' : '새로 찾은 이름이 없어요');
    } else if (a === 'addchar') {
      addChar(''); changed(true);
      var ins = E.chars.querySelectorAll('[data-cname]'); if (ins.length) ins[ins.length - 1].focus();
    } else if (a === 'reset') {
      if (!confirm('꾸미기 설정을 처음으로 되돌릴까요? (캐릭터는 그대로예요)')) return;
      var ch = S.chars; S = clone(DEFAULTS); S.chars = ch; changed(true);
    } else if (a === 'bgimg') {
      pickFile('image/*', function (f) { resizeImage(f, 1600, false, function (src, w, h) { BGIMG = { src: src, w: w, h: h }; saveBg(); changed(true); }); });
    } else if (a === 'bgdel') { BGIMG = { src: '', w: 0, h: 0 }; saveBg(); changed(true); }
    else if (a === 'save' || a === 'copyimg') exportImage(a);
    else if (a === 'psave') {
      var nm = prompt('저장할 이름을 적어주세요', '내 꾸미기 ' + (PRESETS.length + 1));
      if (!nm) return;
      var s0 = clone(S); delete s0.chars;
      PRESETS.push({ name: nm, s: s0, bg: S.bg.type === 'image' && BGIMG.src ? BGIMG : null });
      savePresets(); rebuild(); toast('저장했어요');
    } else if (a === 'pexport') {
      var s1 = clone(S);
      downloadBlob(new Blob([JSON.stringify({ app: 'excerpt-styler', v: 3, style: s1, bg: S.bg.type === 'image' ? BGIMG : null, presets: PRESETS }, null, 1)], { type: 'application/json' }), 'excerpt-style.json');
    } else if (a === 'pimport') {
      pickFile('.json,application/json', function (f) {
        var rd = new FileReader();
        rd.onload = function () {
          var o = parseRaw(rd.result);
          if (!o || !o.style) { toast('꾸미기 파일이 아니에요'); return; }
          S = merge(DEFAULTS, o.style);
          if (o.bg && o.bg.src) { BGIMG = o.bg; saveBg(); }
          (o.presets || []).forEach(function (pr) { if (pr && pr.name && pr.s) PRESETS.push(pr); });
          savePresets(); changed(true); toast('꾸미기를 불러왔어요');
        };
        rd.readAsText(f);
      });
    }
  }
  function exportImage(a) {
    if (!outNode()) return;
    hidePop();
    if (a === 'copyimg') {
      if (!(navigator.clipboard && navigator.clipboard.write && window.ClipboardItem)) { toast('이 브라우저는 이미지 복사가 안 돼요. 저장을 써주세요'); return; }
      var multi = outNodes().length > 1;
      toast('이미지 만드는 중…');
      var p = renderToBlob(outNode());
      var ok = function () { toast(multi ? '첫 장을 복사했어요. 여러 장은 저장을 써주세요' : '이미지를 복사했어요'); };
      var fail = function () { toast('복사가 막혀 있어요. 저장을 써주세요'); };
      try {
        navigator.clipboard.write([new ClipboardItem({ 'image/png': p })]).then(ok, function () {
          p.then(function (b) { return navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); }).then(ok, fail);
        });
      } catch (e) { p.then(function (b) { return navigator.clipboard.write([new ClipboardItem({ 'image/png': b })]); }).then(ok, fail); }
      return;
    }
    toast('이미지 만드는 중…');
    ensureFonts(E.pv.textContent).then(function () {
      render();
      var nodes = outNodes(), d = new Date(), many = nodes.length > 1;
      var names = nodes.map(function (x, n) { return fileName('png', many ? n + 1 : 0, d); });
      var blobs = [];
      var next = function (n) {
        if (n >= nodes.length) return Promise.resolve();
        return renderToBlob(nodes[n]).then(function (b) { blobs.push(b); return next(n + 1); });
      };
      return next(0).then(function () {
        blobs.forEach(function (b, n) { setTimeout(function () { downloadBlob(b, names[n]); }, n * 350); });
        toast(many ? nodes.length + '장으로 나눠서 저장했어요' : '이미지를 저장했어요');
      });
    }).catch(function () { toast('이 사이트에서는 이미지 만들기가 막혀 있어요'); });
  }
  function setText(t) {
    TEXT = String(t || '').replace(/ /g, ' ').trim();
    OV = {}; RICH = {}; ORDER = []; IMGS = []; hideTb();
    if (E.ta) E.ta.value = TEXT;
    changed(false);
    if (curTab === 'chars') buildChars();
  }

  function onClick(e) {
    var t = e.target;
    if (E.cp.classList.contains('on') && !E.cp.contains(t)) hideCp();
    else if (E.pop.classList.contains('on') && !E.pop.contains(t) && !E.cp.contains(t) && !(t.closest && t.closest('[data-tb]'))) hidePop();
    if (E.cp.contains(t)) { var cb = t.closest('[data-cpv]'); if (cb) cpSet(cb.getAttribute('data-cpv'), true); else if (t.closest('[data-cpsys]')) { var si = cpFor; hideCp(); if (si) { si._sys = 1; si.click(); } } return; }
    var b = t.closest ? t.closest('[data-a],[data-tab],[data-open],[data-set],[data-step],[data-tog],[data-tok],[data-addname],[data-avatar],[data-cside],[data-cdel],[data-tb],[data-pf],[data-pc],[data-ph],[data-who],[data-whotype],[data-whoadd],[data-prm],[data-padd],[data-pedit],[data-cprop],[data-creset],[data-cimgdel],[data-cside2],[data-pload],[data-pdel],[data-rpdel],[data-unbrk],[data-pcen],[data-pcenall],[data-pcrop]') : null;
    if (!b) return;
    var A = function (n) { return b.getAttribute(n); };
    if (b.hasAttribute('data-a')) doAction(A('data-a'));
    else if (b.hasAttribute('data-tab')) setTab(A('data-tab'));
    else if (b.hasAttribute('data-unbrk')) { var ub = A('data-unbrk'); if (OV[ub]) delete OV[ub].brk; changed(false); }
    else if (b.hasAttribute('data-open') && A('data-open') !== 'font' && SEC_TITLE[A('data-open')]) setTab(A('data-open'));
    else if (b.hasAttribute('data-open')) { subParent = curSub === 'head' && A('data-open') === 'gap' ? 'head' : ''; curSub = A('data-open'); buildSub(); }
    else if (b.hasAttribute('data-set')) {
      var path = A('data-set'), v = A('data-v');
      if (b.hasAttribute('data-num')) v = Number(v);
      setP(S, path, v);
      if (path === 'template' && v === 'messenger' && S.dia.nameShow === 'front') S.dia.nameShow = 'top';
      if (path === 'dia.nameStyle' && v === 'bar') S.dia.nameShow = 'front';
      if (path === 'dia.nameStyle' && v !== 'bar' && S.dia.nameShow === 'none') S.dia.nameShow = 'top';
      changed(true);
    } else if (b.hasAttribute('data-step')) {
      var p = A('data-step'), d = STEPS[p];
      stepSet(p, stepVal(p) + d.st * Number(A('data-d')));
      Array.prototype.forEach.call(root.querySelectorAll('[data-stepv="' + p + '"]'), function (x) { x.value = stepVal(p); });
      changed(false);
      if (SEL) showTb();
    } else if (b.hasAttribute('data-tog')) { setP(S, A('data-tog'), !getP(S, A('data-tog'))); changed(true); }
    else if (b.hasAttribute('data-tok')) { var tp = A('data-tok'); var tv = getP(S, tp) || ''; setP(S, tp, tv + (tv && !/\s$/.test(tv) ? ' ' : '') + A('data-v')); changed(true); }
    else if (b.hasAttribute('data-addname')) { addChar(A('data-addname')); changed(true); }
    else if (b.hasAttribute('data-avatar')) {
      var ai = +A('data-avatar');
      pickFile('image/*', function (f) { resizeImage(f, 160, true, function (src) { S.chars[ai].img = src; changed(true); }); });
    } else if (b.hasAttribute('data-cside')) { var c = S.chars[+A('data-cside')]; c.side = c.side === 'right' ? 'left' : 'right'; changed(true); }
    else if (b.hasAttribute('data-cdel')) { S.chars.splice(+A('data-cdel'), 1); changed(true); }
    else if (b.hasAttribute('data-tb')) {
      var k = A('data-tb');
      if (/^im/.test(k)) { imgDo(k, b); return; }
      var cs = curStyle();
      if (k === 'cen') popCen(b);
      else if (k === 'who') popWho(b);
      else if (k === 'font') popFont(b);
      else if (k === 'color') popColor(b, false);
      else if (k === 'hl') popColor(b, true);
      else if (k === 'sz') tbApply('px', Math.max(6, Math.min(60, round(cs.px + Number(A('data-d')), 1))));
      else if (k === 'clear') tbClear();
      else tbApply(k, !cs[k]);
    }
    else if (b.hasAttribute('data-pf')) { tbApply('font', A('data-pf')); hidePop(); }
    else if (b.hasAttribute('data-pcrop')) { var crm = imgById(SEL && SEL.i); if (crm) { var cv = A('data-pcrop'); if (cv === '') delete crm.ar; else crm.ar = Number(cv); crm.px = 50; crm.py = 50; hidePop(); changed(false); restoreSel(); showImgTb(); } }
    else if (b.hasAttribute('data-pcen')) { tbApply('cen', A('data-pcen')); hidePop(); }
    else if (b.hasAttribute('data-pcenall')) {
      var fe = E.pv.querySelector('[data-f="' + SEL.f + '"]'), word = fe ? fe.textContent.slice(SEL.s, SEL.e).trim() : '';
      hidePop();
      if (word && !/^\u25CB+$/.test(word)) {
        S.repl = S.repl || []; S.repl.push({ from: word, to: '', mode: curStyle().cen || 'blur' });
        buildRepl(); changed(false); toast('‘' + word + '’ 항상 가려요 · 글 탭에서 바꿀 수 있어요');
      }
    }
    else if (b.hasAttribute('data-pc')) { tbApply('color', A('data-pc')); hidePop(); }
    else if (b.hasAttribute('data-ph')) { tbApply('hl', A('data-ph')); hidePop(); }
    else if (b.hasAttribute('data-rpdel')) { S.repl.splice(+A('data-rpdel'), 1); buildRepl(); changed(false); }
    else if (b.hasAttribute('data-who')) setWho(A('data-who'));
    else if (b.hasAttribute('data-pedit')) { palEdit = !palEdit; popColor(null, A('data-pedit') === 'h', true); }
    else if (b.hasAttribute('data-prm')) { var pr = A('data-prm').split(':'); (pr[0] === 'h' ? S.ui.hilite : S.ui.swatch).splice(+pr[1], 1); save(); popColor(null, pr[0] === 'h', true); }
    else if (b.hasAttribute('data-padd')) {
      var ph = A('data-padd') === 'h', inp = E.pop.querySelector(ph ? '[data-phc]' : '[data-pcc]'), col = inp ? inp.value : '';
      var arr = ph ? S.ui.hilite : S.ui.swatch;
      if (col && arr.indexOf(col) < 0) { arr.push(col); save(); }
      popColor(null, ph, true);
    }
    else if (b.hasAttribute('data-creset')) { var cr = A('data-creset').split(':'); S.chars[+cr[0]][cr[1]] = ''; changed(true); }
    else if (b.hasAttribute('data-cimgdel')) { S.chars[+A('data-cimgdel')].img = ''; changed(true); }
    else if (b.hasAttribute('data-cside2')) { var cs2 = A('data-cside2').split(':'); S.chars[+cs2[0]].side = cs2[1]; changed(true); }
    else if (b.hasAttribute('data-pload')) {
      var P = PRESETS[+A('data-pload')]; if (!P) return;
      var keepChars = S.chars; S = merge(DEFAULTS, P.s); S.chars = keepChars;
      if (P.bg) { BGIMG = P.bg; saveBg(); }
      changed(true); toast('‘' + P.name + '’ 꾸미기를 불러왔어요');
    }
    else if (b.hasAttribute('data-pdel')) { if (confirm('이 꾸미기를 지울까요?')) { PRESETS.splice(+A('data-pdel'), 1); savePresets(); rebuild(); } }
    else if (b.hasAttribute('data-whoadd')) { var nv = E.pop.querySelector('[data-whonew]').value.trim(); if (nv) setWho(nv); }
    else if (b.hasAttribute('data-whotype')) {
      var wi = +SEL.i, wt = A('data-whotype');
      OV[wi] = OV[wi] || {}; OV[wi].type = wt; delete OV[wi].speaker;
      SEL.k = wt === 'narr' ? 'narr' : 'dia';
      hidePop(); changed(false); restoreSel(); if (SEL) showTb();
    }
  }
  var taT;
  function onInput(e) {
    var t = e.target;
    if (t === E.ta) {
      clearTimeout(taT);
      taT = setTimeout(function () { TEXT = E.ta.value; OV = {}; RICH = {}; ORDER = []; IMGS = []; hideTb(); changed(false); }, 200);
    } else if (t.hasAttribute('data-bind')) {
      setP(S, t.getAttribute('data-bind'), t.value);
      if (t.type === 'color' && t.nextElementSibling) t.nextElementSibling.textContent = t.value.toUpperCase();
      changed(false);
    } else if (t.hasAttribute('data-cname')) {
      var c = S.chars[+t.getAttribute('data-cname')], old = c.name; c.name = t.value;
      for (var i in OV) if (OV[i].speaker === old && old) OV[i].speaker = t.value;
      changed(false);
    } else if (t.hasAttribute('data-ccolor')) { S.chars[+t.getAttribute('data-ccolor')].color = t.value; changed(false); }
    else if (t.hasAttribute('data-cphex')) { var hv = t.value.trim(); if (hv[0] !== '#') hv = '#' + hv; if (/^#[0-9a-f]{6}$/i.test(hv)) cpSet(hv, false); }
    else if (t.hasAttribute('data-pcc')) tbApply('color', t.value);
    else if (t.hasAttribute('data-phc')) tbApply('hl', t.value);
    else if (t.hasAttribute('data-rpm')) { S.repl[+t.getAttribute('data-rpm')].mode = t.value; buildRepl(); changed(false); }
    else if (t.hasAttribute('data-pcap')) { var cm = imgById(SEL && SEL.i); if (cm) { cm.cap = t.value; changed(false); } }
    else if (t.hasAttribute('data-rp')) {
      var rp = t.getAttribute('data-rp').split(':'); S.repl[+rp[0]][rp[1]] = t.value;
      clearTimeout(onInput._rt); onInput._rt = setTimeout(function () { changed(false); }, 250);
    }
    else if (t.hasAttribute('data-cprop')) {
      var cp = t.getAttribute('data-cprop').split(':'); S.chars[+cp[0]][cp[1]] = t.value;
      if (t.nextElementSibling) t.nextElementSibling.textContent = t.value.toUpperCase();
      changed(false);
    }
  }
  function onChange(e) {
    var t = e.target;
    if (t.hasAttribute('data-cphex')) { var hv = t.value.trim(); if (hv[0] !== '#') hv = '#' + hv; if (/^#[0-9a-f]{3}$/i.test(hv)) hv = '#' + hv[1] + hv[1] + hv[2] + hv[2] + hv[3] + hv[3]; if (/^#[0-9a-f]{6}$/i.test(hv)) { t.value = hv.toUpperCase(); cpSet(hv, false); } return; }
    if (t.hasAttribute('data-stepv')) {
      var p = t.getAttribute('data-stepv'), v = parseFloat(String(t.value).replace(',', '.'));
      if (!isNaN(v)) stepSet(p, v);
      t.value = stepVal(p);
      changed(false);
    } else if (t.hasAttribute('data-cprop')) { buildSub(); if (curTab === 'chars') buildChars();
    } else if (t.hasAttribute('data-cname')) {
      var ci = +t.getAttribute('data-cname'), av = E.chars.querySelector('[data-avatar="' + ci + '"]');
      if (av) av.innerHTML = avatarHtml(S.chars[ci].name || '?', 32);
    }
  }

  function savePresets() { storeSet(KEY + '-presets', JSON.stringify(PRESETS)); }

  /* ---------- 창 열고 닫기 ---------- */
  var prevOverflow = '', prevOsb = ['', ''];
  // 다른 탭·창에서 바꾼 설정까지 가져오기 (페이지를 연 뒤에 바뀐 마지막 설정)
  function reloadStore(cb) {
    var n = 0, raw = {}, done = function () {
      if (++n < 4) return;
      var ss = parseRaw(raw.s); if (ss) { S = merge(DEFAULTS, ss); if (!FONTS[S.font.family]) S.font.family = 'pretendard'; }
      var pp = parseRaw(raw.presets); if (pp) PRESETS = pp;
      var bg = parseRaw(raw.bg); BGIMG = bg && bg.src ? bg : { src: '', w: 0, h: 0 };
      var d = parseRaw(raw.doc); if (d) { TEXT = d.text || ''; OV = d.ov || {}; RICH = d.rich || {}; ORDER = d.order || []; IMGS = d.imgs || []; IMGSRC = d.isrc || {}; }
      cb();
    };
    var fin = false, safe = function () { if (!fin) { fin = true; cb(); } };
    var tmo = setTimeout(safe, 1500);
    var cb0 = cb; cb = function () { clearTimeout(tmo); if (!fin) { fin = true; cb0(); } };
    storeGet(KEY + '-s', function (v) { raw.s = v; done(); });
    storeGet(KEY + '-presets', function (v) { raw.presets = v; done(); });
    storeGet(KEY + '-bg', function (v) { raw.bg = v; done(); });
    storeGet(KEY + '-doc', function (v) { raw.doc = v; done(); });
  }
  function openPanel(text) {
    if (!E.ov) return;
    var t0 = (typeof text === 'string' && text.trim()) ? text : pageSelection();
    if (E.ov.classList.contains('on')) return openPanel2(t0);
    reloadStore(function () { if (E.ta) E.ta.value = TEXT; openPanel2(t0); });
  }
  function openPanel2(t) {
    if (t && t.trim() !== TEXT) setText(t);
    E.pill.classList.remove('on');
    if (!E.ov.classList.contains('on')) { prevOverflow = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden'; prevOsb = [document.documentElement.style.overscrollBehavior, document.body ? document.body.style.overscrollBehavior : '']; document.documentElement.style.overscrollBehavior = 'none'; if (document.body) document.body.style.overscrollBehavior = 'none'; }
    E.ov.classList.add('on');
    loadUIFont();
    if (!tipSeen && !E.tip) {
      E.tip = document.createElement('div'); E.tip.className = 'tip';
      E.tip.innerHTML = '<b>누르면</b> 같은 종류(대사·지문·이름\u2026) 전체를 한 번에 꾸며요.<br><b>드래그하면</b> 고른 글자만, <b>더블클릭하면</b> 그 줄을 바로 고쳐요.<br>문단 왼쪽 <b>손잡이</b>로 순서를 옮기거나 빼요.<div class="tok2"><button class="txtb" data-a="tipok">알겠어요</button></div>';
      E.stage.appendChild(E.tip);
    }
    applySplit();
    buildText();
    setTab(TEXT ? (curTab || 'style') : 'text');
    render();
  }
  var tipSeen = false;
  function loadUIFont() {
    if (!E.ov) return;
    ensureFonts(E.ov.textContent + E.pop.textContent + '0123456789', ['pretendard']);
  }
  function applySplit() { if (!E.stage) return; E.stage.style.flexBasis = window.innerWidth <= 760 && S.ui.split ? S.ui.split + '%' : ''; }
  function closePanel() {
    hideTb(); hidePop(); saveNow();
    if (APP) return; // 앱 모드는 패널이 곧 페이지라서 닫지 않아요 (Esc도 무시)
    E.ov.classList.remove('on');
    document.documentElement.style.overflow = prevOverflow;
    document.documentElement.style.overscrollBehavior = prevOsb[0]; if (document.body) document.body.style.overscrollBehavior = prevOsb[1];
  }
  function toast(msg) {
    if (!E.toast) return;
    E.toast.textContent = msg; E.toast.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(function () { E.toast.classList.remove('on'); }, 2200);
  }

  /* ---------- 페이지에서 드래그 ---------- */
  function pageSelection() {
    var sel = window.getSelection && window.getSelection();
    if (!sel || sel.isCollapsed) return '';
    var n = sel.anchorNode;
    if (host && n && (n === host || host.contains(n))) return '';
    return String(sel).replace(/ /g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  }
  function updatePill() {
    if (!E.pill) return;
    var t = S.ui.pill && !E.ov.classList.contains('on') ? pageSelection() : '';
    if (!t) { E.pill.classList.remove('on'); return; }
    lastSel = t;
    var sel = window.getSelection(), r;
    try { r = sel.getRangeAt(0).getBoundingClientRect(); } catch (e) { return; }
    if (!r || (!r.width && !r.height)) { E.pill.classList.remove('on'); return; }
    E.pill.classList.add('on');
    var pw = E.pill.offsetWidth || 50, top = r.bottom + 10;
    if (top + 40 > window.innerHeight) top = Math.max(8, r.top - 44);
    var left = Math.max(8, Math.min(r.right - pw, window.innerWidth - pw - 8));
    E.pill.style.top = top + 'px'; E.pill.style.left = left + 'px';
  }

  function build() {
    if (host) return;
    host = document.createElement('div');
    host.id = 'tpx3-host';
    host.style.cssText = 'all:initial;position:static;-webkit-text-size-adjust:100%;text-size-adjust:100%;';
    root = host.attachShadow({ mode: 'open' });
    root.innerHTML = '<style>' + UI_CSS + '</style><style class="oc"></style>' +
      '<div class="ov' + (APP ? ' app' : '') + '" role="dialog" aria-label="발췌 꾸미기">' +
      '<header class="top"><div class="logo"' + (Object.keys(THEMES).length ? ' style="margin-right:10px"' : '') + '>발췌</div>' +
      (Object.keys(THEMES).length ? '<button class="thb" data-a="theme" title="기본 ↔ 프라이빗 디자인">' + THEMES[Object.keys(THEMES)[0]].label + '</button>' : '') +
      '<span class="zm"><button data-a="zout" aria-label="축소">\u2212</button><button class="zv" data-a="zfit" title="화면에 맞추기">맞춤</button><button data-a="zin" aria-label="확대">+</button></span>' +
      '<button class="ico" data-a="undo" aria-label="되돌리기" title="되돌리기 (Ctrl+Z)" disabled>' + I.undo + '</button><button class="ico" data-a="redo" aria-label="다시하기" title="다시하기 (Ctrl+Shift+Z)" style="margin-right:6px" disabled>' + I.redo + '</button>' +
      '<button class="btn" data-a="copyimg">' + I.copy + '<span class="bt">이미지 </span>복사</button>' +
      '<button class="btn pri" data-a="save">' + I.save + '저장</button>' +
      '<button class="ico" data-a="close" aria-label="닫기">' + I.x + '</button></header>' +
      '<div class="main"><section class="stage"><div class="pvw"><div class="pv"></div></div><button class="hidn" data-a="unhide" style="display:none"></button><div class="hint">누르면 같은 종류 전체, 드래그하면 고른 글자만, 더블클릭하면 글 고치기</div><div class="tb"></div><div class="hdl"><button class="drag" aria-label="옮기기" title="끌어서 옮기기">' + I.grip + '</button><button class="eye" aria-label="숨기기" title="이 문단 빼기">' + I.eye + '</button><button class="cut" aria-label="나누기" title="여기서 다음 장으로 나누기">' + I.cut + '</button><button class="pho" aria-label="사진 넣기" title="이 문단 아래에 사진 넣기">' + I.photo + '</button><button class="join" aria-label="위 문단과 합치기" title="위 문단과 합치기">' + I.join + '</button></div><div class="dropl"></div><div class="crh hy" title="끌어서 높이 자르기"></div><div class="crh hx" title="끌어서 너비 자르기"></div></section><div class="split" title="끌어서 미리보기 크기 조절"><i></i></div>' +
      '<aside class="side"><nav class="tabs rail">' + railHtml() + '</nav><div class="sbody">' +
      '<div class="pane p-text"></div><div class="pane p-chars"></div><div class="pane p-style"></div><div class="sub"></div></div></aside></div></div>' +
      '<div class="pop"></div><div class="pop cpk"></div><div class="toast"></div><button class="pill">발췌</button>';
    var q = function (s) { return root.querySelector(s); };
    E = { zv: q('.zv'), undo: q('[data-a="undo"]'), redo: q('[data-a="redo"]'), hidn: q('.hidn'), hdl: q('.hdl'), dropl: q('.dropl'), ov: q('.ov'), stage: q('.stage'), pvw: q('.pvw'), pv: q('.pv'), tb: q('.tb'), tabs: q('.tabs'), text: q('.p-text'), chars: q('.p-chars'), style: q('.p-style'), sub: q('.sub'), pop: q('.pop:not(.cpk)'), cp: q('.cpk'), toast: q('.toast'), pill: q('.pill') };
    cssEl = q('.oc');
    E.thb = q('.thb');
    (document.body || document.documentElement).appendChild(host);
    root.addEventListener('click', cpCapture, true);
    root.addEventListener('click', onClick);
    root.addEventListener('input', onInput);
    root.addEventListener('change', onChange);
    root.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && e.target.hasAttribute && (e.target.hasAttribute('data-stepv') || e.target.hasAttribute('data-cphex'))) e.target.blur();
      if (e.key === 'Enter' && e.target.hasAttribute && e.target.hasAttribute('data-whonew')) { var v = e.target.value.trim(); if (v) setWho(v); }
      e.stopPropagation();
    });
    root.addEventListener('keyup', function (e) { e.stopPropagation(); });
    root.addEventListener('keypress', function (e) { e.stopPropagation(); });
    E.tb.addEventListener('mousedown', function (e) { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
    E.cp.addEventListener('mousedown', function (e) { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
    E.pop.addEventListener('mousedown', function (e) { if (e.target.tagName !== 'INPUT' && e.target.tagName !== 'LABEL') e.preventDefault(); });
    var pvUp = function (e) { var tg = e.target; if (e.detail > 1) return; setTimeout(function () { if (!E.ed) pick(tg); }, 10); };
    E.pv.addEventListener('mouseup', pvUp);
    E.pv.addEventListener('dblclick', function (e) { openEditor(e.target); });
    E.pv.addEventListener('mousemove', function (e) { if (!dragI) showHdl(e.target.closest && e.target.closest('[data-blk]')); });
    E.stage.addEventListener('mouseleave', function () { if (!dragI) E.hdl.classList.remove('on'); });
    E.hdl.querySelector('.pho').addEventListener('click', function () {
      var i = E.hdl.getAttribute('data-i'); if (i == null) return;
      var after = i.charAt(0) === 'p' ? (imgById(i) || { after: -1 }).after : +i;
      pickFile('image/*', function (f) {
        resizeImage(f, 1400, false, function (src, w, h) {
          var id = Date.now() % 1000000000; IMGSRC[id] = src;
          var at = IMGS.length;
          if (i.charAt(0) === 'p') at = IMGS.indexOf(imgById(i)) + 1;
          IMGS.splice(at, 0, { id: id, after: after, w: w, h: h, size: 'full', zoom: 100, px: 50, py: 50, r: 8, cap: '' });
          hideTb(); changed(false); toast('사진을 넣었어요. 누르면 크기·위치를 바꿀 수 있어요');
        });
      });
    });
    E.hdl.querySelector('.eye').addEventListener('click', function () {
      var i = E.hdl.getAttribute('data-i'); if (i == null) return;
      if (i.charAt(0) === 'p') { var dm = imgById(i); if (dm) IMGS.splice(IMGS.indexOf(dm), 1); hideTb(); changed(false); toast('사진을 뺐어요. Ctrl+Z로 되살려요'); return; }
      OV[i] = OV[i] || {}; OV[i].hide = true; hideTb(); changed(false); toast('문단을 뺐어요. 아래 ‘다시 보이기’로 되살려요');
    });
    E.hdl.querySelector('.join').addEventListener('click', function () {
      var i = E.hdl.getAttribute('data-i'); if (i == null || i.charAt(0) === 'p') return;
      var it = itemsNow()[+i]; if (!it) return;
      if (it.joined) { it.joined.forEach(function (j) { if (OV[j]) delete OV[j].join; }); toast('다시 나눴어요'); }
      else { OV[i] = OV[i] || {}; OV[i].join = true; toast('위 문단과 합쳤어요. 같은 버튼으로 다시 나눠요'); }
      hideTb(); changed(false);
    });
    E.hdl.querySelector('.drag').addEventListener('pointerdown', startDrag);
    var spl = root.querySelector('.split');
    spl.addEventListener('pointerdown', function (e) {
      e.preventDefault(); spl.setPointerCapture(e.pointerId); spl.classList.add('on');
      var top = E.stage.getBoundingClientRect().top, mainH = E.stage.parentNode.getBoundingClientRect().height;
      var mv = function (ev) { var h = Math.max(120, Math.min(mainH - 150, ev.clientY - top)); E.stage.style.flexBasis = h + 'px'; S.ui.split = Math.round(h / mainH * 100); if (SEL) placeTb(); };
      var up = function () { spl.classList.remove('on'); spl.removeEventListener('pointermove', mv); spl.removeEventListener('pointerup', up); spl.removeEventListener('pointercancel', up); save(); if (SEL) restoreSelQuiet(); };
      spl.addEventListener('pointermove', mv); spl.addEventListener('pointerup', up); spl.addEventListener('pointercancel', up);
    });
    spl.addEventListener('dblclick', function () { S.ui.split = (S.ui.split || 40) > 55 ? 40 : 70; applySplit(); save(); });
    E.crb = root.querySelector('.crh.hy'); E.crr = root.querySelector('.crh.hx');
    E.crb.addEventListener('pointerdown', function (e) { cropDrag(e, 'y'); });
    E.crr.addEventListener('pointerdown', function (e) { cropDrag(e, 'x'); });
    E.hdl.querySelector('.cut').addEventListener('click', function () {
      var i = E.hdl.getAttribute('data-i'); if (i == null) return;
      OV[i] = OV[i] || {};
      if (OV[i].brk) { delete OV[i].brk; toast('나눈 곳을 합쳤어요'); } else { OV[i].brk = true; toast('이 문단부터 다음 장으로 넘겼어요'); }
      hideTb(); changed(false);
    });
    var tch = null;
    E.pv.addEventListener('touchstart', function (e) { var t0 = e.touches[0]; tch = { x: t0.clientX, y: t0.clientY, sc: E.stage.scrollTop, mv: false }; }, { passive: true });
    E.pv.addEventListener('touchmove', function (e) { if (!tch) return; var t0 = e.touches[0]; if (Math.abs(t0.clientX - tch.x) > 8 || Math.abs(t0.clientY - tch.y) > 8) tch.mv = true; }, { passive: true });
    E.pv.addEventListener('touchend', function (e) {
      var moved = !tch || tch.mv || Math.abs(E.stage.scrollTop - tch.sc) > 2; tch = null;
      if (moved) { var ss = selObj(); if (!(ss && !ss.isCollapsed)) return; }
      pvUp(e);
    });
    var selT;
    document.addEventListener('selectionchange', function () {
      if (!cpTouch() || !E.ov || !E.ov.classList.contains('on') || E.ed) return;
      clearTimeout(selT);
      selT = setTimeout(function () {
        var ss = selObj(); if (!ss || ss.isCollapsed || !ss.rangeCount) return;
        var rr = ss.getRangeAt(0), n = elOf(rr.commonAncestorContainer);
        if (!n || !E.pv.contains(n) && !(n.contains && n.contains(E.pv))) return;
        pick(null);
      }, 280);
    });
    E.stage.addEventListener('mousedown', function (e) { if (!E.pv.contains(e.target) && !E.tb.contains(e.target) && !(e.target.classList && e.target.classList.contains('crh'))) hideTb(); });
    E.stage.addEventListener('scroll', function () { if (SEL) restoreSelQuiet(); });
    var pinch = null, imgG = null;
    var imgPts = {};
    E.pv.addEventListener('pointerdown', function (e) {
      var el = e.target.closest && e.target.closest('.pimg');
      if (!el || !SEL || SEL.k !== 'img' || el.getAttribute('data-i') !== SEL.i) return;
      var m = imgById(SEL.i); if (!m) return;
      e.preventDefault();
      imgPts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var ids = Object.keys(imgPts), r = el.getBoundingClientRect();
      if (ids.length === 2) { var a0 = imgPts[ids[0]], b0 = imgPts[ids[1]]; imgG = { pinch: true, d: Math.hypot(a0.x - b0.x, a0.y - b0.y) || 1, z: m.zoom || 100, m: m, el: el }; }
      else imgG = { x: e.clientX, y: e.clientY, px: m.px == null ? 50 : m.px, py: m.py == null ? 50 : m.py, w: r.width, h: r.height, m: m, el: el };
    });
    window.addEventListener('pointermove', function (e) {
      if (!imgG || !imgPts[e.pointerId]) return;
      imgPts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var m = imgG.m, z = imgSizePct(m) / 100;
      if (imgG.pinch) {
        var ids = Object.keys(imgPts); if (ids.length < 2) return;
        var a1 = imgPts[ids[0]], b1 = imgPts[ids[1]];
        m.zoom = Math.round(Math.max(100, Math.min(400, imgG.z * Math.hypot(a1.x - b1.x, a1.y - b1.y) / imgG.d)));
        imgG.el.style.backgroundSize = round(imgSizePct(m), 2) + '% auto';
        return;
      }
      var ex = imgG.w * (z - 1), ey = imgG.w * z * (m.h / m.w) - imgG.h;
      if (ex > 0) m.px = Math.max(0, Math.min(100, round(imgG.px - (e.clientX - imgG.x) / ex * 100, 1)));
      if (ey > 0) m.py = Math.max(0, Math.min(100, round(imgG.py - (e.clientY - imgG.y) / ey * 100, 1)));
      imgG.el.style.backgroundPosition = m.px + '% ' + m.py + '%';
    });
    var imgEnd = function (e) {
      if (!imgPts[e.pointerId]) return;
      delete imgPts[e.pointerId];
      if (!Object.keys(imgPts).length && imgG) { imgG = null; changed(false); if (SEL && SEL.k === 'img') { restoreSel(); showImgTb(); } }
    };
    window.addEventListener('pointerup', imgEnd); window.addEventListener('pointercancel', imgEnd);
    E.pv.addEventListener('wheel', function (e) {
      var el = e.target.closest && e.target.closest('.pimg');
      if (!el || !SEL || SEL.k !== 'img' || el.getAttribute('data-i') !== SEL.i) return;
      var m = imgById(SEL.i); if (!m) return;
      e.preventDefault();
      m.zoom = Math.max(100, Math.min(400, (m.zoom || 100) + (e.deltaY < 0 ? 10 : -10)));
      if (m.zoom === 100) { m.px = 50; m.py = 50; }
      el.style.backgroundSize = round(imgSizePct(m), 2) + '% auto'; el.style.backgroundPosition = (m.px == null ? 50 : m.px) + '% ' + (m.py == null ? 50 : m.py) + '%';
      clearTimeout(E._wt); E._wt = setTimeout(function () { changed(false); restoreSel(); showImgTb(); }, 250);
    }, { passive: false });
    var dist = function (t) { var dx = t[0].clientX - t[1].clientX, dy = t[0].clientY - t[1].clientY; return Math.sqrt(dx * dx + dy * dy); };
    E.stage.addEventListener('touchstart', function (e) { if (e.touches.length === 2) pinch = { d: dist(e.touches), z: S.ui.zoom || fitK() * 100 }; }, { passive: true });
    E.stage.addEventListener('touchmove', function (e) {
      if (!pinch || e.touches.length !== 2 || imgG) return;
      e.preventDefault();
      S.ui.zoom = Math.round(Math.max(30, Math.min(250, pinch.z * dist(e.touches) / pinch.d)));
      fitPreview();
    }, { passive: false });
    E.stage.addEventListener('touchend', function () { if (pinch) { pinch = null; save(); } });
    E.pill.addEventListener('mousedown', function (e) { e.preventDefault(); });
    E.pill.addEventListener('click', function () { openPanel(lastSel); });
    window.addEventListener('resize', function () { if (E.ov.classList.contains('on')) { applySplit(); fitPreview(); if (SEL) restoreSelQuiet(); } });
    document.addEventListener('keydown', function (e) {
      if (!E.ov.classList.contains('on')) return;
      var ae = root.activeElement;
      var typing = ae && /INPUT|TEXTAREA/.test(ae.tagName);
      if ((e.ctrlKey || e.metaKey) && !typing) {
        var key = e.key.toLowerCase();
        if (key === 'z' && !e.shiftKey) { e.preventDefault(); e.stopPropagation(); undo(); return; }
        if ((key === 'z' && e.shiftKey) || key === 'y') { e.preventDefault(); e.stopPropagation(); redo(); return; }
        if (key === 's') { e.preventDefault(); e.stopPropagation(); exportImage('save'); return; }
        if (key === 'c') { var cs = selObj(); if (!cs || cs.isCollapsed) { e.preventDefault(); e.stopPropagation(); exportImage('copyimg'); } return; }
      }
      if (/^[1-9]$/.test(e.key) && SEL && SEL.mode === 'kind' && SEL.k !== 'img' && SEL.i != null && !(ae && /INPUT|TEXTAREA/.test(ae.tagName))) {
        var nl = speakerList(), nn = nl[+e.key - 1];
        if (nn) { e.preventDefault(); e.stopPropagation(); setWho(nn); }
        return;
      }
      if (e.key !== 'Escape') return;
      if (E.ed) { closeEditor(false); return; }
      if (E.pop.classList.contains('on')) hidePop(); else if (SEL) hideTb(); else if (curSub) doAction('subback'); else closePanel();
    }, true);
    if (window.__TPX_OPEN_ON_LOAD__) openPanel(window.__TPX_OPEN_ON_LOAD__);
  }
  /* ---------- 미리보기에서 바로 고치기 ---------- */
  function openEditor(target) {
    var el = target.closest && target.closest('[data-i]');
    var hk = target.closest && target.closest('.h-title,.h-sub,.h-header,.h-footer');
    hideTb();
    try { selObj().removeAllRanges(); } catch (e) {}
    if (hk && !el) { setTab('head'); return; }
    if (!el) return;
    var it = itemsNow()[+el.getAttribute('data-i')]; if (!it) return;
    closeEditor(false);
    var lines = TEXT.replace(/\r/g, '').split('\n'), li = it.line;
    var box = el.closest('.dia,.narr,.scn,.srow,.mrow,.sline,.snarr,.sys') || el;
    var r = box.getBoundingClientRect(), sr = E.stage.getBoundingClientRect();
    var ed = document.createElement('div'); ed.className = 'edbox';
    ed.innerHTML = '<textarea></textarea><div class="eh"><span>Enter 저장 · Esc 취소 · Shift+Enter 줄바꿈</span><button class="txtb" data-edok>저장</button></div>';
    ed.style.left = Math.max(8, r.left - sr.left - 8) + 'px';
    ed.style.top = (r.top - sr.top + E.stage.scrollTop - 8) + 'px';
    ed.style.width = Math.min(E.stage.clientWidth - 16, r.width + 16) + 'px';
    E.stage.appendChild(ed);
    var ta = ed.querySelector('textarea'); ta.value = lines[li] || '';
    ta.style.height = Math.max(60, r.height + 10) + 'px';
    E.ed = { box: ed, line: li, ta: ta };
    ta.focus();
    ta.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); closeEditor(true); }
    });
    ed.querySelector('[data-edok]').addEventListener('click', function () { closeEditor(true); });
    ta.addEventListener('blur', function () { setTimeout(function () { if (E.ed && E.ed.ta === ta) closeEditor(true); }, 150); });
  }
  function closeEditor(commit) {
    var ed = E.ed; if (!ed) return;
    E.ed = null; ed.box.remove();
    if (!commit) return;
    var lines = TEXT.replace(/\r/g, '').split('\n');
    if (lines[ed.line] === ed.ta.value) return;
    var before = parse(TEXT);
    lines[ed.line] = ed.ta.value;
    TEXT = lines.join('\n');
    var after = parse(TEXT);
    if (after.length !== before.length) { OV = {}; RICH = {}; ORDER = []; IMGS = []; }
    else before.forEach(function (it, i) { if (it.line === ed.line) { for (var k in RICH) if (k.indexOf(i + ':') === 0) delete RICH[k]; } });
    if (E.ta) E.ta.value = TEXT;
    changed(false);
  }
  /* ---------- 문단 옮기기 · 숨기기 ---------- */
  var dragI = null, dropAt = null;
  function showHdl(blk) {
    if (!blk || !E.pv.contains(blk)) return;
    var page = blk.closest('.tpx-out'), r = blk.getBoundingClientRect(), pr = page.getBoundingClientRect(), sr = E.stage.getBoundingClientRect();
    var left = pr.left - sr.left - 32;
    if (left < 2) left = pr.left - sr.left + 2;
    E.hdl.style.left = left + 'px';
    E.hdl.style.top = (r.top - sr.top + E.stage.scrollTop) + 'px';
    E.hdl.setAttribute('data-i', blk.getAttribute('data-blk'));
    var cut = E.hdl.querySelector('.cut'), bi = blk.getAttribute('data-blk');
    cut.classList.toggle('on', !!(OV[bi] && OV[bi].brk));
    var jb = E.hdl.querySelector('.join'), isImg = String(bi).charAt(0) === 'p', its = isImg ? null : itemsNow(), jit = its && its[+bi];
    var firstVis = true; if (its) for (var fv = 0; fv < +bi; fv++) if (!its[fv].gone && !(OV[fv] && OV[fv].hide)) { firstVis = false; break; }
    jb.style.display = isImg || (firstVis && !(jit && jit.joined)) ? 'none' : '';
    jb.classList.toggle('on', !!(jit && jit.joined));
    jb.title = jit && jit.joined ? '합친 문단 다시 나누기' : '위 문단과 합치기';
    E.hdl.classList.add('on');
  }
  function blocks() { return Array.prototype.slice.call(E.pv.querySelectorAll('[data-blk]')); }
  function startDrag(e) {
    e.preventDefault();
    dragI = E.hdl.getAttribute('data-i'); if (dragI == null) return;
    var src = E.pv.querySelector('[data-blk="' + dragI + '"]'); if (src) src.classList.add('dragging');
    var move = function (ev) {
      var y = ev.clientY, bl = blocks(), sr = E.stage.getBoundingClientRect(), pos = bl.length, line = null;
      for (var n = 0; n < bl.length; n++) { var r = bl[n].getBoundingClientRect(); if (y < r.top + r.height / 2) { pos = n; line = r.top - 4; break; } }
      if (line === null && bl.length) line = bl[bl.length - 1].getBoundingClientRect().bottom + 2;
      dropAt = pos;
      var pr = E.pv.querySelector('.tpx-out').getBoundingClientRect();
      E.dropl.style.left = (pr.left - sr.left + S.pad * (pr.width / S.width)) + 'px';
      E.dropl.style.width = Math.max(40, pr.width - 2 * S.pad * (pr.width / S.width)) + 'px';
      E.dropl.style.top = (line - sr.top + E.stage.scrollTop) + 'px';
      E.dropl.classList.add('on');
      if (y < sr.top + 40) E.stage.scrollTop -= 12; else if (y > sr.bottom - 40) E.stage.scrollTop += 12;
    };
    var up = function () {
      document.removeEventListener('pointermove', move, true); document.removeEventListener('pointerup', up, true);
      E.dropl.classList.remove('on');
      var bl = blocks().map(function (b) { return b.getAttribute('data-blk'); }), from = bl.indexOf(dragI);
      if (dropAt != null && from >= 0 && dropAt !== from && dropAt !== from + 1 && dragI.charAt(0) === 'p') {
        var dm = imgById(dragI), prev = null;
        for (var pq = dropAt - 1; pq >= 0; pq--) if (bl[pq] !== dragI) { prev = bl[pq]; break; }
        IMGS.splice(IMGS.indexOf(dm), 1);
        if (prev && prev.charAt(0) === 'p') { var pm = imgById(prev); dm.after = pm.after; IMGS.splice(IMGS.indexOf(pm) + 1, 0, dm); }
        else {
          dm.after = prev == null ? -1 : +prev;
          var fi0 = -1; for (var fq = 0; fq < IMGS.length; fq++) if (IMGS[fq].after === dm.after) { fi0 = fq; break; }
          IMGS.splice(fi0 < 0 ? IMGS.length : fi0, 0, dm);
        }
        hideTb(); changed(false);
      } else if (dropAt != null && from >= 0 && dropAt !== from && dropAt !== from + 1) {
        var items = parse(TEXT);
        var ord = ORDER.length === items.length ? ORDER.slice() : items.map(function (it) { return it.i; });
        var target = null;
        for (var tq = dropAt; tq < bl.length; tq++) if (bl[tq].charAt(0) !== 'p' && bl[tq] !== dragI) { target = +bl[tq]; break; }
        var numeric = bl.filter(function (x) { return x.charAt(0) !== 'p'; });
        ord.splice(ord.indexOf(+dragI), 1);
        var at = target == null ? ord.length : ord.indexOf(target);
        if (target == null) { var lastVis = +numeric[numeric.length - 1]; at = ord.indexOf(lastVis) + 1; }
        ord.splice(at, 0, +dragI);
        ORDER = ord; hideTb(); changed(false);
      } else render();
      dragI = null; dropAt = null;
    };
    document.addEventListener('pointermove', move, true); document.addEventListener('pointerup', up, true);
  }
  function restoreSelQuiet() {
    var el = SEL.mode === 'kind' ? E.pv.querySelector('.sel') : null;
    if (el) { placeTb(el.getBoundingClientRect()); if (SEL.k === 'img') cropHandles(el); }
    else if (SEL.mode === 'part') { var s = selObj(); if (s && s.rangeCount) placeTb(s.getRangeAt(0).getBoundingClientRect()); }
  }

  /* ---------- 시작 ---------- */
  function start() {
    var n = 0, raw = {};
    var done = function () {
      if (++n < 5) return;
      PRESETS = parseRaw(raw.presets) || [];
      tipSeen = !!raw.tip;
      S = merge(DEFAULTS, parseRaw(raw.s));
      if (!FONTS[S.font.family]) S.font.family = 'pretendard';
      var d = parseRaw(raw.doc) || {};
      TEXT = d.text || ''; OV = d.ov || {}; RICH = d.rich || {}; ORDER = d.order || []; IMGS = d.imgs || []; IMGSRC = d.isrc || {};
      var bg = parseRaw(raw.bg); if (bg && bg.src) BGIMG = bg;
      if (document.body) build(); else document.addEventListener('DOMContentLoaded', build);
    };
    storeGet(KEY + '-s', function (v) { raw.s = v; done(); });
    storeGet(KEY + '-doc', function (v) { raw.doc = v; done(); });
    storeGet(KEY + '-bg', function (v) { raw.bg = v; done(); });
    storeGet(KEY + '-presets', function (v) { raw.presets = v; done(); });
    storeGet(KEY + '-tip', function (v) { raw.tip = v; done(); });

    var pt;
    var sched = function () { clearTimeout(pt); pt = setTimeout(updatePill, 220); };
    document.addEventListener('selectionchange', sched);
    document.addEventListener('mouseup', sched, true);
    document.addEventListener('touchend', sched, true);
    window.addEventListener('pagehide', function () { saveNow(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) saveNow(); });
    window.addEventListener('scroll', function () { if (E.pill && E.pill.classList.contains('on')) sched(); }, true);
    setInterval(function () { if (host && !document.documentElement.contains(host) && document.body) document.body.appendChild(host); }, 2000);
    try {
      if (hasChrome && chrome.runtime.onMessage) {
        chrome.runtime.onMessage.addListener(function (msg) {
          if (msg && msg.type === 'tpx-open') openPanel(pageSelection() || msg.text || '');
        });
      }
    } catch (e) {}
    try { if (typeof GM_registerMenuCommand === 'function') GM_registerMenuCommand('발췌 꾸미기 열기', function () { openPanel(); }); } catch (e) {}
  }
  window.__TPX__ = { open: function (t) { openPanel(t); }, state: function () { return S; } };
  start();
})();
