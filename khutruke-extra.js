/* Khutruke 2.0 extras: app lock, status-bar colour match, smarter receipt store names.
   Loaded before the app so the lock screen appears before any money is visible. */
(function () {
  'use strict';
  var NAVY = '#0F2140', SKY = '#5AA9FF', INK = '#0E1A2E', MUTED = '#66738A', LINE = '#E2E7EF';
  var FONT = 'PlusJakartaSans_600SemiBold, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';

  function css(el, s) { el.style.cssText = s; return el; }
  function h(tag, style, text) { var e = document.createElement(tag); if (style) css(e, style); if (text != null) e.textContent = text; return e; }

  /* ------------------------------------------------------------------ */
  /* 1. Top of the screen: keep the status-bar area the same colour as   */
  /*    the screen under it, so iOS does not draw a hazy band there.     */
  /* ------------------------------------------------------------------ */
  var probe = null, lastTop = '';
  function safeTop() {
    if (!probe) { probe = h('div', 'position:fixed;top:0;left:0;width:0;height:env(safe-area-inset-top);visibility:hidden;pointer-events:none'); document.body.appendChild(probe); }
    return probe.offsetHeight || 0;
  }
  function solidBg(el) {
    for (; el && el !== document.documentElement; el = el.parentElement) {
      var c = getComputedStyle(el).backgroundColor;
      var m = /rgba?\(([^)]+)\)/.exec(c);
      if (!m) continue;
      var p = m[1].split(',').map(function (x) { return parseFloat(x); });
      if (p.length < 4 || p[3] >= 0.95) return 'rgb(' + p[0] + ',' + p[1] + ',' + p[2] + ')';
    }
    return null;
  }
  function syncTop() {
    try {
      var y = safeTop() + 2, x = Math.round(window.innerWidth / 2);
      var el = document.elementFromPoint(x, y) || document.elementFromPoint(4, y);
      var c = solidBg(el);
      if (!c || c === lastTop) return;
      lastTop = c;
      document.documentElement.style.backgroundColor = c;
      document.body.style.backgroundColor = c;
      var metas = document.querySelectorAll('meta[name="theme-color"]');
      for (var i = 0; i < metas.length; i++) { metas[i].setAttribute('content', c); metas[i].removeAttribute('media'); }
    } catch (e) {}
  }

  /* ------------------------------------------------------------------ */
  /* 2. App lock (4-digit PIN, optional Face ID)                         */
  /* ------------------------------------------------------------------ */
  var KEY = 'khutruke-lock', HIDDEN_AT = 'khutruke-hidden-at';
  function cfg() { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } }
  function save(c) { try { if (c) localStorage.setItem(KEY, JSON.stringify(c)); else localStorage.removeItem(KEY); } catch (e) {} }
  function isOn() { var c = cfg(); return !!(c && c.hash); }

  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); }
  function b64(buf) { return btoa(String.fromCharCode.apply(null, new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  function unb64(s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function rand(n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return a; }
  function hashPin(pin, salt) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(salt + ':' + pin)).then(hex);
  }
  function checkPin(pin) { var c = cfg(); if (!c) return Promise.resolve(false); return hashPin(pin, c.salt).then(function (x) { return x === c.hash; }); }

  function faceIdAvailable() {
    try {
      if (!window.PublicKeyCredential || !PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable) return Promise.resolve(false);
      return PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(function () { return false; });
    } catch (e) { return Promise.resolve(false); }
  }
  function faceIdRegister() {
    return navigator.credentials.create({ publicKey: {
      challenge: rand(32), rp: { name: 'Khutruke' },
      user: { id: rand(16), name: 'khutruke', displayName: 'Khutruke' },
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
      timeout: 60000, attestation: 'none'
    } }).then(function (cred) { return b64(cred.rawId); });
  }
  function faceIdCheck(id) {
    return navigator.credentials.get({ publicKey: {
      challenge: rand(32), allowCredentials: [{ type: 'public-key', id: unb64(id), transports: ['internal'] }],
      userVerification: 'required', timeout: 60000
    } }).then(function (a) { return !!a; });
  }

  var SHEET_Z = 2147483600, LOCK_Z = 2147483647;

  /* A PIN pad. opts: {title, subtitle, dark, onPin(pin) -> Promise<bool|string>, extra: [{label, onClick}]} */
  function pinPad(root, opts) {
    var dark = !!opts.dark, fg = dark ? '#FFFFFF' : INK, sub = dark ? '#9DAAC2' : MUTED;
    var entered = '', busy = false;
    var wrap = h('div', 'display:flex;flex-direction:column;align-items:center;width:100%;max-width:340px;margin:0 auto;font-family:' + FONT + ';-webkit-user-select:none;user-select:none');
    var icon = h('div', 'width:64px;height:64px;border-radius:20px;background:' + (dark ? 'rgba(90,169,255,.14)' : '#E1EEFF') + ';display:flex;align-items:center;justify-content:center;margin-bottom:18px');
    icon.innerHTML = '<svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="' + SKY + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
    var title = h('div', 'font-size:22px;font-weight:700;color:' + fg + ';text-align:center', opts.title);
    var subtitle = h('div', 'font-size:15px;color:' + sub + ';margin-top:6px;text-align:center;min-height:20px', opts.subtitle || '');
    var dots = h('div', 'display:flex;gap:18px;margin:26px 0 30px');
    var dotEls = [];
    for (var i = 0; i < 4; i++) { var d = h('div', 'width:14px;height:14px;border-radius:7px;border:2px solid ' + (dark ? '#5C6F92' : '#A3ADBD') + ';transition:background .12s'); dotEls.push(d); dots.appendChild(d); }
    function paint() { dotEls.forEach(function (d, i) { var on = i < entered.length; d.style.background = on ? SKY : 'transparent'; d.style.borderColor = on ? SKY : (dark ? '#5C6F92' : '#A3ADBD'); }); }
    function shake(msg) {
      subtitle.textContent = msg; subtitle.style.color = '#FF6B70';
      dots.animate && dots.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-10px)' }, { transform: 'translateX(10px)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(0)' }], { duration: 320 });
      try { navigator.vibrate && navigator.vibrate(120); } catch (e) {}
    }
    function press(k) {
      if (busy) return;
      if (k === 'del') { entered = entered.slice(0, -1); paint(); return; }
      if (entered.length >= 4) return;
      entered += k; paint();
      if (entered.length === 4) {
        busy = true; var pin = entered;
        setTimeout(function () {
          Promise.resolve(opts.onPin(pin)).then(function (r) {
            busy = false;
            if (r === true) return;
            entered = ''; paint();
            if (typeof r === 'string') { if (r.charAt(0) === '!') shake(r.slice(1)); else { subtitle.textContent = r; subtitle.style.color = sub; } }
          });
        }, 90);
      }
    }
    var grid = h('div', 'display:grid;grid-template-columns:repeat(3,76px);gap:16px 26px;justify-content:center');
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].forEach(function (k) {
      if (!k) { grid.appendChild(h('div')); return; }
      var b = h('button', 'width:76px;height:76px;border-radius:38px;border:0;font-family:inherit;font-size:28px;font-weight:600;color:' + fg + ';background:' + (k === 'del' ? 'transparent' : (dark ? 'rgba(255,255,255,.08)' : '#E9EDF4')) + ';display:flex;align-items:center;justify-content:center;touch-action:manipulation;cursor:pointer');
      b.type = 'button';
      if (k === 'del') { b.setAttribute('aria-label', 'Delete'); b.innerHTML = '<svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="' + fg + '" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 5H9l-6 7 6 7h12z"/><path d="M17 9l-6 6M11 9l6 6"/></svg>'; }
      else b.textContent = k;
      b.addEventListener('pointerdown', function () { b.style.opacity = '.55'; });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { b.addEventListener(ev, function () { b.style.opacity = '1'; }); });
      b.addEventListener('click', function () { press(k); });
      grid.appendChild(b);
    });
    var extra = h('div', 'display:flex;flex-direction:column;align-items:center;gap:6px;margin-top:22px;min-height:44px');
    (opts.extra || []).forEach(function (x) {
      var a = h('button', 'background:none;border:0;font-family:inherit;font-size:16px;font-weight:600;color:' + SKY + ';padding:8px 14px;cursor:pointer', x.label);
      a.type = 'button'; a.addEventListener('click', x.onClick); extra.appendChild(a);
    });
    wrap.appendChild(icon); wrap.appendChild(title); wrap.appendChild(subtitle); wrap.appendChild(dots); wrap.appendChild(grid); wrap.appendChild(extra);
    root.appendChild(wrap);
    function onKey(e) { if (/^[0-9]$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('del'); }
    document.addEventListener('keydown', onKey);
    return { setSubtitle: function (t) { subtitle.textContent = t; subtitle.style.color = sub; }, destroy: function () { document.removeEventListener('keydown', onKey); } };
  }

  /* ---- the lock screen ---- */
  var lockEl = null, failCount = 0, waitUntil = 0;
  function showLock() {
    if (lockEl || !isOn()) return;
    var c = cfg();
    lockEl = h('div', 'position:fixed;inset:0;z-index:' + LOCK_Z + ';background:' + NAVY + ';display:flex;align-items:center;justify-content:center;padding:calc(env(safe-area-inset-top) + 20px) 20px calc(env(safe-area-inset-bottom) + 20px);overflow:auto');
    lockEl.setAttribute('role', 'dialog'); lockEl.setAttribute('aria-modal', 'true'); lockEl.setAttribute('aria-label', 'Khutruke is locked');
    var extra = [];
    if (c.faceId) extra.push({ label: 'Use Face ID', onClick: tryFaceId });
    extra.push({ label: 'Forgot PIN?', onClick: forgot });
    var pad = pinPad(lockEl, {
      dark: true, title: 'Khutruke is locked', subtitle: 'Enter your 4-digit PIN', extra: extra,
      onPin: function (pin) {
        var now = Date.now();
        if (now < waitUntil) return '!Too many tries. Wait ' + Math.ceil((waitUntil - now) / 1000) + ' seconds.';
        return checkPin(pin).then(function (ok) {
          if (ok) { failCount = 0; unlock(); return true; }
          failCount++;
          if (failCount >= 5) { waitUntil = Date.now() + 30000; failCount = 0; return '!Too many tries. Wait 30 seconds.'; }
          return '!Wrong PIN. Try again.';
        });
      }
    });
    lockEl._pad = pad;
    document.body.appendChild(lockEl);
    syncTop();
  }
  function unlock() {
    if (!lockEl) return;
    var el = lockEl; lockEl = null;
    try { el._pad.destroy(); } catch (e) {}
    el.style.transition = 'opacity .22s'; el.style.opacity = '0';
    setTimeout(function () { el.remove(); lastTop = ''; syncTop(); }, 230);
  }
  function tryFaceId() {
    var c = cfg(); if (!c || !c.faceId) return;
    faceIdCheck(c.faceId).then(function (ok) { if (ok) unlock(); }).catch(function () { lockEl && lockEl._pad.setSubtitle('Face ID did not work. Enter your PIN.'); });
  }
  function forgot() {
    sheet(function (body, close) {
      body.appendChild(h('div', 'font-size:20px;font-weight:700;color:' + INK, 'Forgot your PIN?'));
      body.appendChild(h('div', 'font-size:15px;line-height:1.5;color:' + MUTED + ';margin:10px 0 18px', 'Your PIN keeps your money records private, so it cannot be recovered. The only way in is to reset Khutruke. This deletes everything saved in the app on this phone. A backup file you exported before can be imported again after the reset.'));
      body.appendChild(h('div', 'font-size:14px;font-weight:600;color:' + INK + ';margin-bottom:6px', 'Type RESET to confirm'));
      var input = h('input', 'width:100%;box-sizing:border-box;border:1.5px solid ' + LINE + ';border-radius:14px;padding:14px;font-size:17px;font-family:inherit;color:' + INK);
      input.autocapitalize = 'characters'; input.autocomplete = 'off'; input.spellcheck = false;
      body.appendChild(input);
      var go = button('Reset Khutruke and delete data', '#DC2626', '#fff');
      go.style.marginTop = '16px'; go.disabled = true; go.style.opacity = '.4';
      input.addEventListener('input', function () { var ok = input.value.trim().toUpperCase() === 'RESET'; go.disabled = !ok; go.style.opacity = ok ? '1' : '.4'; });
      go.addEventListener('click', function () {
        try { localStorage.removeItem(KEY); localStorage.removeItem('khutruke-data-v1'); } catch (e) {}
        try { var r = indexedDB.deleteDatabase('khutruke'); r.onsuccess = r.onerror = r.onblocked = function () { location.reload(); }; } catch (e) { location.reload(); }
        setTimeout(function () { location.reload(); }, 1500);
      });
      body.appendChild(go);
      var cancel = button('Cancel', '#E9EDF4', INK); cancel.style.marginTop = '10px'; cancel.addEventListener('click', close); body.appendChild(cancel);
    }, LOCK_Z);
  }

  /* ---- bottom sheet used by Settings ---- */
  function button(label, bg, fg) {
    var b = h('button', 'width:100%;border:0;border-radius:999px;padding:16px;font-family:inherit;font-size:17px;font-weight:700;background:' + bg + ';color:' + fg + ';cursor:pointer;touch-action:manipulation', label);
    b.type = 'button'; return b;
  }
  function sheet(build, z) {
    var bg = h('div', 'position:fixed;inset:0;z-index:' + (z || SHEET_Z) + ';background:rgba(10,12,16,.55);display:flex;align-items:flex-end;justify-content:center;font-family:' + FONT);
    var card = h('div', 'background:#fff;width:100%;max-width:520px;border-radius:28px 28px 0 0;padding:22px 22px calc(env(safe-area-inset-bottom) + 22px);box-sizing:border-box;max-height:92vh;overflow:auto;transform:translateY(30px);opacity:0;transition:transform .22s ease,opacity .22s ease');
    bg.appendChild(card);
    function close() { card.style.transform = 'translateY(30px)'; card.style.opacity = '0'; bg.style.transition = 'opacity .2s'; bg.style.opacity = '0'; setTimeout(function () { bg.remove(); refreshRow(); }, 210); }
    bg.addEventListener('click', function (e) { if (e.target === bg) close(); });
    build(card, close);
    document.body.appendChild(bg);
    requestAnimationFrame(function () { card.style.transform = 'none'; card.style.opacity = '1'; });
    return close;
  }
  function fullPad(title, subtitle, onPin) {
    var bg = h('div', 'position:fixed;inset:0;z-index:' + (SHEET_Z + 10) + ';background:#F3F5F9;display:flex;align-items:center;justify-content:center;padding:calc(env(safe-area-inset-top) + 20px) 20px calc(env(safe-area-inset-bottom) + 20px);overflow:auto');
    var pad;
    function close() { try { pad.destroy(); } catch (e) {} bg.remove(); refreshRow(); }
    pad = pinPad(bg, { title: title, subtitle: subtitle, onPin: function (p) { return onPin(p, close, pad); }, extra: [{ label: 'Cancel', onClick: close }] });
    document.body.appendChild(bg);
    return close;
  }

  function setNewPin(after) {
    var first = null;
    fullPad('Create a PIN', 'Choose 4 digits you will remember', function (pin, close, pad) {
      if (first === null) { first = pin; return 'Enter the same 4 digits again'; }
      if (pin !== first) { first = null; return '!PINs did not match. Start again.'; }
      var salt = b64(rand(16)), old = cfg() || {};
      return hashPin(pin, salt).then(function (hash) {
        save({ salt: salt, hash: hash, faceId: old.faceId || null, after: old.after != null ? old.after : 0 });
        close(); toast('App lock is on'); after && after(); return true;
      });
    });
  }
  function confirmPin(title, then) {
    fullPad(title, 'Enter your current PIN', function (pin, close) {
      return checkPin(pin).then(function (ok) { if (!ok) return '!Wrong PIN. Try again.'; close(); then(); return true; });
    });
  }
  function toast(msg) {
    var t = h('div', 'position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 110px);transform:translateX(-50%);z-index:' + (SHEET_Z + 20) + ';background:' + NAVY + ';color:#fff;padding:12px 20px;border-radius:999px;font-family:' + FONT + ';font-size:15px;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,.2)', msg);
    document.body.appendChild(t); setTimeout(function () { t.style.transition = 'opacity .3s'; t.style.opacity = '0'; setTimeout(function () { t.remove(); }, 320); }, 1800);
  }

  function openSettings() {
    sheet(function (body, close) {
      var on = isOn(), c = cfg() || {};
      body.appendChild(h('div', 'width:40px;height:5px;border-radius:3px;background:' + LINE + ';margin:-8px auto 16px'));
      body.appendChild(h('div', 'font-size:22px;font-weight:700;color:' + INK, 'App lock'));
      body.appendChild(h('div', 'font-size:15px;line-height:1.5;color:' + MUTED + ';margin:6px 0 18px', on
        ? 'Khutruke asks for your PIN when it opens.'
        : 'Ask for a 4-digit PIN every time Khutruke opens, so nobody else can see your money.'));
      if (!on) {
        var b = button('Turn on app lock', NAVY, '#fff');
        b.addEventListener('click', function () { close(); setNewPin(); });
        body.appendChild(b);
        return;
      }
      var list = h('div', 'border:1px solid ' + LINE + ';border-radius:20px;overflow:hidden;margin-bottom:16px');
      function row(title, valueOrEl, onClick, last) {
        var r = h('div', 'display:flex;align-items:center;justify-content:space-between;gap:12px;padding:16px 16px;' + (last ? '' : 'border-bottom:1px solid ' + LINE) + ';' + (onClick ? 'cursor:pointer' : ''));
        r.appendChild(h('div', 'font-size:16px;font-weight:600;color:' + INK, title));
        if (typeof valueOrEl === 'string') r.appendChild(h('div', 'font-size:15px;color:' + MUTED, valueOrEl)); else if (valueOrEl) r.appendChild(valueOrEl);
        if (onClick) r.addEventListener('click', onClick);
        list.appendChild(r); return r;
      }
      row('Change PIN', '›', function () { close(); confirmPin('Change PIN', function () { setNewPin(); }); });
      var afterLabels = { 0: 'Right away', 60: 'After 1 minute', 300: 'After 5 minutes' };
      var cur = c.after || 0;
      var afterRow = row('Lock again', afterLabels[cur] || 'Right away', function () {
        var keys = [0, 60, 300], nx = keys[(keys.indexOf(cur) + 1) % keys.length];
        cur = nx; var cc = cfg(); cc.after = nx; save(cc); afterRow.lastChild.textContent = afterLabels[nx];
      });
      var faceHolder = row('Face ID', 'Checking…', null, true);
      faceIdAvailable().then(function (avail) {
        faceHolder.removeChild(faceHolder.lastChild);
        if (!avail) { faceHolder.appendChild(h('div', 'font-size:15px;color:' + MUTED, 'Not available')); return; }
        var sw = h('button', 'width:52px;height:32px;border-radius:16px;border:0;position:relative;cursor:pointer;transition:background .15s');
        sw.type = 'button'; sw.setAttribute('role', 'switch');
        var knob = h('div', 'position:absolute;top:3px;width:26px;height:26px;border-radius:13px;background:#fff;box-shadow:0 1px 3px rgba(0,0,0,.25);transition:left .15s');
        sw.appendChild(knob);
        function paint() { var v = !!(cfg() || {}).faceId; sw.style.background = v ? SKY : LINE; knob.style.left = v ? '23px' : '3px'; sw.setAttribute('aria-checked', String(v)); }
        paint();
        sw.addEventListener('click', function () {
          var cc = cfg();
          if (cc.faceId) { cc.faceId = null; save(cc); paint(); return; }
          faceIdRegister().then(function (id) { var c2 = cfg(); c2.faceId = id; save(c2); paint(); toast('Face ID is on'); })
            .catch(function () { toast('Face ID was not turned on'); });
        });
        faceHolder.appendChild(sw);
      });
      body.appendChild(list);
      var off = button('Turn off app lock', '#FDE3E4', '#DC2626');
      off.addEventListener('click', function () { close(); confirmPin('Turn off app lock', function () { save(null); toast('App lock is off'); }); });
      body.appendChild(off);
    });
  }
  /* Keep the "On / Off" label on the Settings row up to date. */
  function refreshRow() {
    try {
      var all = document.querySelectorAll('div');
      for (var i = 0; i < all.length; i++) {
        var el = all[i];
        if (el.childElementCount === 0 && el.textContent === 'App lock') {
          var row = el; for (var k = 0; k < 5 && row; k++) {
            row = row.parentElement;
            var v = row && Array.prototype.filter.call(row.querySelectorAll('div'), function (d) { return d.childElementCount === 0 && (d.textContent === 'On' || d.textContent === 'Off'); })[0];
            if (v) { v.textContent = isOn() ? 'On' : 'Off'; return; }
          }
        }
      }
    } catch (e) {}
  }

  /* Lock again after the app has been in the background. */
  document.addEventListener('visibilitychange', function () {
    try {
      if (document.visibilityState === 'hidden') { localStorage.setItem(HIDDEN_AT, String(Date.now())); return; }
      var c = cfg(); if (!c || !c.hash) return;
      var at = +localStorage.getItem(HIDDEN_AT) || 0;
      if (at && Date.now() - at >= (c.after || 0) * 1000) showLock();
    } catch (e) {}
  });

  /* ------------------------------------------------------------------ */
  /* 3. Receipt reader: recognise store names even when the scan has     */
  /*    small mistakes (WALMRT, Wa1mart, KR0GER ...).                    */
  /* ------------------------------------------------------------------ */
  var STORES = [
    // Groceries and big stores
    'Walmart|WALMART|WAL MART|WAL-MART|WALMART SUPERCENTER', 'Target', 'Costco|COSTCO WHOLESALE', "Sam's Club|SAMS CLUB", 'Kroger', 'Meijer', 'Aldi', 'Lidl',
    'Whole Foods Market|WHOLE FOODS', "Trader Joe's|TRADER JOES", 'Safeway', 'Publix', 'Wegmans', 'H-E-B|HEB', 'Food Lion', 'Giant Eagle', 'Giant Food|GIANT FOOD',
    'Sprouts Farmers Market|SPROUTS', 'Albertsons', 'Stop & Shop|STOP SHOP', 'ShopRite', 'Hy-Vee|HYVEE', 'Winco Foods|WINCO', 'Fred Meyer', "Ralphs", 'Vons', 'Jewel-Osco|JEWEL OSCO',
    'Piggly Wiggly', 'Harris Teeter', 'Save A Lot|SAVE-A-LOT', 'Food 4 Less|FOOD4LESS', 'Dollar General', 'Dollar Tree', 'Family Dollar', 'Five Below', 'Big Lots',
    'Patel Brothers|PATEL BROS', 'India Bazaar', 'Apna Bazar', 'H Mart|HMART', '99 Ranch Market|99 RANCH', 'Fresh Thyme|FRESH THYME MARKET', 'Marc\'s|MARCS', 'Kroger Fuel|KROGER FUEL',
    // Pharmacy and health
    'CVS Pharmacy|CVS', 'Walgreens', 'Rite Aid', 'GNC',
    // Shopping
    'Amazon', 'Best Buy', 'The Home Depot|HOME DEPOT', "Lowe's|LOWES", 'IKEA', "Kohl's|KOHLS", "Macy's|MACYS", 'TJ Maxx|TJMAXX|T.J.MAXX', 'Marshalls', 'HomeGoods|HOME GOODS', 'Ross Dress for Less|ROSS DRESS FOR LESS',
    'Old Navy', 'Gap', 'Nike', 'Adidas', 'Apple Store', 'Burlington', 'JCPenney|JC PENNEY', 'Nordstrom', 'Nordstrom Rack', 'Dick\'s Sporting Goods|DICKS SPORTING GOODS', 'Bed Bath & Beyond',
    'Staples', 'Office Depot', 'Michaels', 'Hobby Lobby', 'Joann|JO-ANN', 'Petco', 'PetSmart', 'Ulta Beauty|ULTA', 'Sephora', 'Bath & Body Works|BATH BODY WORKS', 'Victoria\'s Secret',
    'AutoZone', 'Advance Auto Parts', "O'Reilly Auto Parts|OREILLY AUTO", 'Harbor Freight', 'Menards', 'Ace Hardware', 'GameStop', 'Foot Locker', 'Academy Sports', 'Tractor Supply', 'Boost Mobile', 'T-Mobile|TMOBILE', 'Verizon', 'AT&T|ATT',
    // Fuel
    'Shell', 'ExxonMobil|EXXON', 'Mobil', 'Chevron', 'BP', 'Marathon', 'Speedway', 'Sunoco', 'Circle K', 'Valero', 'Citgo', 'Sheetz', 'Wawa', 'QuikTrip|QUIK TRIP', "Casey's|CASEYS", 'Pilot|PILOT TRAVEL CENTERS', "Love's|LOVES TRAVEL STOP", '7-Eleven|7 ELEVEN|SEVEN ELEVEN', 'Get Go|GETGO',
    // Food
    "McDonald's|MCDONALDS|MC DONALDS", 'Burger King', "Wendy's|WENDYS", 'Taco Bell', 'Chipotle|CHIPOTLE MEXICAN GRILL', 'Subway', 'Starbucks', "Dunkin'|DUNKIN|DUNKIN DONUTS", 'Pizza Hut', "Domino's|DOMINOS", "Papa John's|PAPA JOHNS",
    'Little Caesars', 'KFC', 'Popeyes', 'Chick-fil-A|CHICK FIL A', 'Panera Bread|PANERA', 'Five Guys', 'Panda Express', 'Sonic Drive-In|SONIC', "Arby's|ARBYS", 'Jimmy John\'s|JIMMY JOHNS', 'Jersey Mike\'s|JERSEY MIKES',
    "Culver's|CULVERS", 'Dairy Queen', 'Tim Hortons', 'Buffalo Wild Wings', "Applebee's|APPLEBEES", "Chili's|CHILIS", 'Olive Garden', 'Red Lobster', 'Texas Roadhouse', 'IHOP', "Denny's|DENNYS", 'Cracker Barrel',
    'Qdoba', 'Wingstop', 'Raising Cane\'s|RAISING CANES', 'Steak n Shake|STEAK N SHAKE', 'Waffle House', 'Skyline Chili', 'Bob Evans', 'Tropical Smoothie Cafe', 'Smoothie King', 'Krispy Kreme', 'Baskin-Robbins|BASKIN ROBBINS', 'Cold Stone Creamery',
    'DoorDash', 'Uber Eats|UBER EATS', 'Grubhub',
    // Travel and transport
    'Uber', 'Lyft', 'Amtrak', 'Greyhound', 'Delta Air Lines|DELTA AIR LINES', 'United Airlines|UNITED AIRLINES', 'American Airlines', 'Southwest Airlines', 'Spirit Airlines', 'Frontier Airlines', 'Marriott', 'Hilton', 'Hyatt', 'Holiday Inn', 'Airbnb',
    'AMC Theatres|AMC', 'Regal Cinemas|REGAL', 'Cinemark',
    // Nepal, Qatar, Japan
    'Bhat-Bhateni Supermarket|BHAT BHATENI|BHATBHATENI', 'Big Mart|BIGMART', 'Salesberry', 'Carrefour', 'LuLu Hypermarket|LULU HYPERMARKET|LULU', 'Al Meera|ALMEERA', 'Monoprix', 'Family Food Centre',
    'Lawson', 'FamilyMart|FAMILY MART', 'Aeon', 'Don Quijote|DON QUIJOTE', 'Uniqlo', 'Daiso'
  ].map(function (entry) {
    var parts = entry.split('|');
    return { name: parts[0], keys: parts.map(norm).filter(function (k, i, a) { return k && a.indexOf(k) === i; }) };
  });
  function norm(s) {
    return String(s).toUpperCase().replace(/&/g, ' AND ').replace(/[‘’'`.]/g, '').replace(/[^A-Z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  // Characters the scanner often confuses, mapped to the letter they usually are.
  function letters(s) { return s.replace(/0/g, 'O').replace(/1/g, 'I').replace(/\|/g, 'I').replace(/5/g, 'S').replace(/8/g, 'B').replace(/\$/g, 'S'); }
  function soft(s) { return letters(s).replace(/L/g, 'I'); }
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur = [i]; var best = i;
      for (j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1));
        if (cur[j] < best) best = cur[j];
      }
      if (best > max) return max + 1;
      prev = cur;
    }
    return prev[b.length];
  }
  function allowed(len) { return len <= 6 ? 0 : len <= 10 ? 1 : 2; }
  /* Best store found in the receipt lines, or null. */
  function findStore(lines) {
    if (!lines || !lines.length) return null;
    var best = null;
    var top = lines.slice(0, 12), rest = lines.slice(12, 60);
    function scan(list, offset, weight) {
      list.forEach(function (raw, idx) {
        var line = norm(raw); if (!line) return;
        var words = line.split(' ');
        var lineSoft = soft(line.replace(/ /g, ''));
        STORES.forEach(function (st) {
          st.keys.forEach(function (key) {
            var keyNo = key.replace(/ /g, ''), n = key.split(' ').length, max = allowed(keyNo.length), d = 99;
            if (keyNo.length <= 4) {
              // Short names (BP, CVS, KFC, IKEA): must be a whole word, exact.
              if (words.indexOf(key) >= 0 || (n > 1 && (' ' + line + ' ').indexOf(' ' + key + ' ') >= 0)) d = 0;
              else if (keyNo.length === 4 && words.some(function (w) { return letters(w) === keyNo; })) d = 0;
            } else {
              var ks = soft(keyNo);
              if (lineSoft.indexOf(ks) >= 0) d = 0;
              else {
                for (var w = 0; w + n <= words.length && d > 0; w++) {
                  var piece = soft(words.slice(w, w + n).join(''));
                  d = Math.min(d, lev(piece, ks, max));
                  if (w + n + 1 <= words.length) d = Math.min(d, lev(soft(words.slice(w, w + n + 1).join('')), ks, max));
                }
              }
            }
            if (d > max) return;
            var score = keyNo.length * 2 - d * 4 + weight - (offset + idx) * 0.3;
            if (!best || score > best.score) best = { name: st.name, score: score };
          });
        });
      });
    }
    scan(top, 0, 6);
    if (!best) scan(rest, 12, 0);
    return best ? best.name : null;
  }

  /* The top of the receipt cut out and enlarged: store names are often in big or fancy letters. */
  function topCrop(src) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.onload = function () {
        try {
          var cropH = Math.round(img.naturalHeight * 0.3), scale = Math.min(3, 1600 / img.naturalWidth);
          var cv = document.createElement('canvas'); cv.width = Math.round(img.naturalWidth * scale); cv.height = Math.round(cropH * scale);
          var cx = cv.getContext('2d'); cx.filter = 'grayscale(1) contrast(1.6)';
          cx.drawImage(img, 0, 0, img.naturalWidth, cropH, 0, 0, cv.width, cv.height);
          resolve(cv.toDataURL('image/png'));
        } catch (e) { resolve(null); }
      };
      img.onerror = function () { resolve(null); };
      img.src = src;
    });
  }

  window.KhutrukeMerchant = findStore;
  window.KhutrukeTopCrop = topCrop;
  window.KhutrukeLock = { isOn: isOn, openSettings: openSettings, lock: showLock };

  /* Start: lock first, then keep the top colour in step with the screen. */
  showLock();
  syncTop();
  setInterval(syncTop, 600);
  window.addEventListener('touchend', function () { setTimeout(syncTop, 350); }, { passive: true });
})();
