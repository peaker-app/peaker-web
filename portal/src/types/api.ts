export interface PagedResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalCount: number;
  totalPages: number;
}

export type Visibility = "Public" | "Private";
export type SnowCondition = "None" | "Patchy" | "Continuous" | "Deep";
export type WindCondition = "Calm" | "Moderate" | "Strong" | "Storm";
export type TrailCondition = "Good" | "Muddy" | "Icy" | "Blocked";

export const visibilityValues: readonly Visibility[] = ["Public", "Private"];

export type ModerationStatus = "Visible" | "Hidden";

export type AscentVisibility = "Public" | "FollowersOnly" | "Private";
export const ascentVisibilityValues: readonly AscentVisibility[] = [
  "Public",
  "FollowersOnly",
  "Private",
];
export const snowValues: readonly SnowCondition[] = [
  "None",
  "Patchy",
  "Continuous",
  "Deep",
];
export const windValues: readonly WindCondition[] = [
  "Calm",
  "Moderate",
  "Strong",
  "Storm",
];
export const trailValues: readonly TrailCondition[] = [
  "Good",
  "Muddy",
  "Icy",
  "Blocked",
];

export interface AuthTokensResponse {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
  tokenType: string;
}

export interface ProfileResponse {
  id: string;
  userId: string;
  displayName: string;
  slug: string;
  bio: string | null;
  avatarUrl: string | null;
  countryCode: string | null;
  visibility: Visibility;
  moderationStatus?: ModerationStatus;
}

export interface ProfileStatsResponse {
  totalAscents: number;
  distinctPeaks: number;
  highestAltitudeMeters: number;
  highestPeakId: string | null;
  highestPeakName: string | null;
  lastAscentDate: string | null;
}

export interface PublicProfileResponse {
  userId: string;
  displayName: string;
  slug: string;
  bio: string | null;
  avatarUrl: string | null;
  countryCode: string | null;
  visibility: Visibility;
  stats: ProfileStatsResponse | null;
  blockedByViewer?: boolean;
  moderationStatus?: ModerationStatus;
}

export interface ProfileCardResponse {
  userId: string;
  displayName: string;
  slug: string;
  avatarUrl: string | null;
  visibility: Visibility;
}

export type Relationship = "None" | "Following" | "Requested" | "FollowsYou";

export interface RelationshipSummaryResponse {
  userId: string;
  followersCount: number;
  followingCount: number;
  relationship: Relationship | null;
}

export interface FollowListItemResponse {
  userId: string;
  sinceUtc: string;
}

export type FollowStatus = "Following" | "Requested";

export interface FollowResultResponse {
  userId: string;
  status: FollowStatus;
}

export interface FollowUserRequest {
  userId: string;
}

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
}

export interface FeedItemResponse {
  ascentId: string;
  userId: string;
  peakId: string;
  peakName: string;
  peakAltitudeMeters: number;
  ascentDate: string;
  visibility: AscentVisibility;
  registeredAtUtc: string;
  kudosCount: number;
  commentCount: number;
  hasKudoed: boolean;
  companionIds: string[];
}

export interface AscentFeedSummaryResponse {
  id: string;
  userId: string;
  peakId: string;
  peakName: string;
  peakAltitudeMeters: number;
  ascentDate: string;
  visibility: AscentVisibility;
  thumbnailUrl: string | null;
  moderationStatus?: ModerationStatus;
}

export interface KudoGiverResponse {
  userId: string | null;
  givenAtUtc: string;
}

export interface KudosResponse {
  count: number;
  hasKudoed: boolean;
  users: PagedResponse<KudoGiverResponse>;
}

export interface BlockUserRequest {
  userId: string;
}

export interface BlockResponse {
  userId: string;
  blockedAtUtc: string;
}

export interface BlockListItemResponse {
  userId: string;
  blockedAtUtc: string;
}

export interface AvatarResponse {
  avatarUrl: string;
}

export type AltitudeSource = "Wikidata" | "Terrain";

export interface PeakListItemResponse {
  id: string;
  name: string;
  altitudeMeters: number;
  altitudeSource: AltitudeSource;
  prominenceMeters: number | null;
  latitude: number;
  longitude: number;
  countryCode: string | null;
  region: string | null;
  imageUrl: string | null;
  imageAuthor: string | null;
  imageLicense: string | null;
}

export interface NearbyPeakResponse {
  id: string;
  name: string;
  altitudeMeters: number;
  altitudeSource: AltitudeSource;
  latitude: number;
  longitude: number;
  countryCode: string | null;
  region: string | null;
  imageUrl: string | null;
  imageAuthor: string | null;
  imageLicense: string | null;
  distanceMeters: number;
}

export interface PeakNameResponse {
  languageCode: string;
  name: string;
  isOfficial: boolean;
}

