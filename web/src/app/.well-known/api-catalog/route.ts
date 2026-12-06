import { NextResponse } from "next/server";

export async function GET() {
  const payload = {
    linkset: [
      {
        anchor: "https://uddannelsesindsigt.com/api/v1/programs",
        "service-desc": [
          {
            href: "https://uddannelsesindsigt.com/openapi.json",
            type: "application/openapi+json",
          },
        ],
        "service-doc": [
          {
            href: "https://uddannelsesindsigt.com/evidens",
            type: "text/html",
          },
        ],
        describedby: [
          {
            href: "https://uddannelsesindsigt.com/llms.txt",
            type: "text/markdown",
          },
        ],
      },
    ],
  };

  return NextResponse.json(payload, {
    headers: {
      "Content-Type": "application/linkset+json; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
