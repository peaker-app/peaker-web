import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { isAccessTokenUsable } from "@/lib/auth/accessToken";
import {
  accessTokenCookieName,
  refreshTokenCookieName,
} from "@/lib/auth/cookieNames";
import {
  refreshTokenMaxAge,
  sessionCookieOptions,
} from "@/lib/auth/cookieOptions";
import { rotateTokens, type RotationOutcome } from "@/lib/auth/rotate";
import { defaultLocale, isLocale, locales, type Locale } from "@/i18n/config";
import { routing } from "@/i18n/routing";
import type { AuthTokensResponse } from "@/types/api";

const intlProxy = createMiddleware(routing);

const localeCookieName = "NEXT_LOCALE";
const unprefixedRoutes = ["/confirm-email", "/reset-password"];
const permanentRedirect = 308;

const parseAcceptLanguage = (header: string | null): Locale | undefined => {
  if (!header) {
    return undefined;
  }

  const ranked = header
    .split(",")
    .map((part) => {
      const [tag = "", quality] = part.trim().split(";q=");
      return { tag: tag.split("-")[0] ?? "", weight: Number(quality ?? 1) };
    })
    .sort((a, b) => b.weight - a.weight);

  return ranked.map(({ tag }) => tag).find(isLocale);
};

const resolveLocale = (request: NextRequest): Locale => {
  const fromCookie = request.cookies.get(localeCookieName)?.value;

  if (fromCookie && isLocale(fromCookie)) {
    return fromCookie;
  }

  return (
    parseAcceptLanguage(request.headers.get("accept-language")) ?? defaultLocale
  );
};

const hasLocalePrefix = (pathname: string): boolean =>
  locales.some(
    (locale) =>
      pathname === `/${locale}` || pathname.startsWith(`/${locale}/`),
  );

const redirectUnprefixedRoute = (request: NextRequest): NextResponse => {
  const target = request.nextUrl.clone();
  target.pathname = `/${resolveLocale(request)}${request.nextUrl.pathname}`;

  return NextResponse.redirect(target, permanentRedirect);
};

const isProtectedRoute = (pathname: string): boolean =>
  /^\/[^/]+\/dashboard(\/|$)/.test(pathname);

const redirectToLogin = (request: NextRequest): NextResponse => {
  const [, locale] = request.nextUrl.pathname.split("/");
  const target = request.nextUrl.clone();
  target.pathname = `/${locale}/login`;
  target.search = "";
  target.searchParams.set(
    "next",
    `${request.nextUrl.pathname}${request.nextUrl.search}`,
  );

  return NextResponse.redirect(target);
};

const homePattern = new RegExp(`^/(${locales.join("|")})/?$`);
const climberProfilePattern = /^\/([^/]+)\/climbers\/([^/]+)\/?$/;
const climberListPattern = /^\/[^/]+\/climbers\/[^/]+\/(followers|following)\/?$/;
const publicAscentPattern = /^\/([^/]+)\/ascents\/([^/]+)\/?$/;
const clubPattern = /^\/([^/]+)\/clubs\/([^/]+)\/?$/;

interface ViewerRoute {
  pattern: RegExp;
  target: (match: RegExpExecArray) => string;
}

const viewerRoutes: readonly ViewerRoute[] = [
  { pattern: homePattern, target: ([, locale]) => `/${locale}/dashboard/feed` },
  {
    pattern: climberProfilePattern,
    target: ([, locale, slug]) => `/${locale}/viewer/climbers/${slug}`,
  },
  {
    pattern: publicAscentPattern,
    target: ([, locale, id]) => `/${locale}/viewer/ascents/${id}`,
  },
  {
    pattern: clubPattern,
    target: ([, locale, slug]) => `/${locale}/viewer/clubs/${slug}`,
  },
];

const viewerPathFor = (pathname: string): string | undefined => {
  for (const { pattern, target } of viewerRoutes) {
    const match = pattern.exec(pathname);

    if (match) {
      return target(match);
    }
  }

  return undefined;
};

