import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Where the confirmation link in the sign-up email lands. Logs the user in and opens the dashboard. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const nextParam = searchParams.get("next") ?? "/en/dashboard";
  // Only allow redirects within this site.
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/en/dashboard";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}${next}`);
  }
  const lang = next.startsWith("/es") ? "es" : "en";
  return NextResponse.redirect(`${origin}/${lang}/login?error=link`);
}
