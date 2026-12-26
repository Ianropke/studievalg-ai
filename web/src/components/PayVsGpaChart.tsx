"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import type { CompactProgramRecord } from "@/lib/directionQuiz";

type FilterMode = "all" | "low_gpa" | "low_unemp";

const SVG_W = 760;
const SVG_H = 380;
const PAD_L = 68;
const PAD_R = 24;
const PAD_T = 24;
const PAD_B = 50;

const PAY_MIN = 24000;
const PAY_MAX = 60000;

function xForPoint(p: CompactProgramRecord): number {
  const usable = SVG_W - PAD_L - PAD_R;
  // Left band (0–14%) represents "Alle optaget"
  if (p.allAdmitted) {
    // Stable deterministic jitter from KOT number
    const seed = Number(p.kotNr) || 0;
    const jitter = ((seed * 17) % 100) / 100;
    return PAD_L + usable * (0.03 + jitter * 0.08);
  }
  const gpa = p.threshold ?? 2;
  const clamped = Math.max(2, Math.min(12.2, gpa));
  return PAD_L + usable * (0.16 + ((clamped - 2) / 10.2) * 0.84);
}

function yForPay(pay: number): number {
  const usable = SVG_H - PAD_T - PAD_B;
  const clamped = Math.max(PAY_MIN, Math.min(PAY_MAX, pay));
  return PAD_T + usable * (1 - (clamped - PAY_MIN) / (PAY_MAX - PAY_MIN));
}

function dotColor(unemp: number | null): string {
  if (unemp === null) return "#64748B";
  if (unemp <= 5) return "#0F9D6E";
  if (unemp <= 10) return "#2563EB";
  return "#D97706";
}

