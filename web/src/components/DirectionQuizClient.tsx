"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  scoreQuizMatches,
  type CompactProgramRecord,
  type GpaBracket,
  type InterestArea,
  type PriorityFocus,
  type QuizAnswers,
  type RegionPref,
} from "@/lib/directionQuiz";

const INTEREST_OPTIONS: Array<{ value: InterestArea; label: string; hint: string }> = [
  { value: "sundhed", label: "Sundhed & krop", hint: "Fx medicin, sygepleje, fysioterapi" },
  { value: "it_teknik", label: "IT, kode & teknik", hint: "Fx datalogi, software, ingeniør" },
  { value: "oekonomi_business", label: "Økonomi & business", hint: "Fx HA, finans, marketing, shipping" },
  { value: "samfund_jura", label: "Samfund, jura & medier", hint: "Fx jura, statskundskab, journalistik" },
  { value: "mennesker_undervisning", label: "Mennesker & læring", hint: "Fx psykologi, lærer, pædagog" },
  { value: "natur_klima_design", label: "Natur, klima & design", hint: "Fx biologi, arkitektur, design" },
];

const REGION_OPTIONS: Array<{ value: RegionPref; label: string }> = [
  { value: "all", label: "Hele landet" },
  { value: "hovedstaden", label: "Hovedstaden & Lyngby" },
  { value: "midt_nord", label: "Aarhus, Aalborg & Midt/Nord" },
  { value: "syddanmark", label: "Odense, Esbjerg & Syd" },
  { value: "sjaelland", label: "Roskilde & Sjælland" },
];

const GPA_OPTIONS: Array<{ value: GpaBracket; label: string; hint: string }> = [
  { value: "all", label: "Vis alle snit", hint: "Jeg vil se mulighederne bredt" },
  { value: "alle_optaget", label: "Kun Alle optaget", hint: "Ingen karaktergrænse i 2026" },
  { value: "under_7", label: "Under 7,0", hint: "Alle optaget eller snit ≤ 7,0" },
  { value: "7_to_9", label: "7,0 – 9,0", hint: "Snit op til ca. 9,2 i 2026" },
  { value: "over_9", label: "Over 9,0", hint: "Inkl. de højeste kvotienter" },
];

const PRIORITY_OPTIONS: Array<{ value: PriorityFocus; label: string; hint: string }> = [
  { value: "balanced", label: "God balance", hint: "Løn, ledighed og frafald samlet" },
  { value: "high_pay", label: "Høj startløn", hint: "Observeret UFM/DST-løn" },
  { value: "low_unemp", label: "Lav ledighed", hint: "Let vej i første job" },
  { value: "low_dropout", label: "Lavt frafald", hint: "Flest gennemfører 1. år" },
];

const formatDkk = (value: number | null) =>
  value === null ? "Ikke oplyst" : `${value.toLocaleString("da-DK")} kr.`;

