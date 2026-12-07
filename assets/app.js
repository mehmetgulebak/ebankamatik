// Arama formu: güzergâh sayfası seçilen dilde varsa oraya, yoksa İngilizce sürüme gider.
var routesP;
function routes() { return routesP || (routesP = fetch("/assets/routes.json").then(function (r) { return r.json(); })); }
document.querySelectorAll("form.search").forEach(function (f) {
  var L = f.dataset.lang;
  f.querySelector(".swap").addEventListener("click", function () {
    var a = f.elements.from, b = f.elements.to, x = a.value; a.value = b.value; b.value = x;
  });
  f.addEventListener("submit", function (e) {
    e.preventDefault();
    var a = f.elements.from.value, b = f.elements.to.value;
    if (!a || !b || a === b) return;
    routes().then(function (R) {
      var cl = R.countryLangs, ok = L === R.def || (cl[a] || []).indexOf(L) > -1 || (cl[b] || []).indexOf(L) > -1;
      var l = ok ? L : R.def, d = R.langs[l];
      location.href = "/" + l + "/" + d.pattern.replace("{from}", d.slugs[a]).replace("{to}", d.slugs[b]) + "/";
    });
  });
});
