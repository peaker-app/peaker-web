import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { IntlWrapper } from "@/test/IntlWrapper";
import type {
  FollowListItemResponse,
  PagedResponse,
  ProfileCardResponse,
} from "@/types/api";

const apiFetch = vi.fn();
const refresh = vi.fn();
const replace = vi.fn();
const toastError = vi.fn();

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ refresh, push: vi.fn(), replace }),
  Link: ({ href, children, ...rest }: { href: unknown; children: ReactNode }) => (
    <a href={typeof href === "string" ? href : JSON.stringify(href)} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/api/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api/client")>(
    "@/lib/api/client",
  );

  return { ...actual, apiFetch: (path: string, init?: RequestInit) => apiFetch(path, init) };
});

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: (m: string) => toastError(m) } }));

vi.mock("next/image", () => ({
  default: ({ src, alt }: { src: string; alt: string }) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={alt} />
  ),
}));

const { ProfileCard, ProfileCardFallback } = await import("./ProfileCard");
const { FollowCounts } = await import("./FollowCounts");
const { FollowSignInLink } = await import("./FollowSignInLink");
const { FollowButton } = await import("./FollowButton");
const { FollowListRowAction } = await import("./FollowListRowAction");
const { ClimberSearch } = await import("./ClimberSearch");
const { FollowRequestsPage } = await import("./FollowRequestsPage");

const ana: ProfileCardResponse = {
  userId: "u2",
  displayName: "Ana Peña",
  slug: "ana",
  avatarUrl: null,
  visibility: "Private",
};

const paged = <T,>(items: T[]): PagedResponse<T> => ({
  items,
  page: 1,
  size: 20,
  totalCount: items.length,
  totalPages: items.length === 0 ? 0 : 1,
});

const problem = (status: number, title: string) => new ApiError({ status, title });

const Wrapper = ({ children }: { children: ReactNode }) => (
  <IntlWrapper>
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      {children}
    </QueryClientProvider>
  </IntlWrapper>
);

