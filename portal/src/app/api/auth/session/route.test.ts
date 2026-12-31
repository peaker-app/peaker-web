import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

const ensureSession = vi.fn();
const refreshSession = vi.fn();
const readAccessToken = vi.fn();

vi.mock("@/lib/auth/refresh", () => ({
  ensureSession: () => ensureSession(),
  refreshSession: () => refreshSession(),
}));

vi.mock("@/lib/auth/cookies", () => ({
  readAccessToken: () => readAccessToken(),
}));

const { GET, POST } = await import("./route");

const encode = (payload: Record<string, unknown>): string =>
  `header.${Buffer.from(JSON.stringify(payload)).toString("base64url")}.signature`;

const accessToken = (emailVerified: boolean): string =>
  encode({
    sub: "u1",
    email: "ruben@correo.es",
    email_verified: emailVerified,
    exp: Math.floor(Date.now() / 1000) + 900,
  });

const rotateRequest = (site = "same-origin"): NextRequest =>
  new NextRequest(
    new Request("http://localhost:3000/api/auth/session", {
      method: "POST",
      headers: { "Sec-Fetch-Site": site },
    }),
  );

const anonymous = {
  authenticated: false,
  userId: null,
  email: null,
  emailVerified: null,
  isAdmin: false,
};

afterEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/auth/session", () => {
  it("session_activeSession_reportsTheUserWithoutTheToken", async () => {
    ensureSession.mockResolvedValue({
      userId: "u1",
      email: "ruben@correo.es",
      emailVerified: false,
      accessToken: "eyJhbGciOiJSUzI1NiJ9.payload.signature",
    });

    const body = await (await GET()).json();

    expect(body).toEqual({
      authenticated: true,
      userId: "u1",
      email: "ruben@correo.es",
      emailVerified: false,
      isAdmin: false,
    });
    expect(body).not.toHaveProperty("accessToken");
    expect(JSON.stringify(body)).not.toContain("eyJhbGciOiJSUzI1NiJ9");
  });

  it("session_tokenWithoutTheClaim_reportsTheVerificationAsUnknown", async () => {
    ensureSession.mockResolvedValue({
      userId: "u1",
      email: "ruben@correo.es",
      emailVerified: undefined,
      accessToken: "at",
    });

    await expect((await GET()).json()).resolves.toMatchObject({
      emailVerified: null,
    });
  });

  it("session_ofAnAdmin_saysSoToShowItsMenuEntry", async () => {
    ensureSession.mockResolvedValue({
      userId: "u1",
      email: "ruben@correo.es",
      emailVerified: true,
      isAdmin: true,
      accessToken: "at",
    });

    await expect((await GET()).json()).resolves.toMatchObject({ isAdmin: true });
  });

  it("session_noSession_reportsAnonymous", async () => {
    ensureSession.mockResolvedValue(undefined);

    await expect((await GET()).json()).resolves.toEqual(anonymous);
  });
});

describe("POST /api/auth/session", () => {
  it("rotateSession_rotated_reportsTheClaimsOfTheNewToken", async () => {
    refreshSession.mockResolvedValue({
      status: "rotated",
      tokens: { accessToken: accessToken(true) },
    });

    await expect((await POST(rotateRequest())).json()).resolves.toEqual({
      authenticated: true,
      userId: "u1",
      email: "ruben@correo.es",
      emailVerified: true,
      isAdmin: false,
    });
  });

  it("rotateSession_rejected_reportsAnonymous", async () => {
    refreshSession.mockResolvedValue({ status: "rejected" });

    await expect((await POST(rotateRequest())).json()).resolves.toEqual(
      anonymous,
    );
  });

  it("rotateSession_gatewayUnreachable_keepsReportingTheCurrentToken", async () => {
    refreshSession.mockResolvedValue({ status: "unreachable" });
    readAccessToken.mockResolvedValue(accessToken(false));

    await expect((await POST(rotateRequest())).json()).resolves.toMatchObject({
      authenticated: true,
      emailVerified: false,
    });
  });

  it("rotateSession_crossSiteRequest_isRejectedWithoutRotating", async () => {
    const response = await POST(rotateRequest("cross-site"));

    expect(response.status).toBe(403);
    expect(refreshSession).not.toHaveBeenCalled();
  });
});
