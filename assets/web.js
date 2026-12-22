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
  // Google and Apple: the same tick as the email code (an account can be created by either), then the provider's own page, then back to this very page
  const ICON = {
    google: '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>',
    apple: '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg>' };
  const TICK_KEY = "casho_oauth_tick";
  const providerButtons = (tk, msg, source) => ["google", "apple"].map((p) => {
    const b = el("button", "", "oauth"); b.insertAdjacentHTML("afterbegin", ICON[p]); b.append(t(p));
    b.onclick = async () => {
      msg.textContent = ""; if (!tk.ok()) return;
      try { if (tk.row) sessionStorage.setItem(TICK_KEY, source || "product"); } catch { /* private mode: the Terms question comes once more at payment */ }
      const { error } = await sb.auth.signInWithOAuth({ provider: p, options: { redirectTo: location.href } });
      if (error) msg.textContent = t("oauthBad");
    };
    return b;
  });
  // call once when a page opens: if the person ticked before going to Google or Apple, record the 18+ / Terms tick for the account they came back with
  const afterOAuth = async () => {
    let src = null; try { src = sessionStorage.getItem(TICK_KEY); sessionStorage.removeItem(TICK_KEY); } catch { /* private mode */ }
    if (!src) return;
    const { data: { session } } = await sb.auth.getSession();
    if (session) { try { await acceptTerms(src); } catch { /* the checkout asks again at payment */ } }
  };
  const signIn = (box, { create, source }) => new Promise((done) => {
    let email = "";
    const askEmail = () => {
      const mail = input("email", t("email")); mail.value = email; mail.autocomplete = "email";
      const b = el("button", t("sendCode"), "go"), msg = el("p", "", "err");
      const tk = create ? tickRow(msg) : { ok: () => true, row: null };   // one tick wherever an account may be made (code, Google or Apple); a plain sign-in (order page) has none
      b.onclick = async () => {
        msg.textContent = ""; email = mail.value.trim();
        if (!email || !tk.ok()) return;
        b.disabled = true;
        const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: !!create } });
        if (error) { b.disabled = false; msg.textContent = t(create ? "mailBad" : "noAccount"); return; }
        askCode();
      };
      show(box, el("h2", t("signInTitle")), el("p", t("signInNote"), "mut"), mail, ...(tk.row ? [tk.row] : []), b, el("p", t("or"), "mut center"), ...providerButtons(tk, msg, source), msg);
    };
    const askCode = () => {
      const code = input("text", t("code")); code.inputMode = "numeric"; code.autocomplete = "one-time-code"; code.maxLength = 8;
      const b = el("button", t("verify"), "go"), back = el("button", t("changeEmail"), "plain"), msg = el("p", "", "err");
      b.onclick = async () => {
        msg.textContent = ""; msg.className = "err"; b.disabled = true;
        const { error } = await sb.auth.verifyOtp({ email, token: code.value.trim(), type: "email" });
        if (error) { b.disabled = false; msg.textContent = t("codeBad"); return; }
        try { if (create) await acceptTerms(source || "product"); } catch (e) { b.disabled = false; msg.textContent = e.message; return; }
        done();
      };
      back.onclick = () => { clearInterval(cool); askEmail(); };
      // a new code can be asked for once a minute (the same limit our email provider keeps)
      const again = el("button", "", "plain"); let left = 60, cool;
      const label = () => { again.disabled = left > 0; again.textContent = left > 0 ? t("resendIn", left) : t("resend"); };
      const run = () => { left = 60; label(); clearInterval(cool); cool = setInterval(() => { left--; label(); if (left <= 0) clearInterval(cool); }, 1000); };
      again.onclick = async () => {
        msg.textContent = ""; msg.className = "err"; again.disabled = true;
        const { error } = await sb.auth.signInWithOtp({ email, options: { shouldCreateUser: !!create } });
        if (error) { msg.textContent = t("mailBad"); left = 0; label(); return; }
        code.value = ""; msg.textContent = t("resent"); msg.className = "mut"; run();
      };
      run();
      show(box, el("h2", t("enterCode")), el("p", t("sentTo", email)), code, b, again, back, msg);
    };
    askEmail();
  });
  add({ resend: "Send a new code", resendIn: "Send a new code in {0}s", resent: "A new code was sent. Use the newest one." },
      { resend: "أرسل رمزًا جديدًا", resendIn: "أرسل رمزًا جديدًا بعد {0} ث", resent: "تم إرسال رمز جديد. استخدم الأحدث." });
  add({ google: "Continue with Google", apple: "Continue with Apple", or: "or", oauthBad: "Could not start the sign-in. Use the email code instead." },
      { google: "المتابعة بحساب Google", apple: "المتابعة بحساب Apple", or: "أو", oauthBad: "تعذّر بدء تسجيل الدخول. استخدم رمز البريد بدلًا من ذلك." });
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

  return { sb, qs, lang, t, add, el, input, sar, sarH, photoUrl, productLink, productA, appCard, show, langLink, rpc, pay, mode, tickRow, acceptTerms, afterOAuth, providerButtons, signIn, uploadPhotos, TERMS };
})();
