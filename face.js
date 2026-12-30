/* RED LINE 共通：Face ID・指紋ログイン（入り口ページ側）。全アプリの入り口ページから読み込む */
(function () {
  var KEY = 'rl_face', LATER = 'rl_face_later', RP = location.hostname, box = null, seq = 0, UI = 'line', autoDone = false, tkDone = false, wait = null;
  /* 新デザイン */
  /* アイコンと同じ配色（書いていないアプリは赤） */
  var K = { kosu: ['157,47,240', '#bf5cff'], meisai: ['127,196,20', '#aeee2a'], gohai: ['242,96,12', '#ff8a1f'], kanri: ['22,179,90', '#2fe07f'], gaisan: ['20,176,172', '#3fe0da'], 'dr-hyoka': ['28,110,255', '#4c9bff'], kyujin: ['232,163,23', '#ffc93c'] }[location.pathname.split('/')[1]] || ['224,53,63', '#ff4a52'];
  var LN = 'linear-gradient(90deg,#fff 0%,' + K[1] + ' 26%,rgb(' + K[0] + ') 72%,rgba(' + K[0] + ',0) 100%)';
  var ICO = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-5px;margin-right:9px"><path d="M3 8V5a2 2 0 012-2h3M16 3h3a2 2 0 012 2v3M21 16v3a2 2 0 01-2 2h-3M8 21H5a2 2 0 01-2-2v-3M8.5 9v1.5M15.5 9v1.5M12 9v4h-1M8.5 16c2 1.6 5 1.6 7 0"/></svg>';
  function get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function set(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  /* このスマホの登録：{admin:{name,id}, staff:…, driver:…} */
  function mine() { var m = get(KEY) || {}; if (m.role) { var o = {}; o[m.role] = { name: m.name, id: m.id || '' }; m = o; } return m; }
  function key(n) { return String(n || '').replace(/[\s\u3000]/g, ''); }
  function enc(b) { var s = '', u = new Uint8Array(b); for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function dec(s) { s = atob(String(s).replace(/-/g, '+').replace(/_/g, '/')); var u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  var apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent), LABEL = apple ? 'Face ID' : '顔・指紋認証';
  function ready() { return window.PublicKeyCredential && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable ? PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(function () { return false; }) : Promise.resolve(false); }
  function hide() { if (box) { box.remove(); box = null; } }
  /* 前に出した顔認証の待ちを取り消す（2つ同時には出せないため） */
  function stop() { if (wait) { try { wait.abort(); } catch (e) {} wait = null; } }
  function shown() { return new Promise(function (ok) { if (document.visibilityState !== 'hidden') return ok(); document.addEventListener('visibilitychange', function f() { if (document.visibilityState !== 'hidden') { document.removeEventListener('visibilitychange', f); ok(); } }); }); }
  function sheet(title, sub, btn, fn, later) {
    hide();
    box = document.createElement('div');
    box.id = 'rlface';
    box.style.cssText = 'position:fixed;left:12px;right:12px;bottom:calc(16px + env(safe-area-inset-bottom));z-index:9;max-width:420px;margin:0 auto;background:#17181e;border:1px solid rgba(255,90,95,.4);border-radius:18px;padding:14px;color:#fff;font-family:"Hiragino Sans","Noto Sans JP",sans-serif;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,.6)';
    var t = document.createElement('div'); t.textContent = title; t.style.cssText = 'font-weight:700;font-size:14px';
    var s = document.createElement('div'); s.textContent = sub || ''; s.style.cssText = 'font-size:12px;color:rgba(255,255,255,.6);margin:3px 0 10px;min-height:16px';
    var b = document.createElement('button'); b.textContent = btn;
    b.style.cssText = 'width:100%;border:0;border-radius:14px;padding:14px;font-weight:700;font-size:16px;color:#fff;background:linear-gradient(180deg,#ff6a6f,#e0353f 55%,#b3212d);font-family:inherit';
    b.onclick = function () { b.disabled = true; b.style.opacity = .6; fn().catch(function (e) { b.disabled = false; b.style.opacity = 1; s.textContent = e && e.name === 'NotAllowedError' ? 'キャンセルされたか、時間切れです。もう一度押してください' : 'うまくいきませんでした。パスコードで入ってください'; }); };
    box.appendChild(t); box.appendChild(s); box.appendChild(b);
    if (later) { var l = document.createElement('button'); l.textContent = 'あとで'; l.style.cssText = 'border:0;background:none;color:rgba(255,255,255,.6);padding:12px 20px 2px;font-size:14px;font-family:inherit'; l.onclick = function () { set(LATER, Date.now()); hide(); }; box.appendChild(l); }
    if (UI === 'line') {
      if (later === undefined && fn && btn !== 'OK') { /* ログイン画面の下の「Face IDで入る」 */
        box.style.cssText += ';left:0;right:0;bottom:0;max-width:none;border:0;border-radius:0;box-shadow:none;padding:16px 32px calc(12px + env(safe-area-inset-bottom));background:linear-gradient(rgba(10,10,13,0),#0a0a0d 45%)';
        t.style.display = 'none'; s.style.margin = '0'; s.style.minHeight = '0'; s.style.color = '#ff8085';
        b.innerHTML = ICO; b.appendChild(document.createTextNode(btn)); b.style.background = 'none'; b.style.fontWeight = '500'; b.style.height = '52px'; b.style.padding = '0'; b.setAttribute('aria-label', title + ' ' + btn);
      } else { box.style.borderRadius = '8px'; box.style.borderColor = 'rgba(255,255,255,.18)'; b.style.borderRadius = '6px'; b.style.background = LN + ' left bottom/100% 3px no-repeat #2a262b'; }
    }
    document.body.appendChild(box);
  }
  /* 通行証で開いている間（数秒）、何も出ないと止まって見えるので知らせる */
  var pill = null, pillAt = 0;
  function opened() { if (pill) { pill.remove(); pill = null; } }
  function opening() {
    opened(); pillAt = Date.now(); pill = document.createElement('div'); pill.setAttribute('role', 'status'); pill.textContent = '開いています…';
    pill.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:8;pointer-events:none;background:rgba(23,24,30,.96);border:1px solid rgba(255,255,255,.18);border-radius:10px;padding:14px 22px;color:#fff;font:600 15px "Hiragino Sans","Noto Sans JP",sans-serif;white-space:nowrap';
    document.body.appendChild(pill); var me = pill; setTimeout(function () { if (pill === me) opened(); }, 9000);
  }
  window.addEventListener('message', function (e) {
    var d = e.data && e.data.rlf, src = e.source, org = e.origin, me;
    if (!d) return;
    if (!(window.RLF_TEST && org === location.origin)) { try { if (!/(^|\.)googleusercontent\.com$/.test(new URL(org).hostname)) return; } catch (x) { return; } }
    function send(o) { src.postMessage({ rlf: o }, org === 'null' ? '*' : org); }
    if (pill && Date.now() - pillAt > 600) opened();
    var my = mine();
    if (d.op === 'login' || d.op === 'reg') UI = 'line';
    if (d.op === 'login' || d.op === 'hide') stop();
    if (d.op === 'hide') { seq++; hide(); }
    else if (d.op === 'bad') { if (d.role) delete my[d.role]; else my = {}; set(KEY, my); hide(); }
    else if (d.op === 'ok') { my[d.role] = { name: d.name, id: d.id || '' }; set(KEY, my); hide(); sheetDone(); }
    else if (d.op === 'login') {
      /* アプリ一覧（入口）でログインしてから10分以内なら、その通行証でそのまま入る（1回だけ） */
      var hb = null; try { hb = sessionStorage.getItem('rl_hub') === '1' ? get('rl_tk') : null; } catch (x) {}
      if (hb && hb.tk && !tkDone && hb.x > Date.now() + 5000 && (d.roles || [d.role]).indexOf(hb.r) >= 0) { tkDone = true; hide(); send({ op: 'login', role: hb.r, ch: d.ch, tk: hb.tk }); opening(); return; }
      me = ++seq;
      var rl = (d.roles || [d.role]).filter(function (x) { return my[x]; })[0];
      if (!rl) { hide(); return; }
      var allow = Object.keys(my).length > 1 && my[rl].id ? [{ type: 'public-key', id: dec(my[rl].id) }] : [];
      ready().then(function (ok) {
        if (!ok || me !== seq) return;
        var go = function () {
          stop(); var w = wait = window.AbortController ? new AbortController() : null;
          return navigator.credentials.get({ signal: w ? w.signal : undefined, publicKey: { challenge: dec(d.ch), rpId: RP, allowCredentials: allow, userVerification: 'required', timeout: 60000 } }).then(function (c) {
            if (wait === w) wait = null;
            if (me !== seq) return;
            send({ op: 'login', role: rl, id: c.id, ch: d.ch, cd: enc(c.response.clientDataJSON), ad: enc(c.response.authenticatorData), sig: enc(c.response.signature) });
          });
        };
        sheet(my[rl].name + ' さん', '', LABEL + 'で入る', go);
        /* アプリを開いたときの1回だけ、ボタンを押さなくても自動で出す。やめたとき・出せないときは、ボタンかパスコードで入る（ログアウト後は自動で出さない） */
        if (!autoDone) { autoDone = true; shown().then(function () { if (me === seq) go().catch(function () {}); }); }
      });
    } else if (d.op === 'reg') {
      me = ++seq;
      if (d.force) send({ op: 'ack' });
      if (!d.force && [my.admin, my[d.role]].some(function (x) { return x && key(x.name) === key(d.name); })) return;
      if (!d.force && Date.now() - (get(LATER) || 0) < 86400000) return;
      Promise.all([ready(), crypto.subtle.digest('SHA-256', new TextEncoder().encode('redline:' + key(d.name) + (d.role === 'admin' ? '' : ':' + d.role)))]).then(function next(r) {
        if (!r[0]) { if (d.force) send({ op: 'no' }); return; }
        if (me !== seq) return;
        if (document.getElementById('ps')) { setTimeout(function () { next(r); }, 1000); return; } /* お知らせの案内が閉じるのを待つ */
        sheet('次から' + LABEL + 'で入れるようにしますか？', d.role === 'guest' ? '' : 'ほかのREDLINEアプリでも使えます', LABEL + 'を登録', function () {
          return navigator.credentials.create({ publicKey: {
            challenge: dec(d.ch), rp: { id: RP, name: 'RED LINE' }, user: { id: new Uint8Array(r[1]), name: key(d.name) + ({ admin: '', staff: '（評価・記録）', driver: '（ドライバー）' }[d.role] || ''), displayName: d.name },
            pubKeyCredParams: [{ type: 'public-key', alg: -7 }], attestation: 'none', timeout: 60000,
            authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'required', requireResidentKey: true, userVerification: 'required' }
          } }).then(function (c) { send({ op: 'reg', id: c.id, ch: d.ch, cd: enc(c.response.clientDataJSON), ad: enc(c.response.getAuthenticatorData()), pk: enc(c.response.getPublicKey()) }); });
        }, true);
      });
    }
  });
  function sheetDone() { sheet(LABEL + 'を登録しました', '次からは顔や指紋だけで入れます', 'OK', function () { hide(); return Promise.resolve(); }); var me = box; setTimeout(function () { if (box === me) hide(); }, 4000); }
})();
