import { APP_ROUTES } from "@/constants/navigation.constants";
import { PROGRAMME_ROUTE_CONFIG } from "@/constants/programme.routes.constants";
import { PAGE_SLUGS, WP_CACHE_TAGS } from "@/constants/wp.constants";
import {
  BLOG_CONTENT_SOURCE,
  PRESS_CONTENT_SOURCE,
} from "@/constants/contentSource.constants";

/**
 * Maps a WordPress change (sent by the WP webhook) to the cache tags to expire
 * and the public paths to re-render straight away.
 */

/** WordPress page slug → frontend paths that render it. */
const PAGE_PATHS: Record<string, string[]> = {
  [PAGE_SLUGS.HOME]: [APP_ROUTES.HOME],
  [PAGE_SLUGS.VOICE_OF_CHANGE]: [APP_ROUTES.VOICE_OF_CHANGE],
  [PAGE_SLUGS.IMPACT]: [APP_ROUTES.IMPACT],
  [PAGE_SLUGS.OUR_VISION]: [APP_ROUTES.OUR_VISION],
  [PAGE_SLUGS.OUR_PEOPLE]: [APP_ROUTES.OUR_PEOPLE],
  [PAGE_SLUGS.OUR_STORY]: [APP_ROUTES.OUR_STORY],
  [PAGE_SLUGS.COMMUNITY_RESPONSE]: [APP_ROUTES.COMMUNITY_RESPONSE],
  [PAGE_SLUGS.CONTACT]: [APP_ROUTES.CONTACT],
  [PAGE_SLUGS.DONATE]: [APP_ROUTES.DONATE],
  [PAGE_SLUGS.VOLUNTEER]: [APP_ROUTES.VOLUNTEER],
  [PAGE_SLUGS.CSR_PARTNERS]: [APP_ROUTES.DONORS_AND_AUDIT_PARTNERS],
  [PAGE_SLUGS.AUDIT_PARTNERS]: [APP_ROUTES.DONORS_AND_AUDIT_PARTNERS],
  [PAGE_SLUGS.DONORS_AUDIT_PARTNERS]: [APP_ROUTES.DONORS_AND_AUDIT_PARTNERS],
  [PAGE_SLUGS.ANNUAL_REPORTS]: [APP_ROUTES.ANNUAL_REPORTS],
  [PAGE_SLUGS.GALLERY]: [APP_ROUTES.GALLERY],
  [PAGE_SLUGS.BLOGS]: [APP_ROUTES.BLOGS],
  [PAGE_SLUGS.PRESS_AND_MEDIA]: [APP_ROUTES.PRESS_AND_MEDIA],
  [PAGE_SLUGS.CAREERS]: [APP_ROUTES.CAREERS],
  [PAGE_SLUGS.LIFE_AT_YUVA]: [APP_ROUTES.LIFE_AT_YUVA],
  [PAGE_SLUGS.AWARD_RECOGNITION]: [APP_ROUTES.AWARD_RECOGNITION],
  [PAGE_SLUGS.ALIGNMENT_WITH_UN_SDGS]: [APP_ROUTES.ALIGNMENT_WITH_UN_SDGS],
  ...Object.fromEntries(
    PROGRAMME_ROUTE_CONFIG.map((route) => [route.wpSlug, [`/${route.slug}`]])
  ),
};

/** Pages that list blog posts (home features posts too). */
const BLOG_LISTING_PATHS = [
  APP_ROUTES.BLOGS,
  APP_ROUTES.VOICE_OF_CHANGE,
  APP_ROUTES.COMMUNITY_RESPONSE,
  APP_ROUTES.HOME,
];

const PRESS_LISTING_PATHS = [APP_ROUTES.PRESS_AND_MEDIA];

export interface RevalidationTarget {
  tags: string[];
  /** Public paths to request right away so the next visitor gets a cached, fresh page. */
  paths: string[];
}

/**
 * `type` is the WordPress post type ("page", "post", "press-article",
 * "attachment") or "all". Returns null for types the site does not render.
 */
export function resolveRevalidationTarget(
  type: string,
  slug?: string
): RevalidationTarget | null {
  const cleanSlug = slug?.trim() || undefined;

  switch (type) {
    case "page":
      return cleanSlug
        ? {
            tags: [WP_CACHE_TAGS.page(cleanSlug)],
            paths: PAGE_PATHS[cleanSlug] ?? [],
          }
        : { tags: [WP_CACHE_TAGS.ALL], paths: [APP_ROUTES.HOME] };

    case BLOG_CONTENT_SOURCE.postType:
      return {
        tags: [WP_CACHE_TAGS.postType(BLOG_CONTENT_SOURCE.postType)],
        paths: cleanSlug
          ? [`${BLOG_CONTENT_SOURCE.detailPathPrefix}/${cleanSlug}`, ...BLOG_LISTING_PATHS]
          : BLOG_LISTING_PATHS,
      };

    case PRESS_CONTENT_SOURCE.postType:
      return {
        tags: [WP_CACHE_TAGS.postType(PRESS_CONTENT_SOURCE.postType)],
        paths: PRESS_LISTING_PATHS,
      };

    case "attachment":
      // Attachment lookups are shared by many pages; expire them and let
      // each page re-render on its next visit.
      return { tags: [WP_CACHE_TAGS.MEDIA], paths: [] };

    case "all":
      return { tags: [WP_CACHE_TAGS.ALL], paths: [APP_ROUTES.HOME] };

    default:
      return null;
  }
}
