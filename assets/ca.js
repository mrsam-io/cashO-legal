/* Casho website analytics: anonymous page visits for PostHog (EU), no cookies, no SDK, no person profiles.
   Sent: the page path (never the ?query), where the visit came from (referrer site, utm_* tags), the kind of shared link (live/item/seller...), language, screen type.
   NEVER sent: names, emails, referral codes, anything typed. Off when the browser says Do Not Track. */
(function () {
  try {
    var KEY = "phc_tFJZEJGESuw5ebRSrF3qEn2X5C9bmgmpDEfzYybupZ5T", HOST = "https://eu.i.posthog.com";
    if (navigator.doNotTrack === "1" || window.doNotTrack === "1" || !window.fetch) return;
    var ls = window.sessionStorage;   // one random ID per visit (cleared when the tab closes): counts visits, follows nobody
    function uuid7() {   // PostHog wants a UUIDv7 session id
      var t = Date.now(), b = new Uint8Array(16); crypto.getRandomValues(b);
      for (var i = 5; i >= 0; i--) { b[i] = t & 255; t = Math.floor(t / 256); }
      b[6] = (b[6] & 15) | 112; b[8] = (b[8] & 63) | 128;
      return Array.prototype.map.call(b, function (x, i) { return ((i === 4 || i === 6 || i === 8 || i === 10) ? "-" : "") + (x < 16 ? "0" : "") + x.toString(16); }).join("");
    }
    var sid = ls.getItem("ca_sid"); if (!sid) { sid = uuid7(); ls.setItem("ca_sid", sid); }
    var q = new URLSearchParams(location.search);
    var kinds = { p: "item", s: "seller", v: "video", c: "vehicle", h: "property", l: "live", r: "referral" }, kind = "";
    for (var k in kinds) if (q.get(k)) { kind = kinds[k]; break; }
    var ref = ""; try { ref = document.referrer ? new URL(document.referrer).hostname.replace(/^www\./, "") : ""; } catch (e) {}
    if (ref === location.hostname.replace(/^www\./, "")) ref = "";
    var utm = {}; ["utm_source", "utm_medium", "utm_campaign"].forEach(function (n) { if (q.get(n)) utm[n] = q.get(n).slice(0, 60); });
    var NAMES = [[/instagram/, "instagram"], [/tiktok/, "tiktok"], [/linkedin|lnkd\.in/, "linkedin"], [/(^|\.)t\.co$|twitter|(^|\.)x\.com$/, "x"], [/facebook|fb\.com|(^|\.)fb\./, "facebook"],
                 [/whatsapp|wa\.me/, "whatsapp"], [/snapchat/, "snapchat"], [/youtube|youtu\.be/, "youtube"], [/google/, "google"], [/bing\./, "bing"], [/duckduckgo/, "duckduckgo"], [/^api\.appcasho\.com$/, "app_share"], [/telegram|(^|\.)t\.me$/, "telegram"]];
    function clean(s) { s = String(s || "").toLowerCase(); for (var i = 0; i < NAMES.length; i++) if (NAMES[i][0].test(s)) return NAMES[i][1]; return s.replace(/[^a-z0-9_.-]/g, "").slice(0, 30); }
    var source = clean(utm.utm_source || ref) || "direct";   // a tagged link (utm_source=...) wins; chat apps and in-app browsers often hide the referrer, so tag your bio links
    var page = /^\/@/.test(location.pathname) ? "store" : (kind ? "shared_link" : "");
    function send(event, props) {
      var p = { $lib: "casho-web", $session_id: sid, $process_person_profile: false, $host: location.hostname, $pathname: location.pathname, $current_url: location.origin + location.pathname,
                lang: document.documentElement.lang || "", device: window.innerWidth < 768 ? "phone" : "computer", source: source };
      for (var a in utm) p[a] = utm[a];
      if (kind) p.link_kind = kind;
      if (page) p.page_kind = page;
      for (var b in props) p[b] = props[b];
      try { fetch(HOST + "/capture/", { method: "POST", keepalive: true, headers: { "Content-Type": "text/plain" }, body: JSON.stringify({ api_key: KEY, event: event, distinct_id: sid, properties: p }) }); } catch (e) {}
    }
    send("$pageview", { $referrer: ref ? "https://" + ref + "/" : "$direct", $referring_domain: ref || "$direct" });
    document.addEventListener("click", function (ev) {   // what they press: app store, open in app, social, email
      var a = ev.target && ev.target.closest && ev.target.closest("a[href]"); if (!a) return;
      var h = a.getAttribute("href") || "", t = "";
      // open_in_app: the app learns where the person came from through ?src=
      if (/^ocash:/.test(h)) { t = "open_in_app"; a.setAttribute("href", h.split("?")[0] + "?src=" + encodeURIComponent(source)); }
      else if (/apps\.apple\.com/.test(h)) t = "app_store"; else if (/^mailto:/.test(h)) t = "email";
      else if (/instagram|tiktok|linkedin|twitter|x\.com|youtube/.test(h)) t = "social"; else if (/^tel:|wa\.me|whatsapp/.test(h)) t = "contact";
      if (t) send("web_click", { target: t });
    }, true);
  } catch (e) {}
})();
