#!/usr/bin/env python3
"""Build verified KOT 2022 and 2023 historical threshold lookup from official UFM XLSX files."""
from __future__ import annotations

import argparse
import hashlib
import json
import math
import os
from decimal import Decimal, InvalidOperation
from pathlib import Path
from typing import Any

from openpyxl import load_workbook

PROJECT_ROOT = Path(__file__).resolve().parents[1]
RAW_KOT_DIR = PROJECT_ROOT / "data" / "sources" / "raw" / "kot"
DEFAULT_2022 = RAW_KOT_DIR / "hovedtal-2022.xlsx"
DEFAULT_2023 = RAW_KOT_DIR / "kot-hovedtal-2023-excel.xlsx"
DEFAULT_OUTPUT = PROJECT_ROOT / "web" / "src" / "data" / "kot_history_2022_2023.json"

SHEET_NAME = "hovedtal med filter"
EXPECTED_HEADERS = (
    None,
    "OptOmrNr",
    "Uddannelsessted",
    "Optagelsesområder",
    "optagne",
    "standby",
    "total",
    "1. prioritet",
    "kvote 1 kvotient",
    "standby",
)

EXPECTED_SOURCES = {
    2022: {
        "url": "https://ufsn.dk/media/h11fthwz/hovedtal-2022.xlsx",
        "sha256": "aa805f32c5a0f933b61da39e02d3b44dbc626c69c7279dce8ec04160b7713096",
        "expected_count": 887,
    },
    2023: {
        "url": "https://ufsn.dk/media/om3huwxv/kot-hovedtal-2023-excel.xlsx",
        "sha256": "0cbf00d3ffcf040b9e132bb8c6273c45dcc9f4b06d6aecfec4acd0294caea03f",
        "expected_count": 951,
    },
}

NON_NUMERIC_STATUSES = frozenset(
    {
        "100 % kvote 2",
        "Alle optaget",
        "Alle optaget, ledige pladser",
        "Ikke oprettet",
        "Ingen optaget, ledige pladser",
        "Kun kvote 2",
        "Kun kvote 2, ledige pladser",
        "Uden for kvotesystem",
        "Uden for kvotesystem, ledige pladser",
        "Uden for kvotesystemet",
        "Uden for kvotesystemet, ledige pladser",
    }
)


class KotHistoryError(ValueError):
    """Raised when KOT 2022/2023 workbook validation fails."""


def file_sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as source:
        for chunk in iter(lambda: source.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def parse_kvote1(value: Any, *, row_number: int) -> tuple[str, float | None]:
    if isinstance(value, str) and value.strip() in NON_NUMERIC_STATUSES:
        return value.strip(), None
    if value is None or isinstance(value, bool) or (isinstance(value, str) and not value.strip()):
        raise KotHistoryError(f"row {row_number}: empty/invalid Kvote 1 value {value!r}")
    try:
        dec = Decimal(str(value).strip().replace(",", "."))
    except (InvalidOperation, ValueError) as exc:
        raise KotHistoryError(f"row {row_number}: invalid Kvote 1 value {value!r}") from exc
    if not dec.is_finite() or not (Decimal("2") <= dec <= Decimal("12")):
        raise KotHistoryError(f"row {row_number}: Kvote 1 out of range {value!r}")
    return format(dec.normalize(), "f"), float(dec)


def parse_year_sheet(path: Path, year: int) -> dict[str, dict[str, Any]]:
    meta = EXPECTED_SOURCES[year]
    actual = file_sha256(path)
    if actual != meta["sha256"]:
        raise KotHistoryError(f"{year}: hash mismatch expected {meta['sha256']}, got {actual}")

    wb = load_workbook(path, read_only=True, data_only=True)
    if SHEET_NAME not in wb.sheetnames:
        raise KotHistoryError(f"{year}: missing sheet {SHEET_NAME!r}")
    ws = wb[SHEET_NAME]
    headers = tuple(next(ws.iter_rows(min_row=2, max_row=2, values_only=True)))
    if headers != EXPECTED_HEADERS:
        raise KotHistoryError(f"{year}: unexpected headers {headers!r}")

    rows: dict[str, dict[str, Any]] = {}
    for row_number, row in enumerate(ws.iter_rows(min_row=3, values_only=True), start=3):
        kot_cell = row[1]
        if kot_cell is None or (isinstance(kot_cell, str) and not kot_cell.strip()):
            continue
        kot_int = int(kot_cell)
        kot_nr = str(kot_int)
        if kot_nr in rows:
            raise KotHistoryError(f"{year} row {row_number}: duplicate OptOmrNr {kot_nr}")
        title = str(row[3] or "").strip()
        if not title:
            raise KotHistoryError(f"{year} row {row_number}: blank title")
        kvote1_raw, threshold = parse_kvote1(row[8], row_number=row_number)
        standby_raw = None if row[9] is None else (
            None if isinstance(row[9], float) and not math.isfinite(row[9]) else str(row[9]).strip() or None
        )
        rows[kot_nr] = {
            "title": title,
            "kvote1_raw": kvote1_raw,
            "threshold": threshold,
            "standby_raw": standby_raw,
        }

    if len(rows) != meta["expected_count"]:
        raise KotHistoryError(f"{year}: expected {meta['expected_count']} rows, found {len(rows)}")
    return rows


def build_history_snapshot(path_2022: Path, path_2023: Path) -> dict[str, Any]:
    y2022 = parse_year_sheet(path_2022, 2022)
    y2023 = parse_year_sheet(path_2023, 2023)
    records: dict[str, dict[str, Any]] = {}
    for kot_nr in sorted(set(y2022) | set(y2023)):
        entry: dict[str, Any] = {}
        if kot_nr in y2022:
            entry["y2022"] = y2022[kot_nr]
        if kot_nr in y2023:
            entry["y2023"] = y2023[kot_nr]
        records[kot_nr] = entry

    return {
        "sources": {
            "2022": {"url": EXPECTED_SOURCES[2022]["url"], "sha256": EXPECTED_SOURCES[2022]["sha256"], "count": len(y2022)},
            "2023": {"url": EXPECTED_SOURCES[2023]["url"], "sha256": EXPECTED_SOURCES[2023]["sha256"], "count": len(y2023)},
        },
        "records": records,
    }


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input2022", type=Path, default=DEFAULT_2022)
    parser.add_argument("--input2023", type=Path, default=DEFAULT_2023)
    parser.add_argument("--output", type=Path, default=DEFAULT_OUTPUT)
    args = parser.parse_args(argv)

    payload = build_history_snapshot(args.input2022, args.input2023)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    tmp = args.output.with_suffix(args.output.suffix + ".tmp")
    tmp.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.replace(tmp, args.output)
    print(f"--> Built KOT 2022–2023 history snapshot: {len(payload['records'])} KOT entries")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
