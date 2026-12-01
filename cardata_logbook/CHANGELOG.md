# Muutosloki

## 1.0.5
- Raportti valituista matkoista toimii nyt kuukausirajan yli: valinta säilyy (auton mukaan), kun vaihdat
  kuukautta tai vuotta, ja raportille tulevat kaikkien kuukausien valitut matkat. Laskuri kertoo, montako
  valituista on muilla kuukausilla, ja *Tyhjennä valinta* poistaa valinnat. Yhdistäminen koskee edelleen
  vain näkyvän sivun matkoja.

## 1.0.4
- Raportti valituista matkoista (esim. matkalaskun liitteeksi): rastita matkat Matkat-listassa ja paina
  *Raportti valituista (PDF)* tai *(Excel)*. Raportti sisältää vain valitut matkat aikajärjestyksessä,
  niiden yhteiskilometrit ja auton tiedot, ja se on merkitty osaraportiksi. Excel on vain luku eikä sitä voi tuoda takaisin.
- Valintaruudut näkyvät nyt myös lukittujen kuukausien matkoilla (raporttia varten; yhdistää voi edelleen vain avoimia matkoja).
  Otsikkorivin ruudulla voi valita kaikki listan matkat.

## 1.0.3
- Matkat-sivu näyttää uusimman matkan ensimmäisenä. Mittarilukeman aukko näkyy edelleen kahden matkan välissä.
- Matkat- ja Kulut-sivun kuukausivalinta ei enää jää selaimen muistiin, vaan sivu avautuu aina kuluvaan kuukauteen.
- Korjaus: "Yhdistä valitut matkat" ei tehnyt mitään. Painike laski valitut matkat väärin (nolla) ja näytti ilmoituksen sivun yläreunassa, jota ei näkynyt. Ilmoitus vieritetään nyt näkyviin.
- Sivun alalaidan versionumero korjattu.

## 1.0.2
- Korjaus: lataus muualla kuin kotona jäi kirjaamatta, jos auto lähti kotoa ilman irrotustietoa
  (latausmenetelmä pysyi `AC_TYPE2PLUG`). Lataus tunnistetaan nyt myös auton lataustilasta.
- Päivityksen jälkeen lisäosa hakee kerran Home Assistantin historiasta (`backfill_max_hours`, oletus 24 h)
  lataukset, jotka puuttuvat kirjanpidosta. Jo kirjattuihin latauksiin ei kosketa.

## 1.0.1
- Uusi logo ilman BMW-nimeä (lisäosakaupan kuva näytti vielä vanhaa nimeä).
- Palautus raporttikansion tietokantavarmuuskopioista, jos siirtopakettia ei ole.

## 1.0.0
- Ensimmäinen julkinen versio nimellä **CarData Logbook**.
- Autot löytyvät automaattisesti Home Assistantin BMW CarData -integraatiosta VIN:n perusteella, ja niitä hallitaan Autot-sivulla.
- Käyttövoimat BEV, PHEV ja ICE, polttoaine bensiini tai diesel.
- Ajojen tunnistus CarDatan liiketilasta, sijainnista ja mittarilukemasta (haamuliikkeet ja myöhässä tuleva pysähdys huomioidaan), lataustauot kesken matkan.
- Kululaskenta (kWh ja litrat), yhteinen kotilaturi usealle autolle.
- Raportit PDF, Excel (kommenttien tuonti) ja CSV; mittarijatkuvuus, muutosloki, kuukausien lukitus SHA-256-arkistolla.
- Siirtopaketti: tiedot voi siirtää toisesta asennuksesta (Asetukset → Kirjoita siirtopaketti).
