// One drawn pixel is 2 CSS pixels, and it has to be a whole number of screen pixels or it blurs.
// Most phones already fit; on the rest the page is laid out a little wider or narrower.
(function () {
  var last = '';
  function fit() {
    var d = window.devicePixelRatio || 1, k = 2 * d, root = document.documentElement;
    if (Math.abs(k - Math.round(k)) < 0.02) return;
    if (window.matchMedia('(pointer: coarse)').matches) {
      var px = Math.round(screen.width * d), n = Math.max(2, Math.floor(px / 180)), w = 'width=' + Math.round((2 * px) / n) + ', viewport-fit=cover';
      if (w !== last) document.querySelector('meta[name=viewport]').setAttribute('content', (last = w));
    } else root.style.setProperty('--zoom', Math.round(k) / k);
  }
  fit();
  window.addEventListener('orientationchange', function () { setTimeout(fit, 120); });
  window.addEventListener('resize', function () { if (!window.matchMedia('(pointer: coarse)').matches) fit(); });
})();
