import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
          Object.entries(headers).forEach(([key, value]) =>
            response.headers.set(key, value),
          );
        },
      },
    },
  );

  // Jangan taruh kode apa pun di antara createServerClient dan getClaims.
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims.sub;
  const { pathname } = request.nextUrl;
  const isDashboard = pathname.startsWith("/dashboard");
  const isLogin = pathname === "/login";

  let role: "admin" | "kasir" | null = null;
  if (userId && (isDashboard || isLogin)) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role, is_active")
      .eq("id", userId)
      .maybeSingle();
    if (profile?.is_active && (profile.role === "admin" || profile.role === "kasir")) {
      role = profile.role;
    }
  }

  const redirectTo = (path: string) => {
    const redirect = NextResponse.redirect(new URL(path, request.url));
    response.cookies.getAll().forEach((c) => redirect.cookies.set(c));
    return redirect;
  };

  // Halaman awal setelah login: admin ke dashboard, kasir langsung ke kasir.
  const home = role === "admin" ? "/dashboard" : "/dashboard/transaksi/new";

  if (isDashboard && !role) {
    // Belum login, akun dinonaktifkan, atau profil tidak ada: keluarkan sesinya.
    if (userId) await supabase.auth.signOut();
    return redirectTo("/login");
  }
  if (isLogin && role) {
    return redirectTo(home);
  }

  // Area khusus admin. Menu juga disembunyikan untuk kasir, ini penjaga di sisi server.
  const adminOnly =
    pathname === "/dashboard" ||
    ["/dashboard/products", "/dashboard/category", "/dashboard/users"].some(
      (p) => pathname === p || pathname.startsWith(`${p}/`),
    );
  if (isDashboard && role === "kasir" && adminOnly) {
    return redirectTo(home);
  }

  return response;
}