beforeEach(() => {
  apiFetch.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("ProfileCard", () => {
  it("profileCard_linksToTheProfileAndMarksPrivateOnes", () => {
    render(<ProfileCard card={ana} />, { wrapper: IntlWrapper });

    expect(screen.getByRole("link", { name: "Ana Peña" })).toHaveAttribute(
      "href",
      "/climbers/ana",
    );
    expect(screen.getByText("@ana")).toBeInTheDocument();
    expect(screen.getByText("Private profile")).toBeInTheDocument();
  });

  it("profileCard_publicProfile_hasNoLock", () => {
    render(<ProfileCard card={{ ...ana, visibility: "Public" }} />, { wrapper: IntlWrapper });

    expect(screen.queryByText("Private profile")).toBeNull();
  });

  it("profileCardFallback_withoutCard_saysTheClimberIsUnavailable", () => {
    render(
      <ul>
        <ProfileCardFallback meta="yesterday" />
      </ul>,
      { wrapper: IntlWrapper },
    );

    expect(screen.getByText("Climber unavailable")).toBeInTheDocument();
    expect(screen.getByText("yesterday")).toBeInTheDocument();
  });
});

describe("FollowCounts", () => {
  it("followCounts_linkable_linksToBothLists", () => {
    render(<FollowCounts slug="ana" followersCount={1} followingCount={3} linkable />, {
      wrapper: IntlWrapper,
    });

    expect(screen.getByRole("link", { name: "1 follower" })).toHaveAttribute(
      "href",
      "/climbers/ana/followers",
    );
    expect(screen.getByRole("link", { name: "3 following" })).toHaveAttribute(
      "href",
      "/climbers/ana/following",
    );
  });

  it("followCounts_closedProfile_showsOnlyTheNumbers", () => {
    render(
      <FollowCounts slug="ana" followersCount={2} followingCount={0} linkable={false} />,
      { wrapper: IntlWrapper },
    );

    expect(screen.getByText("2 followers")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });
});

describe("FollowSignInLink", () => {
  it("followSignInLink_privateProfile_offersToRequestAfterSigningIn", () => {
    render(<FollowSignInLink slug="ana" visibility="Private" />, { wrapper: IntlWrapper });

    const link = screen.getByRole("link", { name: "Request to follow" });
    expect(link.getAttribute("href")).toContain("/login");
    expect(link.getAttribute("href")).toContain("/climbers/ana");
  });
});

describe("FollowButton", () => {
  const renderButton = (
    relationship: "None" | "Following" | "Requested" | "FollowsYou",
    visibility: "Public" | "Private" = "Public",
  ) =>
    render(
      <FollowButton
        userId="u2"
        displayName="Ana"
        visibility={visibility}
        relationship={relationship}
      />,
      { wrapper: Wrapper },
    );

  it("followButton_publicProfile_followsAndRefreshesTheCounts", async () => {
    apiFetch.mockResolvedValue({ userId: "u2", status: "Following" });
    renderButton("None");

    await userEvent.click(screen.getByRole("button", { name: "Follow" }));

    expect(await screen.findByRole("button", { name: "Following" })).toBeInTheDocument();
    expect(apiFetch).toHaveBeenCalledWith("social/follows", {
      method: "POST",
      body: JSON.stringify({ userId: "u2" }),
    });
    expect(refresh).toHaveBeenCalled();
  });

  it("followButton_privateProfile_endsAsARequest", async () => {
    apiFetch.mockResolvedValue({ userId: "u2", status: "Requested" });
    renderButton("FollowsYou", "Private");

    await userEvent.click(screen.getByRole("button", { name: "Request to follow" }));

    expect(await screen.findByRole("button", { name: "Requested" })).toBeInTheDocument();
  });

  it("followButton_following_asksBeforeUnfollowing", async () => {
    renderButton("Following");

    await userEvent.click(screen.getByRole("button", { name: "Following" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Unfollow Ana?")).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Unfollow" }));

    expect(await screen.findByRole("button", { name: "Follow" })).toBeInTheDocument();
    expect(apiFetch).toHaveBeenCalledWith("social/follows/u2", { method: "DELETE" });
  });

  it("followButton_requested_cancelsAfterConfirming", async () => {
    renderButton("Requested", "Private");

    await userEvent.click(screen.getByRole("button", { name: "Requested" }));
    const dialog = await screen.findByRole("alertdialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "Cancel request" }));

    expect(await screen.findByRole("button", { name: "Request to follow" })).toBeInTheDocument();
  });

  it("followButton_pendingLimit_revertsAndExplainsInline", async () => {
    apiFetch.mockRejectedValue(problem(409, "Follow.PendingLimitReached"));
    renderButton("None", "Private");

    await userEvent.click(screen.getByRole("button", { name: "Request to follow" }));

    expect(
      await screen.findByText(
        "You have too many pending requests. Wait for answers or cancel some.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Request to follow" })).toBeInTheDocument();
    expect(refresh).not.toHaveBeenCalled();
  });

  it("followButton_relationshipChangedElsewhere_showsTheServedOne", () => {
    const button = (relationship: "None" | "Following") => (
      <FollowButton userId="u2" displayName="Ana" visibility="Public" relationship={relationship} />
    );
    const { rerender } = render(button("None"), { wrapper: Wrapper });

    rerender(button("Following"));

    expect(screen.getByRole("button", { name: "Following" })).toBeInTheDocument();
  });

  it("followButton_staleState_refreshesThePage", async () => {
    apiFetch.mockRejectedValue(problem(409, "Follow.AlreadyExists"));
    renderButton("None");

    await userEvent.click(screen.getByRole("button", { name: "Follow" }));

    await waitFor(() => expect(refresh).toHaveBeenCalled());
  });
});

describe("FollowListRowAction", () => {
  it("followListRowAction_removeFollower_confirmsAndRefreshes", async () => {
    render(<FollowListRowAction action="removeFollower" userId="u2" displayName="Ana" />, {
      wrapper: Wrapper,
    });

    await userEvent.click(
      screen.getByRole("button", { name: "Remove Ana from your followers" }),
    );
    const dialog = await screen.findByRole("alertdialog");
    await userEvent.click(within(dialog).getByRole("button", { name: "Remove" }));

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(apiFetch).toHaveBeenCalledWith("social/followers/u2", { method: "DELETE" });
  });

  it("followListRowAction_alreadyGone_refreshesWithoutAnError", async () => {
    apiFetch.mockRejectedValue(problem(404, "Follow.NotFound"));
    render(<FollowListRowAction action="unfollow" userId="u2" displayName="Ana" />, {
      wrapper: Wrapper,
    });

    await userEvent.click(screen.getByRole("button", { name: "Unfollow Ana" }));
    await userEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Unfollow" }),
    );

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(toastError).not.toHaveBeenCalled();
  });

  it("followListRowAction_serverError_isToasted", async () => {
    apiFetch.mockRejectedValue(problem(500, "Boom"));
    render(<FollowListRowAction action="unfollow" userId="u2" displayName="Ana" />, {
      wrapper: Wrapper,
    });

    await userEvent.click(screen.getByRole("button", { name: "Unfollow Ana" }));
    await userEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Unfollow" }),
    );

    await waitFor(() => expect(toastError).toHaveBeenCalledWith("Server error. Please try again."));
  });
});

describe("ClimberSearch", () => {
  it("climberSearch_initialTerm_searchesAndAnnouncesTheCount", async () => {
    apiFetch.mockResolvedValue(paged([ana]));
    render(<ClimberSearch initial={{ q: "an", page: 1 }} />, { wrapper: Wrapper });

    expect(await screen.findByRole("link", { name: "Ana Peña" })).toBeInTheDocument();
    expect(apiFetch).toHaveBeenCalledWith("profiles/search?q=an&page=1&size=20", undefined);
    expect(screen.getByText("1 climber")).toBeInTheDocument();
  });

  it("climberSearch_oneCharacter_neverCallsTheGateway", async () => {
    render(<ClimberSearch initial={{ q: "", page: 1 }} />, { wrapper: Wrapper });

    await userEvent.type(screen.getByRole("searchbox"), "a");
    await new Promise((resolve) => setTimeout(resolve, 400));

    expect(apiFetch).not.toHaveBeenCalled();
    expect(screen.getByText("Type at least 2 characters.")).toBeInTheDocument();
  });

  it("climberSearch_typing_syncsTheUrlAfterTheDebounce", async () => {
    apiFetch.mockResolvedValue(paged([]));
    render(<ClimberSearch initial={{ q: "", page: 1 }} />, { wrapper: Wrapper });

    await userEvent.type(screen.getByRole("searchbox"), "zz");

    expect(await screen.findByText("No one matches “zz”")).toBeInTheDocument();
    expect(replace).toHaveBeenCalledWith("/climbers?q=zz", { scroll: false });
  });

  it("climberSearch_rateLimited_explainsWithoutRetrying", async () => {
    apiFetch.mockRejectedValue(problem(429, "Too Many Requests"));
    render(<ClimberSearch initial={{ q: "ana", page: 1 }} />, { wrapper: Wrapper });

    expect(await screen.findByText("Too many attempts. Wait a moment.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  });

  it("climberSearch_serverError_offersARetry", async () => {
    apiFetch.mockRejectedValue(problem(400, "Profile.SearchQueryInvalid"));
    render(<ClimberSearch initial={{ q: "ana", page: 1 }} />, { wrapper: Wrapper });

    expect(await screen.findByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});

describe("FollowRequestsPage", () => {
  const request: FollowListItemResponse = {
    userId: "u2",
    sinceUtc: new Date(Date.now() - 3_600_000).toISOString(),
  };

  const withRequests = (onAction: () => Promise<unknown> = () => Promise.resolve()) =>
    apiFetch.mockImplementation((path: string) => {
      if (path.startsWith("social/follow-requests?") || path.startsWith("social/follow-requests/sent?")) {
        return Promise.resolve(paged([request]));
      }

      if (path.startsWith("profiles/cards")) {
        return Promise.resolve([ana]);
      }

      return onAction();
    });

  it("followRequestsPage_accept_removesTheRowAtOnce", async () => {
    withRequests();
    render(<FollowRequestsPage tab="received" />, { wrapper: Wrapper });

    await userEvent.click(
      await screen.findByRole("button", { name: "Accept Ana Peña's request" }),
    );

    await waitFor(() => expect(screen.queryByText("Ana Peña")).toBeNull());
    expect(apiFetch).toHaveBeenCalledWith("social/follow-requests/u2/accept", {
      method: "POST",
    });
  });

  it("followRequestsPage_rejectFails_restoresTheRowAndExplains", async () => {
    withRequests(() => Promise.reject(problem(500, "Boom")));
    render(<FollowRequestsPage tab="received" />, { wrapper: Wrapper });

    await userEvent.click(
      await screen.findByRole("button", { name: "Decline Ana Peña's request" }),
    );

    expect(await screen.findByText("Server error. Please try again.")).toBeInTheDocument();
    expect(screen.getByText("Ana Peña")).toBeInTheDocument();
  });

  it("followRequestsPage_requestAlreadyGone_dropsTheRowSilently", async () => {
    withRequests(() => Promise.reject(problem(404, "Follow.RequestNotFound")));
    render(<FollowRequestsPage tab="received" />, { wrapper: Wrapper });

    await userEvent.click(
      await screen.findByRole("button", { name: "Accept Ana Peña's request" }),
    );

    await waitFor(() => expect(screen.queryByText("Ana Peña")).toBeNull());
    expect(screen.queryByText("Server error. Please try again.")).toBeNull();
  });

  it("followRequestsPage_sent_cancelsAfterConfirming", async () => {
    withRequests();
    render(<FollowRequestsPage tab="sent" />, { wrapper: Wrapper });

    await userEvent.click(
      await screen.findByRole("button", { name: "Cancel your request to Ana Peña" }),
    );
    await userEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "Cancel request",
      }),
    );

    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("social/follows/u2", { method: "DELETE" }),
    );
  });

  it("followRequestsPage_empty_explainsWhenRequestsArrive", async () => {
    apiFetch.mockResolvedValue(paged([]));
    render(<FollowRequestsPage tab="received" />, { wrapper: Wrapper });

    expect(await screen.findByText("You have no pending requests")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Received" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("followRequestsPage_cardsFail_keepsTheRowsWithAFallback", async () => {
    apiFetch.mockImplementation((path: string) =>
      path.startsWith("profiles/cards")
        ? Promise.reject(problem(400, "Profile.CardsTooManyIds"))
        : Promise.resolve(paged([request])),
    );
    render(<FollowRequestsPage tab="received" />, { wrapper: Wrapper });

    expect(await screen.findByText("We couldn't load the names of these requests.")).toBeInTheDocument();
    expect(screen.getByText("Climber unavailable")).toBeInTheDocument();
  });

  it("followRequestsPage_listFails_showsTheErrorState", async () => {
    apiFetch.mockRejectedValue(problem(403, "Forbidden"));
    render(<FollowRequestsPage tab="received" />, { wrapper: Wrapper });

    expect(await screen.findByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
