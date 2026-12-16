/* Casho page background: "live market". Small four-point sparkles (the sparkle from the Casho logo) in the five brand
   colours drift slowly upward like sparks of value. Starts when the browser is idle,
   shows one still frame under reduced motion, pauses when the tab is hidden. */
(function () {
  var c = document.getElementById("bg"); if (!c || !c.getContext) return;
  function start() {
    var x = c.getContext("2d"), cs = getComputedStyle(document.documentElement);
    var pal = ["#3478FF", "#28D17C", "#FFC83D", "#FF5A4F", "#8B5CFF"];
    var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    var weak = (navigator.hardwareConcurrency || 8) <= 4;
    var W = 0, H = 0, sparks = [], last = 0;
    function size() {
      W = innerWidth; H = innerHeight; c.width = W; c.height = H; x.setTransform(1, 0, 0, 1, 0, 0); x.lineWidth = 1;
      var n = Math.max(18, Math.min(weak ? 28 : 46, Math.round(W * H / 30000)));
      while (sparks.length < n) sparks.push(spark(true));
      sparks.length = n;
    }
    function spark(anywhere) {
      return { x: Math.random() * W, y: anywhere ? Math.random() * H : H + 10, s: 3 + Math.random() * 5.5, vy: .14 + Math.random() * .32, sway: Math.random() * 6.28, sp: .004 + Math.random() * .01, a: .14 + Math.random() * .26, c: pal[Math.floor(Math.random() * pal.length)] };
    }
    function diamond(px, py, s) { s *= 1.5; x.beginPath(); x.moveTo(px, py - s); x.quadraticCurveTo(px, py, px + s, py); x.quadraticCurveTo(px, py, px, py + s); x.quadraticCurveTo(px, py, px - s, py); x.quadraticCurveTo(px, py, px, py - s); x.closePath(); x.fill(); }
    function draw(dt) {
      x.clearRect(0, 0, W, H);
      var i, k;
      for (i = 0; i < sparks.length; i++) {
        k = sparks[i];
        if (!reduce) { k.y -= k.vy * dt / 16; k.sway += k.sp * dt / 16; k.x += Math.sin(k.sway) * .12; if (k.y < -12) sparks[i] = spark(false); }
        x.globalAlpha = Math.min(1, k.a * (.65 + .35 * Math.sin(k.sway * 2.3)) * (document.documentElement.getAttribute("data-theme") === "light" ? 2 : 1));
        x.fillStyle = k.c;
        diamond(k.x, k.y, k.s);
      }
      x.globalAlpha = 1;
    }
    function loop(now) {
      var dt = Math.min(64, now - (last || now)); last = now;
      if (!document.hidden) { draw(dt); }
      requestAnimationFrame(loop);
    }
    size();
    if (reduce) { draw(0); addEventListener("resize", function () { size(); draw(0); }); return; }
    addEventListener("resize", size);
    requestAnimationFrame(loop);
  }
  if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 2500 }); else setTimeout(start, 1500);
})();
