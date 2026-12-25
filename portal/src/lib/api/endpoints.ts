export const endpoints = {
  auth: {
    register: "auth/register",
    login: "auth/login",
    refresh: "auth/refresh",
    logout: "auth/logout",
    logoutAll: "auth/logout/all",
    confirmEmail: "auth/email/confirm",
    resendConfirmation: "auth/email/resend",
    forgotPassword: "auth/password/forgot",
    resetPassword: "auth/password/reset",
    exportMyData: "auth/me/export",
    deleteAccount: "auth/me",
  },
  profiles: {
    me: "profiles/me",
    myExport: "profiles/me/export",
    myStats: "profiles/me/stats",
    mySlug: "profiles/me/slug",
    myAvatar: "profiles/me/avatar",
    bySlug: (slug: string) => `profiles/by-slug/${encodeURIComponent(slug)}`,
    byUserId: (userId: string) => `profiles/${userId}`,
    search: "profiles/search",
    cards: "profiles/cards",
  },
  peaks: {
    list: "peaks",
    search: "peaks/search",
    nearby: "peaks/nearby",
    byId: (id: string) => `peaks/${id}`,
  },
  ascents: {
    root: "ascents",
    myExport: "ascents/me/export",
    byId: (id: string) => `ascents/${id}`,
    byUser: (userId: string) => `ascents/by-user/${userId}`,
    tagged: (userId: string) => `ascents/by-user/${userId}/tagged`,
    myCompanionTag: (id: string) => `ascents/${id}/companions/me`,
    mostClimbedPeaks: "ascents/peaks/most-climbed",
    summaries: "ascents/summaries",
    photos: (id: string) => `ascents/${id}/photos`,
    photo: (id: string, photoId: string) => `ascents/${id}/photos/${photoId}`,
  },
  collections: {
    root: "collections",
    byId: (id: string) => `collections/${id}`,
    peaks: (id: string) => `collections/${id}/peaks`,
    peak: (id: string, peakId: string) => `collections/${id}/peaks/${peakId}`,
  },
  social: {
    follows: "social/follows",
    follow: (userId: string) => `social/follows/${userId}`,
    followRequests: "social/follow-requests",
    sentFollowRequests: "social/follow-requests/sent",
    acceptRequest: (requesterId: string) =>
      `social/follow-requests/${requesterId}/accept`,
    rejectRequest: (requesterId: string) =>
      `social/follow-requests/${requesterId}/reject`,
    follower: (userId: string) => `social/followers/${userId}`,
    followers: (userId: string) => `social/users/${userId}/followers`,
    following: (userId: string) => `social/users/${userId}/following`,
    summary: (userId: string) => `social/users/${userId}/summary`,
    feed: "social/feed",
    kudos: (ascentId: string) => `social/ascents/${ascentId}/kudos`,
    comments: (ascentId: string) => `social/ascents/${ascentId}/comments`,
    comment: (commentId: string) => `social/comments/${commentId}`,
    clubs: "social/clubs",
    clubSearch: "social/clubs/search",
    myClubs: "social/clubs/mine",
    clubBySlug: (slug: string) => `social/clubs/${encodeURIComponent(slug)}`,
    club: (clubId: string) => `social/clubs/${clubId}`,
    clubAvatar: (clubId: string) => `social/clubs/${clubId}/avatar`,
    clubMembers: (clubId: string) => `social/clubs/${clubId}/members`,
    clubPeaks: (clubId: string) => `social/clubs/${clubId}/peaks`,
    clubPeakMembers: (clubId: string, peakId: string) => `social/clubs/${clubId}/peaks/${peakId}/members`,
    clubActivity: (clubId: string) => `social/clubs/${clubId}/activity`,
    followedClimbers: (peakId: string) => `social/peaks/${peakId}/followed-climbers`,
    suggestions: "social/suggestions",
    dismissSuggestion: (userId: string) => `social/suggestions/${userId}/dismiss`,
    suggestionSettings: "social/me/suggestion-settings",
    myClubMembership: (clubId: string) => `social/clubs/${clubId}/members/me`,
    clubMember: (clubId: string, userId: string) => `social/clubs/${clubId}/members/${userId}`,
    clubMemberRole: (clubId: string, userId: string) => `social/clubs/${clubId}/members/${userId}/role`,
    clubRequests: (clubId: string) => `social/clubs/${clubId}/requests`,
    clubRequest: (clubId: string, userId: string, decision: "accept" | "reject") =>
      `social/clubs/${clubId}/requests/${userId}/${decision}`,
    clubTransfer: (clubId: string) => `social/clubs/${clubId}/transfer`,
    clubInvitations: (clubId: string) => `social/clubs/${clubId}/invitations`,
    myClubInvitations: "social/club-invitations",
    clubInvitation: (clubId: string, decision: "accept" | "decline") => `social/club-invitations/${clubId}/${decision}`,
    blocks: "social/blocks",
    block: (userId: string) => `social/blocks/${userId}`,
    myExport: "social/me/export",
    reports: "social/reports",
    notices: "social/notices",
    notifications: "social/notifications",
    unreadNotifications: "social/notifications/unread-count",
    notificationsRead: "social/notifications/read",
    notificationRead: (notificationId: string) => `social/notifications/${notificationId}/read`,
    challenges: "social/challenges",
    challengeParticipants: (challengeId: string) => `social/challenges/${challengeId}/participants`,
    myChallengeParticipation: (challengeId: string) => `social/challenges/${challengeId}/participants/me`,
    clubChallenges: (clubId: string) => `social/clubs/${clubId}/challenges`,
    clubChallengeMembers: (clubId: string, challengeId: string) => `social/clubs/${clubId}/challenges/${challengeId}/members`,
    userBadges: (userId: string) => `social/users/${userId}/badges`,
    clubRanking: (clubId: string) => `social/clubs/${clubId}/ranking`,
    myClubRanking: (clubId: string) => `social/clubs/${clubId}/members/me/ranking`,
    adminChallenges: "admin/social/challenges",
    adminChallenge: (challengeId: string) => `admin/social/challenges/${challengeId}`,
  },
} as const;

export const allowedGatewayPrefixes = [
  "auth",
  "profiles",
  "peaks",
  "ascents",
  "collections",
  "social",
] as const;

export const allowedAdminPath = ["admin", "social", "challenges"] as const;

const isAllowedAdminPath = (segments: readonly string[]): boolean =>
  allowedAdminPath.every((segment, index) => segments[index] === segment);

export const isAllowedGatewayPath = (segments: readonly string[]): boolean => {
  const [prefix] = segments;

  return (
    prefix !== undefined &&
    ((allowedGatewayPrefixes as readonly string[]).includes(prefix) || isAllowedAdminPath(segments))
  );
};
