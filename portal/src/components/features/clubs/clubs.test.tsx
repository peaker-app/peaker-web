import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { IntlWrapper } from "@/test/IntlWrapper";
import type {
  ClubCardResponse,
  ClubDetailResponse,
  ClubMemberResponse,
  PagedResponse,
  ProfileCardResponse,
} from "@/types/api";

const apiFetch = vi.fn();
const refresh = vi.fn();
const push = vi.fn();
const replace = vi.fn();
const toastError = vi.fn();
const toastSuccess = vi.fn();

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ refresh, push, replace }),
  Link: ({ href, children, ...rest }: { href: unknown; children: ReactNode }) => (
    <a href={typeof href === "string" ? href : JSON.stringify(href)} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/api/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api/client")>("@/lib/api/client");

  return { ...actual, apiFetch: (path: string, init?: RequestInit) => apiFetch(path, init) };
});

vi.mock("sonner", () => ({
  toast: {
    success: (message: string) => toastSuccess(message),
    error: (message: string) => toastError(message),
  },
}));

const { ClubForm } = await import("./ClubForm");
const { JoinClubButton } = await import("./JoinClubButton");
const { ClubMembersList } = await import("./ClubMembersList");
const { ClubMembersManager } = await import("./ClubMembersManager");
const { MyClubsPage } = await import("./MyClubsPage");
const { ClubView } = await import("./ClubView");
const { ClubSearch } = await import("./ClubSearch");


const card = (overrides: Partial<ClubCardResponse> = {}): ClubCardResponse => ({
  id: "c1",
  slug: "cumbres",
  name: "Cumbres",
  avatarUrl: null,
  visibility: "Public",
  joinPolicy: "Open",
  memberCount: 3,
  isHidden: false,
  ...overrides,
});

const detail = (overrides: Partial<ClubDetailResponse> = {}): ClubDetailResponse => ({
  ...card(),
  description: null,
  myRole: null,
  myStatus: null,
  isCardOnly: false,
  totalAscents: 0,
  distinctPeaks: 0,
  ...overrides,
});

const profile = (userId: string, displayName: string): ProfileCardResponse => ({
  userId,
  displayName,
  slug: displayName.toLowerCase().replace(" ", "-"),
  avatarUrl: null,
  visibility: "Public",
});

const owner = profile("u1", "Olga Ruiz");
const ana = profile("u2", "Ana Peña");
const leo = profile("u3", "Leo Gil");

const paged = <T,>(items: T[]): PagedResponse<T> => ({
  items,
  page: 1,
  size: 20,
  totalCount: items.length,
  totalPages: items.length === 0 ? 0 : 1,
});

const problem = (status: number, title: string) => new ApiError({ status, title });

type Route = [prefix: string, response: unknown];

const serve = (...routes: Route[]) =>
  apiFetch.mockImplementation((path: string, init?: RequestInit) => {
    if (init?.method && init.method !== "GET") {
      return Promise.resolve(undefined);
    }

    const match = routes.find(([prefix]) => path.startsWith(prefix));

    return Promise.resolve(match?.[1]);
  });

const Wrapper = ({ children }: { children: ReactNode }) => (
  <IntlWrapper>
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{children}</QueryClientProvider>
  </IntlWrapper>
);

afterEach(() => {
  vi.clearAllMocks();
  apiFetch.mockReset();
});

