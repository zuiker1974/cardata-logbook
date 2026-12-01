// Pikamuokkaus: ajotyyppi, tarkoitus ja kommentti tallentuvat heti (muutos / Enter / kentästä poistuminen)
(function () {
  function save(el) {
    var url = el.dataset.url;
    var value = el.value;
    if (el.dataset.last === value) return;
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ field: el.dataset.field, value: value }),
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        el.classList.remove("saved", "save-err");
        if (res.ok && res.j.ok) {
          el.dataset.last = value;
          el.classList.add("saved");
          el.title = "Tallennettu";
          setTimeout(function () { el.classList.remove("saved"); }, 1200);
        } else {
          el.classList.add("save-err");
          el.title = (res.j && res.j.error) || "Tallennus epäonnistui";
          alertBox(el.title);
        }
      })
      .catch(function () { el.classList.add("save-err"); alertBox("Tallennus epäonnistui (yhteysvirhe)"); });
  }
  function alertBox(text) {
    var box = document.getElementById("live-msg");
    if (box) {
      box.textContent = text;
      box.style.display = "block";
      if (box.scrollIntoView) box.scrollIntoView({ block: "center" });
    }
  }
  document.querySelectorAll("[data-field]").forEach(function (el) {
    el.dataset.last = el.value;
    if (el.tagName === "SELECT") {
      el.addEventListener("change", function () { save(el); });
    } else {
      el.addEventListener("blur", function () { save(el); });
      el.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); el.blur(); } });
    }
  });
  // viimeksi valittu auto muistetaan selaimessa
  var car = document.body.dataset.vehicle;
  try {
    if (car) localStorage.setItem("bmwLogbookLastVehicle", car);
    var last = localStorage.getItem("bmwLogbookLastVehicle");
    if (last) document.querySelectorAll("[data-car='" + last + "']").forEach(function (c) { c.classList.add("last"); });
  } catch (e) { /* localStorage ei käytettävissä */ }
  var merge = document.getElementById("merge-form");
  if (merge) {
    // Valinta muistetaan auton mukaan selaimessa, jotta raportille voi koota matkoja usealta
    // kuukaudelta (esim. marras-joulukuu). Valintaruudut ovat taulukossa lomakkeen ulkopuolella
    // (form="merge-form"), joten ne löytyvät lomakkeen elements-listasta.
    var key = "cardataLogbookSelection:" + (car || "");
    function load() {
      try { var v = JSON.parse(localStorage.getItem(key) || "[]"); return Array.isArray(v) ? v.map(String) : []; }
      catch (e) { return []; }
    }
    function store(ids) { try { localStorage.setItem(key, JSON.stringify(ids)); } catch (e) { /* ei muistia */ } }
    var selected = load();
    function boxes() {
      return Array.prototype.filter.call(merge.elements, function (el) { return el.name === "ids" && el.type === "checkbox"; });
    }
    function visibleIds() { return boxes().map(function (el) { return el.value; }); }
    function checked() { return boxes().filter(function (el) { return el.checked; }); }
    var info = document.getElementById("selection-info");
    var all = document.getElementById("select-all");
    function sync() {
      // näkyvien ruutujen tila talteen, muiden sivujen valinnat säilyvät
      var vis = visibleIds();
      selected = selected.filter(function (id) { return vis.indexOf(id) < 0; })
        .concat(checked().map(function (el) { return el.value; }));
      store(selected);
    }
    function refresh() {
      var c = checked().length, n = selected.length, other = n - c;
      if (info) {
        info.textContent = n ? "(" + n + " valittu" + (other > 0 ? ", joista " + other + " muilla kuukausilla" : "") + ")" : "(ei valintoja)";
      }
      if (all) { all.checked = c > 0 && c === boxes().length; all.indeterminate = c > 0 && c < boxes().length; }
    }
    boxes().forEach(function (el) {
      el.checked = selected.indexOf(el.value) >= 0;
      el.addEventListener("change", function () { sync(); refresh(); });
    });
    if (all) all.addEventListener("change", function () { boxes().forEach(function (el) { el.checked = all.checked; }); sync(); refresh(); });
    var clear = document.getElementById("selection-clear");
    if (clear) clear.addEventListener("click", function () { boxes().forEach(function (el) { el.checked = false; }); selected = []; store(selected); refresh(); });
    refresh();
    merge.addEventListener("submit", function (e) {
      Array.prototype.forEach.call(merge.querySelectorAll("input.sel-extra"), function (el) { el.remove(); });
      var isMerge = !!(e.submitter && e.submitter.dataset.merge);
      if (isMerge) {
        // yhdistetään vain tällä sivulla näkyviä matkoja
        if (checked().length < 2) { e.preventDefault(); alertBox("Valitse vähintään kaksi saman auton matkaa yhdistettäväksi."); return; }
        var vis = visibleIds();
        selected = selected.filter(function (id) { return vis.indexOf(id) < 0; });
        store(selected);
        return;
      }
      if (selected.length < 1) { e.preventDefault(); alertBox("Valitse vähintään yksi matka raportille."); return; }
      var vis2 = visibleIds();
      selected.forEach(function (id) {
        if (vis2.indexOf(id) >= 0) return;
        var h = document.createElement("input");
        h.type = "hidden"; h.name = "ids"; h.value = id; h.className = "sel-extra";
        merge.appendChild(h);
      });
    });
  }
})();
