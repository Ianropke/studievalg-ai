#!/usr/bin/env python3
"""Build the deterministic 2026 Uddannelseszoom register dataset from official UFM XLSX.

This producer is offline-only and deterministic:
- Verifies SHA-256 of the pinned UFM/Uddannelses- og Forskningsstyrelsen XLSX.
- Uses ONLY exact normalized institution + deterministic structural title/campus
  matching against the active KOT 2026 records (never fuzzy string similarity).
- Preserves missing/empty/suppressed cells as null (never fabricates metrics).
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
from pathlib import Path
from typing import Any

from openpyxl import load_workbook

PROJECT_ROOT = Path(__file__).resolve().parents[1]
SOURCE_URL = "https://ufsn.dk/media/4h5flnu0/ufm_samlet_19jun2026.xlsx"
SOURCE_DOC_URL = "https://ufsn.dk/statistik/uddannelseszoom"
SOURCE_SHA256 = "370c6271daac177128d86b64e42e94a05dcb7c3e5fb52867d15fdd3e0b9db284"
DATASET_DATE = "2026-06-19"

DEFAULT_INPUT = PROJECT_ROOT / "data" / "sources" / "raw" / "uddannelseszoom" / "ufm_samlet_19jun2026.xlsx"
DEFAULT_KOT = PROJECT_ROOT / "web" / "src" / "data" / "kot2026.json"
DEFAULT_OUTPUT = PROJECT_ROOT / "web" / "src" / "data" / "uddannelseszoom2026.json"
DEFAULT_COMPARE_OUTPUT = PROJECT_ROOT / "web" / "src" / "data" / "uddannelseszoom_compare.json"

CITY_TO_KOMMUNE: dict[str, str] = {
    "kgs. lyngby": "lyngby-taarbæk",
    "kongens lyngby": "lyngby-taarbæk",
    "lyngby": "lyngby-taarbæk",
    "lyngby-taarbæk": "lyngby-taarbæk",
    "aarhus": "aarhus",
    "københavn": "københavn",
    "odense": "odense",
    "aalborg": "aalborg",
    "esbjerg": "esbjerg",
    "frederiksberg": "frederiksberg",
    "fredensborg": "fredensborg",
    "auning": "norddjurs",
    "nørre alslev": "guldborgsund",
    "haslev": "faxe",
    "kalundborg": "kalundborg",
    "nyborg": "nyborg",
    "maribo": "lolland",
    "tønder": "tønder",
    "aabenraa": "aabenraa",
    "rønne": "bornholm",
    "nexø": "bornholm",
    "tårs": "hjørring",
    "aars": "vesthimmerlands",
    "hobro": "mariagerfjord",
    "skive": "skive",
    "grenaa": "norddjurs",
    "viborg": "viborg",
    "svendborg": "svendborg",
    "herning": "herning",
    "horsens": "horsens",
    "silkeborg": "silkeborg",
    "vejle": "vejle",
    "kolding": "kolding",
    "hillerød": "hillerød",
    "næstved": "næstved",
    "slagelse": "slagelse",
    "roskilde": "roskilde",
    "holbæk": "holbæk",
    "nykøbing f": "guldborgsund",
    "nykøbing falster": "guldborgsund",
    "ballerup": "ballerup",
    "glostrup": "glostrup",
    "ringsted": "ringsted",
    "køge": "køge",
    "vordingborg": "vordingborg",
    "holstebro": "holstebro",
    "randers": "randers",
    "sønderborg": "sønderborg",
    "haderslev": "haderslev",
    "ikast": "ikast-brande",
    "thisted": "thisted",
    "hjørring": "hjørring",
    "kalø": "syddjurs",
    "tjele": "viborg",
    "foulum": "viborg",
    "slangerup": "frederikssund",
    "tåstrup": "høje-taastrup",
    "taastrup": "høje-taastrup",
    "skovlunde": "ballerup",
}

DEGREE_PREFIX_RULES: tuple[tuple[str, str], ...] = (
    (r"^professionsbachelor,\s*", "strip_prof"),
    (r"^professionsbachelor i\s+", "strip_profi"),
    (r"^diplomingeniør,\s*", "strip_diplom"),
    (r"^diplomingeniør i\s+", "strip_diplomi"),
    (r"^erhvervsakademiuddannelse,\s*", "strip_ea"),
    (r"^teknisk videnskab \(civilingeniør\)\s+", "strip_dtu_civil"),
    (r"^bachelor i\s+", "strip_ba"),
    (r"^bachelor of science \(bsc\) in engineering \((.+)\)$", "strip_sdu_bsc_eng"),
    (r"^bachelor of engineering \(beng\) in (.+)$", "strip_beng"),
    (r"^bachelor of science \(bsc\) in (.+)$", "strip_bsc"),
    (r"^bachelor of arts \(ba\) in (.+)$", "strip_ba_en"),
)


class UddannelseszoomImportError(ValueError):
    """Raised when the official Uddannelseszoom workbook fails verification."""


def file_sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def norm(value: Any) -> str:
    return re.sub(r"\s+", " ", str(value or "").strip().lower())


def city_to_kommune(city: str) -> str:
    cleaned = norm(city)
    cleaned = re.sub(r"\s+[a-zæøå]{1,2}$", "", cleaned)
    return CITY_TO_KOMMUNE.get(cleaned, cleaned)


def parse_dk_int(value: Any) -> int | None:
    if value is None or isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value
    if isinstance(value, float):
        return int(round(value)) if value == value else None
    text = str(value).strip()
    if not text or text.lower() == "ingen data":
        return None
    cleaned = text.replace(".", "").replace(" ", "")
    if re.fullmatch(r"-?\d+", cleaned):
        return int(cleaned)
    return None


def parse_dk_float(value: Any) -> float | None:
    if value is None or isinstance(value, bool):
        return None
    if isinstance(value, (int, float)):
        return float(value) if value == value else None
    text = str(value).strip()
    if not text or text.lower() == "ingen data":
        return None
    cleaned = text.replace(".", "").replace(",", ".")
    try:
        parsed = float(cleaned)
    except ValueError:
        return None
    return parsed


def clean_period(value: Any) -> str | None:
    text = str(value or "").strip()
    if not text or text.lower() == "ingen data":
        return None
    m = re.fullmatch(r"(\d{4})\d{2}-(\d{4})\d{2}", text)
    if m:
        y1, y2 = m.group(1), m.group(2)
        return y1 if y1 == y2 else f"{y1}–{y2}"
    return text


def normalize_ug_url(value: Any) -> str | None:
    text = str(value or "").strip()
    if not text:
        return None
    if text.startswith("http://www.ug.dk"):
        return "https://www.ug.dk" + text[len("http://www.ug.dk"):]
    if text.startswith("www.ug.dk"):
        return "https://" + text
    if text.startswith("https://"):
        return text
    return None


def kot_title_candidates(kot_title: str) -> tuple[str, list[tuple[str, str]]]:
    parts = [p.strip() for p in str(kot_title).split(",") if p.strip()]
    parts = [p for p in parts if not re.match(r"^(studiestart|study start):", p, re.I)]
    parts = [p for p in parts if not re.match(r"^(e-læring|online|udbudt på engelsk|international)$", p, re.I)]
    city = parts[-1] if len(parts) >= 2 else ""
    base = ", ".join(parts[:-1]) if len(parts) >= 2 else parts[0]

    candidates: list[tuple[str, str]] = []

    def add(method: str, candidate: str) -> None:
        normalized = norm(candidate)
        if normalized and all(normalized != existing for _, existing in candidates):
            candidates.append((method, normalized))

    add("exact_base", base)
    for pattern, label in DEGREE_PREFIX_RULES:
        match = re.match(pattern, base, flags=re.I)
        if match:
            extracted = match.group(1) if match.lastindex else re.sub(pattern, "", base, flags=re.I)
            add(label, extracted)
            if label == "strip_diplom":
                add("diploming_i", f"diplomingeniør i {extracted}")
            if label == "strip_dtu_civil":
                add("dtu_civil_suffix", f"{extracted} (civilingeniør)")

    base_noparen = re.sub(r"\s*\([^)]*\)\s*", " ", base).strip()
    if base_noparen != base:
        add("strip_paren", base_noparen)

    ha_match = re.match(r"^erhvervsøkonomi-([^,]+),\s*ha\b", base, flags=re.I)
    if ha_match:
        sub = ha_match.group(1).strip()
        add("cbs_ha_og", f"erhvervsøkonomi og {sub}")
        if sub.lower() in {"jura", "erhvervsret"}:
            add("cbs_ha_erhvervsjura", "erhvervsøkonomi og erhvervsjura")
    if re.match(r"^erhvervsøkonomi,\s*ha$", base, flags=re.I):
        add("cbs_ha_almen", "erhvervsøkonomi")

    return city, candidates


def extract_uz_record(
    row: dict[str, Any],
    match_method: str,
    by_foreign_key: dict[str, dict[str, Any]],
) -> dict[str, Any]:
    brancher = []
    for i in (1, 2, 3, 4):
        name = str(row.get(f"branchetxt{i}") or "").strip()
        pct = parse_dk_int(row.get(f"branchepct{i}"))
        if name and pct is not None:
            brancher.append({"navn": name, "pct": pct})

    foerstejob = []
    for i in (1, 2, 3, 4):
        way = str(row.get(f"foerstejob{i}tx") or "").strip()
        pct = parse_dk_int(row.get(f"foerstejob{i}pct"))
        if way and pct is not None:
            foerstejob.append({"vej": way, "pct": pct})

    kandidater = []
    for i in (1, 2, 3):
        name = str(row.get(f"hyppigstetx{i}") or "").strip()
        pct = parse_dk_int(row.get(f"hyppigstepct{i}"))
        if name and pct is not None:
            kandidater.append({"navn": name, "pct": pct})

    kandidat_udfald = None
    top_cand_key = str(row.get("hyppigsteid1") or "").strip()
    top_cand_pct = parse_dk_int(row.get("hyppigstepct1"))
    if top_cand_key and top_cand_key in by_foreign_key:
        k_row = by_foreign_key[top_cand_key]
        k_brancher = []
        for i in (1, 2, 3):
            bname = str(k_row.get(f"branchetxt{i}") or "").strip()
            bpct = parse_dk_int(k_row.get(f"branchepct{i}"))
            if bname and bpct is not None:
                k_brancher.append({"navn": bname, "pct": bpct})
        k_foerstejob = []
        for i in (1, 2, 3):
            way = str(k_row.get(f"foerstejob{i}tx") or "").strip()
            fpct = parse_dk_int(k_row.get(f"foerstejob{i}pct"))
            if way and fpct is not None:
                k_foerstejob.append({"vej": way, "pct": fpct})
        k_loen = parse_dk_int(k_row.get("maanedloen_nyudd"))
        k_ledighed = parse_dk_int(k_row.get("ledighed_nyudd"))
        if k_loen is not None or k_ledighed is not None:
            kandidat_udfald = {
                "titel": str(k_row.get("Titel") or "").strip(),
                "inst": str(k_row.get("hovedinsttx") or "").strip(),
                "overgang_pct": top_cand_pct,
                "maanedloen_nyudd": k_loen,
                "maanedloen_nyudd_p25": parse_dk_int(k_row.get("maanedloenp25_nyudd")),
                "maanedloen_nyudd_p75": parse_dk_int(k_row.get("maanedloenp75_nyudd")),
                "maanedloen_nyudd_periode": clean_period(k_row.get("maanedloen_nyudd_statusaar")),
                "maanedloen_nyudd_n": parse_dk_int(k_row.get("maanedloen_nyudd_n")),
                "ledighed_nyudd_pct": k_ledighed,
                "ledighed_nyudd_periode": clean_period(k_row.get("ledighed_nyudd_statusaar")),
                "ledighed_nyudd_n": parse_dk_int(k_row.get("ledighed_nyudd_n")),
                "maanedloen_10aar": parse_dk_int(k_row.get("maanedloen_10aar")),
                "ledighed_10aar_pct": parse_dk_int(k_row.get("ledighed_10aar")),
                "privat_sektor_pct": parse_dk_int(k_row.get("offt_privat")),
                "ruster_til_job_likert": parse_dk_float(k_row.get("ruster_til_job_likert")),
                "brancher": k_brancher,
                "foerstejob": k_foerstejob,
            }

    return {
        "udd6": str(row.get("udd6") or "").strip() or None,
        "titel_uz": str(row.get("Titel") or "").strip(),
        "kategori": str(row.get("displaydocclass") or "").strip() or None,
        "ug_url": normalize_ug_url(row.get("url")),
        "kommune": str(row.get("instkommunetx") or "").strip() or None,
        "match_method": match_method,
        "afbrud_pct": parse_dk_int(row.get("afbrud")),
        "afbrud_periode": clean_period(row.get("afbrud_statusaar")),
        "afbrud_n": parse_dk_int(row.get("afbrud_n")),
        "ledighed_nyudd_pct": parse_dk_int(row.get("ledighed_nyudd")),
        "ledighed_nyudd_periode": clean_period(row.get("ledighed_nyudd_statusaar")),
        "ledighed_nyudd_n": parse_dk_int(row.get("ledighed_nyudd_n")),
        "maanedloen_nyudd": parse_dk_int(row.get("maanedloen_nyudd")),
        "maanedloen_nyudd_p25": parse_dk_int(row.get("maanedloenp25_nyudd")),
        "maanedloen_nyudd_p75": parse_dk_int(row.get("maanedloenp75_nyudd")),
        "maanedloen_nyudd_periode": clean_period(row.get("maanedloen_nyudd_statusaar")),
        "maanedloen_nyudd_n": parse_dk_int(row.get("maanedloen_nyudd_n")),
        "ledighed_10aar_pct": parse_dk_int(row.get("ledighed_10aar")),
        "ledighed_10aar_periode": clean_period(row.get("ledighed_10aar_statusaar")),
        "maanedloen_10aar": parse_dk_int(row.get("maanedloen_10aar")),
        "maanedloen_10aar_p25": parse_dk_int(row.get("maanedloenp25_10aar")),
        "maanedloen_10aar_p75": parse_dk_int(row.get("maanedloenp75_10aar")),
        "maanedloen_10aar_periode": clean_period(row.get("maanedloen_10aar_statusaar")),
        "tidsforbrug_timer": parse_dk_float(row.get("tidsforbrug_p50")),
        "studiejob_pct": parse_dk_int(row.get("tidsforbrug_studjob_pct")),
        "praktik_pct": parse_dk_float(row.get("uddaktivitet_praktik_pct")),
        "fagligmiljo_likert": parse_dk_float(row.get("fagligmiljo_likert")),
        "socialtmiljo_likert": parse_dk_float(row.get("socialtmiljo_likert")),
        "tilpas_likert": parse_dk_float(row.get("tilpas_likert")),
        "ruster_til_job_likert": parse_dk_float(row.get("ruster_til_job_likert")),
        "privat_sektor_pct": parse_dk_int(row.get("offt_privat")),
        "brancher": brancher[:3],
        "foerstejob": foerstejob[:3],
        "hyppigste_kandidater": kandidater[:3],
        "kandidat_udfald": kandidat_udfald,
    }


def build_uddannelseszoom_snapshot(input_path: Path, kot_path: Path, *, verify_hash: bool = True) -> tuple[dict[str, Any], dict[str, Any]]:
    actual_hash = file_sha256(input_path)
    if verify_hash and actual_hash != SOURCE_SHA256:
        raise UddannelseszoomImportError(
            f"source hash mismatch: expected {SOURCE_SHA256}, got {actual_hash}"
        )

    kot_payload = json.loads(kot_path.read_text(encoding="utf-8"))
    kot_records = kot_payload.get("records") or []

    wb = load_workbook(input_path, read_only=True, data_only=True)
    ws = wb.active
    rows_iter = ws.iter_rows(values_only=True)
    headers = tuple(next(rows_iter))
    for req in ("Titel", "hovedinst", "hovedinsttx", "instkommunetx", "Educational_Category", "url"):
        if req not in headers:
            raise UddannelseszoomImportError(f"missing expected Uddannelseszoom column: {req!r}")

    by_inst_title: dict[tuple[str, str], list[dict[str, Any]]] = {}
    by_foreign_key: dict[str, dict[str, Any]] = {}
    for raw_row in rows_iter:
        row = dict(zip(headers, raw_row))
        if str(row.get("hovedinst") or "") == "999999":
            continue
        aid = str(row.get("artikel_id") or "").strip()
        uid = str(row.get("udbud_id") or "").strip()
        if aid and uid:
            by_foreign_key[f"{aid}:{uid}"] = row
        if row.get("Educational_Category") == "Kandidatuddannelser":
            continue
        inst = norm(row.get("hovedinsttx"))
        for col in ("Titel", "kaldenavn"):
            val = norm(row.get(col))
            if val:
                by_inst_title.setdefault((inst, val), []).append(row)

    matched_records: dict[str, dict[str, Any]] = {}
    compare_records: dict[str, dict[str, Any]] = {}
    ambiguous_count = 0
    unmatched_count = 0

    for kot in kot_records:
        kot_nr = str(kot["kot_nr"])
        inst = norm(kot["institution"])
        city, candidates = kot_title_candidates(kot["title"])
        kommune = city_to_kommune(city)

        hit: tuple[str, dict[str, Any]] | None = None
        was_ambiguous = False
        for method, cand in candidates:
            pool = by_inst_title.get((inst, cand), [])
            if len(pool) == 1:
                hit = (method, pool[0])
                break
            if len(pool) > 1:
                city_hits = [
                    r for r in pool
                    if kommune and (norm(r.get("instkommunetx")) == kommune or kommune in norm(r.get("instkommunetx")))
                ]
                if len(city_hits) == 1:
                    hit = (f"{method}+kommune", city_hits[0])
                    break
                if len(city_hits) > 1:
                    was_ambiguous = True

        if hit is None:
            if was_ambiguous:
                ambiguous_count += 1
            else:
                unmatched_count += 1
            continue

        method, row = hit
        record = extract_uz_record(row, method, by_foreign_key)
        matched_records[kot_nr] = record
        kand = record.get("kandidat_udfald") or {}
        compare_records[kot_nr] = {
            "loen": record["maanedloen_nyudd"] if record["maanedloen_nyudd"] is not None else kand.get("maanedloen_nyudd"),
            "loen_er_kandidat": record["maanedloen_nyudd"] is None and kand.get("maanedloen_nyudd") is not None,
            "loen10": record["maanedloen_10aar"] if record["maanedloen_10aar"] is not None else kand.get("maanedloen_10aar"),
            "ledighed": record["ledighed_nyudd_pct"] if record["ledighed_nyudd_pct"] is not None else kand.get("ledighed_nyudd_pct"),
            "ledighed_er_kandidat": record["ledighed_nyudd_pct"] is None and kand.get("ledighed_nyudd_pct") is not None,
            "afbrud": record["afbrud_pct"],
            "praktik": record["praktik_pct"],
            "ug_url": record["ug_url"],
        }

    full_payload = {
        "source": "Uddannelses- og Forskningsstyrelsen (Uddannelseszoom / DST)",
        "source_url": SOURCE_URL,
        "documentation_url": SOURCE_DOC_URL,
        "source_sha256": actual_hash,
        "dataset_date": DATASET_DATE,
        "matching_policy": "Exact normalized institution + deterministic KOT structural title/kommune match (no fuzzy matching)",
        "total_kot2026_count": len(kot_records),
        "matched_count": len(matched_records),
        "ambiguous_count": ambiguous_count,
        "unmatched_count": unmatched_count,
        "records": matched_records,
    }
    compare_payload = {
        "dataset_date": DATASET_DATE,
        "source_url": SOURCE_DOC_URL,
        "records": compare_records,
    }
    return full_payload, compare_payload


def atomic_write_json(path: Path, payload: dict[str, Any], *, compact: bool = False) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(path.suffix + ".tmp")
    content = (
        json.dumps(payload, ensure_ascii=False, separators=(",", ":"))
        if compact
        else json.dumps(payload, ensure_ascii=False, indent=2) + "\n"
    )
    tmp.write_text(content, encoding="utf-8")
    os.replace(tmp, path)


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, default=DEFAULT_INPUT)
    parser.add_argument("--kot", type=Path, default=DEFAULT_KOT)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    parser.add_argument("--compare-output", type=Path, default=DEFAULT_COMPARE_OUTPUT)
    args = parser.parse_args(argv)

    full_payload, compare_payload = build_uddannelseszoom_snapshot(args.input, args.kot)
    atomic_write_json(args.output, full_payload, compact=False)
    atomic_write_json(args.compare_output, compare_payload, compact=True)
    print(
        f"--> Uddannelseszoom 2026: matched {full_payload['matched_count']}/{full_payload['total_kot2026_count']} "
        f"(ambiguous={full_payload['ambiguous_count']}, unmatched={full_payload['unmatched_count']})"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