describe("ClubForm", () => {
  it("clubForm_private_disablesOpenAndSelectsRequest", async () => {
    render(<ClubForm />, { wrapper: Wrapper });

    await userEvent.click(screen.getByRole("radio", { name: "Private: only members see them" }));

    expect(screen.getByRole("radio", { name: "Open: anyone joins straight away" })).toBeDisabled();
    expect(screen.getByRole("radio", { name: "By request: an admin approves each one" })).toBeChecked();
    expect(screen.getByText("A private club can only be joined by request or invitation.")).toBeInTheDocument();
  });

  it("clubForm_create_postsTheDraftAndOpensTheClub", async () => {
    apiFetch.mockResolvedValue(detail({ slug: "cumbres-altas" }));
    render(<ClubForm />, { wrapper: Wrapper });

    await userEvent.type(screen.getByLabelText("Name"), "Cumbres Altas");
    await userEvent.click(screen.getByRole("button", { name: "Create club" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/clubs/cumbres-altas"));
    expect(apiFetch).toHaveBeenCalledWith("social/clubs", {
      method: "POST",
      body: JSON.stringify({ name: "Cumbres Altas", slug: null, description: null, visibility: "Public", joinPolicy: "Open" }),
    });
    expect(toastSuccess).toHaveBeenCalledWith("Club created.");
  });

  it("clubForm_nameTaken_marksTheNameField", async () => {
    apiFetch.mockRejectedValue(problem(409, "Club.NameTaken"));
    render(<ClubForm />, { wrapper: Wrapper });

    await userEvent.type(screen.getByLabelText("Name"), "Cumbres");
    await userEvent.click(screen.getByRole("button", { name: "Create club" }));

    expect(await screen.findByText("There's already a club with that name.")).toBeInTheDocument();
    expect(screen.getByLabelText("Name")).toHaveAttribute("aria-invalid", "true");
    expect(push).not.toHaveBeenCalled();
  });

  it("clubForm_editWithNewSlug_updatesAndFollowsTheNewAddress", async () => {
    render(<ClubForm club={detail({ myRole: "Owner" })} />, { wrapper: Wrapper });

    const slug = screen.getByLabelText("Address");
    await userEvent.clear(slug);
    await userEvent.type(slug, "Nuevas-Cumbres");
    await userEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(push).toHaveBeenCalledWith("/clubs/nuevas-cumbres"));
    expect(apiFetch).toHaveBeenCalledWith("social/clubs/c1", expect.objectContaining({ method: "PUT" }));
  });
});

describe("JoinClubButton", () => {
  it("joinClubButton_signedOut_linksToLogin", () => {
    render(<JoinClubButton club={detail()} signedIn={false} />, { wrapper: Wrapper });

    expect(screen.getByRole("link", { name: "Sign in to join" })).toHaveAttribute(
      "href",
      JSON.stringify({ pathname: "/login", query: { next: "/clubs/cumbres" } }),
    );
  });

  it("joinClubButton_openClub_joinsAndRefreshes", async () => {
    apiFetch.mockResolvedValue({ clubId: "c1", status: "Active" });
    render(<JoinClubButton club={detail()} signedIn />, { wrapper: Wrapper });

    await userEvent.click(screen.getByRole("button", { name: "Join" }));

    await waitFor(() => expect(toastSuccess).toHaveBeenCalledWith("You've joined Cumbres."));
    expect(apiFetch).toHaveBeenCalledWith("social/clubs/c1/members", { method: "POST" });
    expect(refresh).toHaveBeenCalled();
  });

  it("joinClubButton_requestClub_announcesTheRequest", async () => {
    apiFetch.mockResolvedValue({ clubId: "c1", status: "Requested" });
    render(<JoinClubButton club={detail({ joinPolicy: "Request" })} signedIn />, { wrapper: Wrapper });

    await userEvent.click(screen.getByRole("button", { name: "Request to join" }));

    await waitFor(() => expect(toastSuccess).toHaveBeenCalledWith("Request sent to Cumbres."));
  });

  it("joinClubButton_refused_explainsWithoutSayingWhy", async () => {
    apiFetch.mockRejectedValue(problem(403, "Club.JoinNotAllowed"));
    render(<JoinClubButton club={detail()} signedIn />, { wrapper: Wrapper });

    await userEvent.click(screen.getByRole("button", { name: "Join" }));

    expect(await screen.findByRole("status")).toHaveTextContent("You can't join this club.");
  });

  it("joinClubButton_requested_offersToWithdraw", async () => {
    render(<JoinClubButton club={detail({ joinPolicy: "Request", myStatus: "Requested" })} signedIn />, { wrapper: Wrapper });

    expect(screen.getByText("Request awaiting approval.")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Withdraw request" }));

    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith("social/clubs/c1/members/me", { method: "DELETE" }));
  });

  it("joinClubButton_invited_acceptsTheInvitation", async () => {
    render(<JoinClubButton club={detail({ myStatus: "Invited" })} signedIn />, { wrapper: Wrapper });

    await userEvent.click(screen.getByRole("button", { name: "Accept invitation" }));

    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith("social/club-invitations/c1/accept", { method: "POST" }));
  });

  it("joinClubButton_member_offersToLeave", () => {
    render(<JoinClubButton club={detail({ myRole: "Member", myStatus: "Active" })} signedIn />, { wrapper: Wrapper });

    expect(screen.getByRole("button", { name: "Leave" })).toBeInTheDocument();
  });

  it("joinClubButton_owner_explainsTheTransferInsteadOfAButton", () => {
    render(<JoinClubButton club={detail({ myRole: "Owner", myStatus: "Active" })} signedIn />, { wrapper: Wrapper });

    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.getByText(/first transfer ownership/)).toBeInTheDocument();
  });
});

