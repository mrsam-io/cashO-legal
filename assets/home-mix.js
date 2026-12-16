/* Dark / light switch on the home page. The choice is saved in this browser (the page sets it early in <head> so there is no flash). */
(function () {
  var b = document.querySelector(".nmode"); if (!b) return;
  var root = document.documentElement, ar = root.lang === "ar";
  function apply(t) {
    if (t === "light") root.setAttribute("data-theme", "light"); else root.removeAttribute("data-theme");
    b.setAttribute("aria-label", t === "light" ? (ar ? "الوضع الداكن" : "Switch to dark mode") : (ar ? "الوضع الفاتح" : "Switch to light mode"));
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = t === "light" ? "#F2F2F5" : "#0A0A0D";
  }
  apply(root.getAttribute("data-theme") === "light" ? "light" : "dark");
  b.addEventListener("click", function () {
    var t = root.getAttribute("data-theme") === "light" ? "dark" : "light"; apply(t);
    try { localStorage.setItem("casho-theme", t); } catch (e) {}
  });
})();
