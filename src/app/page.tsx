export { default, generateMetadata } from "@/components/home/HomePage";

// Route-segment config MUST live in the route file itself and be a literal.
// 86400 is only the 24h ceiling on every route: the real window is the lower
// WP fetch value from WP_REVALIDATE_SECONDS, and WP saves refresh instantly
// via /api/revalidate.
export const revalidate = 86400;