const members: ClubMemberResponse[] = [
  { userId: "u1", role: "Owner", joinedAtUtc: "2026-12-01T00:00:00Z" },
  { userId: "u2", role: "Member", joinedAtUtc: "2026-12-02T00:00:00Z" },
];

describe("ClubMembersList", () => {
  it("clubMembersList_blockedAndMissingCards_showPlaceholders", async () => {
    serve(
      ["social/clubs/c1/members", paged<ClubMemberResponse>([
        { userId: null, role: "Admin", joinedAtUtc: null },
        { userId: "u2", role: "Member", joinedAtUtc: null },
        { userId: "u9", role: "Member", joinedAtUtc: null },
      ])],
      ["profiles/cards", [ana]],
    );
    render(<ClubMembersList clubId="c1" />, { wrapper: Wrapper });

    expect(await screen.findByText("Ana Peña")).toBeInTheDocument();
    expect(screen.getByText("Peaker account")).toBeInTheDocument();
    expect(await screen.findByText("Climber unavailable")).toBeInTheDocument();
  });

  it("clubMembersList_empty_saysSo", async () => {
    serve(["social/clubs/c1/members", paged<ClubMemberResponse>([])]);
    render(<ClubMembersList clubId="c1" />, { wrapper: Wrapper });

    expect(await screen.findByText("This club has no visible members yet.")).toBeInTheDocument();
  });
});

