/* Scroll journey: the page is pinned and the scroll position (0 to 1) drives everything. See casho-journey.css. */
(function () {
  var root = document.querySelector(".jny"); if (!root || !document.documentElement.classList.contains("jny-js")) return;
  var ph = root.querySelector(".jny-ph"), phone = ph.querySelector(".phone"), copy = root.querySelector(".jny-copy");
  var scenes = [].slice.call(phone.querySelectorAll(".scr")), caps = [].slice.call(root.querySelectorAll(".jc")), dots = [].slice.call(root.querySelectorAll(".jny-dots b"));
  var rings = [].slice.call(root.querySelectorAll(".jny-rings i")), chips = [].slice.call(ph.querySelectorAll(".chip"));
  var N = scenes.length, S0 = 0.2, S1 = 0.935, W = (S1 - S0) / N, dir = document.documentElement.dir === "rtl" ? -1 : 1, vw, vh, mobile, fit, hs, hx, hy, ey, sy, queued = false;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var ss = function (a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };
  function measure() {
    vw = innerWidth; vh = innerHeight; mobile = vw <= 900;
    // the phone stays clear of the pill menu at the top and of the caption at the bottom
    var top = 92, bot = mobile ? 215 : 92;
    fit = Math.min((vh - top - bot) / 633, mobile ? Math.min(vh * 0.58 / 633, vw * 0.84 / 300) : Math.min(vh * 0.86 / 633, 1.5));
    hs = mobile ? 0.6 : 1; hx = mobile ? 0 : dir * Math.min(vw * 0.2, 236); hy = mobile ? vh * 0.25 : 0; ey = mobile ? -vh * 0.17 : 0; sy = mobile ? top + fit * 316.5 - vh / 2 : 0;
    if (mobile) hy = Math.max(hy, copy.offsetTop + copy.offsetHeight + 14 - (vh / 2 - 316.5 * hs));   // the phone starts below the buttons, never over them
  }
  function update() {
    queued = false;
    var r = root.getBoundingClientRect(), span = r.height - vh, u = clamp(-r.top / span, 0, 1);
    var e1 = ss(0.07, 0.2, u), e2 = ss(0.935, 0.985, u), f = clamp((u - S0) / (S1 - S0) * N, 0, N);
    var s = lerp(lerp(hs, fit, e1), hs, e2), x = lerp(lerp(hx, 0, e1), hx, e2), y = lerp(lerp(hy, sy, e1), ey, e2);
    ph.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) scale(" + s.toFixed(4) + ")";
    var ry = lerp(lerp(-9 * dir, 0, e1), -9 * dir, e2), rx = lerp(lerp(3, 0, e1), 3, e2);
    phone.style.transform = "perspective(1200px) rotateY(" + ry.toFixed(2) + "deg) rotateX(" + rx.toFixed(2) + "deg)";
    var ca = 1 - ss(0.02, 0.12, u); copy.style.opacity = ca.toFixed(3); copy.style.visibility = ca > 0.01 ? "visible" : "hidden";
    copy.style.transform = "translateX(" + (-dir * 70 * (1 - ca)).toFixed(1) + "px)";
    var co = Math.max(1 - e1, e2); chips.forEach(function (c) { c.style.opacity = co.toFixed(3); });
    scenes.forEach(function (el, i) {
      var t = f - i, inn = i === 0 ? 1 : ss(-0.18, 0.12, t), out = i === N - 1 ? 0 : ss(0.88, 1.18, t), a = inn * (1 - out);
      if (a < 0.01) { el.style.visibility = "hidden"; return; }
      var sc = 1 - (1 - inn) * 0.32 + out * 0.7, b = (1 - inn) * 5 + out * 7;
      el.style.visibility = "visible"; el.style.opacity = a.toFixed(3); el.style.transform = "scale(" + sc.toFixed(3) + ")"; el.style.filter = b > 0.3 ? "blur(" + b.toFixed(1) + "px)" : "none";
    });
    var ci = u < 0.17 ? -1 : u > 0.94 ? N : clamp(Math.floor(f + 0.12), 0, N - 1);
    caps.forEach(function (c, i) { c.classList.toggle("on", i === ci); });
    dots.forEach(function (d, i) { d.classList.toggle("on", i === ci); d.style.opacity = u > 0.15 && u < 0.95 ? 1 : 0; });
    var ra = ss(0.15, 0.25, u) * (1 - ss(0.9, 0.95, u));
    rings.forEach(function (el, k) {
      var p = (u * 7 + k / rings.length) % 1, o = Math.sin(Math.PI * p) * 0.55 * ra;
      el.style.opacity = o.toFixed(3); el.style.transform = "scale(" + (0.25 + 3.2 * Math.pow(p, 1.6)).toFixed(3) + ")";
    });
  }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(update); } }
  measure(); update();
  if (document.fonts) document.fonts.ready.then(function () { measure(); ask(); });
  addEventListener("scroll", ask, { passive: true });
  addEventListener("resize", function () { measure(); ask(); });
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { document.documentElement.classList.toggle("jny-live", es[0].isIntersecting); }).observe(root);
})();
