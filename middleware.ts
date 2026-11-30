import { type NextFetchEvent, type NextRequest } from "next/server";
import { proxy } from "./proxy";

export async function middleware(request: NextRequest, event: NextFetchEvent) {
  return proxy(request, event);
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico, sitemap.xml, robots.txt
     * - images and asset files (svg, png, jpg, jpeg, gif, webp, etc.)
     */
    "/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff|woff2)$).*)",
  ],
};