describe("ClubMembersManager", () => {
  const manage = (myRole: ClubDetailResponse["myRole"], list = members, cards = [owner, ana]) => {
    serve(
      ["social/clubs/c1/members", paged(list)],
      ["social/clubs/c1/requests", paged([{ userId: "u3", requestedAtUtc: "2026-12-03T00:00:00Z" }])],
      ["profiles/cards", [...cards, leo]],
    );
    render(<ClubMembersManager club={detail({ myRole, myStatus: "Active" })} />, { wrapper: Wrapper });
  };

  it("clubMembersManager_owner_canPromoteTransferAndRemoveMembers", async () => {
    manage("Owner");

    expect(await screen.findByRole("button", { name: "Make Ana Peña an admin" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Transfer ownership to Ana Peña" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Remove Ana Peña from the club" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Olga Ruiz/ })).toBeNull();
  });

  it("clubMembersManager_admin_canOnlyRemovePlainMembers", async () => {
    manage("Admin", [...members, { userId: "u3", role: "Admin", joinedAtUtc: null }]);

    expect(await screen.findByRole("button", { name: "Remove Ana Peña from the club" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Make Ana Peña an admin" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Remove Leo Gil from the club" })).toBeNull();
  });

  it("clubMembersManager_transfer_asksFirstThenTransfers", async () => {
    manage("Owner");

    await userEvent.click(await screen.findByRole("button", { name: "Transfer ownership to Ana Peña" }));
    const dialog = await screen.findByRole("alertdialog", { name: "Transfer ownership to Ana Peña?" });
    expect(within(dialog).getByText(/Ana Peña will become the owner/)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "Transfer ownership" }));

    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("social/clubs/c1/transfer", { method: "POST", body: JSON.stringify({ userId: "u2" }) }),
    );
    expect(toastSuccess).toHaveBeenCalledWith("Ana Peña is now the owner. You're an admin.");
  });

  it("clubMembersManager_makeAdmin_runsWithoutConfirmation", async () => {
    manage("Owner");

    await userEvent.click(await screen.findByRole("button", { name: "Make Ana Peña an admin" }));

    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("social/clubs/c1/members/u2/role", { method: "PUT", body: JSON.stringify({ role: "Admin" }) }),
    );
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("clubMembersManager_request_canBeAccepted", async () => {
    manage("Owner");

    await userEvent.click(await screen.findByRole("button", { name: "Accept Leo Gil's request" }));

    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith("social/clubs/c1/requests/u3/accept", { method: "POST" }));
  });

  it("clubMembersManager_failure_showsTheProblem", async () => {
    manage("Owner");
    await screen.findByRole("button", { name: "Make Ana Peña an admin" });
    const serveReads = apiFetch.getMockImplementation();
    apiFetch.mockImplementation((path: string, init?: RequestInit) =>
      init?.method === "PUT" ? Promise.reject(problem(404, "Club.MemberNotFound")) : serveReads?.(path, init),
    );

    await userEvent.click(screen.getByRole("button", { name: "Make Ana Peña an admin" }));

    await waitFor(() => expect(toastError).toHaveBeenCalledWith("You can't do that with that member."));
  });
});

