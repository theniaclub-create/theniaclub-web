/* THE NIA CLUB — motion layer. Everything here is decoration on top of working pages:
   if this file does not load, nothing breaks. Respects "reduce motion"; transform/opacity only. */
(function () {
  'use strict';
  var d = document, w = window, root = d.documentElement;
  var RM = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var FINE = w.matchMedia && w.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var ls = { get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };

  /* ---------- 1. cinematic wordmark, first visit only (no loading screen: the page is usable at once) ---------- */
  var wm = d.querySelector('.site-head .wordmark');
  if (wm && !RM && !ls.get('nia_intro')) {
    ls.set('nia_intro', '1');
    var txt = wm.textContent; wm.setAttribute('aria-label', wm.getAttribute('aria-label') || txt);
    wm.innerHTML = txt.split('').map(function (ch, i) { return '<span class="wm-l" aria-hidden="true" style="--i:' + i + '">' + (ch === ' ' ? '&nbsp;' : ch) + '</span>'; }).join('');
    root.classList.add('nia-intro');
    setTimeout(function () { root.classList.remove('nia-intro'); }, 2600);
  }

  /* ---------- 2. editorial headline reveal: words rise from a mask, one after another ---------- */
  if (!RM && 'IntersectionObserver' in w) {
    d.querySelectorAll('.h-l.rv, .h-xl.rv, h2.rv').forEach(function (h) {
      if (h.querySelector('.ew') || h.children.length > 6) return;
      var n = 0;
      (function walk(el) {
        Array.prototype.slice.call(el.childNodes).forEach(function (node) {
          if (node.nodeType === 3) {
            var parts = node.textContent.split(/(\s+)/), frag = d.createDocumentFragment();
            parts.forEach(function (p) {
              if (!p) return;
              if (/^\s+$/.test(p)) { frag.appendChild(d.createTextNode(p)); return; }
              var o = d.createElement('span'); o.className = 'ew'; var i = d.createElement('span'); i.className = 'ew-i'; i.style.setProperty('--i', n++); i.textContent = p; o.appendChild(i); frag.appendChild(o);
            });
            node.parentNode.replaceChild(frag, node);
          } else if (node.nodeType === 1 && node.tagName !== 'BR') walk(node);
        });
      })(h);
      h.classList.add('tsplit');
    });
  }

  /* ---------- 3. subtle parallax on editorial images (scroll, rAF, transform only) ---------- */
  var PX = RM ? [] : Array.prototype.slice.call(d.querySelectorAll('.rv-img, [data-parallax]'));
  if (PX.length) {
    var vis = new Set(), tick = false;
    var io = 'IntersectionObserver' in w ? new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) vis.add(e.target); else vis.delete(e.target); }); }, { rootMargin: '10% 0px' }) : null;
    PX.forEach(function (el) { if (io) io.observe(el); else vis.add(el); });
    var run = function () {
      var vh = w.innerHeight;
      vis.forEach(function (el) {
        var r = el.getBoundingClientRect(), k = +(el.getAttribute('data-parallax') || 18);
        var p = ((r.top + r.height / 2) - vh / 2) / vh;          /* -1 … 1 around the centre of the screen */
        el.style.setProperty('--py', (Math.max(-1, Math.min(1, p)) * -k).toFixed(1) + 'px');
      });
      tick = false;
    };
    w.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true });
    run();
  }

  /* ---------- 4. product cards: a little depth under the pointer; a soft press on touch (CSS) ---------- */
  if (FINE && !RM) {
    var CARDS = '.choose-c, .ebcmp-c, .cmp2-c, .st-list > li, .epair > *, .nc-bk-card, .nc-ent, .cl-prod';
    d.addEventListener('pointermove', function (e) {
      var c = e.target.closest && e.target.closest(CARDS); if (!c) return;
      var r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      c.style.setProperty('--rx', (-y * 3).toFixed(2) + 'deg'); c.style.setProperty('--ry', (x * 4).toFixed(2) + 'deg');
      c.style.setProperty('--mx', ((x + 0.5) * 100).toFixed(1) + '%'); c.style.setProperty('--my', ((y + 0.5) * 100).toFixed(1) + '%');
      c.classList.add('tilt');
    }, { passive: true });
    d.addEventListener('pointerout', function (e) { var c = e.target.closest && e.target.closest(CARDS); if (c && !c.contains(e.relatedTarget)) { c.classList.remove('tilt'); c.style.removeProperty('--rx'); c.style.removeProperty('--ry'); } }, { passive: true });
  }

  /* ---------- 5. NIA AI orb: its state is set by the assistant itself (ask-nia.js) ---------- */
  w.NIA_ORB = function (state) { root.setAttribute('data-orb', ['idle', 'listening', 'thinking', 'speaking'].indexOf(state) >= 0 ? state : 'idle'); };
  if (!root.getAttribute('data-orb')) w.NIA_ORB('idle');

  /* ---------- 6. count-up for numbers marked data-count (dashboard) ---------- */
  w.NIA_COUNT = function (scope) {
    (scope || d).querySelectorAll('[data-count]').forEach(function (el) {
      var to = parseFloat(el.getAttribute('data-count')), dec = +(el.getAttribute('data-dec') || 0), suf = el.getAttribute('data-suf') || '';
      if (!isFinite(to)) return;
      var fmt = function (v) { var s = v.toFixed(dec); return (d.documentElement.lang === 'sk' ? s.replace('.', ',') : s) + suf; };
      if (RM) { el.textContent = fmt(to); return; }
      var t0 = null, dur = 900;
      requestAnimationFrame(function s(t) { if (!t0) t0 = t; var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = fmt(to * e); if (k < 1) requestAnimationFrame(s); });
    });
  };

})();
