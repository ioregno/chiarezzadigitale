/* Dottor Cut · consenso ai cookie, pixel di Meta e Google tag.
   Niente viene caricato da Meta o Google prima del "Accetta".
   Per accendere tutto: scrivere gli ID qui sotto. Con gli ID vuoti lo script non fa nulla. */
(function () {
  "use strict";

  var PIXEL_META = "2194997784723016";   // dataset "Dottor Cut" in Gestione eventi
  var GOOGLE_ID = ["G-0BPSBB0ZGZ"];   // es. ["G-XXXXXXXXXX"] (Analytics) e/o ["AW-XXXXXXXXXX"] (Ads)
  var MODULO_JOTFORM = "263503296589065";

  if (!PIXEL_META && !GOOGLE_ID.length) return;

  var CHIAVE = "dc-consenso", VERSIONE = 1;
  var SEI_MESI = 1000 * 60 * 60 * 24 * 183;
  var attivo = false, leadMandato = false, banner = null;

  function leggi() {
    try {
      var s = JSON.parse(localStorage.getItem(CHIAVE));
      if (s && s.v === VERSIONE && Date.now() - s.quando < SEI_MESI) return s.scelta;
    } catch (e) {}
    return null;
  }
  function salva(scelta) {
    try { localStorage.setItem(CHIAVE, JSON.stringify({ v: VERSIONE, scelta: scelta, quando: Date.now() })); } catch (e) {}
  }

  function aggiungiScript(src) {
    var s = document.createElement("script");
    s.async = true;
    s.src = src;
    document.head.appendChild(s);
  }

  function accendi() {
    if (attivo) return;
    attivo = true;

    if (GOOGLE_ID.length) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      var no = { ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied", analytics_storage: "denied" };
      // i consensi pubblicitari di Google si accendono solo se c'è un ID Ads (AW-); allora va aggiornata anche /medici/cookie/
      var ads = GOOGLE_ID.some(function (id) { return id.indexOf("AW-") === 0; }) ? "granted" : "denied";
      var si = { ad_storage: ads, ad_user_data: ads, ad_personalization: ads, analytics_storage: "granted" };
      window.gtag("consent", "default", no);
      window.gtag("consent", "update", si);
      window.gtag("js", new Date());
      GOOGLE_ID.forEach(function (id) { window.gtag("config", id); });
      aggiungiScript("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(GOOGLE_ID[0]));
    }

    if (PIXEL_META) {
      var f = window.fbq = window.fbq || function () {
        f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments);
      };
      if (!window._fbq) window._fbq = f;
      f.push = f; f.loaded = true; f.version = "2.0"; f.queue = f.queue || [];
      f("set", "autoConfig", false, PIXEL_META);   // solo gli eventi decisi qui, niente raccolta automatica
      f("init", PIXEL_META);
      f("track", "PageView");
      aggiungiScript("https://connect.facebook.net/en_US/fbevents.js");
    }
  }

  function evento(meta, google) {
    if (!attivo) return;
    if (window.fbq) window.fbq("track", meta);
    if (window.gtag) window.gtag("event", google);
  }

  /* Contatto: tocco su "Scrivimi" (Instagram) */
  document.addEventListener("click", function (e) {
    if (e.target.closest && e.target.closest('a[href^="https://ig.me/"]')) evento("Contact", "contatto_instagram");
  });

  /* Lead: modulo Jotform inviato (il modulo sta in un riquadro e avvisa la pagina con un messaggio) */
  window.addEventListener("message", function (e) {
    if (!/^https:\/\/([a-z0-9-]+\.)?jotform\.com$/.test(e.origin)) return;
    var d = e.data;
    if (!d || d.action !== "submission-completed" || String(d.formID) !== MODULO_JOTFORM) return;
    if (leadMandato || !attivo) return;
    leadMandato = true;
    evento("Lead", "generate_lead");
  });

  function cancellaCookie() {
    var parti = location.hostname.split(".");
    var domini = ["", location.hostname, "." + parti.slice(-2).join(".")];
    document.cookie.split(";").forEach(function (c) {
      var nome = c.split("=")[0].trim();
      if (!/^(_fbp|_fbc|_ga|_gid|_gat|_gcl)/.test(nome)) return;
      domini.forEach(function (d) {
        document.cookie = nome + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/" + (d ? "; domain=" + d : "");
      });
    });
  }

  function chiudi() {
    if (banner) { banner.remove(); banner = null; }
  }
  function scegli(scelta) {
    salva(scelta);
    chiudi();
    if (scelta === "si") accendi();
    else if (attivo) { cancellaCookie(); location.reload(); }
  }

  function mostra() {
    if (banner) return;
    banner = document.createElement("div");
    banner.id = "dc-cookie";
    banner.setAttribute("role", "dialog");
    banner.setAttribute("aria-label", "Cookie");
    banner.innerHTML =
      '<button type="button" class="x" data-scelta="no" aria-label="Chiudi e rifiuta">&#215;</button>' +
      '<p>Con il tuo ok uso i cookie di Meta e Google per capire chi arriva sulla pagina e per le mie pubblicità. ' +
      'Se rifiuti o chiudi, restano solo quelli tecnici. <a href="/medici/cookie/">Informativa cookie</a></p>' +
      '<div class="tasti"><button type="button" data-scelta="no">Rifiuta</button>' +
      '<button type="button" data-scelta="si">Accetta</button></div>';
    banner.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-scelta]");
      if (b) scegli(b.getAttribute("data-scelta"));
    });
    document.body.appendChild(banner);
  }

  function avvia() {
    var stile = document.createElement("style");
    stile.textContent =
      "#dc-cookie{position:fixed;z-index:1000;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));max-width:460px;margin:0 auto;" +
      "box-sizing:border-box;padding:18px;border-radius:16px;background:#F3EFE6;color:#14173D;box-shadow:0 12px 40px rgba(0,0,0,.45);" +
      "font:15px/1.45 'Hanken Grotesk','Helvetica Neue','Segoe UI',sans-serif;text-align:left}" +
      "#dc-cookie p{margin:0 36px 14px 0}#dc-cookie a{color:#14173D;text-decoration:underline}" +
      "#dc-cookie .tasti{display:flex;gap:10px}" +
      "#dc-cookie .tasti button{flex:1;min-height:46px;border-radius:999px;border:2px solid #14173D;background:#14173D;color:#F3EFE6;font:600 16px/1 inherit;font-family:inherit;cursor:pointer}" +
      "#dc-cookie .x{position:absolute;top:6px;right:6px;width:44px;height:44px;border:0;background:none;color:#14173D;font-size:26px;line-height:1;cursor:pointer}" +
      ".dc-link-cookie{margin:10px 0 0;font-size:13px}.dc-link-cookie a,.dc-link-cookie button{color:inherit;text-decoration:underline;background:none;border:0;padding:8px 0;margin-right:16px;font:inherit;cursor:pointer}";
    document.head.appendChild(stile);

    var piede = document.querySelector("footer") || document.body;
    var riga = document.createElement("p");
    riga.className = "dc-link-cookie";
    riga.innerHTML = '<a href="/medici/cookie/">Informativa cookie</a><button type="button">Preferenze cookie</button>';
    riga.querySelector("button").addEventListener("click", mostra);
    piede.appendChild(riga);

    var scelta = leggi();
    if (scelta === "si") accendi();
    else if (scelta !== "no") mostra();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", avvia);
  else avvia();
})();