describe("MyClubsPage", () => {
  it("myClubsPage_invitation_canBeAccepted", async () => {
    serve(
      ["social/club-invitations", [{ club: card({ id: "c9", name: "Picos" }), invitedAtUtc: "2026-12-03T00:00:00Z" }]],
      ["social/clubs/mine", { memberships: [{ club: card(), role: "Admin", joinedAtUtc: null }], pendingRequests: [card({ id: "c5", name: "Sierra", slug: "sierra" })] }],
    );
    render(<MyClubsPage />, { wrapper: Wrapper });

    expect(await screen.findByText("Cumbres")).toBeInTheDocument();
    expect(screen.getByText("Admin")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Pending requests" })).toBeInTheDocument();
    await userEvent.click(await screen.findByRole("button", { name: "Accept the invitation from Picos" }));

    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith("social/club-invitations/c9/accept", { method: "POST" }));
    expect(toastSuccess).toHaveBeenCalledWith("You've joined Picos.");
  });

  it("myClubsPage_nothing_showsTheEmptyState", async () => {
    serve(["social/club-invitations", []], ["social/clubs/mine", { memberships: [], pendingRequests: [] }]);
    render(<MyClubsPage />, { wrapper: Wrapper });

    expect(await screen.findByText("You don't belong to any club")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Find clubs" })).toHaveAttribute("href", "/clubs");
  });
});

describe("ClubView", () => {
  it("clubView_publicClubForAVisitor_showsFiguresTabsAndSignIn", async () => {
    serve(["social/clubs/c1/peaks", paged([])], ["social/clubs/c1/members", paged(members)], ["profiles/cards", [owner, ana]]);
    render(<ClubView club={detail({ description: "Salidas cada domingo.", totalAscents: 7, distinctPeaks: 3 })} />, { wrapper: Wrapper });

    expect(screen.getByRole("heading", { level: 1, name: "Cumbres" })).toBeInTheDocument();
    expect(screen.getByText("Salidas cada domingo.")).toBeInTheDocument();
    expect(screen.getByText("3 peaks · 7 ascents")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Sign in to join" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Report club" })).toBeNull();
    expect(screen.getByRole("tab", { name: "Peaks" })).toHaveAttribute("aria-selected", "true");

    await userEvent.click(screen.getByRole("tab", { name: "Members" }));

    expect(await screen.findByText("Ana Peña")).toBeInTheDocument();
  });

  it("clubView_privateClubForAStranger_showsOnlyTheCard", () => {
    render(<ClubView club={detail({ visibility: "Private", joinPolicy: "Request", isCardOnly: true })} viewerId="u9" />, { wrapper: Wrapper });

    expect(screen.getByText("Private club")).toBeInTheDocument();
    expect(screen.queryByRole("tablist")).toBeNull();
    expect(screen.queryByText(/ascents/)).toBeNull();
    expect(screen.getByRole("button", { name: "Request to join" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Report club" })).toBeInTheDocument();
    expect(apiFetch).not.toHaveBeenCalled();
  });

  it("clubView_hiddenClubForItsOwner_showsTheBannerAndManagementLinks", () => {
    serve(["social/clubs/c1/peaks", paged([])]);
    render(<ClubView club={detail({ isHidden: true, myRole: "Owner", myStatus: "Active" })} viewerId="u1" />, { wrapper: Wrapper });

    expect(screen.getByText("This club is hidden")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Manage members" })).toHaveAttribute("href", "/dashboard/clubs/cumbres/members");
    expect(screen.getByRole("link", { name: "Edit club" })).toHaveAttribute("href", "/dashboard/clubs/cumbres/edit");
    expect(screen.queryByRole("button", { name: "Report club" })).toBeNull();
  });
});

describe("ClubSearch", () => {
  it("clubSearch_noTerm_listsTheTopPublicClubs", async () => {
    serve(["social/clubs/search", paged([card()])]);
    render(<ClubSearch initial={{ q: "", page: 1 }} />, { wrapper: Wrapper });

    expect(await screen.findByText("Public clubs with the most members")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Cumbres" })).toHaveAttribute("href", "/clubs/cumbres");
    expect(apiFetch).toHaveBeenCalledWith("social/clubs/search?page=1&size=20", undefined);
  });

  it("clubSearch_typing_searchesAndKeepsTheAddressInStep", async () => {
    serve(["social/clubs/search?q=pico", paged([card({ id: "c2", name: "Pico Alto", slug: "pico-alto" })])], ["social/clubs/search", paged([card()])]);
    render(<ClubSearch initial={{ q: "", page: 1 }} />, { wrapper: Wrapper });

    await userEvent.type(screen.getByRole("searchbox", { name: "Search clubs" }), "pico");

    expect(await screen.findByRole("link", { name: "Pico Alto" })).toBeInTheDocument();
    expect(screen.getByText("1 club")).toBeInTheDocument();
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/clubs?q=pico", { scroll: false }));
  });

  it("clubSearch_noMatches_offersToCreateOne", async () => {
    serve(["social/clubs/search", paged<ClubCardResponse>([])]);
    render(<ClubSearch initial={{ q: "zzz", page: 1 }} />, { wrapper: Wrapper });

    expect(await screen.findByText("No club matches “zzz”")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Create club" })).toHaveAttribute("href", "/dashboard/clubs/new");
  });

  it("clubSearch_rateLimited_warnsInline", async () => {
    apiFetch.mockRejectedValue(problem(429, "Too Many Requests"));
    render(<ClubSearch initial={{ q: "pico", page: 1 }} />, { wrapper: Wrapper });

    expect(await screen.findByRole("alert")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /retry/i })).toBeNull();
  });
});
