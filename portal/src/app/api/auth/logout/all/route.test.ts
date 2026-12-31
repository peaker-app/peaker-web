import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const ensureSession = vi.fn();
const readRefreshToken = vi.fn();
const clearSessionCookies = vi.fn();

vi.mock("@/lib/auth/cookies", () => ({
  readRefreshToken: () => readRefreshToken(),
  clearSessionCookies: () => clearSessionCookies(),
}));

vi.mock("@/lib/auth/refresh", () => ({
  ensureSession: () => ensureSession(),
}));

vi.mock("@/lib/api/gateway", () => ({
  gatewayUrl: () => "http://gateway:8080",
  correlationHeader: "X-Correlation-Id",
}));

const { POST } = await import("./route");

const logoutAllRequest = (site = "same-origin"): NextRequest =>
  new NextRequest(
    new Request("http://localhost:3000/api/auth/logout/all", {
      method: "POST",
      headers: { "Sec-Fetch-Site": site },
    }),
  );

beforeEach(() => {
  ensureSession.mockResolvedValue({ accessToken: "at" });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.clearAllMocks();
});

describe("POST /api/auth/logout/all", () => {
  it("logoutAll_activeSession_callsTheGatewayWithTheAccessToken", async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal("fetch", fetchMock);

    await POST(logoutAllRequest());

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://gateway:8080/api/auth/logout/all");
    expect((init.headers as Record<string, string>).Authorization).toBe(
      "Bearer at",
    );
  });

  it("logoutAll_activeSession_clearsBothCookiesAndReturns204", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));

    expect((await POST(logoutAllRequest())).status).toBe(204);
    expect(clearSessionCookies).toHaveBeenCalledOnce();
  });

  it.each([
    { refreshToken: undefined, status: 401 },
    { refreshToken: "rt", status: 503 },
  ])(
    "logoutAll_withoutASession_answers$statusInsteadOfClaimingSuccess",
    async ({ refreshToken, status }) => {
      ensureSession.mockResolvedValue(undefined);
      readRefreshToken.mockResolvedValue(refreshToken);
      const fetchMock = vi.fn();
      vi.stubGlobal("fetch", fetchMock);

      expect((await POST(logoutAllRequest())).status).toBe(status);
      expect(fetchMock).not.toHaveBeenCalled();
      expect(clearSessionCookies).not.toHaveBeenCalled();
    },
  );

  it("logoutAll_gatewayRefuses_reportsItAndKeepsTheSession", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 429,
        json: async () => ({}),
      }),
    );

    expect((await POST(logoutAllRequest())).status).toBe(429);
    expect(clearSessionCookies).not.toHaveBeenCalled();
  });

  it("logoutAll_gatewayUnreachable_answers503AndKeepsTheSession", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));

    expect((await POST(logoutAllRequest())).status).toBe(503);
    expect(clearSessionCookies).not.toHaveBeenCalled();
  });

  it("logoutAll_crossSiteRequest_isRefusedWithoutTouchingTheSession", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    expect((await POST(logoutAllRequest("cross-site"))).status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(clearSessionCookies).not.toHaveBeenCalled();
  });
});
