// Canlı fiyat tablosu: Wise karşılaştırma verisi (tarayıcıdan, CORS açık) + piyasa ortası kur.
// Tutar değişince ve her 60 sn'de yenilenir. Ortaklığı olan sağlayıcılar /go/ üzerinden yönlenir.
(function () {
  var box = document.querySelector(".live");
  if (!box) return;
  var d = box.dataset, S = JSON.parse(d.i18n), AFF = JSON.parse(d.aff), LOGOS = d.logos ? JSON.parse(d.logos) : {};
  var L = d.lang, fc = d.fc, tc = d.tc, input = box.querySelector("input"), rows = box.querySelector(".live-rows");
  var midEl = box.querySelector(".mid"), timer, seq = 0, mid = null;
  var money = function (v, c) { try { return new Intl.NumberFormat(L, { style: "currency", currency: c, maximumFractionDigits: v >= 1000 ? 0 : 2 }).format(v); } catch (e) { return v.toFixed(2) + " " + c; } };
  var num = function (v, n) { return new Intl.NumberFormat(L, { maximumFractionDigits: n }).format(v); };
  var rtf = window.Intl && Intl.RelativeTimeFormat ? new Intl.RelativeTimeFormat(L, { numeric: "auto" }) : null;
  var ago = function (iso) {
    var s = (Date.parse(iso) - Date.now()) / 1000, a = Math.abs(s);
    if (!rtf) return "";
    return a < 3600 ? rtf.format(Math.round(s / 60), "minute") : a < 86400 ? rtf.format(Math.round(s / 3600), "hour") : rtf.format(Math.round(s / 86400), "day");
  };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  function loadMid() {
    return fetch("https://open.er-api.com/v6/latest/" + fc).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.rates && j.rates[tc]) { mid = j.rates[tc]; midEl.textContent = S.mid + ": 1 " + fc + " = " + num(mid, 4) + " " + tc; }
    }).catch(function () {});
  }

  function render(list, amount) {
    // Bu güzergâh için sağlayıcı verisi yoksa: tutarın piyasa ortası karşılığını göster (aşağıda sabit liste durur)
    if (!list.length) {
      box.classList.add("nodata");
      rows.innerHTML = mid ? '<div class="midconv"><span>' + esc(S.mid) + "</span><strong>" + money(amount, fc) + " ≈ " + money(amount * mid, tc) + "</strong></div>" : "";
      return;
    }
    box.classList.remove("nodata");
    var best = list[0].got;
    rows.innerHTML = list.map(function (x, i) {
      var p = x.p, q = x.q, id = AFF[p.alias];
      // Önce sağlayıcı panelinde onaylanan yerel logo, yoksa Wise verisindeki logo
      var logo = LOGOS[p.alias] || (p.logos && p.logos.normal && (p.logos.normal.svgUrl || p.logos.normal.pngUrl));
      var diff = i ? '<small class="neg">−' + money(best - x.got, tc) + "</small>" : '<small class="tag">' + esc(S.best) + "</small>";
      var cta = id ? '<a class="cta sm" rel="sponsored nofollow noopener" target="_blank" href="/go/' + id + "/?from=" + d.from + "&to=" + d.to + "&lang=" + L + '">' + esc(S.go.replace("{p}", p.name)) + ' →</a><small class="ad">' + esc(S.ad) + "</small>" : "";
      return '<div class="lrow' + (i ? "" : " first") + '">' +
        '<div class="lp">' + (logo ? '<img src="' + esc(logo) + '" alt="" loading="lazy" width="96" height="28">' : "") + "<b>" + esc(p.name) + "</b><small>" + esc(ago(q.dateCollected)) + "</small></div>" +
        '<div class="lg"><span>' + esc(S.gets) + "</span><strong>" + money(x.got, tc) + "</strong>" + diff + "</div>" +
        '<div class="lm"><span>' + esc(S.rate) + " " + num(q.rate, 4) + "</span><span>" + esc(S.fee) + " " + money(q.fee, fc) + "</span></div>" +
        '<div class="lc">' + cta + "</div></div>";
    }).join("");
  }

  function load() {
    var amount = Math.max(1, +input.value || 0), my = ++seq;
    box.classList.add("busy");
    fetch("https://api.wise.com/v4/comparisons/?sourceCurrency=" + fc + "&targetCurrency=" + tc + "&sendAmount=" + amount)
      .then(function (r) { if (!r.ok) throw r.status; return r.json(); })
      .then(function (j) {
        if (my !== seq) return;
        var list = (j.providers || []).map(function (p) {
          var q = (p.quotes || [])[0];
          // Hatalı/bayat kayıtları ayıkla: piyasa ortası kurdan %0,5+ iyi kur imkânsızdır; 14 günden eski veri gösterilmez
          if (!q || !(q.receivedAmount > 0)) return null;
          if (q.markup < -0.5 || (mid && q.rate > mid * 1.005)) return null;
          if (Date.now() - Date.parse(q.dateCollected) > 14 * 864e5) return null;
          return { p: p, q: q, got: q.receivedAmount };
        }).filter(Boolean).sort(function (a, b) { return b.got - a.got; });
        render(list, amount);
      })
      .catch(function () { if (my === seq) rows.innerHTML = '<p class="muted">' + esc(S.err) + "</p>"; })
      .then(function () { box.classList.remove("busy"); });
  }

  input.addEventListener("input", function () { clearTimeout(timer); timer = setTimeout(load, 450); });
  loadMid().then(load, load);
  setInterval(function () { if (!document.hidden) load(); }, 60000);
})();
