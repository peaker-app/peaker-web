import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { IntlWrapper } from "@/test/IntlWrapper";
import type {
  BlockListItemResponse,
  PagedResponse,
  ProfileCardResponse,
} from "@/types/api";

const apiFetch = vi.fn();
const refresh = vi.fn();
const push = vi.fn();
const toastError = vi.fn();
const toastSuccess = vi.fn();

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ refresh, push, replace: vi.fn() }),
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

vi.mock("sonner", () => ({
  toast: {
    success: (message: string) => toastSuccess(message),
    error: (message: string) => toastError(message),
  },
}));

const { ProfileCard } = await import("./ProfileCard");
const { ProfileActionsMenu } = await import("./ProfileActionsMenu");
const { BlockedUsersPage } = await import("./BlockedUsersPage");

const ana: ProfileCardResponse = {
  userId: "u2",
  displayName: "Ana Peña",
  slug: "ana",
  avatarUrl: null,
  visibility: "Public",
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
  it("profileCard_notLinked_showsTheNameWithoutALink", () => {
    render(<ProfileCard card={ana} linked={false} />, { wrapper: IntlWrapper });

    expect(screen.getByText("Ana Peña")).toBeInTheDocument();
    expect(screen.queryByRole("link")).toBeNull();
  });
});

describe("ProfileActionsMenu", () => {
  const openMenu = async () =>
    userEvent.click(screen.getByRole("button", { name: "More actions for Ana Peña" }));

  const confirm = async (name: string) =>
    userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name }));

  it("profileActionsMenu_stranger_offersToBlockAndReportButNotToRemove", async () => {
    render(<ProfileActionsMenu userId="u2" displayName="Ana Peña" relationship="None" />, {
      wrapper: Wrapper,
    });

    await openMenu();

    expect(await screen.findByRole("button", { name: "Block" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Report" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Remove follower" })).toBeNull();
  });

  it("profileActionsMenu_report_opensTheReportDialogForTheProfile", async () => {
    render(<ProfileActionsMenu userId="u2" displayName="Ana Peña" relationship="None" />, {
      wrapper: Wrapper,
    });

    await openMenu();
    await userEvent.click(await screen.findByRole("button", { name: "Report" }));
    const dialog = await screen.findByRole("dialog", { name: "Report this profile" });
    await userEvent.click(within(dialog).getByRole("radio", { name: "Spam or unwanted advertising" }));
    await userEvent.click(within(dialog).getByRole("button", { name: "Send report" }));

    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("social/reports", {
        method: "POST",
        body: JSON.stringify({ targetType: "Profile", targetId: "u2", ascentId: null, reason: "Spam", details: null }),
      }),
    );
  });

  it("profileActionsMenu_block_explainsTheEffectThenShowsTheBlockedCardInPlace", async () => {
    render(<ProfileActionsMenu userId="u2" displayName="Ana Peña" relationship="Following" />, {
      wrapper: Wrapper,
    });

    await openMenu();
    await userEvent.click(await screen.findByRole("button", { name: "Block" }));

    expect(await screen.findByText(/neither of you will be able to see/)).toBeInTheDocument();
    await confirm("Block");

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(push).not.toHaveBeenCalled();
    expect(apiFetch).toHaveBeenCalledWith("social/blocks", {
      method: "POST",
      body: JSON.stringify({ userId: "u2" }),
    });
    expect(toastSuccess).toHaveBeenCalledWith("You've blocked Ana Peña.");
  });

  it("profileActionsMenu_alreadyBlocked_refreshesAsIfItHadJustWorked", async () => {
    apiFetch.mockRejectedValue(problem(409, "Block.AlreadyExists"));
    render(<ProfileActionsMenu userId="u2" displayName="Ana Peña" relationship="None" />, {
      wrapper: Wrapper,
    });

    await openMenu();
    await userEvent.click(await screen.findByRole("button", { name: "Block" }));
    await confirm("Block");

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(toastError).not.toHaveBeenCalled();
  });

  it("profileActionsMenu_blockFails_staysAndToastsTheProblem", async () => {
    apiFetch.mockRejectedValue(problem(404, "Social.UserNotFound"));
    render(<ProfileActionsMenu userId="u2" displayName="Ana Peña" relationship="None" />, {
      wrapper: Wrapper,
    });

    await openMenu();
    await userEvent.click(await screen.findByRole("button", { name: "Block" }));
    await confirm("Block");

    await waitFor(() =>
      expect(toastError).toHaveBeenCalledWith(
        "This climber doesn't exist or is no longer available.",
      ),
    );
    expect(refresh).not.toHaveBeenCalled();
  });

  it("profileActionsMenu_followsYou_removesTheFollowerAfterConfirming", async () => {
    render(<ProfileActionsMenu userId="u2" displayName="Ana Peña" relationship="FollowsYou" />, {
      wrapper: Wrapper,
    });

    await openMenu();
    await userEvent.click(await screen.findByRole("button", { name: "Remove follower" }));
    await confirm("Remove");

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(apiFetch).toHaveBeenCalledWith("social/followers/u2", { method: "DELETE" });
    expect(toastSuccess).toHaveBeenCalledWith("Ana Peña no longer follows you.");
  });

  it("profileActionsMenu_followerAlreadyGone_refreshesWithoutAnError", async () => {
    apiFetch.mockRejectedValue(problem(404, "Follow.NotFound"));
    render(<ProfileActionsMenu userId="u2" displayName="Ana Peña" relationship="FollowsYou" />, {
      wrapper: Wrapper,
    });

    await openMenu();
    await userEvent.click(await screen.findByRole("button", { name: "Remove follower" }));
    await confirm("Remove");

    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(toastError).not.toHaveBeenCalled();
  });

  it("profileActionsMenu_cancelledDialog_sendsNothing", async () => {
    render(<ProfileActionsMenu userId="u2" displayName="Ana Peña" relationship="None" />, {
      wrapper: Wrapper,
    });

    await openMenu();
    await userEvent.click(await screen.findByRole("button", { name: "Block" }));
    await confirm("Cancel");

    await waitFor(() => expect(screen.queryByRole("alertdialog")).toBeNull());
    expect(apiFetch).not.toHaveBeenCalled();
  });
});