export interface PeakDetailResponse {
  id: string;
  name: string;
  altitudeMeters: number;
  altitudeSource: AltitudeSource;
  prominenceMeters: number | null;
  latitude: number;
  longitude: number;
  countryCode: string | null;
  region: string | null;
  imageUrl: string | null;
  imageAuthor: string | null;
  imageLicense: string | null;
  imageLicenseUrl: string | null;
  imageCreditUrl: string | null;
  rangeId: string | null;
  rangeName: string | null;
  alternativeNames: PeakNameResponse[];
}

export interface AscentPhotoResponse {
  id: string;
  secureUrl: string;
  width: number;
  height: number;
  position: number;
  uploadedAtUtc: string;
  moderationStatus?: ModerationStatus;
}

export interface AscentConditionsResponse {
  snow: SnowCondition | null;
  wind: WindCondition | null;
  trail: TrailCondition | null;
}

export interface AscentResponse {
  id: string;
  userId: string;
  peakId: string;
  peakName: string;
  peakAltitudeMeters: number;
  ascentDate: string;
  companions: string | null;
  routeNotes: string | null;
  conditions: AscentConditionsResponse;
  visibility: AscentVisibility;
  photos: AscentPhotoResponse[];
  moderationStatus?: ModerationStatus;
  companionIds: string[];
}

export interface MostClimbedPeakResponse {
  peakId: string;
  peakName: string;
  peakAltitudeMeters: number;
  ascentCount: number;
}

export interface AscentSummaryResponse {
  id: string;
  peakId: string;
  peakName: string;
  peakAltitudeMeters: number;
  ascentDate: string;
  visibility: AscentVisibility;
  thumbnailUrl: string | null;
  moderationStatus?: ModerationStatus;
  companionIds: string[];
}

export interface RegisterRequest {
  email: string;
  username: string;
  password: string;
}

export interface LoginRequest {
  identifier: string;
  password: string;
}

export interface RefreshRequest {
  refreshToken: string;
}

export interface LogoutRequest {
  refreshToken: string;
}

export interface ConfirmEmailRequest {
  token: string;
}

export interface UpdateProfileRequest {
  displayName: string;
  bio: string | null;
  countryCode: string | null;
  visibility: Visibility;
}

export interface ChangeSlugRequest {
  slug: string;
}

export interface RegisterAscentRequest {
  peakId: string;
  ascentDate: string;
  companions: string | null;
  routeNotes: string | null;
  snow: SnowCondition | null;
  wind: WindCondition | null;
  trail: TrailCondition | null;
  visibility: AscentVisibility | null;
  companionIds?: string[];
  clientAscentId?: string;
}

export type UpdateAscentRequest = Omit<
  RegisterAscentRequest,
  "peakId" | "clientAscentId"
>;

export type CollectionKind = "WantToClimb" | "Custom";

export interface CollectionSummaryResponse {
  id: string;
  name: string;
  description: string | null;
  kind: CollectionKind;
  peakCount: number;
}

export interface CollectionPeakResponse {
  id: string;
  peakId: string;
  peakName: string;
  peakAltitudeMeters: number;
  addedAtUtc: string;
}

export interface CollectionDetailResponse extends CollectionSummaryResponse {
  peaks: PagedResponse<CollectionPeakResponse>;
}

export interface SaveCollectionRequest {
  name: string;
  description: string | null;
}

export interface AddCollectionPeakRequest {
  peakId: string;
}

export type ModerationTargetType = "Ascent" | "Photo" | "Profile" | "Comment" | "Club";

export type ReportReason =
  | "Spam"
  | "Harassment"
  | "HateSpeech"
  | "Violence"
  | "SexualContent"
  | "IllegalContent"
  | "IntellectualProperty"
  | "PersonalData"
  | "Other";

export const reportReasonValues: readonly ReportReason[] = [
  "Spam",
  "Harassment",
  "HateSpeech",
  "Violence",
  "SexualContent",
  "IllegalContent",
  "IntellectualProperty",
  "PersonalData",
  "Other",
];

export interface FileReportRequest {
  targetType: ModerationTargetType;
  targetId: string;
  ascentId: string | null;
  reason: ReportReason;
  details: string | null;
}

export interface ReportFiledResponse {
  reportId: string;
}

export interface SubmitNoticeRequest {
  name: string;
  email: string;
  contentUrl: string;
  reason: ReportReason;
  explanation: string;
  goodFaith: boolean;
  locale: string;
}

export interface NoticeReceivedResponse {
  reference: string;
}

export type ModerationActionType = "Hide" | "Restore";

export type DecisionOrigin = "OwnInitiative" | "UserReport" | "ExternalNotice";

export interface ModerationDecisionPayload {
  targetType: ModerationTargetType;
  targetId: string;
  ascentId: string | null;
  action: ModerationActionType;
  reason: ReportReason;
  statement: string;
  origin: DecisionOrigin;
  decidedAtUtc: string;
}

