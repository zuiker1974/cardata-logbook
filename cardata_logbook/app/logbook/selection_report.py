"""Raportti käsin valituista matkoista (esim. matkalaskun liite). Aina yhden auton matkat.

Valintaraportti on lisätuloste: se ei korvaa kuukausi- tai vuosiraporttia, eikä sen Exceliä voi tuoda
takaisin (siinä ei ole _meta-välilehteä). Matkojen tiedot luetaan samasta tietokannasta ja samalla
trip_row-muotoilulla kuin muissa raporteissa, joten luvut ovat samat kuin virallisessa raportissa.
"""
from __future__ import annotations

import io

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from reportlab.lib.units import mm
from reportlab.platypus import Spacer

from . import timeutil
from .database import LogbookError
from .integrity import summarize
from .report_data import APP_VERSION, ReportContext, fmt_km

TITLE = "Valitut matkat"
NOTE = (
    "Osaraportti käsin valituista matkoista (esim. matkalaskun liitteeksi). "
    "Virallinen ajopäiväkirja on kuukausi- tai vuosiraportti, joka sisältää kaikki ajot."
)
MAX_TRIPS = 500


def parse_ids(values) -> list[int]:
    ids: list[int] = []
    for v in values:
        s = str(v).strip()
        if s.isdigit() and int(s) not in ids:
            ids.append(int(s))
    return ids


def selected_trips(ctx: ReportContext, ids: list[int]) -> list[dict]:
    """Hae valitut matkat tämän auton tietokannasta aikajärjestyksessä. Virhe, jos jokin ei kelpaa."""
    if not ids:
        raise LogbookError("Valitse vähintään yksi matka raportille.")
    if len(ids) > MAX_TRIPS:
        raise LogbookError(f"Valitse enintään {MAX_TRIPS} matkaa kerralla.")
    trips = []
    for tid in ids:
        t = ctx.db.get_trip(tid)
        if t is None:
            raise LogbookError(
                f"Matkaa {tid} ei ole auton {ctx.vehicle_id} ajopäiväkirjassa. Raportille voi valita vain saman auton matkoja."
            )
        if t["merged_into_id"] is not None:
            raise LogbookError(f"Matka {tid} on yhdistetty matkaan {t['merged_into_id']}. Valitse yhdistetty matka.")
        trips.append(t)
    trips.sort(key=lambda t: (t["start_time"], t["id"]))
    return trips


def _span(trips: list[dict]) -> tuple[str, str]:
    first = timeutil.fmt_date(trips[0]["start_time"])
    last = timeutil.fmt_date(trips[-1]["end_time"] or trips[-1]["start_time"])
    return first, last


def file_name(ctx: ReportContext, trips: list[dict], ext: str) -> str:
    a = timeutil.to_local(trips[0]["start_time"]).strftime("%Y-%m-%d")
    b = timeutil.to_local(trips[-1]["end_time"] or trips[-1]["start_time"]).strftime("%Y-%m-%d")
    span = a if a == b else f"{a}_{b}"
    return f"{ctx.file_prefix()}_valitut_{span}.{ext}"


def _period_label(trips: list[dict]) -> str:
    first, last = _span(trips)
    return first if first == last else f"{first}–{last}"


def build_selection_pdf(ctx: ReportContext, trips: list[dict]) -> bytes:
    from .pdf_report import S_BODY, S_PARTIAL, S_TITLE, P, _info_table, _legend, _render, _trip_table

    rows = ctx.rows(trips)
    summary = summarize(trips)
    period = _period_label(trips)
    story = [
        P(f"Ajopäiväkirja: {TITLE.lower()}", S_TITLE),
        P(f"{TITLE}: {len(trips)} matkaa, {fmt_km(summary['total_km'])} km", S_PARTIAL),
        P(NOTE, S_BODY),
        Spacer(1, 3 * mm),
        _info_table(ctx, trips[0]["start_time"], period, summary, ctx.drivers(trips)),
        Spacer(1, 1.5 * mm),
        P(
            "Mittarilukemat alussa ja lopussa ovat valittujen matkojen pienin ja suurin lukema. "
            "Valittujen matkojen välissä voi olla muita ajoja, joten osaraportista ei tarkisteta mittarin jatkuvuutta.",
            S_BODY,
        ),
        Spacer(1, 3 * mm),
        _trip_table(rows, subtotal_label="Valitut matkat yhteensä"),
        Spacer(1, 3 * mm),
        P("Matkojen tunnisteet ajopäiväkirjassa: " + ", ".join(str(t["id"]) for t in trips), S_BODY),
        _legend(),
    ]
    return _render(ctx, story, period, "Valittujen matkojen osaraportti")




def build_selection_xlsx(ctx: ReportContext, trips: list[dict]) -> bytes:
    from .xlsx_report import HEADERS, WIDTHS, _protect, _row_values

    rows = ctx.rows(trips)
    summary = summarize(trips)
    info = ctx.info_for(trips[0]["start_time"])
    wb = Workbook()
    ws = wb.active
    ws.title = "Valitut matkat"
    bold = Font(bold=True)
    head_fill = PatternFill("solid", fgColor="E2E8F0")

    ws.cell(row=1, column=1, value=f"Ajopäiväkirja: {TITLE.lower()} – {ctx.vehicle.id} {ctx.vehicle.plate}").font = Font(bold=True, size=13)
    ws.cell(row=2, column=1, value=NOTE).font = Font(bold=True, color="1D4ED8")
    facts = [
        ("Auto", f"{info.get('make') or ctx.vehicle.make} {info.get('model') or ctx.vehicle.model}"),
        ("Rekisterinumero", info.get("plate") or ctx.vehicle.plate),
        ("VIN", info.get("vin") or ctx.vehicle.vin),
        ("Kuljettaja", ", ".join(ctx.drivers(trips)) or info.get("driver") or ctx.vehicle.driver),
        ("Ajanjakso", _period_label(trips)),
        ("Matkoja", len(trips)),
        ("Ajettu yhteensä, km", summary["total_km"]),
        ("Työajot, km", summary["business_km"]),
        ("Yksityisajot (sis. työmatkat), km", summary["private_all_km"]),
        ("josta työmatkat, km", summary["commute_km"]),
        ("Luotu", f"{timeutil.fmt_datetime(timeutil.now_iso())} · CarData Logbook v{APP_VERSION}"),
    ]
    r = 4
    for k, v in facts:
        ws.cell(row=r, column=1, value=k).font = bold
        ws.cell(row=r, column=4, value=v)
        ws.merge_cells(start_row=r, start_column=1, end_row=r, end_column=3)
        r += 1
    r += 1
    header_row = r
    for i, h in enumerate(HEADERS, start=1):
        c = ws.cell(row=header_row, column=i, value=h)
        c.font = bold
        c.fill = head_fill
        c.alignment = Alignment(wrap_text=True, vertical="top")
        ws.column_dimensions[get_column_letter(i)].width = WIDTHS[i - 1]
    for row in rows:
        r += 1
        for col, value in enumerate(_row_values(row), start=1):
            ws.cell(row=r, column=col, value=value).alignment = Alignment(wrap_text=col in (4, 5, 10, 11, 12), vertical="top")
    r += 1
    ws.cell(row=r, column=1, value="Yhteensä").font = bold
    ws.cell(row=r, column=8, value=summary["total_km"]).font = bold
    ws.freeze_panes = ws.cell(row=header_row + 1, column=1)
    _protect(ws)

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()
