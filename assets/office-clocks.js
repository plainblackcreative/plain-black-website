/* Live local time for each office. Any element with class "office-clock" and a
   data-tz time zone shows the day and time there ("Mon 8:13 pm"); its closest
   [data-clock-wrap] stays hidden until the first time is filled in. */
(function () {
  var clocks = document.querySelectorAll('.office-clock[data-tz]');
  if (!clocks.length || !window.Intl) return;
  function tick() {
    var now = new Date();
    for (var i = 0; i < clocks.length; i++) {
      var c = clocks[i];
      try {
        c.textContent = new Intl.DateTimeFormat('en-NZ', {
          weekday: 'short', hour: 'numeric', minute: '2-digit', timeZone: c.getAttribute('data-tz')
        }).format(now);
        var wrap = c.closest('[data-clock-wrap]');
        if (wrap) wrap.hidden = false;
      } catch (e) {}
    }
    setTimeout(tick, 60000 - (now.getSeconds() * 1000 + now.getMilliseconds()) + 50);
  }
  tick();
})();
