import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { IntlWrapper } from "@/test/IntlWrapper";
import type { Locale } from "@/i18n/config";
import type { AdminChallengeResponse, ChallengeInfo, ChallengeResponse, ClubChallengeResponse } from "@/types/api";

const apiFetch = vi.fn();

vi.mock("@/i18n/navigation", () => ({
  Link: ({ href, children, onClick }: { href: string; children: ReactNode; onClick?: () => void }) => (
    <a href={href} onClick={onClick}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/api/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api/client")>("@/lib/api/client");

  return { ...actual, apiFetch: (path: string, init?: RequestInit) => apiFetch(path, init) };
});

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const { ChallengesPage } = await import("./ChallengesPage");
const { ChallengeForm } = await import("./ChallengeForm");
const { AdminChallengeList } = await import("./AdminChallengeList");
const { ClubChallenges } = await import("./ClubChallenges");
const { ProfileBadges } = await import("./ProfileBadges");
const { ApiError } = await import("@/lib/api/client");

const NOW = "2027-01-15T10:00:00.000Z";

const info = (overrides: Partial<ChallengeInfo> = {}): ChallengeInfo => ({
  id: "c1",
  year: 2027,
  month: 1,
  startsOn: "2027-01-01",
  endsOn: "2027-01-31",
  kind: "Ascents",
  target: 5,
  minAltitudeMeters: null,
  ...overrides,
});

const Wrapper = ({ children, locale = "en" }: { children: ReactNode; locale?: Locale }) => (
  <IntlWrapper locale={locale}>
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      {children}
    </QueryClientProvider>
  </IntlWrapper>
);

const serve = (routes: Record<string, unknown>) =>
  apiFetch.mockImplementation(async (path: string, init?: RequestInit) => {
    const key = Object.keys(routes).find((prefix) => path.startsWith(prefix) && (init?.method ?? "GET") !== "DELETE");
    const value = key === undefined ? undefined : routes[key];

    if (value instanceof Error) {
      throw value;
    }

    return value;
  });

afterEach(() => {
  vi.clearAllMocks();
});

describe("ChallengesPage", () => {
  const challenges: ChallengeResponse[] = [
    { challenge: info(), participants: 12, me: { joinedOn: "2027-01-05", progress: 3, badgeEarnedAtUtc: null } },
    {
      challenge: info({ id: "c2", month: 2, startsOn: "2027-02-01", endsOn: "2027-02-28", kind: "PeaksAboveAltitude", target: 1, minAltitudeMeters: 3000 }),
      participants: 0,
      me: null,
    },
  ];

  it("challengesPage_splitsTheMonthsWithGeneratedTitlesAndProgress", async () => {
    serve({ "social/challenges": challenges });
    render(<ChallengesPage now={NOW} />, { wrapper: Wrapper });

    const thisMonth = (await screen.findByRole("heading", { name: "This month" })).closest("section")!;
    expect(within(thisMonth).getByRole("heading", { name: "Climb 5 summits in January 2027" })).toBeInTheDocument();
    expect(within(thisMonth).getByRole("progressbar", { name: "Progress" })).toHaveAttribute("aria-valuenow", "3");
    expect(within(thisMonth).getByText("3 of 5")).toBeInTheDocument();
    expect(within(thisMonth).getByRole("button", { name: "Leave challenge" })).toBeInTheDocument();

    const nextMonth = screen.getByRole("heading", { name: "Next month" }).closest("section")!;
    expect(within(nextMonth).getByRole("heading", { name: "Climb 1 peak of 3,000 m or higher in February 2027" })).toBeInTheDocument();
    expect(within(nextMonth).getByText(/Nobody has joined yet/)).toBeInTheDocument();
  });

  it("challengesPage_join_postsTheParticipation", async () => {
    serve({ "social/challenges": challenges });
    render(<ChallengesPage now={NOW} />, { wrapper: Wrapper });

    await userEvent.click(await screen.findByRole("button", { name: "Join" }));

    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith("social/challenges/c2/participants", { method: "POST" }));
  });

  it("challengesPage_inArabic_usesTheDualForm", async () => {
    serve({ "social/challenges": [{ challenge: info({ target: 2 }), participants: 0, me: null }] });
    render(<ChallengesPage now={NOW} />, { wrapper: ({ children }) => <Wrapper locale="ar">{children}</Wrapper> });

    expect(await screen.findByRole("heading", { name: /^اصعد قمتين في/ })).toBeInTheDocument();
  });

  it("challengesPage_withoutChallenges_saysSoForBothMonths", async () => {
    serve({ "social/challenges": [] });
    render(<ChallengesPage now={NOW} />, { wrapper: Wrapper });

    expect(await screen.findByText("There are no challenges this month.")).toBeInTheDocument();
    expect(screen.getByText("There are no challenges for next month yet.")).toBeInTheDocument();
  });
});

describe("ChallengeForm", () => {
  it("challengeForm_altitudeOnlyForItsKindAndPreviewFollowsTheValues", async () => {
    render(<ChallengeForm initialMonth="2027-01" />, { wrapper: Wrapper });

    expect(screen.queryByLabelText("Minimum altitude in metres (500–8849)")).toBeNull();
    await userEvent.click(screen.getByRole("radio", { name: "Peaks above an altitude" }));
    const target = screen.getByLabelText("Goal (1–100)");
    await userEvent.clear(target);
    await userEvent.type(target, "2");

    expect(screen.getByLabelText("Minimum altitude in metres (500–8849)")).toHaveValue(3000);
    expect(screen.getByText("It will be published as: “Climb 2 peaks of 3,000 m or higher in January 2027”")).toBeInTheDocument();
  });

  it("challengeForm_submit_sendsTheChallengeAndShowsAServerError", async () => {
    apiFetch.mockRejectedValue(new ApiError({ status: 409, title: "Challenge.MonthFull" }));
    render(<ChallengeForm initialMonth="2027-01" />, { wrapper: Wrapper });

    await userEvent.click(screen.getByRole("button", { name: "Publish challenge" }));

    await waitFor(() => expect(apiFetch).toHaveBeenCalled());
    const [path, init] = apiFetch.mock.calls[0] as [string, RequestInit];
    expect(path).toBe("admin/social/challenges");
    expect(JSON.parse(String(init.body))).toEqual({ year: 2027, month: 1, kind: "Ascents", target: 5, minAltitudeMeters: null });
    expect(await screen.findByRole("alert")).toHaveTextContent("That month already has 10 published challenges.");
  });
});

describe("AdminChallengeList", () => {
  const page = (items: AdminChallengeResponse[]) => ({ items, page: 1, size: 20, totalCount: items.length, totalPages: 1 });

  it("adminChallengeList_editIsOnlyBeforeTheMonthAndWithdrawAsksFirst", async () => {
    serve({
      "admin/social/challenges": page([
        { challenge: info(), status: "Published", participants: 4, badges: 1 },
        { challenge: info({ id: "c2", month: 3, startsOn: "2027-03-01", endsOn: "2027-03-31" }), status: "Published", participants: 0, badges: 0 },
        { challenge: info({ id: "c3" }), status: "Withdrawn", participants: 2, badges: 2 },
      ]),
    });
    render(<AdminChallengeList now={NOW} />, { wrapper: Wrapper });

    const edits = await screen.findAllByRole("button", { name: "Edit goal" });
    expect(edits[0]).toBeDisabled();
    expect(edits[1]).toBeEnabled();
    expect(screen.getAllByRole("button", { name: "Withdraw" })).toHaveLength(2);
    expect(screen.getByText("Withdrawn")).toBeInTheDocument();

    await userEvent.click(screen.getAllByRole("button", { name: "Withdraw" })[0]!);
    await userEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Withdraw" }));

    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith("admin/social/challenges/c1", { method: "DELETE" }));
  });
});

