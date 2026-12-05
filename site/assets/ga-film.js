/* GLUTE ARCHITECTURE — promo film: lazy load, muted autoplay when on screen, sound / pause controls,
   analytics (ga_video_play, ga_video_complete; the CTA click goes through the site-wide data-track). */
(function () {
  'use strict';
  var box = document.querySelector('[data-ga-film]');
  if (!box) return;
  var v = box.querySelector('video');
  var bPlay = document.querySelector('[data-gf="play"]');
  var bSound = document.querySelector('[data-gf="sound"]');
  if (!v) return;
  var w = window, RM = w.matchMedia && w.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var conn = navigator.connection || {};
  var light = conn.saveData || /(^|-)2g$/.test(conn.effectiveType || '');
  var loaded = false, started = false, completed = false, userPaused = false, visible = false;

  function track(name, props) {
    try { if (w.niaTrack) w.niaTrack(name, props || {}); } catch (e) {}
  }
  function pick() {
    var big = (w.innerWidth || 0) * (w.devicePixelRatio || 1) >= 900 && !light;
    return v.getAttribute(big ? 'data-hd' : 'data-sd');
  }
  function load() {
    if (loaded) return; loaded = true;
    v.src = pick(); v.preload = 'auto';
  }
  function setPlayUI() {
    if (!bPlay) return;
    var playing = !v.paused && !v.ended;
    bPlay.setAttribute('data-alt', playing ? 'false' : 'true');
    bPlay.setAttribute('aria-label', playing ? bPlay.getAttribute('data-l-pause') : bPlay.getAttribute('data-l-play'));
  }
  function setSoundUI() {
    if (!bSound) return;
    bSound.setAttribute('aria-pressed', v.muted ? 'false' : 'true'); bSound.setAttribute('data-alt', v.muted ? 'false' : 'true');
    bSound.setAttribute('aria-label', v.muted ? bSound.getAttribute('data-l-on') : bSound.getAttribute('data-l-off'));
  }
  function play(mode) {
    load();
    var p = v.play();
    if (p && p.catch) p.catch(function () { setPlayUI(); });
    v.__mode = mode;
  }

  v.addEventListener('playing', function () {
    setPlayUI();
    if (!started) { started = true; track('ga_video_play', { mode: v.__mode || 'user', sound: v.muted ? 'off' : 'on' }); }
  });
  v.addEventListener('pause', setPlayUI);
  v.addEventListener('volumechange', setSoundUI);
  v.addEventListener('timeupdate', function () {
    if (!completed && v.duration && v.currentTime >= v.duration - 0.6) {
      completed = true; track('ga_video_complete', { sound: v.muted ? 'off' : 'on' });
    }
  });

  if (bPlay) bPlay.addEventListener('click', function () {
    if (v.paused || v.ended) { userPaused = false; play('user'); } else { userPaused = true; v.pause(); }
  });
  v.addEventListener('click', function () {
    if (v.paused || v.ended) { userPaused = false; play('user'); } else { userPaused = true; v.pause(); }
  });
  if (bSound) bSound.addEventListener('click', function () {
    if (v.muted) {
      v.muted = false; v.volume = 1;
      if (!v.__heard) { v.__heard = true; try { v.currentTime = 0; } catch (e) {} }
      userPaused = false; play('user');
    } else {
      v.muted = true;
    }
  });

  // lazy: start loading shortly before the film scrolls into view; autoplay muted only while visible
  if ('IntersectionObserver' in w) {
    new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) load(); });
    }, { rootMargin: '600px 0px' }).observe(v);
    new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        visible = e.isIntersecting;
        if (visible && !userPaused && !RM && v.paused) play('autoplay');
        else if (!visible && !v.paused && v.muted) v.pause();
      });
    }, { threshold: 0.35 }).observe(v);
  } else {
    load();
  }
  setPlayUI(); setSoundUI();
})();
