import { NextRequest, NextResponse } from "next/server";

export function proxy(request: NextRequest) {
  if (request.method !== "GET") {
    return NextResponse.next();
  }

  const accept = (request.headers.get("accept") || "").toLowerCase();
  const mdIdx = accept.indexOf("text/markdown");
  const htmlIdx = accept.indexOf("text/html");
  const wantsMarkdown = mdIdx !== -1 && (htmlIdx === -1 || mdIdx < htmlIdx);

  if (!wantsMarkdown) {
    const response = NextResponse.next();
    response.headers.set("Vary", "Accept");
    return response;
  }

  const rewriteUrl = request.nextUrl.clone();
  rewriteUrl.pathname = "/api/markdown";
  rewriteUrl.search = `?path=${encodeURIComponent(request.nextUrl.pathname)}`;
  const response = NextResponse.rewrite(rewriteUrl);
  response.headers.set("Vary", "Accept");
  return response;
}

export const config = {
  matcher: [
    "/",
    "/analyse",
    "/evidens",
    "/guides",
    "/guides/:path*",
    "/lister/:path*",
    "/om-os",
    "/uddannelse/:path*",
  ],
};
