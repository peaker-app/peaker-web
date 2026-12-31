import { NextResponse, type NextRequest } from "next/server";
import { readProblem } from "@/lib/api/client";
import { crossSiteProblem, isSameOriginRequest } from "@/lib/api/csrf";
import { endpoints } from "@/lib/api/endpoints";
import { correlationHeader, gatewayUrl } from "@/lib/api/gateway";
import type { ProblemDetails } from "@/lib/api/problem";
import { clearSessionCookies, readRefreshToken } from "@/lib/auth/cookies";
import { ensureSession } from "@/lib/auth/refresh";

const notAuthenticated: ProblemDetails = {
  status: 401,
  title: "Logout.NotAuthenticated",
};

const unreachable: ProblemDetails = {
  status: 503,
  title: "Logout.GatewayUnreachable",
};

const revokeEverySession = async (
  correlationId: string,
): Promise<ProblemDetails | undefined> => {
  const session = await ensureSession();

  if (!session) {
    return (await readRefreshToken()) ? unreachable : notAuthenticated;
  }

  const upstream = await fetch(
    `${gatewayUrl()}/api/${endpoints.auth.logoutAll}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${session.accessToken}`,
        [correlationHeader]: correlationId,
      },
      cache: "no-store",
    },
  );

  return upstream.ok ? undefined : readProblem(upstream);
};

export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!isSameOriginRequest(request)) {
    return crossSiteProblem();
  }

  const problem = await revokeEverySession(
    request.headers.get(correlationHeader) ?? crypto.randomUUID(),
  ).catch(() => unreachable);

  if (problem) {
    return NextResponse.json(problem, { status: problem.status });
  }

  await clearSessionCookies();

  return new NextResponse(null, { status: 204 });
}
