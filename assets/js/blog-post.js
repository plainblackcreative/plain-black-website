/* The audio player and the contact form on every blog post. A player with no <audio> in it stays switched off. */
(function () {
  function track(name, post) { if (typeof gtag === 'function') gtag('event', name, { post: post }); }

  var player = document.getElementById('ab-player'), audio = document.getElementById('ab-audio');
  if (player && audio) {
    var play = document.getElementById('ab-play'), fill = document.getElementById('ab-fill'), bar = document.getElementById('ab-bar'), time = document.getElementById('ab-time');
    var clock = function (s) { s = Math.floor(s || 0); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); };
    var show = function () {
      time.textContent = clock(audio.currentTime) + ' / ' + (isFinite(audio.duration) ? clock(audio.duration) : '--:--');
      fill.style.width = audio.duration ? (audio.currentTime / audio.duration * 100) + '%' : '0%';
    };
    var state = function () { play.classList.toggle('is-playing', !audio.paused); play.setAttribute('aria-label', audio.paused ? 'Play audio' : 'Pause audio'); };
    ['loadedmetadata', 'timeupdate'].forEach(function (e) { audio.addEventListener(e, show); });
    ['play', 'pause', 'ended'].forEach(function (e) { audio.addEventListener(e, state); });
    show();
    play.addEventListener('click', function () {
      if (!audio.paused) return audio.pause();
      var started = audio.play();
      if (started && started.catch) started.catch(state);
      track('audioblog_play', player.dataset.post);
    });
    bar.addEventListener('click', function (e) {
      if (!audio.duration) return;
      var r = bar.getBoundingClientRect();
      audio.currentTime = (e.clientX - r.left) / r.width * audio.duration;
    });
    var speeds = player.querySelectorAll('.ab-player__spd');
    speeds.forEach(function (b) {
      b.addEventListener('click', function () {
        speeds.forEach(function (x) { x.classList.toggle('is-active', x === b); });
        audio.playbackRate = parseFloat(b.dataset.speed);
      });
    });
  }

  var form = document.getElementById('postCtaForm'), thanks = document.getElementById('postCtaThanks');
  if (form && thanks) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var button = form.querySelector('.submit'), note = form.querySelector('.small'), label = button.textContent;
      button.disabled = true;
      button.textContent = 'Sending...';
      fetch(form.action, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } }).then(function (r) {
        if (!r.ok) throw new Error('http ' + r.status);
        form.style.display = 'none';
        thanks.classList.add('is-visible');
        track('blog_cta_submit', form.dataset.post);
      }).catch(function () {
        button.disabled = false;
        button.textContent = label;
        note.setAttribute('role', 'alert');
        note.textContent = 'That did not go through. Try again, or email info@plainblackcreative.com.';
      });
    });
  }
})();
