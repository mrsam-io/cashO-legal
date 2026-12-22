// Shared by checkout.html and order.html (B2A step 4: buy from Casho on the web). No analytics on purpose: the server counts events instead.
// Needs assets/supabase-2.86.0.js loaded first (our own copy, not an outside address).
const W = (() => {
  const sb = supabase.createClient("https://api.appcasho.com", "sb_publishable_P3xgBpTMeKfP2aN0P2psgQ_9KXIE4bl");
  const TERMS = "2026-11-26";   // the version of the Terms text shown next to the tick; saved with the buyer
  const S = { en: {}, ar: {} };
  const qs = new URLSearchParams(location.search);
  let lang = qs.get("lang") || (() => { try { return localStorage.getItem("casho_lang"); } catch { return null; } })() || (navigator.language || "").slice(0, 2);
  lang = lang === "ar" ? "ar" : "en";
  document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  const add = (en, ar) => { Object.assign(S.en, en); Object.assign(S.ar, ar); };
  const t = (k, ...a) => a.reduce((s, v, i) => s.split("{" + i + "}").join(v), S[lang][k] ?? S.en[k] ?? k);
  const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; };
  const input = (type, ph) => { const i = el("input"); i.type = type; i.placeholder = ph || ""; return i; };
  const sar = (x) => Number(x).toFixed(2) + " " + t("sar");
  const sarH = (h) => sar(h / 100);
  const photoUrl = (p) => "https://api.appcasho.com/storage/v1/object/public/product-photos/" + String(p).split("/").map(encodeURIComponent).join("/");
  const productLink = (id) => "https://api.appcasho.com/functions/v1/product-page?p=" + id;
  const productA = (id) => { const a = el("a", t("showProduct")); a.href = productLink(id); a.target = "_blank"; a.rel = "noopener"; return a; };
  const APP_URL = "";   // shortcut: the App Store address does not exist yet (the home page also says "Soon"); paste it here when the app is approved and the card becomes a real button
  const appCard = () => {
    const p = el("div", "", "panel app"), b = APP_URL ? el("a", t("appGet"), "btn") : el("span", t("appSoon"), "btn soon");
    if (APP_URL) b.href = APP_URL;
    p.append(el("h2", t("appTitle")), el("p", t("appText"), "mut"), b); return p;
  };
  const show = (box, ...nodes) => box.replaceChildren(...nodes);

  add({ sar: "SAR", email: "Email", sendCode: "Send code", code: "Code from your email", verify: "Verify", changeEmail: "Change email", signInTitle: "Your email", enterCode: "Enter the code",
        sentTo: "We sent a code to {0}.", signInNote: "We use your email to send the order updates. No password needed.", codeBad: "That code did not work. Try again.", mailBad: "Could not send the code. Check the email and try again.",
        tick1: "I am 18 or older and I accept the ", terms: "Terms", tick2: " and the ", privacy: "Privacy Policy", tick3: ".", tickNeeded: "Please tick the box to continue.", generic: "Something went wrong. Please try again.", langName: "العربية", showProduct: "Show product page", delOpen: "You have orders in progress. Wait until they are completed (delivered and the report period is over), then try again.", delMoney: "You have earnings waiting to be paid out. Contact support first, then delete your data.", appTitle: "Get the Casho app", appText: "Follow your order, chat with the seller, watch live shows and shop faster. Sign in with the same email.", appSoon: "Soon in the App Store", appGet: "Download on the App Store", signedIn: "Signed in as {0}", help: "Need help?", cont: "Continue", signOut: "Sign out" },
      { sar: "ر.س", email: "البريد الإلكتروني", sendCode: "أرسل الرمز", code: "الرمز من بريدك", verify: "تحقق", changeEmail: "غيّر البريد", signInTitle: "بريدك الإلكتروني", enterCode: "أدخل الرمز",
        sentTo: "أرسلنا رمزًا إلى {0}.", signInNote: "نستخدم بريدك لإرسال تحديثات الطلب. لا حاجة لكلمة مرور.", codeBad: "الرمز غير صحيح. حاول مرة أخرى.", mailBad: "تعذر إرسال الرمز. تأكد من البريد وحاول مرة أخرى.",
        tick1: "عمري 18 سنة أو أكثر وأوافق على ", terms: "الشروط والأحكام", tick2: " و", privacy: "سياسة الخصوصية", tick3: ".", tickNeeded: "يرجى تحديد المربع للمتابعة.", generic: "حدث خطأ. حاول مرة أخرى.", langName: "English", showProduct: "عرض صفحة المنتج", delOpen: "لديك طلبات قيد التنفيذ. انتظر حتى تكتمل (التسليم وانتهاء مدة البلاغ) ثم حاول مرة أخرى.", delMoney: "لديك أرباح بانتظار التحويل. تواصل مع الدعم أولاً ثم احذف بياناتك.", appTitle: "حمّل تطبيق كاشو", appText: "تابع طلبك، وتحدث مع البائع، وشاهد البث المباشر، وتسوّق بشكل أسرع. سجّل الدخول بنفس البريد.", appSoon: "قريبًا على App Store", appGet: "حمّل من App Store", signedIn: "تم تسجيل الدخول بـ {0}", help: "تحتاج مساعدة؟", cont: "متابعة", signOut: "تسجيل الخروج" });

  // the language link in the page header
  const langLink = (a) => { const p = new URLSearchParams(location.search); p.set("lang", lang === "ar" ? "en" : "ar"); a.href = "?" + p; a.textContent = t("langName"); a.onclick = () => { try { localStorage.setItem("casho_lang", lang === "ar" ? "en" : "ar"); } catch { /* private mode: the link still works */ } }; };

  const rpc = async (name, args) => { const { data, error } = await sb.rpc(name, args || {}); if (error) throw new Error(error.message); return data; };
  // the pay function (create, confirm, cancel, buyer_cancel): errors come back as {error: "plain message"}
  const pay = async (body) => {
    const { data, error } = await sb.functions.invoke("pay", { body });
    if (error) { let m = ""; try { m = (await error.context.json()).error; } catch { /* no body */ } throw new Error(m || t("generic")); }
    return data;
  };
  // Moyasar's test or live mode, as the server says (the same way the app picks its key)
  const mode = async () => { try { return (await (await fetch("https://api.appcasho.com/functions/v1/pay")).json()).mode; } catch { return null; } };

  // the "18 or older + Terms + Privacy" tick, with links. Returns {row, ok()} (ok shows the message when it is not ticked)
  const tickRow = (msg) => {
    const box = el("input"); box.type = "checkbox"; box.id = "tick";
    const lbl = el("label", "", "tick"); lbl.htmlFor = "tick";
    const a1 = el("a", t("terms")); a1.href = "terms.html"; a1.target = "_blank";
    const a2 = el("a", t("privacy")); a2.href = "privacy.html"; a2.target = "_blank";
    lbl.append(t("tick1"), a1, t("tick2"), a2, t("tick3"));
    const row = el("div", "", "tickrow"); row.append(box, lbl);
    return { row, ok: () => { if (!box.checked) msg.textContent = t("tickNeeded"); return box.checked; } };
  };
  const acceptTerms = (source) => rpc("web_accept_terms", { p_version: TERMS, p_source: source });

  // email + code. create = a new buyer is allowed (checkout: needs the tick, then the account is made quietly); not create = only people who already have an account (order page).
  const signIn = (box, { create, source }) => new Promise((done) => {
    let email = "";
    const askEmail = () => {
      const mail = input("email", t("email")); mail.value = email; mail.autocomplete = "email";
      const b = el("button", t("sendCode"), "go"), msg = el("p", "", "err");
      const tk = create ? tickRow(msg) : null;
      b.onclick = async () => {
        msg.textContent = ""; email = mail.value.trim();
        if (!email || (tk && !tk.ok())) return;
        b.disabled = true;
        const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: !!create } });
        if (error) { b.disabled = false; msg.textContent = t(create ? "mailBad" : "noAccount"); return; }
        askCode();
      };
      show(box, el("h2", t("signInTitle")), el("p", t("signInNote"), "mut"), mail, ...(tk ? [tk.row] : []), b, msg);
    };
    const askCode = () => {
      const code = input("text", t("code")); code.inputMode = "numeric"; code.autocomplete = "one-time-code"; code.maxLength = 8;
      const b = el("button", t("verify"), "go"), back = el("button", t("changeEmail"), "plain"), msg = el("p", "", "err");
      b.onclick = async () => {
        msg.textContent = ""; b.disabled = true;
        const { error } = await sb.auth.verifyOtp({ email, token: code.value.trim(), type: "email" });
        if (error) { b.disabled = false; msg.textContent = t("codeBad"); return; }
        try { if (create) await acceptTerms(source || "product"); } catch (e) { b.disabled = false; msg.textContent = e.message; return; }
        done();
      };
      back.onclick = askEmail;
      show(box, el("h2", t("enterCode")), el("p", t("sentTo", email)), code, b, back, msg);
    };
    askEmail();
  });
  add({ noAccount: "We could not find an account for this email. Use the email you bought with." }, { noAccount: "لم نجد حسابًا بهذا البريد. استخدم البريد الذي اشتريت به." });

  // a photo from the buyer: shrunk to a JPEG (the claim-photos bucket only takes JPEG, up to 8 MB)
  const toJpeg = (file) => new Promise((ok, no) => {
    const img = new Image(), u = URL.createObjectURL(file);
    img.onload = () => {
      const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = el("canvas");
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      c.toBlob((b) => b ? ok(b) : no(new Error(t("generic"))), "image/jpeg", 0.8);
    };
    img.onerror = () => no(new Error(t("generic")));
    img.src = u;
  });
  // uploads photos to claim-photos as <my id>/<order id>-<8 hex>.jpg (the path the database checks) and returns the paths
  const uploadPhotos = async (files, orderId) => {
    const { data: { user } } = await sb.auth.getUser(), out = [];
    for (const f of files) {
      const hex = Array.from(crypto.getRandomValues(new Uint8Array(4)), (x) => x.toString(16).padStart(2, "0")).join("");
      const path = `${user.id}/${orderId}-${hex}.jpg`;
      const { error } = await sb.storage.from("claim-photos").upload(path, await toJpeg(f), { contentType: "image/jpeg" });
      if (error) throw new Error(t("generic"));
      out.push(path);
    }
    return out;
  };

  return { sb, qs, lang, t, add, el, input, sar, sarH, photoUrl, productLink, productA, appCard, show, langLink, rpc, pay, mode, tickRow, acceptTerms, signIn, uploadPhotos, TERMS };
})();
