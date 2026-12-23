import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { IntlWrapper } from "@/test/IntlWrapper";
import type {
  FollowListItemResponse,
  PagedResponse,
  PublicProfileResponse,
  RelationshipSummaryResponse,
} from "@/types/api";

const serverFetch = vi.fn();
const getSession = vi.fn();

vi.mock("@/lib/api/server", () => ({
  serverFetch: (path: string, options?: unknown) => serverFetch(path, options),
}));

vi.mock("@/lib/auth/session", () => ({
  getSession: () => getSession(),
}));

vi.mock("next-intl/server", async () => {
  const { serverIntlDouble } = await import("@/test/serverIntl");

  return serverIntlDouble;
});

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NEXT_NOT_FOUND");
  },
}));

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  Link: ({ href, children, ...rest }: { href: unknown; children: ReactNode }) => (
    <a href={typeof href === "string" ? href : JSON.stringify(href)} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/components/features/profile/PublicAscentsList", () => ({
  PublicAscentsList: ({ audience }: { audience: string }) => (
    <p>{`ascents for ${audience}`}</p>
  ),
}));

const { ClimberProfileView } = await import("@/components/features/profile/ClimberProfileView");
const { FollowListPage } = await import("./FollowListPage");

const stats = {
  totalAscents: 3,
  distinctPeaks: 2,
  highestAltitudeMeters: 3404,
  highestPeakId: "p1",
  highestPeakName: "Aneto",
  lastAscentDate: "2026-07-20",
};

const fullProfile: PublicProfileResponse = {
  userId: "owner",
  displayName: "Ana Peña",
  slug: "ana",
  bio: "Pirineos.",
  avatarUrl: null,
  countryCode: "ES",
  visibility: "Public",
  stats,
};

const closedProfile: PublicProfileResponse = {
  ...fullProfile,
  bio: null,
  countryCode: null,
  visibility: "Private",
  stats: null,
};

const summary = (
  relationship: RelationshipSummaryResponse["relationship"],
): RelationshipSummaryResponse => ({
  userId: "owner",
  followersCount: 4,
  followingCount: 1,
  relationship,
});

const Wrapper = ({ children }: { children: ReactNode }) => (
  <IntlWrapper>
    <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
  </IntlWrapper>
);

const paged = <T,>(items: T[], totalPages = 1): PagedResponse<T> => ({
  items,
  page: 1,
  size: 20,
  totalCount: items.length,
  totalPages,
});

beforeEach(() => {
  getSession.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("ClimberProfileView", () => {
  it("climberProfileView_closedProfileForAVisitor_showsTheCardAndAskToSignIn", () => {
    render(
      <ClimberProfileView profile={closedProfile} summary={summary(null)} audience="anonymous" />,
      { wrapper: Wrapper },
    );

    expect(screen.getByText("This profile is private")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /More actions/ })).toBeNull();
    expect(screen.getByRole("link", { name: "Request to follow" }).getAttribute("href")).toContain(
      "/login",
    );
    expect(screen.getByText("4 followers")).not.toHaveAttribute("href");
    expect(screen.queryByText(/ascents for/)).toBeNull();
  });

  it("climberProfileView_fullProfileForAFollower_listsAscentsWithTheToken", () => {
    render(
      <ClimberProfileView profile={fullProfile} summary={summary("Following")} audience="viewer" />,
      { wrapper: Wrapper },
    );

    expect(screen.getByRole("button", { name: "Following" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "More actions for Ana Peña" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "4 followers" })).toHaveAttribute(
      "href",
      "/climbers/ana/followers",
    );
    expect(screen.getByText("ascents for viewer")).toBeInTheDocument();
  });

  it("climberProfileView_someoneWhoFollowsYou_isLabelled", () => {
    render(
      <ClimberProfileView profile={fullProfile} summary={summary("FollowsYou")} audience="viewer" />,
      { wrapper: Wrapper },
    );

    expect(screen.getByText("Follows you")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Follow" })).toBeInTheDocument();
  });

  it("climberProfileView_someoneIBlocked_showsOnlyTheCardAndTheWayToUnblock", () => {
    render(
      <ClimberProfileView
        profile={{ ...closedProfile, blockedByViewer: true }}
        summary={undefined}
        audience="viewer"
      />,
      { wrapper: Wrapper },
    );

    expect(screen.getByRole("heading", { level: 1, name: closedProfile.displayName })).toBeInTheDocument();
    expect(screen.getByText("You've blocked this account")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Unblock" })).toBeInTheDocument();
    expect(screen.queryByText("This profile is private")).toBeNull();
    expect(screen.queryByRole("button", { name: /More actions/ })).toBeNull();
  });

  it("climberProfileView_ownProfile_hasNoFollowButton", () => {
    render(
      <ClimberProfileView profile={fullProfile} summary={summary(null)} audience="viewer" />,
      { wrapper: Wrapper },
    );

    expect(screen.queryByRole("button", { name: /follow/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /More actions/ })).toBeNull();
  });

  it("climberProfileView_ownHiddenProfile_showsTheModerationBanner", () => {
    render(
      <ClimberProfileView
        profile={{ ...fullProfile, moderationStatus: "Hidden" }}
        summary={summary(null)}
        audience="viewer"
      />,
      { wrapper: Wrapper },
    );

    expect(screen.getByText("Your profile is hidden")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "See the reasons" })).toHaveAttribute("href", "/dashboard/notifications");
  });

  it("climberProfileView_socialUnavailable_hidesCountsButKeepsTheProfile", () => {
    render(
      <ClimberProfileView profile={fullProfile} summary={undefined} audience="viewer" />,
      { wrapper: Wrapper },
    );

    expect(screen.getByRole("heading", { level: 1, name: "Ana Peña" })).toBeInTheDocument();
    expect(screen.queryByText(/followers/)).toBeNull();
  });
});

