/* The Work page filter (19 Dec 2026). One wall: All, Websites, Design.
   A card is in a filter when it has that attribute (data-websites, data-design). The value says what the card
   shows under that filter, "picture|line|pop-up slide"; an empty part keeps the card's own. So The Lakes Accountants is its
   website under Websites and its brand under Design, and its pop-up opens on the same thing.
   A Systems filter was built and left out: Jay turned down all nine examples (19 Dec 2026).
   Adding a client: one card in work.html, placed where it should sit in All, plus its case in work-cases.js.
   /work#websites and /work#design open that filter. */
(function () {
  var grid = document.getElementById('cw-grid'), bar = document.getElementById('cw-filter'), more = document.getElementById('cw-more');
  if (!grid || !bar || !more) return;
  var FIRST = 12, NAMES = ['websites', 'design'], now = 'all', open = false;
  var cards = [].map.call(grid.querySelectorAll('.cw-card'), function (el) {
    var t = el.querySelector('.cw-thumb'), l = el.querySelector('.cw-card__line');
    return { el: el, thumb: t, line: l, html: t.innerHTML, words: l.textContent, pic: '' };
  });
  function show(c, f) {
    var v = (f === 'all' ? '' : c.el.getAttribute('data-' + f) || '').split('|'), src = v[0] || '';
    if (src !== c.pic) {
      c.pic = src;
      c.thumb.innerHTML = src ? '<img src="' + src + '-800w.webp" srcset="' + src + '-800w.webp 800w, ' + src + '-1600w.webp 1600w" sizes="(max-width: 640px) 92vw, (max-width: 1024px) 46vw, 380px" alt="" loading="lazy" decoding="async">' : c.html;
    }
    c.line.textContent = v[1] || c.words;
    if (v[2]) c.el.setAttribute('data-slide', v[2]); else c.el.removeAttribute('data-slide');
  }
  function draw() {
    var n = 0;
    cards.forEach(function (c) {
      var hit = now === 'all' || c.el.hasAttribute('data-' + now);
      if (hit) { n++; show(c, now); }
      c.el.hidden = !hit || (!open && n > FIRST);
    });
    more.hidden = open || n <= FIRST;
    [].forEach.call(bar.children, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-f') === now ? 'true' : 'false'); });
  }
  function pick(f) {
    now = f; open = false; draw();
    cards.forEach(function (c) { c.el.classList.add('visible'); });
    grid.classList.remove('is-in'); void grid.offsetWidth; grid.classList.add('is-in');
  }
  bar.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var f = b.getAttribute('data-f');
    pick(f);
    try { history.replaceState(null, '', location.pathname + location.search + (f === 'all' ? '' : '#' + f)); } catch (x) {}
  });
  more.addEventListener('click', function (e) {
    if (!e.target.closest('button')) return;
    var next = cards.filter(function (c) { return c.el.hidden && (now === 'all' || c.el.hasAttribute('data-' + now)); })[0];
    open = true; draw();
    if (next) next.el.focus({ preventScroll: true });
  });
  var h = location.hash.slice(1); if (h === 'branding') h = 'design';
  if (NAMES.indexOf(h) >= 0) pick(h); else draw();
})();
