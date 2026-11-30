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
    // valintaruudut ovat taulukossa lomakkeen ulkopuolella (form="merge-form"), joten ne
    // löytyvät lomakkeen elements-listasta eivätkä querySelectorAll-haulla
    function boxes() {
      return Array.prototype.filter.call(merge.elements, function (el) { return el.name === "ids" && el.type === "checkbox"; });
    }
    function checked() { return boxes().filter(function (el) { return el.checked; }); }
    var info = document.getElementById("selection-info");
    var all = document.getElementById("select-all");
    function refresh() {
      var c = checked().length;
      if (info) info.textContent = c ? "(" + c + " valittu)" : "(ei valintoja)";
      if (all) { all.checked = c > 0 && c === boxes().length; all.indeterminate = c > 0 && c < boxes().length; }
    }
    boxes().forEach(function (el) { el.addEventListener("change", refresh); });
    if (all) all.addEventListener("change", function () { boxes().forEach(function (el) { el.checked = all.checked; }); refresh(); });
    refresh();
    merge.addEventListener("submit", function (e) {
      var min = (e.submitter && e.submitter.dataset.min) ? parseInt(e.submitter.dataset.min, 10) : 2;
      if (checked().length < min) {
        e.preventDefault();
        alertBox(min > 1 ? "Valitse vähintään kaksi saman auton matkaa yhdistettäväksi." : "Valitse vähintään yksi matka raportille.");
      }
    });
  }
})();
