import { NextResponse, type NextRequest } from "next/server";
import { entityExists } from "@/lib/entity-exists";
import { parseEntityPath } from "@/lib/entity-path";

/**
 * Pages stream, so a not-found discovered inside the page is sent with HTTP 200.
 * Check entity ids here, before the response starts, and answer unknown ones
 * with a real 404. If the database can't be reached, let the page handle it.
 */
export async function proxy(request: NextRequest) {
  const entity = parseEntityPath(request.nextUrl.pathname);
  // Client-side navigations fetch RSC payloads, not HTML: leave those to the page's own notFound().
  if (!entity || request.headers.has("rsc")) return NextResponse.next();
  let exists = entity.valid;
  if (exists) {
    try {
      exists = await entityExists(entity.kind, entity.key);
    } catch {
      return NextResponse.next();
    }
  }
  if (exists) return NextResponse.next();
  // A rewrite keeps the 200 status, so render the not-found page and return it with a real 404.
  try {
    const page = await fetch(new URL("/missing", request.url), { headers: { accept: "text/html" } });
    return new Response(page.body, {
      status: 404,
      headers: { "content-type": page.headers.get("content-type") ?? "text/html; charset=utf-8", "cache-control": "no-store" },
    });
  } catch {
    return new Response("Not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8" } });
  }
}

export const config = {
  matcher: ["/nfl/teams/:id", "/nfl/players/:id", "/nfl/games/:id", "/college/teams/:id", "/college/players/:id", "/college/games/:id"],
};