export interface NotificationResponse {
  id: string;
  type: string;
  actorId: string | null;
  subjectType: string;
  subjectId: string;
  payload: unknown;
  createdAtUtc: string;
  readAtUtc: string | null;
}

export interface CommentResponse {
  id: string;
  ascentId: string;
  authorId: string;
  body: string;
  createdAtUtc: string;
  editedAtUtc: string | null;
  isHidden: boolean;
  canDelete: boolean;
  canEdit: boolean;
}

export interface CommentBodyRequest {
  body: string;
}

export type ClubVisibility = "Public" | "Private";
export type ClubJoinPolicy = "Open" | "Request";
export type ClubRole = "Owner" | "Admin" | "Member";
export type ClubMembershipStatus = "Active" | "Requested" | "Invited";

export interface ClubCardResponse {
  id: string;
  slug: string;
  name: string;
  avatarUrl: string | null;
  visibility: ClubVisibility;
  joinPolicy: ClubJoinPolicy;
  memberCount: number;
  isHidden: boolean;
}

export interface ClubDetailResponse extends ClubCardResponse {
  description: string | null;
  myRole: ClubRole | null;
  myStatus: ClubMembershipStatus | null;
  isCardOnly: boolean;
  totalAscents: number;
  distinctPeaks: number;
}

export interface ClubRequestBody {
  name: string;
  slug: string | null;
  description: string | null;
  visibility: ClubVisibility;
  joinPolicy: ClubJoinPolicy;
}

export interface ClubMemberResponse {
  userId: string | null;
  role: ClubRole;
  joinedAtUtc: string | null;
}

export interface ClubRequestResponse {
  userId: string;
  requestedAtUtc: string;
}

export interface JoinClubResponse {
  clubId: string;
  status: ClubMembershipStatus;
}

export interface ClubInvitationResponse {
  club: ClubCardResponse;
  invitedAtUtc: string;
}

export interface MyClubResponse {
  club: ClubCardResponse;
  role: ClubRole;
  joinedAtUtc: string | null;
}

export interface ClubPeakResponse {
  peakId: string;
  peakName: string;
  peakAltitudeMeters: number;
  memberCount: number;
  ascentCount: number;
}

export interface ClubPeakMemberResponse {
  userId: string | null;
  ascentCount: number;
  lastAscentDate: string;
}

export interface FollowedClimberResponse {
  userId: string;
  ascentCount: number;
  lastAscentDate: string;
}

export interface SuggestionResponse {
  userId: string;
  peaksInCommon: number | null;
  sameZone: boolean | null;
}

export interface SuggestionSettingsResponse {
  suggestMe: boolean;
}

export interface UpdateSuggestionSettingsRequest {
  suggestMe: boolean;
}

export interface MyClubsResponse {
  memberships: MyClubResponse[];
  pendingRequests: ClubCardResponse[];
}

export type ChallengeKind = "Ascents" | "DistinctPeaks" | "PeaksAboveAltitude" | "NewPeaks";

export type ChallengeStatus = "Published" | "Withdrawn";

export interface ChallengeInfo {
  id: string;
  year: number;
  month: number;
  startsOn: string;
  endsOn: string;
  kind: ChallengeKind;
  target: number;
  minAltitudeMeters: number | null;
}

export interface MyChallengeResponse {
  joinedOn: string;
  progress: number;
  badgeEarnedAtUtc: string | null;
}

export interface ChallengeResponse {
  challenge: ChallengeInfo;
  participants: number;
  me: MyChallengeResponse | null;
}

export interface AdminChallengeResponse {
  challenge: ChallengeInfo;
  status: ChallengeStatus;
  participants: number;
  badges: number;
}

export interface ClubChallengeResponse {
  challenge: ChallengeInfo;
  members: number;
  completed: number;
}

export interface ClubChallengeMemberResponse {
  userId: string | null;
  progress: number;
  badgeEarnedAtUtc: string | null;
}

export type RankingMetric = "DistinctPeaks" | "Ascents" | "AltitudeMeters";

export type RankingPeriod = "Year" | "AllTime";

export interface ClubRankingEntryResponse {
  position: number;
  userId: string | null;
  value: number;
}

export interface MyClubRankingResponse {
  position: number | null;
  value: number;
  visible: boolean;
}

export interface ClubRankingResponse {
  metric: RankingMetric;
  period: RankingPeriod;
  page: PagedResponse<ClubRankingEntryResponse>;
  me: MyClubRankingResponse | null;
}

export interface ClubRankingVisibilityRequest {
  visible: boolean;
}

export interface BadgeResponse {
  challenge: ChallengeInfo;
  earnedAtUtc: string;
}

export interface PublishChallengeRequest {
  year: number;
  month: number;
  kind: ChallengeKind;
  target: number;
  minAltitudeMeters: number | null;
}