describe("FollowListPage", () => {
  const follower: FollowListItemResponse = { userId: "u2", sinceUtc: "2026-12-01T10:00:00Z" };
  const card = {
    userId: "u2",
    displayName: "Bea",
    slug: "bea",
    avatarUrl: null,
    visibility: "Public" as const,
  };

  const respond = (overrides: Record<string, () => Promise<unknown>> = {}) =>
    serverFetch.mockImplementation((path: string) => {
      const match = Object.keys(overrides).find((prefix) => path.startsWith(prefix));

      if (match) {
        return overrides[match]!();
      }

      if (path.startsWith("profiles/by-slug/")) {
        return Promise.resolve(fullProfile);
      }

      if (path.startsWith("profiles/cards")) {
        return Promise.resolve([card]);
      }

      return Promise.resolve(paged([follower]));
    });

  const renderPage = async (tab: "followers" | "following" = "followers") =>
    render(await FollowListPage({ slug: "ana", tab, page: 1 }), { wrapper: Wrapper });

  it("followListPage_visitor_listsTheCardsWithoutActions", async () => {
    respond();

    await renderPage();

    expect(screen.getByRole("link", { name: "Bea" })).toHaveAttribute("href", "/climbers/bea");
    expect(screen.queryByRole("button", { name: /Remove/ })).toBeNull();
    expect(screen.getByRole("link", { name: "Followers" })).toHaveAttribute("aria-current", "page");
    expect(serverFetch).toHaveBeenCalledWith("social/users/owner/followers?page=1&size=20", {
      authenticated: true,
    });
  });

  it("followListPage_owner_canRemoveFollowers", async () => {
    respond();
    getSession.mockResolvedValue({ userId: "owner" });

    await renderPage();

    expect(
      screen.getByRole("button", { name: "Remove Bea from your followers" }),
    ).toBeInTheDocument();
  });

  it("followListPage_ownerFollowing_canUnfollow", async () => {
    respond();
    getSession.mockResolvedValue({ userId: "owner" });

    await renderPage("following");

    expect(screen.getByRole("button", { name: "Unfollow Bea" })).toBeInTheDocument();
  });

  it("followListPage_closedForThisViewer_isNotFound", async () => {
    respond({
      "social/users/": () => Promise.reject(new ApiError({ status: 404, title: "Social.UserNotFound" })),
    });

    await expect(FollowListPage({ slug: "ana", tab: "followers", page: 1 })).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
  });

  it("followListPage_unknownSlug_isNotFound", async () => {
    respond({
      "profiles/by-slug/": () => Promise.reject(new ApiError({ status: 404, title: "Profile.NotFound" })),
    });

    await expect(FollowListPage({ slug: "nadie", tab: "followers", page: 1 })).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
  });

  it("followListPage_cardsUnavailable_keepsRowsWithAFallback", async () => {
    respond({ "profiles/cards": () => Promise.reject(new Error("down")) });

    await renderPage();

    expect(screen.getByText("We couldn't load the names in this list.")).toBeInTheDocument();
    expect(screen.getByText("Climber unavailable")).toBeInTheDocument();
  });

  it("followListPage_empty_saysSo", async () => {
    respond({ "social/users/": () => Promise.resolve(paged([], 0)) });

    await renderPage("following");

    expect(screen.getByText("Not following anyone yet.")).toBeInTheDocument();
  });
});
