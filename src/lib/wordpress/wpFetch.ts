import { WP_CACHE_TAGS } from "@/constants/wp.constants";

type WpFetchInit = RequestInit & {
  next?: {revalidate?: number; tags?: string[]};
};

if (
  process.env.NODE_ENV === "development" &&
  process.env.NEXT_PUBLIC_WP_INSECURE_SSL === "true"
) {
  // Hostinger staging certs (and some local networks) fail Node TLS verification.
  // Opt-in via .env — never enabled in production builds.
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
}

/**
 * Server-side fetch for WordPress REST API.
 * Cached requests (those passing `next`) always get the global `wp` tag so
 * the revalidate webhook can expire all WordPress data in one call.
 */
export function wpFetch(
  input: RequestInfo | URL,
  init?: WpFetchInit
): Promise<Response> {
  if (!init?.next) return fetch(input, init);

  return fetch(input, {
    ...init,
    next: {
      ...init.next,
      tags: [WP_CACHE_TAGS.ALL, ...(init.next.tags ?? [])],
    },
  });
}