describe("AmendChallengeDialog", () => {
  it("amendChallengeDialog_save_putsTheNewGoal", async () => {
    const { AmendChallengeDialog } = await import("./AmendChallengeDialog");
    apiFetch.mockResolvedValue(undefined);
    const onOpenChange = vi.fn();
    render(
      <AmendChallengeDialog
        challenge={info({ kind: "PeaksAboveAltitude", target: 2, minAltitudeMeters: 2500, month: 3 })}
        open
        onOpenChange={onOpenChange}
      />,
      { wrapper: Wrapper },
    );

    const target = screen.getByLabelText("Goal (1–100)");
    await userEvent.clear(target);
    await userEvent.type(target, "4");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("admin/social/challenges/c1", {
        method: "PUT",
        body: JSON.stringify({ target: 4, minAltitudeMeters: 2500 }),
      }),
    );
    await waitFor(() => expect(onOpenChange).toHaveBeenCalledWith(false));
  });

  it("amendChallengeDialog_afterTheStart_showsTheServerError", async () => {
    const { AmendChallengeDialog } = await import("./AmendChallengeDialog");
    apiFetch.mockRejectedValue(new ApiError({ status: 409, title: "Challenge.AlreadyStarted" }));
    render(<AmendChallengeDialog challenge={info()} open onOpenChange={vi.fn()} />, { wrapper: Wrapper });

    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("The goal can only change before the challenge month starts.");
  });
});