export function PayVsGpaChart({ records }: { records: CompactProgramRecord[] }) {
  const [filter, setFilter] = useState<FilterMode>("all");
  const [selected, setSelected] = useState<CompactProgramRecord | null>(null);

  const plottable = useMemo(() => {
    const base = records.filter(
      (r) =>
        r.payNyudd !== null &&
        r.payNyudd >= PAY_MIN &&
        (r.allAdmitted || r.threshold !== null),
    );
    if (filter === "low_gpa") {
      return base.filter((r) => r.allAdmitted || (r.threshold !== null && r.threshold <= 7.0));
    }
    if (filter === "low_unemp") {
      return base.filter((r) => r.unempNyuddPct !== null && r.unempNyuddPct <= 5);
    }
    return base;
  }, [records, filter]);

  const active = selected && plottable.some((p) => p.kotNr === selected.kotNr)
    ? selected
    : null;

  const yTicks = [25000, 35000, 45000, 55000];
  const xTicks = [3, 5, 7, 9, 11];

  return (
    <section
      id="loen-vs-snit"
      aria-labelledby="pay-vs-gpa-heading"
      className="scroll-mt-28 rounded-2xl border border-[#E2E8F0] bg-white p-5 sm:p-7 card-shadow space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#0B7A57]">
            Interaktivt overblik · KOT 2026 + Uddannelseszoom
          </p>
          <h2 id="pay-vs-gpa-heading" className="mt-1 font-display text-xl sm:text-2xl font-bold text-[#12172B]">
            Startløn vs. adgangskvotient
          </h2>
          <p className="mt-1 text-xs text-[#545D71]">
            Viser {plottable.length} aktive 2026-udbud med observeret startløn (inkl. kandidatoverbygning, hvor oplyst). Tryk på et punkt for detaljer.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
          {([
            ["all", "Alle"],
            ["low_gpa", "Alle optaget / ≤ 7,0"],
            ["low_unemp", "Lav ledighed (≤ 5%)"],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              aria-pressed={filter === key}
              className={`rounded-full px-3 py-1.5 border transition focus:outline-none focus:ring-2 focus:ring-[#2563EB] ${
                filter === key
                  ? "bg-[#12172B] text-white border-[#12172B]"
                  : "bg-[#F7F8FA] text-[#4A5268] border-[#E2E8F0] hover:border-[#12172B]/40"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto">
        <svg
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          className="w-full min-w-[540px] h-auto"
          role="img"
          aria-label="Spredningsdiagram der viser sammenhængen mellem Kvote 1-adgangskvotient i 2026 og observeret månedlig startløn i Uddannelseszoom."
        >
          {/* Alle optaget shaded column */}
          <rect
            x={PAD_L}
            y={PAD_T}
            width={(SVG_W - PAD_L - PAD_R) * 0.14}
            height={SVG_H - PAD_T - PAD_B}
            fill="#F1F5F9"
            rx={6}
          />
          <text
            x={PAD_L + (SVG_W - PAD_L - PAD_R) * 0.07}
            y={SVG_H - 18}
            textAnchor="middle"
            className="fill-[#4A5268] text-[10px] font-semibold"
          >
            Alle opt.
          </text>

          {/* Horizontal grid lines */}
          {yTicks.map((tick) => {
            const y = yForPay(tick);
            return (
              <g key={tick}>
                <line x1={PAD_L} x2={SVG_W - PAD_R} y1={y} y2={y} stroke="#E7E9EF" strokeWidth="1" />
                <text x={PAD_L - 8} y={y + 4} textAnchor="end" className="fill-[#545D71] text-[10px]">
                  {(tick / 1000).toLocaleString("da-DK")}k
                </text>
              </g>
            );
          })}

          {/* X-axis ticks */}
          {xTicks.map((gpa) => {
            const usable = SVG_W - PAD_L - PAD_R;
            const x = PAD_L + usable * (0.16 + ((gpa - 2) / 10.2) * 0.84);
            return (
              <g key={gpa}>
                <line x1={x} x2={x} y1={PAD_T} y2={SVG_H - PAD_B} stroke="#F1F3F7" strokeWidth="1" />
                <text x={x} y={SVG_H - 18} textAnchor="middle" className="fill-[#545D71] text-[10px]">
                  {gpa}
                </text>
              </g>
            );
          })}

          <text
            x={PAD_L + (SVG_W - PAD_L - PAD_R) * 0.58}
            y={SVG_H - 4}
            textAnchor="middle"
            className="fill-[#545D71] text-[10px] font-medium"
          >
            Kvote 1-adgangskvotient (2026)
          </text>

          {/* Data dots */}
          {plottable.map((p) => {
            const cx = xForPoint(p);
            const cy = yForPay(p.payNyudd!);
            const isSelected = active?.kotNr === p.kotNr;
            return (
              <circle
                key={p.kotNr}
                cx={cx}
                cy={cy}
                r={isSelected ? 7.5 : 4.6}
                fill={dotColor(p.unempNyuddPct)}
                fillOpacity={isSelected ? 1 : 0.72}
                stroke={isSelected ? "#12172B" : "#FFFFFF"}
                strokeWidth={isSelected ? 2 : 0.8}
                className="cursor-pointer transition-all"
                onMouseEnter={() => setSelected(p)}
                onClick={() => setSelected(p)}
              >
                <title>{`${p.shortTitle} (${p.institution}) · Snit: ${p.kvLabel} · Startløn: ${p.payNyudd!.toLocaleString("da-DK")} kr.`}</title>
              </circle>
            );
          })}
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E7E9EF] pt-3 text-[11px] text-[#545D71]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#0F9D6E]" aria-hidden="true" />
            Ledighed ≤ 5%
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB]" aria-hidden="true" />
            6–10%
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" aria-hidden="true" />
            &gt; 10%
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-[#64748B]" aria-hidden="true" />
            Ledighed uoplyst
          </span>
        </div>

        {active ? (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#2563EB]/25 bg-[#EFF6FF] px-3.5 py-2 text-xs text-[#12172B]">
            <strong className="font-display">{active.shortTitle}</strong>
            <span className="text-[#4A5268]">{active.institution}</span>
            <span className="font-mono-data font-semibold">
              {active.payNyudd!.toLocaleString("da-DK")} kr./md.
            </span>
            <span className="font-mono-data">Snit: {active.kvLabel}</span>
            <Link href={`/uddannelse/${active.slug}`} className="font-bold text-[#1D4ED8] hover:underline">
              Åbn →
            </Link>
          </div>
        ) : (
          <span className="text-[#667085]">Hold musen over eller tryk på et punkt for at se uddannelsen.</span>
        )}
      </div>
    </section>
  );
}
