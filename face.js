/* RED LINE 共通：Face ID・指紋ログイン（入り口ページ側）。全アプリの入り口ページから読み込む */
(function () {
  var KEY = 'rl_face', LATER = 'rl_face_later', RP = location.hostname, box = null, seq = 0;
  function get(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function set(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function key(n) { return String(n || '').replace(/[\s\u3000]/g, ''); }
  function enc(b) { var s = '', u = new Uint8Array(b); for (var i = 0; i < u.length; i++) s += String.fromCharCode(u[i]); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function dec(s) { s = atob(String(s).replace(/-/g, '+').replace(/_/g, '/')); var u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  var apple = /iPhone|iPad|Macintosh/.test(navigator.userAgent), LABEL = apple ? 'Face ID' : '顔・指紋認証';
  function ready() { return window.PublicKeyCredential && PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable ? PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(function () { return false; }) : Promise.resolve(false); }
  function hide() { if (box) { box.remove(); box = null; } }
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
    document.body.appendChild(box);
  }
  window.addEventListener('message', function (e) {
    var d = e.data && e.data.rlf, src = e.source, org = e.origin, me;
    if (!d) return;
    if (!(window.RLF_TEST && org === location.origin)) { try { if (!/(^|\.)googleusercontent\.com$/.test(new URL(org).hostname)) return; } catch (x) { return; } }
    function send(o) { src.postMessage({ rlf: o }, org === 'null' ? '*' : org); }
    var my = get(KEY);
    if (d.op === 'hide') { seq++; hide(); }
    else if (d.op === 'bad') { set(KEY, null); hide(); }
    else if (d.op === 'ok') { set(KEY, { name: d.name, role: d.role }); hide(); sheetDone(); }
    else if (d.op === 'login') {
      me = ++seq;
      if (!my || (d.role === 'admin' && my.role !== 'admin')) { hide(); return; }
      ready().then(function (ok) {
        if (!ok || me !== seq) return;
        sheet(my.name + ' さん', '', LABEL + 'で入る', function () {
          return navigator.credentials.get({ publicKey: { challenge: dec(d.ch), rpId: RP, userVerification: 'required', timeout: 60000 } }).then(function (c) {
            send({ op: 'login', id: c.id, ch: d.ch, cd: enc(c.response.clientDataJSON), ad: enc(c.response.authenticatorData), sig: enc(c.response.signature) });
          });
        });
      });
    } else if (d.op === 'reg') {
      me = ++seq;
      if (d.force) send({ op: 'ack' });
      if (!d.force && my && key(my.name) === key(d.name) && (my.role === 'admin' || my.role === d.role)) return;
      if (!d.force && Date.now() - (get(LATER) || 0) < 86400000) return;
      Promise.all([ready(), crypto.subtle.digest('SHA-256', new TextEncoder().encode('redline:' + key(d.name)))]).then(function (r) {
        if (!r[0]) { if (d.force) send({ op: 'no' }); return; }
        if (me !== seq) return;
        sheet('次から' + LABEL + 'で入れるようにしますか？', 'ほかのREDLINEアプリでも使えます', LABEL + 'を登録', function () {
          return navigator.credentials.create({ publicKey: {
            challenge: dec(d.ch), rp: { id: RP, name: 'RED LINE' }, user: { id: new Uint8Array(r[1]), name: key(d.name), displayName: d.name },
            pubKeyCredParams: [{ type: 'public-key', alg: -7 }], attestation: 'none', timeout: 60000,
            authenticatorSelection: { authenticatorAttachment: 'platform', residentKey: 'required', requireResidentKey: true, userVerification: 'required' }
          } }).then(function (c) { send({ op: 'reg', id: c.id, ch: d.ch, cd: enc(c.response.clientDataJSON), ad: enc(c.response.getAuthenticatorData()), pk: enc(c.response.getPublicKey()) }); });
        }, true);
      });
    }
  });
  function sheetDone() { sheet(LABEL + 'を登録しました', '次からは顔や指紋だけで入れます', 'OK', function () { hide(); return Promise.resolve(); }); var me = box; setTimeout(function () { if (box === me) hide(); }, 4000); }
})();