export function DirectionQuizClient({ records }: { records: CompactProgramRecord[] }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<QuizAnswers>({
    interest: "it_teknik",
    region: "all",
    gpa: "all",
    priority: "balanced",
  });
  const [copied, setCopied] = useState(false);

  const matches = useMemo(
    () => (step === 4 ? scoreQuizMatches(records, answers, 4) : []),
    [records, answers, step],
  );

  const compareHref = useMemo(() => {
    if (matches.length < 2) return "/sammenlign";
    const params = new URLSearchParams();
    matches.slice(0, 3).forEach((m, idx) => params.set(["a", "b", "c"][idx], m.program.slug));
    return `/sammenlign#valg?${params.toString()}`;
  }, [matches]);

  const progressPct = Math.min(100, (step / 4) * 100);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#E2E8F0] bg-white p-6 sm:p-8 card-shadow space-y-6">
        <div className="flex items-center justify-between gap-4">
          <span className="text-xs font-semibold text-[#545D71]">
            {step < 4 ? `Spørgsmål ${step + 1} af 4` : "Dine forslag"}
          </span>
          {step > 0 && (
            <button
              type="button"
              onClick={() => {
                setStep(step === 4 ? 0 : step - 1);
                setCopied(false);
              }}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline focus:outline-none focus:ring-2 focus:ring-[#2563EB] rounded"
            >
              {step === 4 ? "Start forfra" : "← Tilbage"}
            </button>
          )}
        </div>

        <div className="h-1.5 w-full rounded-full bg-[#E7E9EF] overflow-hidden" aria-hidden="true">
          <div
            className="h-full rounded-full bg-[#0F9D6E] transition-all duration-300"
            style={{ width: `${step === 4 ? 100 : Math.max(12, progressPct)}%` }}
          />
        </div>

        {step === 0 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#12172B]">
              Hvilket område er du mest nysgerrig på?
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {INTEREST_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setAnswers((prev) => ({ ...prev, interest: opt.value }));
                    setStep(1);
                  }}
                  className={`rounded-xl border p-4 text-left transition hover:border-[#2563EB] hover:bg-[#EFF6FF] focus:outline-none focus:ring-2 focus:ring-[#2563EB] ${
                    answers.interest === opt.value
                      ? "border-[#2563EB] bg-[#EFF6FF]"
                      : "border-[#E2E8F0] bg-[#F7F8FA]"
                  }`}
                >
                  <span className="block text-sm font-bold text-[#12172B]">{opt.label}</span>
                  <span className="mt-1 block text-xs text-[#545D71]">{opt.hint}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#12172B]">
              Hvor i landet vil du helst læse?
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {REGION_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setAnswers((prev) => ({ ...prev, region: opt.value }));
                    setStep(2);
                  }}
                  className={`rounded-xl border p-4 text-left transition hover:border-[#2563EB] hover:bg-[#EFF6FF] focus:outline-none focus:ring-2 focus:ring-[#2563EB] ${
                    answers.region === opt.value
                      ? "border-[#2563EB] bg-[#EFF6FF]"
                      : "border-[#E2E8F0] bg-[#F7F8FA]"
                  }`}
                >
                  <span className="block text-sm font-bold text-[#12172B]">{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#12172B]">
              Hvor ligger dit snit (eller dit mål)?
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {GPA_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setAnswers((prev) => ({ ...prev, gpa: opt.value }));
                    setStep(3);
                  }}
                  className={`rounded-xl border p-4 text-left transition hover:border-[#2563EB] hover:bg-[#EFF6FF] focus:outline-none focus:ring-2 focus:ring-[#2563EB] ${
                    answers.gpa === opt.value
                      ? "border-[#2563EB] bg-[#EFF6FF]"
                      : "border-[#E2E8F0] bg-[#F7F8FA]"
                  }`}
                >
                  <span className="block text-sm font-bold text-[#12172B]">{opt.label}</span>
                  <span className="mt-1 block text-xs text-[#545D71]">{opt.hint}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-[#12172B]">
              Hvad vægter du højest i registertallene?
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {PRIORITY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    setAnswers((prev) => ({ ...prev, priority: opt.value }));
                    setStep(4);
                  }}
                  className={`rounded-xl border p-4 text-left transition hover:border-[#2563EB] hover:bg-[#EFF6FF] focus:outline-none focus:ring-2 focus:ring-[#2563EB] ${
                    answers.priority === opt.value
                      ? "border-[#2563EB] bg-[#EFF6FF]"
                      : "border-[#E2E8F0] bg-[#F7F8FA]"
                  }`}
                >
                  <span className="block text-sm font-bold text-[#12172B]">{opt.label}</span>
                  <span className="mt-1 block text-xs text-[#545D71]">{opt.hint}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-[#12172B]">
                  {matches.length > 0 ? `${matches.length} forslag at starte med` : "Ingen eksakte match"}
                </h2>
                <p className="mt-1 text-xs text-[#545D71]">
                  Sorteret deterministisk efter dine valg, KOT 2026 og observerede UFM/DST-tal — ikke en personlig anbefaling.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {matches.length >= 2 && (
                  <Link
                    href={compareHref}
                    className="inline-flex min-h-10 items-center rounded-xl bg-[#12172B] px-4 text-xs font-bold text-white hover:bg-[#1E293B] transition"
                  >
                    Sammenlign top {Math.min(3, matches.length)} →
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    const text = matches
                      .map((m, i) => `${i + 1}. ${m.program.shortTitle} (${m.program.institution}) — ${m.program.kvLabel}`)
                      .join("\n");
                    navigator.clipboard
                      ?.writeText(`Mine forslag fra Uddannelsesindsigt:\n${text}\n${window.location.origin}/retning`)
                      .then(() => {
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2500);
                      })
                      .catch(() => {});
                  }}
                  className="inline-flex min-h-10 items-center rounded-xl border border-[#D8DBE4] bg-white px-4 text-xs font-semibold text-[#12172B] hover:bg-[#F7F8FA] transition"
                >
                  {copied ? "Kopieret ✓" : "Kopiér forslag"}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {matches.map((item, idx) => (
                <Link
                  key={item.program.kotNr}
                  href={`/uddannelse/${item.program.slug}`}
                  className="group rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-5 space-y-3 transition hover:border-[#2563EB]/50 hover:bg-white"
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#12172B] text-[11px] font-bold text-white font-mono-data shrink-0">
                      {idx + 1}
                    </span>
                    <span className="rounded-full border border-[#D8DBE4] bg-white px-2.5 py-0.5 text-[11px] font-semibold font-mono-data text-[#12172B]">
                      {item.program.kvLabel}
                    </span>
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-[#12172B] group-hover:text-[#1D4ED8] transition">
                      {item.program.shortTitle}
                    </h3>
                    <p className="text-xs text-[#545D71]">{item.program.institution}</p>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-[#E2E8F0] pt-2.5 text-[11px] text-[#4A5268] font-mono-data">
                    <span>Løn: {formatDkk(item.program.payNyudd)}</span>
                    {item.program.unempNyuddPct !== null && <span>Ledighed: {item.program.unempNyuddPct}%</span>}
                    {item.program.afbrudPct !== null && <span>Frafald: {item.program.afbrudPct}%</span>}
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      <p className="text-[11px] leading-relaxed text-[#545D71]">
        Dine svar behandles kun i din browser og sendes ikke til serveren. Brug forslagene som afsæt til at læse studieordninger og tale med en studievejleder.
      </p>
    </div>
  );
}