describe("ChallengeActions", () => {
  it("challengeActions_leave_asksFirstAndDeletesTheParticipation", async () => {
    const { ChallengeActions } = await import("./ChallengeActions");
    apiFetch.mockResolvedValue(undefined);
    render(<ChallengeActions challengeId="c1" joined open />, { wrapper: Wrapper });

    await userEvent.click(screen.getByRole("button", { name: "Leave challenge" }));
    await userEvent.click(within(screen.getByRole("alertdialog")).getByRole("button", { name: "Leave challenge" }));

    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith("social/challenges/c1/participants/me", { method: "DELETE" }));
  });

  it("challengeActions_joinAWithdrawnChallenge_explainsItIsGone", async () => {
    const { ChallengeActions } = await import("./ChallengeActions");
    const { toast } = await import("sonner");
    apiFetch.mockRejectedValue(new ApiError({ status: 404, title: "Challenge.NotFound" }));
    render(<ChallengeActions challengeId="c1" joined={false} open />, { wrapper: Wrapper });

    await userEvent.click(screen.getByRole("button", { name: "Join" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalledWith("This challenge is no longer available."));
  });

  it("challengeActions_finishedChallenge_offersNothing", async () => {
    const { ChallengeActions } = await import("./ChallengeActions");
    const { container } = render(<ChallengeActions challengeId="c1" joined={false} open={false} />, { wrapper: Wrapper });

    expect(container).toBeEmptyDOMElement();
  });
});

describe("BadgeNotificationCard", () => {
  it("badgeNotificationCard_namesTheBadgeAndLinksToTheChallenges", async () => {
    const { BadgeNotificationCard } = await import("@/components/features/notifications/BadgeNotificationCard");
    const onOpen = vi.fn();
    render(
      <BadgeNotificationCard
        entry={{
          kind: "badge",
          id: "n1",
          challengeId: "c1",
          challenge: { kind: "NewPeaks", target: 1, minAltitudeMeters: null, year: 2027, month: 1 },
          createdAtUtc: "2027-01-20T10:00:00Z",
          readAtUtc: null,
        }}
        onOpen={onOpen}
      />,
      { wrapper: Wrapper },
    );

    const link = screen.getByRole("link", { name: "You earned the badge: Climb 1 peak that's new to you in January 2027" });
    expect(link).toHaveAttribute("href", "/dashboard/challenges");
    expect(screen.getByText("unread")).toBeInTheDocument();
    await userEvent.click(link);
    expect(onOpen).toHaveBeenCalled();
  });
});

describe("ClubChallenges", () => {
  const clubChallenges: ClubChallengeResponse[] = [{ challenge: info(), members: 3, completed: 1 }];

  it("clubChallenges_showsTheCountsAndTheMembersWithTheirProgress", async () => {
    serve({
      "social/clubs/club-1/challenges/c1/members": {
        items: [
          { userId: "ana", progress: 5, badgeEarnedAtUtc: "2027-01-10T10:00:00Z" },
          { userId: null, progress: 2, badgeEarnedAtUtc: null },
        ],
        page: 1,
        size: 20,
        totalCount: 2,
        totalPages: 1,
      },
      "social/clubs/club-1/challenges": clubChallenges,
      "social/challenges": [{ challenge: info(), participants: 3, me: null }],
      "profiles/cards": [{ userId: "ana", displayName: "Ana Peña", slug: "ana", avatarUrl: null, visibility: "Public" }],
    });
    render(<ClubChallenges clubId="club-1" canJoin />, { wrapper: Wrapper });

    expect(await screen.findByText("3 members taking part · 1 completed it")).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Join" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Show members" }));

    expect(await screen.findByText("Ana Peña")).toBeInTheDocument();
    expect(screen.getByText("Peaker account")).toBeInTheDocument();
    expect(screen.getAllByRole("progressbar")).toHaveLength(2);
    expect(screen.getByText(/Badge earned on/)).toBeInTheDocument();
  });

  it("clubChallenges_withoutMembership_offersNoJoin", async () => {
    serve({ "social/clubs/club-1/challenges": clubChallenges, "social/challenges": [{ challenge: info(), participants: 3, me: null }] });
    render(<ClubChallenges clubId="club-1" canJoin={false} />, { wrapper: Wrapper });

    expect(await screen.findByText("3 members taking part · 1 completed it")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Join" })).toBeNull();
  });
});

describe("ProfileBadges", () => {
  it("profileBadges_listsTheBadgesWithTheirDate", async () => {
    serve({ "social/users/u1/badges": [{ challenge: info(), earnedAtUtc: "2027-01-20T10:00:00Z" }] });
    render(<ProfileBadges userId="u1" />, { wrapper: Wrapper });

    expect(await screen.findByText("Climb 5 summits in January 2027")).toBeInTheDocument();
    expect(screen.getByText(/Earned on/)).toBeInTheDocument();
  });

  it("profileBadges_withoutBadges_saysSo", async () => {
    serve({ "social/users/u1/badges": [] });
    render(<ProfileBadges userId="u1" />, { wrapper: Wrapper });

    expect(await screen.findByText("No badges yet.")).toBeInTheDocument();
  });

  it("profileBadges_closedProfile_rendersNothing", async () => {
    serve({ "social/users/u1/badges": new ApiError({ status: 404, title: "Social.UserNotFound" }) });
    const { container } = render(<ProfileBadges userId="u1" />, { wrapper: Wrapper });

    await waitFor(() => expect(apiFetch).toHaveBeenCalled());
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });
});
