/* First-party visitor beacon — counts this page view in Tom's own
   visitor counter (the /api/visit action in the luna-games router).
   Fire-and-forget and silent on any failure: it can never break or
   slow the page it rides on. Skips non-production hosts (Vercel
   preview deployments, localhost) and admin/preview/test/lab paths
   so internal traffic never pollutes the counts. Sends nothing but
   the hostname and path — no cookies, no identifiers; the server
   stores only a salted hash for the daily unique count. */
(function () {
  try {
    var h = location.hostname || '';
    if (!h || h === 'localhost' || h.indexOf('stevebudau.vercel.app') !== -1) return;
    var p = location.pathname || '/';
    if (/(admin|preview|test|lab)/i.test(p)) return;
    var url = 'https://frg-fight-club.vercel.app/api/visit?h=' +
      encodeURIComponent(h) + '&p=' + encodeURIComponent(p);
    if (navigator.sendBeacon) {
      navigator.sendBeacon(url);
    } else if (window.fetch) {
      fetch(url, { method: 'POST', mode: 'no-cors', keepalive: true }).catch(function () {});
    } else {
      new Image().src = url;
    }
  } catch (e) { /* counting must never break the page */ }
})();
