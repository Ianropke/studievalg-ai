import fs from "node:fs";
import path from "node:path";
import { ImageResponse } from "next/og";
import { LIST_CONFIGS, getListData } from "@/lib/lists";

export const alt = "Uddannelsesindsigt — datadrevet topliste for danske uddannelser 2026";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const ART_BY_SLUG: Record<string, string> = {
  "hoejest-loen-efter-uddannelse": "og-loen-art.png",
  "hoejest-loen-med-lavt-snit": "og-lavt-snit-art.png",
  "lavest-ledighed-uddannelser": "og-ledighed-art.png",
  "hoejest-frafald-uddannelser": "og-frafald-art.png",
  "top-10-mest-ai-robuste-uddannelser": "og-ledighed-art.png",
  "top-10-stoerste-ai-omstilling": "og-frafald-art.png",
  "top-10-svaereste-adgangskvotienter": "og-loen-art.png",
  "top-10-letteste-adgangskvotienter": "og-lavt-snit-art.png",
};

function readArtDataUri(slug: string): string {
  const filename = ART_BY_SLUG[slug] || "og-loen-art.png";
  const filePath = path.join(process.cwd(), "public", "images", filename);
  const buffer = fs.readFileSync(filePath);
  return `data:image/png;base64,${buffer.toString("base64")}`;
}

export function generateStaticParams() {
  return Object.keys(LIST_CONFIGS).map((slug) => ({ slug }));
}

export default async function ListOpenGraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const listData = getListData(slug);
  const title = listData?.config.title || "Statistisk topliste (2026)";
  const badge = listData?.config.badge || "Uddannelsesindsigt · KOT 2026";
  const topItem = listData?.items[0];
  const topHighlight = topItem
    ? `#1 ${topItem.valueDisplay} — ${topItem.program.udbud_titel.split(",")[0]}`
    : "Officielle data fra UFM KOT 2026";
  const provenancePill = slug.includes("ai-")
    ? "O*NET 31.0 modelestimat · v2026.7"
    : listData?.config.dataKind === "observed_register"
      ? "UFM Uddannelseszoom · KOT 2026"
      : "UFM KOT 2026 · Observerede tal";
  const artUri = readArtDataUri(slug);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "stretch",
          background: "#12172B",
          color: "white",
          padding: "52px 56px",
          gap: 36,
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            flex: 1,
            paddingRight: 8,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: "white",
                color: "#12172B",
                fontSize: 26,
                fontWeight: 800,
              }}
            >
              U
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: 24, fontWeight: 700 }}>Uddannelsesindsigt</span>
              <span style={{ fontSize: 15, color: "#9FB7FF" }}>uddannelsesindsigt.com</span>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <span
              style={{
                alignSelf: "flex-start",
                padding: "8px 16px",
                borderRadius: 999,
                background: "rgba(15, 157, 110, 0.2)",
                border: "1px solid rgba(16, 185, 129, 0.45)",
                color: "#6EE7B7",
                fontSize: 16,
                fontWeight: 700,
              }}
            >
              {badge}
            </span>
            <span style={{ fontSize: 48, lineHeight: 1.08, fontWeight: 800, letterSpacing: -1 }}>
              {title}
            </span>
            <span style={{ fontSize: 22, lineHeight: 1.35, color: "#D8E0F5", fontWeight: 600 }}>
              {topHighlight}
            </span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span
              style={{
                padding: "9px 16px",
                borderRadius: 999,
                background: "rgba(37, 99, 235, 0.25)",
                border: "1px solid rgba(96, 165, 250, 0.4)",
                color: "#BFDBFE",
                fontSize: 16,
                fontWeight: 700,
              }}
            >
              {provenancePill}
            </span>
            <span
              style={{
                padding: "9px 16px",
                borderRadius: 999,
                background: "rgba(255, 255, 255, 0.08)",
                color: "#E2E8F0",
                fontSize: 16,
                fontWeight: 600,
              }}
            >
              Reklamefri & uafhængig
            </span>
          </div>
        </div>

        <div
          style={{
            width: 390,
            height: 526,
            borderRadius: 24,
            overflow: "hidden",
            display: "flex",
            border: "1px solid rgba(255, 255, 255, 0.14)",
            background: "#0B1020",
            flexShrink: 0,
          }}
        >
          <img
            src={artUri}
            alt=""
            width={390}
            height={526}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        </div>
      </div>
    ),
    size,
  );
}