describe("BlockedUsersPage", () => {
  const block: BlockListItemResponse = {
    userId: "u2",
    blockedAtUtc: new Date(Date.now() - 86_400_000).toISOString(),
  };

  const withBlocks = (onUnblock: () => Promise<unknown> = () => Promise.resolve()) =>
    apiFetch.mockImplementation((path: string) => {
      if (path.startsWith("social/blocks?")) {
        return Promise.resolve(paged([block]));
      }

      if (path.startsWith("profiles/cards")) {
        return Promise.resolve([ana]);
      }

      return onUnblock();
    });

  const unblockAna = async () => {
    await userEvent.click(await screen.findByRole("button", { name: "Unblock Ana Peña" }));
    await userEvent.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Unblock" }),
    );
  };

  it("blockedUsersPage_listsLinkedCardsWithWhenTheyWereBlocked", async () => {
    withBlocks();
    render(<BlockedUsersPage />, { wrapper: Wrapper });

    expect(await screen.findByText("Ana Peña")).toBeInTheDocument();
    expect(screen.getByText("Blocked 1 day ago")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Ana Peña" })).toHaveAttribute("href", "/climbers/ana");
    expect(apiFetch).toHaveBeenCalledWith("social/blocks?page=1&size=20", undefined);
  });

  it("blockedUsersPage_unblock_explainsThenRemovesTheRowAndAnnouncesIt", async () => {
    withBlocks();
    render(<BlockedUsersPage />, { wrapper: Wrapper });

    await userEvent.click(await screen.findByRole("button", { name: "Unblock Ana Peña" }));
    expect(await screen.findByText(/isn't restored/)).toBeInTheDocument();
    await userEvent.click(
      within(screen.getByRole("alertdialog")).getByRole("button", { name: "Unblock" }),
    );

    expect(await screen.findByRole("status")).toHaveTextContent("You've unblocked Ana Peña.");
    expect(screen.queryByRole("button", { name: "Unblock Ana Peña" })).toBeNull();
    expect(apiFetch).toHaveBeenCalledWith("social/blocks/u2", { method: "DELETE" });
  });

  it("blockedUsersPage_blockAlreadyGone_dropsTheRowWithoutAnError", async () => {
    withBlocks(() => Promise.reject(problem(404, "Block.NotFound")));
    render(<BlockedUsersPage />, { wrapper: Wrapper });

    await unblockAna();

    expect(await screen.findByRole("status")).toHaveTextContent("You've unblocked Ana Peña.");
    expect(screen.queryByText("You no longer have this climber blocked.")).toBeNull();
  });

  it("blockedUsersPage_unblockFails_restoresTheRowAndExplains", async () => {
    withBlocks(() => Promise.reject(problem(500, "Boom")));
    render(<BlockedUsersPage />, { wrapper: Wrapper });

    await unblockAna();

    expect(await screen.findByText("Server error. Please try again.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Unblock Ana Peña" })).toBeInTheDocument();
  });

  it("blockedUsersPage_empty_explainsWhereToBlock", async () => {
    apiFetch.mockResolvedValue(paged([]));
    render(<BlockedUsersPage />, { wrapper: Wrapper });

    expect(await screen.findByText("You haven't blocked anyone")).toBeInTheDocument();
  });

  it("blockedUsersPage_cardsFail_keepsTheRowsWithAFallback", async () => {
    apiFetch.mockImplementation((path: string) =>
      path.startsWith("profiles/cards")
        ? Promise.reject(problem(400, "Profile.CardsTooManyIds"))
        : Promise.resolve(paged([block])),
    );
    render(<BlockedUsersPage />, { wrapper: Wrapper });

    expect(await screen.findByText("We couldn't load the names in this list.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Unblock Climber unavailable" })).toBeInTheDocument();
  });

  it("blockedUsersPage_listFails_showsTheErrorState", async () => {
    apiFetch.mockRejectedValue(problem(403, "Forbidden"));
    render(<BlockedUsersPage />, { wrapper: Wrapper });

    expect(await screen.findByRole("button", { name: "Try again" })).toBeInTheDocument();
  });
});
