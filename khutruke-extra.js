/* Khutruke web extras: keep the status-bar area the same colour as the screen under it. */
(function () {
  'use strict';

  function css(el, s) { el.style.cssText = s; return el; }
  function h(tag, style, text) { var e = document.createElement(tag); if (style) css(e, style); if (text != null) e.textContent = text; return e; }

  /* ------------------------------------------------------------------ */
  /* Top of the screen: keep the status-bar area the same colour as      */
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


  /* Keep the top colour in step with the screen. */
  syncTop();
  setInterval(syncTop, 600);
  window.addEventListener('touchend', function () { setTimeout(syncTop, 350); }, { passive: true });
})();
