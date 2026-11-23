import type { NextRequest } from "next/server";

import { updateSession } from "@/lib/supabase/middleware";

/**
 * Next.js 16 replaced the `middleware` file convention with `proxy`.
 * This runs before every matched request to refresh the Supabase session and
 * protect authenticated routes.
 */
export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  matcher: [
    /*
     * Run on everything except static assets, the service worker and the
     * manifest — those must stay cacheable and must never require a session.
     */
    "/((?!_next/static|_next/image|favicon.ico|sw.js|manifest.webmanifest|icons/|brand/).*)",
  ],
};
