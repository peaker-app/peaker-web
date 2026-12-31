import { NextResponse, type NextRequest } from "next/server";
import { crossSiteProblem, isSameOriginRequest } from "@/lib/api/csrf";
import { ensureSession, refreshSession } from "@/lib/auth/refresh";
import { getSession, sessionFrom, type Session } from "@/lib/auth/session";

export interface SessionStateResponse {
  authenticated: boolean;
  userId: string | null;
  email: string | null;
  emailVerified: boolean | null;
  isAdmin: boolean;
}

const toSessionState = (
  session: Session | undefined,
): NextResponse<SessionStateResponse> =>
  NextResponse.json({
    authenticated: session !== undefined,
    userId: session?.userId ?? null,
    email: session?.email ?? null,
    emailVerified: session?.emailVerified ?? null,
    isAdmin: session?.isAdmin ?? false,
  });

const rotateNow = async (): Promise<Session | undefined> => {
  const outcome = await refreshSession();

  if (outcome.status === "rotated") {
    return sessionFrom(outcome.tokens.accessToken);
  }

  return outcome.status === "unreachable" ? getSession() : undefined;
};

export async function GET(): Promise<NextResponse<SessionStateResponse>> {
  return toSessionState(await ensureSession());
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!isSameOriginRequest(request)) {
    return crossSiteProblem();
  }

  return toSessionState(await rotateNow());
}
