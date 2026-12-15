// Keeps member sessions fresh: Supabase access tokens last an hour, and Server Components can't
// write cookies, so the refresh happens here. Visitors without a session cookie pass straight through.
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { AUTH_ENABLED, SUPABASE_KEY, SUPABASE_URL } from "@/lib/supabase/env";

export async function proxy(request: NextRequest) {
  if (!AUTH_ENABLED || !request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) {
    return NextResponse.next();
  }
  let response = NextResponse.next({ request });
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
      },
    },
  });
  // Refreshes the token when it has expired. Don't add code between this and returning the response.
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  matcher: [
    // Pages and server actions only: skip static files, images, metadata files and API routes.
    "/((?!_next/static|_next/image|api/|badge/|embed/|favicon.ico|icon.svg|robots.txt|sitemap.xml|.*opengraph-image.*|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico)$).*)",
  ],
};
