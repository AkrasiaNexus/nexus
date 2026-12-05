import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { buildCsp } from "@/lib/csp";

const PUBLIC = ["/", "/legal", "/login", "/signup", "/forgot", "/auth/callback", "/auth/reset", "/auth/signout"];
const SESSION_ONLY_COOKIE = "eco_session_only";

// Refreshes the Supabase session cookie on every request and guards signed-in routes.
export async function middleware(req: NextRequest) {
  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp(nonce);
  // Next reads the nonce from the request CSP header and stamps it on its own scripts.
  const headers = new Headers(req.headers);
  headers.set("x-nonce", nonce);
  headers.set("content-security-policy", csp);
  const next = () => { headers.set("cookie", req.headers.get("cookie") ?? ""); return NextResponse.next({ request: { headers } }); };
  let res = next();
  const sessionOnly = req.cookies.get(SESSION_ONLY_COOKIE)?.value === "1";
  const sb = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll: (list) => {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = next();
        list.forEach(({ name, value, options }) => {
          const { maxAge, expires, ...rest } = options;
          res.cookies.set(name, value, sessionOnly ? rest : { ...rest, maxAge, expires });
        });
      },
    },
  });
  // Local cookie read (refreshes only when expired): this is just a redirect guard. Every page and action
  // re-verifies with the auth server in requireUser/currentUser, and RLS enforces access in the database.
  const { data: { session } } = await sb.auth.getSession();
  const signedIn = !!session; // don't read session.user here: unverified (Supabase warns)
  const { pathname } = req.nextUrl;
  const isPublic = PUBLIC.includes(pathname);
  if (signedIn && isPublic && !pathname.startsWith("/auth/") && pathname !== "/legal") return NextResponse.redirect(new URL("/home", req.url));
  if (!signedIn && !isPublic) return NextResponse.redirect(new URL("/login", req.url));
  res.headers.set("Content-Security-Policy", csp);
  return res;
}

export const config = { matcher: ["/((?!_next|favicon.ico|models|api/health).*)"] };
