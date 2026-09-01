import { NextResponse } from "next/server";

import { createClient } from "@/lib/supabase/server";

/**
 * Where Google sends you back to. Exchanges the PKCE code for a session and
 * drops the cookies.
 *
 * A Google account that is not on the access list never gets this far with a
 * code: the signup trigger in 0003_security.sql refuses to create the user, and
 * Supabase bounces back here with an error instead.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const authError = searchParams.get("error_description") ?? searchParams.get("error");

  // Behind a proxy (Vercel), `origin` is the internal host -- prefer the forwarded one.
  const forwardedHost = request.headers.get("x-forwarded-host");
  const baseUrl =
    process.env.NODE_ENV === "production" && forwardedHost
      ? `https://${forwardedHost}`
      : origin;

  if (authError) {
    return NextResponse.redirect(`${baseUrl}/auth/no-access`);
  }

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      return NextResponse.redirect(baseUrl);
    }
  }

  return NextResponse.redirect(`${baseUrl}/auth/no-access`);
}
