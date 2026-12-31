import { NextResponse, type NextRequest } from "next/server";
import { crossSiteProblem, isSameOriginRequest } from "@/lib/api/csrf";
import { endpoints } from "@/lib/api/endpoints";
import { correlationHeader, gatewayUrl } from "@/lib/api/gateway";
import { clearSessionCookies, readRefreshToken } from "@/lib/auth/cookies";
import { ensureSession } from "@/lib/auth/refresh";

const revokeRefreshToken = async (correlationId: string): Promise<void> => {
  const session = await ensureSession();
  const refreshToken = await readRefreshToken();

  if (!session || !refreshToken) {
    return;
  }

  await fetch(`${gatewayUrl()}/api/${endpoints.auth.logout}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${session.accessToken}`,
      [correlationHeader]: correlationId,
    },
    body: JSON.stringify({ refreshToken }),
    cache: "no-store",
  });
};

export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!isSameOriginRequest(request)) {
    return crossSiteProblem();
  }

  await revokeRefreshToken(
    request.headers.get(correlationHeader) ?? crypto.randomUUID(),
  ).catch(() => undefined);
  await clearSessionCookies();

  return new NextResponse(null, { status: 204 });
}