const isSessionAwareRoute = (pathname: string): boolean =>
  viewerPathFor(pathname) !== undefined || climberListPattern.test(pathname);

type Continuation = (request: NextRequest) => NextResponse;

const continueToRequestedPage: Continuation = (request) => intlProxy(request);

const continueToViewerPage = (viewerPath: string): Continuation => (request) => {
  const localized = intlProxy(request);

  if (localized.headers.has("location")) {
    return localized;
  }

  const target = request.nextUrl.clone();
  target.pathname = viewerPath;

  const response = NextResponse.rewrite(target, {
    request: { headers: request.headers },
  });

  for (const cookie of localized.cookies.getAll()) {
    response.cookies.set(cookie);
  }

  return response;
};

const continueForSession = (request: NextRequest): Continuation => {
  const viewerPath = viewerPathFor(request.nextUrl.pathname);

  return viewerPath ? continueToViewerPage(viewerPath) : continueToRequestedPage;
};

const withRotatedSession = (
  request: NextRequest,
  tokens: AuthTokensResponse,
  proceed: Continuation,
): NextResponse => {
  request.cookies.set(accessTokenCookieName, tokens.accessToken);
  request.cookies.set(refreshTokenCookieName, tokens.refreshToken);

  const response = proceed(request);

  response.cookies.set(
    accessTokenCookieName,
    tokens.accessToken,
    sessionCookieOptions(tokens.expiresInSeconds),
  );

  response.cookies.set(
    refreshTokenCookieName,
    tokens.refreshToken,
    sessionCookieOptions(refreshTokenMaxAge),
  );

  return response;
};

const clearSessionCookies = (response: NextResponse): NextResponse => {
  response.cookies.set(accessTokenCookieName, "", sessionCookieOptions(0));
  response.cookies.set(refreshTokenCookieName, "", sessionCookieOptions(0));

  return response;
};

const rejectSession = (
  request: NextRequest,
  outcome: RotationOutcome,
): NextResponse => {
  const response = redirectToLogin(request);

  return outcome.status === "rejected" ? clearSessionCookies(response) : response;
};

const guardProtectedRoute = async (
  request: NextRequest,
): Promise<NextResponse> => {
  const refreshToken = request.cookies.get(refreshTokenCookieName)?.value;

  if (!refreshToken) {
    return rejectSession(request, { status: "unreachable" });
  }

  const outcome = await rotateTokens(refreshToken, request.headers);

  return outcome.status === "rotated"
    ? withRotatedSession(request, outcome.tokens, continueToRequestedPage)
    : rejectSession(request, outcome);
};

const serveSessionAwareRoute = async (
  request: NextRequest,
): Promise<NextResponse> => {
  const proceed = continueForSession(request);

  if (isAccessTokenUsable(request.cookies.get(accessTokenCookieName)?.value)) {
    return proceed(request);
  }

  const refreshToken = request.cookies.get(refreshTokenCookieName)?.value;

  if (!refreshToken) {
    return intlProxy(request);
  }

  const outcome = await rotateTokens(refreshToken, request.headers);

  if (outcome.status === "rotated") {
    return withRotatedSession(request, outcome.tokens, proceed);
  }

  const anonymous = intlProxy(request);

  return outcome.status === "rejected" ? clearSessionCookies(anonymous) : anonymous;
};

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;

  if (!hasLocalePrefix(pathname) && unprefixedRoutes.includes(pathname)) {
    return redirectUnprefixedRoute(request);
  }

  if (isSessionAwareRoute(pathname)) {
    return serveSessionAwareRoute(request);
  }

  const accessToken = request.cookies.get(accessTokenCookieName)?.value;

  if (!isProtectedRoute(pathname) || isAccessTokenUsable(accessToken)) {
    return intlProxy(request);
  }

  return guardProtectedRoute(request);
}

export const config = {
  matcher: ["/((?!api|_next|_vercel|.*\\..*).*)"],
};
