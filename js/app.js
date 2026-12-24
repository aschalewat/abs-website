(function () {
  'use strict';
  var btn = document.querySelector('.menu-btn'), nav = document.getElementById('nav');
  btn.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    btn.setAttribute('aria-expanded', String(open));
  });
  nav.addEventListener('click', function () { nav.classList.remove('open'); });
  document.getElementById('yr').textContent = new Date().getFullYear();

  function el(tag, props, children) {
    var n = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) { n[k] = props[k]; });
    (children || []).forEach(function (c) { n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function fmt(d) {
    var t = new Date(d);
    return isNaN(t) ? '' : t.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }
  function safeUrl(u) { return /^https:\/\//.test(u) ? u : '#'; }
  function load(path) {
    return fetch(path, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error(r.status); return r.json();
    });
  }

  var vg = document.getElementById('video-grid');
  load('data/videos.json').then(function (d) {
    vg.textContent = '';
    if (!d.videos.length) { vg.appendChild(el('p', { className: 'muted' }, ['Videos will appear here after the first automatic update. Meanwhile, visit our YouTube channel.'])); return; }
    d.videos.slice(0, 6).forEach(function (v) {
      if (!/^[\w-]{11}$/.test(v.id)) return;
      var frame = el('div', { className: 'frame' }, [el('iframe', {
        src: 'https://www.youtube-nocookie.com/embed/' + v.id, title: v.title, loading: 'lazy',
        allow: 'accelerometer; encrypted-media; picture-in-picture', allowFullscreen: true })]);
      vg.appendChild(el('article', { className: 'card' }, [frame, el('h3', {}, [v.title]), el('time', { dateTime: v.published }, [fmt(v.published)])]));
    });
  }).catch(function () { vg.textContent = 'Videos are unavailable right now.'; });

  var nl = document.getElementById('news-list');
  load('data/news.json').then(function (d) {
    nl.textContent = '';
    if (d.updated) document.getElementById('news-updated').textContent = 'Updated ' + fmt(d.updated) + '.';
    if (!d.articles.length) { nl.appendChild(el('p', { className: 'muted' }, ['News will appear here after the first automatic update.'])); return; }
    d.articles.slice(0, 10).forEach(function (a) {
      nl.appendChild(el('article', { className: 'item' }, [
        el('h3', {}, [el('a', { href: safeUrl(a.url), rel: 'noopener', target: '_blank' }, [a.title])]),
        el('div', { className: 'meta' }, [(a.source || '') + (a.published ? ' · ' + fmt(a.published) : '')]),
        el('p', {}, [a.summary || ''])
      ]));
    });
  }).catch(function () { nl.textContent = 'News is unavailable right now.'; });

  // Donations: Stripe Payment Links configured in js/donate-config.js
  (function () {
    var cfg = window.ABS_DONATE || {}, box = document.getElementById('donate-options');
    if (/[?&]donation=thanks\b/.test(location.search)) document.getElementById('donate-thanks').hidden = false;
    var n = 0;
    (cfg.presets || []).forEach(function (p) {
      if (!p.link || !/^https:\/\/(buy|donate)\.stripe\.com\//.test(p.link)) return;
      box.appendChild(el('a', { className: 'btn', href: p.link, rel: 'noopener' }, ['Donate ' + p.label])); n++;
    });
    if (/^https:\/\/(buy|donate)\.stripe\.com\//.test(cfg.customAmountLink || '')) {
      box.appendChild(el('a', { className: 'btn btn-alt', href: cfg.customAmountLink, rel: 'noopener' }, ['Donate another amount'])); n++;
    }
    if (!n) document.getElementById('donate-fallback').hidden = false;
  })();
})();
