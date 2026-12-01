import { timingSafeEqual } from "node:crypto";
import { revalidateTag } from "next/cache";
import { after, type NextRequest } from "next/server";
import { resolveRevalidationTarget } from "@/lib/wordpress/revalidation";

/**
 * On-demand revalidation webhook, called by WordPress when content is saved.
 *
 * POST /api/revalidate
 * Header: x-revalidate-secret: <REVALIDATE_SECRET>
 * Body:   { "type": "page" | "post" | "press-article" | "attachment" | "all", "slug"?: string }
 *
 * Expires the matching cache tags immediately, then re-renders the affected
 * pages in the background so the next visitor gets a fresh, cached page.
 */

const WARM_TIMEOUT_MS = 15_000;

function isAuthorized(request: NextRequest): boolean {
  const secret = process.env.REVALIDATE_SECRET;
  const provided = request.headers.get("x-revalidate-secret");
  if (!secret || !provided) return false;

  const a = Buffer.from(provided);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

async function warmPaths(origin: string, paths: string[]): Promise<void> {
  await Promise.allSettled(
    paths.map((path) =>
      fetch(new URL(path, origin), {
        cache: "no-store",
        signal: AbortSignal.timeout(WARM_TIMEOUT_MS),
      })
    )
  );
}

export async function POST(request: NextRequest) {
  if (!process.env.REVALIDATE_SECRET) {
    return Response.json(
      { revalidated: false, message: "REVALIDATE_SECRET is not configured" },
      { status: 500 }
    );
  }
  if (!isAuthorized(request)) {
    return Response.json({ revalidated: false, message: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    type?: unknown;
    slug?: unknown;
  } | null;
  const type = typeof body?.type === "string" ? body.type : "";
  const slug = typeof body?.slug === "string" ? body.slug : undefined;

  const target = resolveRevalidationTarget(type, slug);
  if (!target) {
    return Response.json({ revalidated: false, message: `Ignored type "${type}"` });
  }

  for (const tag of target.tags) {
    // expire: 0 → the next request renders fresh data instead of serving stale.
    revalidateTag(tag, { expire: 0 });
  }

  const paths = [...new Set(target.paths)];
  if (paths.length > 0) {
    const origin = request.nextUrl.origin;
    after(() => warmPaths(origin, paths));
  }

  return Response.json({
    revalidated: true,
    tags: target.tags,
    warming: paths,
    now: Date.now(),
  });
}
