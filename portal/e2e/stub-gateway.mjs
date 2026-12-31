import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const fixtures = JSON.parse(readFileSync(join(here, "fixtures.json"), "utf8"));
const port = Number(process.env.STUB_GATEWAY_PORT ?? 8080);

const peak = {
  id: fixtures.peakId,
  name: fixtures.peakName,
  altitudeMeters: fixtures.peakAltitudeMeters,
  altitudeSource: "Wikidata",
  prominenceMeters: 2812,
  latitude: 42.6319,
  longitude: 0.6577,
  countryCode: "ES",
  region: "Pyrenees",
  imageUrl: null,
};

const longNamePeak = {
  ...peak,
  id: fixtures.longNamePeakId,
  name: fixtures.longNamePeakName,
};

const unnamedPeak = {
  ...peak,
  id: fixtures.unnamedPeakId,
  name: fixtures.unnamedPeakWikidataId,
};

const paged = (items, size = 24) => ({
  items,
  page: 1,
  size,
  totalCount: items.length,
  totalPages: items.length === 0 ? 0 : 1,
});

const detail = {
  ...peak,
  rangeId: null,
  rangeName: "Pyrenees",
  alternativeNames: [
    { languageCode: "es", name: fixtures.localizedPeakName, isOfficial: true },
    { languageCode: "fr", name: "Pic d'Aneto", isOfficial: false },
  ],
};

const bareDetail = {
  ...peak,
  id: fixtures.barePeakId,
  prominenceMeters: null,
  region: null,
  countryCode: null,
  imageUrl: null,
  rangeId: null,
  rangeName: null,
  alternativeNames: [],
};

const unnamedDetail = {
  ...unnamedPeak,
  rangeId: null,
  rangeName: null,
  alternativeNames: [],
};

const profile = {
  userId: fixtures.userId,
  displayName: fixtures.climberName,
  slug: fixtures.climberSlug,
  bio: "Pirineos y Alpes.",
  avatarUrl: null,
  countryCode: "ES",
  visibility: "Public",
  stats: {
    totalAscents: 12,
    distinctPeaks: 9,
    highestAltitudeMeters: peak.altitudeMeters,
    highestPeakId: peak.id,
    highestPeakName: peak.name,
    lastAscentDate: "2026-07-20",
  },
};

const privateProfile = {
  userId: fixtures.privateUserId,
  displayName: fixtures.privateClimberName,
  slug: fixtures.privateSlug,
  bio: null,
  avatarUrl: null,
  countryCode: null,
  visibility: "Private",
  stats: null,
};

const cardOf = (source) => ({
  userId: source.userId,
  displayName: source.displayName,
  slug: source.slug,
  avatarUrl: null,
  visibility: source.visibility,
});

const followerCard = {
  userId: fixtures.followerId,
  displayName: fixtures.followerName,
  slug: fixtures.followerSlug,
  avatarUrl: null,
  visibility: "Public",
};

const followerProfile = {
  ...followerCard,
  bio: null,
  countryCode: null,
  stats: { ...profile.stats, totalAscents: 4, distinctPeaks: 3 },
};

const followItem = {
  userId: fixtures.followerId,
  sinceUtc: "2026-12-20T10:00:00Z",
};

const isSignedIn = (request) => Boolean(request.headers.authorization);

const viewerRelationship = (userId) =>
  userId === fixtures.followerId ? "FollowsYou" : "None";

const summary = (url, request) => {
  const userId = url.pathname.split("/")[4];

  return {
    userId,
    followersCount: 3,
    followingCount: 2,
    relationship: isSignedIn(request) ? viewerRelationship(userId) : null,
  };
};

const blockItem = {
  userId: fixtures.followerId,
  blockedAtUtc: "2026-12-21T10:00:00Z",
};

const block = async (url, request) => {
  const body = await readBody(request);

  return { status: 201, body: { userId: body.userId, blockedAtUtc: new Date().toISOString() } };
};

const followList = (url, request) =>
  url.pathname.includes(fixtures.privateUserId) && !isSignedIn(request)
    ? notFound("Social.UserNotFound")
    : paged([followItem], 20);

const follow = async (url, request) => {
  const body = await readBody(request);
  const status = body.userId === fixtures.privateUserId ? "Requested" : "Following";

  return { status: status === "Following" ? 201 : 202, body: { userId: body.userId, status } };
};

const profileSearch = (url) =>
  url.searchParams.get("q") === fixtures.emptyQuery
    ? paged([], 20)
    : paged([cardOf(profile), cardOf(privateProfile)], 20);

const noContent = () => ({ status: 204, body: null });

const ascentSummary = {
  id: fixtures.ascentId,
  peakId: peak.id,
  peakName: peak.name,
  peakAltitudeMeters: peak.altitudeMeters,
  ascentDate: "2026-07-20",
  visibility: "Public",
  thumbnailUrl: null,
  companionIds: [fixtures.followerId],
};

const followersOnlySummary = {
  ...ascentSummary,
  id: fixtures.followersOnlyAscentId,
  ascentDate: "2026-06-02",
  visibility: "FollowersOnly",
};

const ascent = {
  ...ascentSummary,
  userId: profile.userId,
  companions: "Ana, Luis",
  routeNotes: fixtures.routeNotes,
  conditions: { snow: "Patchy", wind: "Moderate", trail: null },
  photos: [],
};

const followersOnlyAscent = {
  ...ascent,
  id: fixtures.followersOnlyAscentId,
  visibility: "FollowersOnly",
};

const followersOnlyAscentFor = (url, request) =>
  isSignedIn(request) ? followersOnlyAscent : notFound("Ascent.NotFound");

const foreignAscent = {
  ...ascent,
  id: fixtures.foreignAscentId,
  userId: fixtures.followerId,
  companionIds: [fixtures.userId],
  photos: [
    {
      id: fixtures.foreignPhotoId,
      secureUrl: "https://res.cloudinary.com/demo/photo.jpg",
      width: 1200,
      height: 900,
      position: 0,
      uploadedAtUtc: "2026-07-20T10:00:00Z",
    },
  ],
};

const hiddenAscent = {
  ...ascent,
  id: fixtures.hiddenAscentId,
  moderationStatus: "Hidden",
};

const fileReport = async (url, request) => {
  const body = await readBody(request);

  return body.targetType === "Photo"
    ? { status: 409, body: { title: "Report.AlreadyFiled" } }
    : { status: 202, body: { reportId: crypto.randomUUID() } };
};

const stubComment = (id, ascentId, overrides = {}) => ({
  id,
  ascentId,
  authorId: fixtures.followerId,
  body: "Gran día en la cumbre.",
  createdAtUtc: "2026-12-23T09:00:00Z",
  editedAtUtc: null,
  isHidden: false,
  canDelete: false,
  canEdit: false,
  ...overrides,
});

const ascentComments = (url, request) => {
  const ascentId = url.pathname.split("/")[4];
  const items = {
    [fixtures.foreignAscentId]: [stubComment(fixtures.foreignCommentId, ascentId, { body: fixtures.scriptComment })],
    [fixtures.ascentId]: isSignedIn(request)
      ? [stubComment(fixtures.ownAscentCommentId, ascentId, { canDelete: true })]
      : [stubComment(fixtures.ownAscentCommentId, ascentId)],
  }[ascentId] ?? [];

  return { items, page: 1, size: 20, totalCount: items.length, totalPages: items.length === 0 ? 0 : 1 };
};

const addComment = async (url, request) => {
  const body = await readBody(request);

  return {
    status: 201,
    body: stubComment(crypto.randomUUID(), url.pathname.split("/")[4], {
      authorId: fixtures.userId,
      body: body.body,
      canEdit: true,
      canDelete: true,
    }),
  };
};

const submitNotice = () => ({ status: 202, body: { reference: fixtures.noticeReference } });

const socialNotifications = [
  {
    id: "0193f2c4-dddd-7bbb-8ccc-123456789abc",
    type: "KudoReceived",
    actorId: fixtures.followerId,
    subjectType: "Ascent",
    subjectId: fixtures.ascentId,
    payload: { peakName: fixtures.peakName },
    createdAtUtc: "2026-12-24T09:00:00Z",
    readAtUtc: null,
  },
  {
    id: "0193f2c4-cccc-7bbb-8ccc-123456789abc",
    type: "NewFollower",
    actorId: fixtures.followerId,
    subjectType: "User",
    subjectId: fixtures.followerId,
    payload: {},
    createdAtUtc: "2026-12-23T12:00:00Z",
    readAtUtc: "2026-12-23T13:00:00Z",
  },
  {
    id: "0193f2c4-eeee-7bbb-8ccc-123456789abc",
    type: "CompanionTagged",
    actorId: fixtures.followerId,
    subjectType: "Ascent",
    subjectId: fixtures.foreignAscentId,
    payload: { peakName: fixtures.peakName },
    createdAtUtc: "2026-12-23T11:00:00Z",
    readAtUtc: "2026-12-23T13:00:00Z",
  },
  {
    id: "0193f2c4-ffff-7bbb-8ccc-123456789abc",
    type: "ChallengeCompleted",
    actorId: null,
    subjectType: "Challenge",
    subjectId: fixtures.currentChallengeId,
    payload: { kind: "NewPeaks", target: 1, minAltitudeMeters: null, year: 2027, month: 1 },
    createdAtUtc: "2026-12-23T10:00:00Z",
    readAtUtc: "2026-12-23T13:00:00Z",
  },
];

const unreadNotifications = (url, request) =>
  isSignedIn(request) ? { count: 2 } : { status: 401, body: { title: "Unauthorized" } };

const followedClimbers = (url, request) =>
  isSignedIn(request)
    ? paged([{ userId: fixtures.followerId, ascentCount: 3, lastAscentDate: "2026-07-20" }], 20)
    : { status: 401, body: { title: "Unauthorized" } };

const suggestions = (url, request) =>
  isSignedIn(request)
    ? [
        { userId: fixtures.followerId, peaksInCommon: 3, sameZone: true },
        { userId: fixtures.privateUserId, peaksInCommon: null, sameZone: null },
      ]
    : { status: 401, body: { title: "Unauthorized" } };

const moderationNotifications = (url, request) =>
  isSignedIn(request)
    ? {
        items: [
          ...socialNotifications,
          {
            id: "0193f2c4-bbbb-7bbb-8ccc-123456789abc",
            type: "ModerationDecision",
            actorId: null,
            subjectType: "Ascent",
            subjectId: fixtures.hiddenAscentId,
            payload: {
              targetType: "Ascent",
              targetId: fixtures.hiddenAscentId,
              ascentId: null,
              action: "Hide",
              reason: "PersonalData",
              statement: fixtures.moderationStatement,
              origin: "ExternalNotice",
              decidedAtUtc: "2026-12-23T09:00:00Z",
            },
            createdAtUtc: "2026-12-23T09:00:00Z",
            readAtUtc: null,
          },
        ],
        nextCursor: null,
      }
    : { status: 401, body: { title: "Unauthorized" } };

const feedItem = (ascentId, peakName, visibility, registeredAtUtc) => ({
  ascentId,
  userId: fixtures.followerId,
  peakId: peak.id,
  peakName,
  peakAltitudeMeters: peak.altitudeMeters,
  ascentDate: "2026-07-20",
  visibility,
  registeredAtUtc,
  kudosCount: 0,
  commentCount: 0,
  hasKudoed: false,
  companionIds: [],
});

const ownFeedItem = {
  ...feedItem(fixtures.ownPrivateAscentId, peak.name, "Private", "2026-12-21T18:00:00Z"),
  userId: fixtures.userId,
};

const feedFirstPage = {
  items: [
    { ...feedItem(fixtures.ascentId, peak.name, "Public", "2026-12-22T10:00:00Z"), companionIds: [fixtures.privateUserId] },
    ownFeedItem,
    feedItem(fixtures.followersOnlyAscentId, peak.name, "FollowersOnly", "2026-12-21T10:00:00Z"),
    feedItem(fixtures.feedOmittedAscentId, peak.name, "Public", "2026-12-20T10:00:00Z"),
  ],
  nextCursor: "page-2",
};

const feedOfOnlyMine = { items: [ownFeedItem], nextCursor: null };

const feedSecondPage = {
  items: [feedItem(fixtures.feedOlderAscentId, fixtures.feedOlderPeakName, "Public", "2026-12-01T10:00:00Z")],
  nextCursor: null,
};

const socialFeed = (url, request) => {
  if (!isSignedIn(request)) {
    return { status: 401, body: { title: "Unauthorized" } };
  }

  if (isAdminRequest(request)) {
    return feedOfOnlyMine;
  }

  return url.searchParams.get("cursor") === "page-2" ? feedSecondPage : feedFirstPage;
};

const ascentSummaries = (url) =>
  url.searchParams
    .getAll("ids")
    .filter((id) => id !== fixtures.feedOmittedAscentId)
    .map((id) => ({
      id,
      userId: fixtures.followerId,
      peakId: peak.id,
      peakName: id === fixtures.feedOlderAscentId ? fixtures.feedOlderPeakName : peak.name,
      peakAltitudeMeters: peak.altitudeMeters,
      ascentDate: "2026-07-20",
      visibility: id === fixtures.followersOnlyAscentId ? "FollowersOnly" : "Public",
      thumbnailUrl: null,
    }));

const ascentKudos = (url) => {
  const ascentId = url.pathname.split("/")[4];
  const items =
    ascentId === fixtures.ascentId
      ? [
          { userId: fixtures.followerId, givenAtUtc: "2026-12-22T09:00:00Z" },
          { userId: null, givenAtUtc: "2026-12-21T09:00:00Z" },
        ]
      : [];

  return {
    count: items.length,
    hasKudoed: false,
    users: { items, page: 1, size: 20, totalCount: items.length, totalPages: items.length === 0 ? 0 : 1 },
  };
};

const blockedProfile = (url, request) => ({
  userId: fixtures.blockedUserId,
  displayName: fixtures.blockedName,
  slug: fixtures.blockedSlug,
  bio: null,
  avatarUrl: null,
  countryCode: null,
  visibility: "Public",
  stats: null,
  blockedByViewer: isSignedIn(request),
});

const notFound = (title) => ({ status: 404, body: { title } });
const problem = (status, title) => ({ status, body: { title } });

const collectionPeak = {
  id: "77777777-7777-7777-7777-777777777777",
  peakId: fixtures.otherPeakId,
  peakName: fixtures.otherPeakName,
  peakAltitudeMeters: peak.altitudeMeters,
  addedAtUtc: "2026-07-20T10:00:00Z",
};

const defaultCollection = {
  id: fixtures.defaultCollectionId,
  name: "Want to climb",
  description: null,
  kind: "WantToClimb",
  peakCount: 1,
};

const customCollection = {
  id: fixtures.customCollectionId,
  name: fixtures.customCollectionName,
  description: "Los de los Pirineos.",
  kind: "Custom",
  peakCount: 1,
};

const collectionDetail = (summary) => ({
  ...summary,
  peaks: paged([collectionPeak], 20),
});

const readBody = async (request) => {
  const chunks = [];

  for await (const chunk of request) {
    chunks.push(chunk);
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return {};
  }
};

const register = (body) =>
  body.username === fixtures.takenUsername
    ? problem(409, "User.UsernameAlreadyRegistered")
    : { status: 202, body: null };

const initialRefreshToken = "refresh-token";
const rotatedRefreshToken = "rotated-refresh-token";

const adminRefreshToken = "admin-refresh-token";

const accessTokenFor = (secondsToLive, roles = []) =>
  `header.${Buffer.from(
    JSON.stringify({
      sub: fixtures.userId,
      jti: crypto.randomUUID(),
      email: fixtures.validEmail,
      exp: Math.floor(Date.now() / 1000) + secondsToLive,
      ...(roles.length > 0 ? { roles } : {}),
    }),
  ).toString("base64url")}.signature`;

const tokenPair = (refreshToken) => ({
  accessToken: accessTokenFor(900, refreshToken === adminRefreshToken ? ["Admin"] : []),
  refreshToken,
  expiresInSeconds: 900,
  tokenType: "Bearer",
});

const login = (body) => {
  if (body.password !== fixtures.validPassword) {
    return problem(401, "User.InvalidCredentials");
  }

  return tokenPair(body.identifier === fixtures.adminUsername ? adminRefreshToken : initialRefreshToken);
};

const refresh = (body) => {
  if (body.refreshToken === adminRefreshToken) {
    return tokenPair(adminRefreshToken);
  }

  return body.refreshToken === initialRefreshToken || body.refreshToken === rotatedRefreshToken
    ? tokenPair(rotatedRefreshToken)
    : problem(401, "RefreshToken.InvalidOrExpired");
};

const isAdminRequest = (request) => {
  const token = request.headers.authorization?.split(" ")[1]?.split(".")[1];

  try {
    return token !== undefined && (JSON.parse(Buffer.from(token, "base64url").toString("utf8")).roles ?? []).includes("Admin");
  } catch {
    return false;
  }
};

const monthInfo = (offset) => {
  const now = new Date();
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
  const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0));

  return {
    year: start.getUTCFullYear(),
    month: start.getUTCMonth() + 1,
    startsOn: start.toISOString().slice(0, 10),
    endsOn: end.toISOString().slice(0, 10),
  };
};

const currentChallenge = () => ({ id: fixtures.currentChallengeId, ...monthInfo(0), kind: "Ascents", target: 5, minAltitudeMeters: null });

const upcomingChallenge = () => ({
  id: fixtures.upcomingChallengeId,
  ...monthInfo(1),
  kind: "PeaksAboveAltitude",
  target: 3,
  minAltitudeMeters: 3000,
});

const challengeList = (url, request) => [
  {
    challenge: currentChallenge(),
    participants: 12,
    me: isSignedIn(request) ? { joinedOn: monthInfo(0).startsOn, progress: 3, badgeEarnedAtUtc: null } : null,
  },
  { challenge: upcomingChallenge(), participants: 0, me: null },
];

const adminOnly = (handler) => (url, request) =>
  isAdminRequest(request) ? handler(url, request) : { status: 403, body: { title: "Forbidden" } };

const adminChallenges = adminOnly(() =>
  paged(
    [
      { challenge: currentChallenge(), status: "Published", participants: 12, badges: 2 },
      { challenge: upcomingChallenge(), status: "Published", participants: 0, badges: 0 },
    ],
    20,
  ));

const clubChallenges = () => [{ challenge: currentChallenge(), members: 3, completed: 1 }];

const clubChallengeMembers = () =>
  paged(
    [
      { userId: fixtures.followerId, progress: 5, badgeEarnedAtUtc: "2026-12-20T10:00:00Z" },
      { userId: null, progress: 2, badgeEarnedAtUtc: null },
    ],
    20,
  );

const userBadges = () => [{ challenge: currentChallenge(), earnedAtUtc: "2026-12-20T10:00:00Z" }];

const confirmEmail = (body) => {
  if (body.token === fixtures.confirmedToken) {
    return problem(409, "User.EmailAlreadyConfirmed");
  }

  return body.token === fixtures.validToken
    ? { status: 204, body: null }
    : problem(400, "EmailConfirmation.InvalidOrExpired");
};

const forgotPassword = () => ({ status: 202, body: null });

const resetPassword = (body) =>
  body.token === fixtures.validToken
    ? { status: 204, body: null }
    : problem(400, "PasswordReset.InvalidOrExpired");

const bodyRoutes = [
  [/^\/api\/auth\/register/, register],
  [/^\/api\/auth\/login/, login],
  [/^\/api\/auth\/refresh/, refresh],
  [/^\/api\/auth\/email\/confirm/, confirmEmail],
  [/^\/api\/auth\/password\/forgot/, forgotPassword],
  [/^\/api\/auth\/password\/reset/, resetPassword],
];

const saveSlug = async (url, request) => {
  const body = await readBody(request);

  return body.slug === fixtures.takenSlug
    ? problem(409, "Profile.SlugAlreadyTaken")
    : { status: 204, body: null };
};

const createCollection = async (url, request) => {
  const body = await readBody(request);

  return body.name === fixtures.takenCollectionName
    ? problem(409, "Collection.NameAlreadyUsed")
    : { status: 201, body: fixtures.customCollectionId };
};

const addCollectionPeak = async (url, request) => {
  const body = await readBody(request);

  return body.peakId === fixtures.barePeakId
    ? problem(409, "Collection.PeakAlreadyAdded")
    : {
        status: 201,
        body: {
          id: crypto.randomUUID(),
          peakId: body.peakId,
          peakName:
            body.peakId === fixtures.otherPeakId ? fixtures.otherPeakName : peak.name,
          peakAltitudeMeters: peak.altitudeMeters,
          addedAtUtc: new Date().toISOString(),
        },
      };
};

const clubCard = (id, slug, name, overrides = {}) => ({
  id,
  slug,
  name,
  avatarUrl: null,
  visibility: "Public",
  joinPolicy: "Open",
  memberCount: 2,
  isHidden: false,
  ...overrides,
});

const publicClub = clubCard(fixtures.clubId, fixtures.clubSlug, fixtures.clubName);
const privateClub = clubCard(fixtures.privateClubId, fixtures.privateClubSlug, fixtures.privateClubName, {
  visibility: "Private",
  joinPolicy: "Request",
});
const ownedClub = clubCard(fixtures.ownedClubId, fixtures.ownedClubSlug, fixtures.ownedClubName);
const invitedClub = clubCard(fixtures.invitedClubId, "sierra-norte", fixtures.invitedClubName);

const clubDetail = (card, overrides = {}) => ({
  ...card,
  description: null,
  myRole: null,
  myStatus: null,
  isCardOnly: false,
  totalAscents: 0,
  distinctPeaks: 0,
  ...overrides,
});

const clubBySlug = (url, request) => {
  const slug = url.pathname.split("/")[4];
  const owner = isSignedIn(request) ? { myRole: "Owner", myStatus: "Active" } : {};
  const details = {
    [fixtures.clubSlug]: () => clubDetail(publicClub, { description: fixtures.clubDescription, totalAscents: 4, distinctPeaks: 1 }),
    [fixtures.privateClubSlug]: () => clubDetail(privateClub, { isCardOnly: true }),
    [fixtures.ownedClubSlug]: () => clubDetail(ownedClub, owner),
    [fixtures.newClubSlug]: () => clubDetail(clubCard(fixtures.ownedClubId, fixtures.newClubSlug, "Nuevo Club"), owner),
  };

  return details[slug]?.() ?? notFound("Club.NotFound");
};

const clubSearch = (url) =>
  url.searchParams.get("q") === fixtures.emptyQuery ? paged([], 20) : paged([publicClub, privateClub], 20);

const clubMembers = () =>
  paged(
    [
      { userId: fixtures.followerId, role: "Owner", joinedAtUtc: "2026-12-01T10:00:00Z" },
      { userId: null, role: "Member", joinedAtUtc: null },
    ],
    20,
  );

const createClub = async (url, request) => {
  const body = await readBody(request);

  return body.name === fixtures.takenClubName
    ? problem(409, "Club.NameTaken")
    : { status: 201, body: clubDetail(clubCard(fixtures.ownedClubId, fixtures.newClubSlug, body.name), { myRole: "Owner", myStatus: "Active" }) };
};

const clubPeaks = () =>
  paged([{ peakId: fixtures.peakId, peakName: fixtures.peakName, peakAltitudeMeters: fixtures.peakAltitudeMeters, memberCount: 3, ascentCount: 4 }], 24);

const clubPeakMembers = () =>
  paged(
    [
      { userId: fixtures.followerId, ascentCount: 3, lastAscentDate: "2026-07-20" },
      { userId: null, ascentCount: 1, lastAscentDate: "2026-06-01" },
    ],
    50,
  );

const clubActivity = () => ({
  items: [
    {
      ascentId: fixtures.foreignAscentId,
      userId: fixtures.followerId,
      peakId: fixtures.peakId,
      peakName: fixtures.peakName,
      peakAltitudeMeters: fixtures.peakAltitudeMeters,
      ascentDate: "2026-07-20",
      visibility: "Public",
      registeredAtUtc: "2026-12-20T10:00:00Z",
      kudosCount: 1,
      commentCount: 0,
      hasKudoed: false,
      companionIds: [],
    },
  ],
  nextCursor: null,
});

const rankingMetrics = ["DistinctPeaks", "Ascents", "AltitudeMeters"];
const sessionsOutOfRanking = new Set();

const myRanking = (request) => ({
  position: null,
  value: 0,
  visible: !sessionsOutOfRanking.has(request.headers.authorization),
});

const clubRanking = (url, request) => {
  const metric = url.searchParams.get("metric") ?? "DistinctPeaks";
  const period = url.searchParams.get("period") ?? "Year";

  if (!rankingMetrics.includes(metric)) {
    return problem(400, "Ranking.MetricInvalid");
  }

  const unit = (metric === "AltitudeMeters" ? fixtures.peakAltitudeMeters : 1) * (period === "AllTime" ? 2 : 1);
  const items = [
    { position: 1, userId: fixtures.followerId, value: 3 * unit },
    { position: 2, userId: fixtures.privateUserId, value: 2 * unit },
    { position: 2, userId: null, value: 2 * unit },
  ];

  return { metric, period, page: paged(items, 20), me: isSignedIn(request) ? myRanking(request) : null };
};

const setRankingVisibility = async (url, request) => {
  const { visible } = await readBody(request);

  if (visible) {
    sessionsOutOfRanking.delete(request.headers.authorization);
  } else {
    sessionsOutOfRanking.add(request.headers.authorization);
  }

  return noContent();
};

const challengeRoutes = [
  ["GET", /^\/api\/social\/challenges$/, challengeList],
  ["POST", /^\/api\/social\/challenges\/[0-9a-f-]{36}\/participants$/, () => ({ status: 201, body: null })],
  ["DELETE", /^\/api\/social\/challenges\/[0-9a-f-]{36}\/participants\/me$/, noContent],
  ["GET", /^\/api\/social\/clubs\/[0-9a-f-]{36}\/challenges$/, clubChallenges],
  ["GET", /^\/api\/social\/clubs\/[0-9a-f-]{36}\/challenges\/[0-9a-f-]{36}\/members$/, clubChallengeMembers],
  ["GET", /^\/api\/social\/users\/[0-9a-f-]{36}\/badges$/, userBadges],
  ["GET", /^\/api\/admin\/social\/challenges$/, adminChallenges],
  ["POST", /^\/api\/admin\/social\/challenges$/, adminOnly(() => ({ status: 201, body: fixtures.upcomingChallengeId }))],
  ["PUT", /^\/api\/admin\/social\/challenges\/[0-9a-f-]{36}$/, adminOnly(noContent)],
  ["DELETE", /^\/api\/admin\/social\/challenges\/[0-9a-f-]{36}$/, adminOnly(noContent)],
];

const clubRoutes = [
  ["GET", /^\/api\/social\/clubs\/[0-9a-f-]{36}\/ranking$/, clubRanking],
  ["PUT", /^\/api\/social\/clubs\/[0-9a-f-]{36}\/members\/me\/ranking$/, setRankingVisibility],
  ["GET", /^\/api\/social\/clubs\/[0-9a-f-]{36}\/peaks$/, clubPeaks],
  ["GET", /^\/api\/social\/clubs\/[0-9a-f-]{36}\/peaks\/[0-9a-f-]{36}\/members$/, clubPeakMembers],
  ["GET", /^\/api\/social\/clubs\/[0-9a-f-]{36}\/activity$/, clubActivity],
  ["GET", /^\/api\/social\/clubs\/search$/, clubSearch],
  ["GET", /^\/api\/social\/clubs\/mine$/, () => ({ memberships: [{ club: ownedClub, role: "Owner", joinedAtUtc: null }], pendingRequests: [] })],
  ["GET", /^\/api\/social\/club-invitations$/, () => [{ club: invitedClub, invitedAtUtc: "2026-12-20T10:00:00Z" }]],
  ["POST", /^\/api\/social\/club-invitations\/[0-9a-f-]{36}\/(accept|decline)$/, noContent],
  ["GET", /^\/api\/social\/clubs\/[0-9a-f-]{36}\/members$/, clubMembers],
  ["POST", /^\/api\/social\/clubs\/[0-9a-f-]{36}\/members$/, (url) => ({ status: 201, body: { clubId: url.pathname.split("/")[4], status: "Active" } })],
  ["DELETE", /^\/api\/social\/clubs\/[0-9a-f-]{36}\/members\/[^/]+$/, noContent],
  ["GET", /^\/api\/social\/clubs\/[0-9a-f-]{36}\/requests$/, () => paged([], 50)],
  ["POST", /^\/api\/social\/clubs$/, createClub],
  ["PUT", /^\/api\/social\/clubs\/[0-9a-f-]{36}$/, noContent],
  ["DELETE", /^\/api\/social\/clubs\/[0-9a-f-]{36}$/, noContent],
  ["GET", /^\/api\/social\/clubs\/[^/]+$/, clubBySlug],
];

const methodRoutes = [
  ...challengeRoutes,
  ...clubRoutes,
  ["POST", /^\/api\/social\/reports$/, fileReport],
  ["POST", /^\/api\/social\/notices$/, submitNotice],
  ["GET", /^\/api\/social\/notifications$/, moderationNotifications],
  ["GET", /^\/api\/social\/notifications\/unread-count$/, unreadNotifications],
  ["GET", /^\/api\/social\/peaks\/[0-9a-f-]{36}\/followed-climbers$/, followedClimbers],
  ["GET", /^\/api\/social\/suggestions$/, suggestions],
  ["POST", /^\/api\/social\/suggestions\/[0-9a-f-]{36}\/dismiss$/, noContent],
  ["GET", /^\/api\/social\/me\/suggestion-settings$/, () => ({ suggestMe: true })],
  ["PUT", /^\/api\/social\/me\/suggestion-settings$/, noContent],
  ["POST", /^\/api\/social\/notifications\/read$/, noContent],
  ["POST", /^\/api\/social\/notifications\/[0-9a-f-]{36}\/read$/, noContent],
  ["GET", /^\/api\/social\/ascents\/[0-9a-f-]{36}\/comments$/, ascentComments],
  ["POST", /^\/api\/social\/ascents\/[0-9a-f-]{36}\/comments$/, addComment],
  ["PUT", /^\/api\/social\/comments\/[0-9a-f-]{36}$/, noContent],
  ["DELETE", /^\/api\/social\/comments\/[0-9a-f-]{36}$/, noContent],
  ["GET", new RegExp(`^/api/ascents/${fixtures.foreignAscentId}$`), () => foreignAscent],
  ["GET", new RegExp(`^/api/ascents/${fixtures.hiddenAscentId}$`), () => hiddenAscent],
  ["DELETE", /^\/api\/ascents\/[0-9a-f-]{36}\/companions\/me$/, noContent],
  ["GET", /^\/api\/social\/users\/[0-9a-f-]{36}\/summary$/, summary],
  ["GET", /^\/api\/social\/users\/[0-9a-f-]{36}\/(followers|following)$/, followList],
  ["POST", /^\/api\/social\/follows$/, follow],
  ["DELETE", /^\/api\/social\/follows\/[0-9a-f-]{36}$/, noContent],
  ["DELETE", /^\/api\/social\/followers\/[0-9a-f-]{36}$/, noContent],
  ["POST", /^\/api\/social\/follow-requests\/[0-9a-f-]{36}\/(accept|reject)$/, noContent],
  ["GET", /^\/api\/social\/follow-requests\/sent$/, () => paged([], 20)],
  ["GET", /^\/api\/social\/follow-requests$/, () => paged([followItem], 20)],
  ["GET", /^\/api\/social\/me\/export$/, () => ({ userId: fixtures.userId })],
  ["GET", /^\/api\/social\/blocks$/, () => paged([blockItem], 20)],
  ["GET", /^\/api\/social\/feed$/, socialFeed],
  ["GET", /^\/api\/social\/ascents\/[0-9a-f-]{36}\/kudos$/, ascentKudos],
  ["PUT", /^\/api\/social\/ascents\/[0-9a-f-]{36}\/kudos$/, noContent],
  ["DELETE", /^\/api\/social\/ascents\/[0-9a-f-]{36}\/kudos$/, noContent],
  ["GET", new RegExp(`^/api/profiles/by-slug/${fixtures.blockedSlug}$`), blockedProfile],
  ["GET", /^\/api\/ascents\/summaries$/, ascentSummaries],
  ["GET", new RegExp(`^/api/ascents/${fixtures.followersOnlyAscentId}$`), followersOnlyAscentFor],
  ["POST", /^\/api\/social\/blocks$/, block],
  ["DELETE", /^\/api\/social\/blocks\/[0-9a-f-]{36}$/, noContent],
  ["POST", /^\/api\/collections\/[0-9a-f-]{36}\/peaks$/, addCollectionPeak],
  ["DELETE", /^\/api\/collections\/[0-9a-f-]{36}\/peaks\/[0-9a-f-]{36}$/, () => ({
    status: 204,
    body: null,
  })],
  ["POST", /^\/api\/collections$/, createCollection],
  ["PUT", /^\/api\/collections\/[0-9a-f-]{36}$/, () => ({ status: 204, body: null })],
  ["DELETE", /^\/api\/collections\/[0-9a-f-]{36}$/, () => ({ status: 204, body: null })],
  ["PUT", /^\/api\/profiles\/me\/slug$/, saveSlug],
  ["PUT", /^\/api\/profiles\/me$/, () => ({ status: 204, body: null })],
  ["POST", /^\/api\/profiles\/me\/avatar$/, () => ({
    status: 200,
    body: { avatarUrl: "https://res.cloudinary.com/demo/avatar.jpg" },
  })],
  ["DELETE", /^\/api\/profiles\/me\/avatar$/, () => ({ status: 204, body: null })],
  ["DELETE", /^\/api\/auth\/me$/, () => ({ status: 204, body: null })],
  ["POST", /^\/api\/ascents\/[0-9a-f-]{36}\/photos$/, () => ({
    status: 201,
    body: {
      id: crypto.randomUUID(),
      secureUrl: "https://res.cloudinary.com/demo/photo.jpg",
      width: 1200,
      height: 900,
      position: 0,
      uploadedAtUtc: new Date().toISOString(),
    },
  })],
  ["DELETE", /^\/api\/ascents\/[0-9a-f-]{36}\/photos\/[0-9a-f-]{36}$/, () => ({
    status: 204,
    body: null,
  })],
  ["POST", /^\/api\/ascents$/, () => ({ status: 201, body: fixtures.ascentId })],
  ["PUT", /^\/api\/ascents\/[0-9a-f-]{36}$/, () => ({ status: 204, body: null })],
  ["DELETE", /^\/api\/ascents\/[0-9a-f-]{36}$/, () => ({ status: 204, body: null })],
];

const searchResults = (query) => {
  if (query === fixtures.emptyQuery) {
    return [];
  }

  return query === fixtures.longNameQuery ? [longNamePeak] : [peak];
};

const routes = [
  [
    new RegExp(`^/api/collections/${fixtures.defaultCollectionId}`),
    () => collectionDetail(defaultCollection),
  ],
  [
    new RegExp(`^/api/collections/${fixtures.customCollectionId}`),
    () => collectionDetail(customCollection),
  ],
  [/^\/api\/collections\/[0-9a-f-]{36}/, () => notFound("Collection.NotFound")],
  [/^\/api\/collections/, () => paged([defaultCollection, customCollection], 20)],
  [/^\/api\/profiles\/me\/stats/, () => profile.stats],
  [/^\/api\/profiles\/me/, () => ({
    id: fixtures.userId,
    userId: fixtures.userId,
    displayName: fixtures.climberName,
    slug: fixtures.climberSlug,
    bio: profile.bio,
    avatarUrl: null,
    countryCode: "ES",
    visibility: "Public",
  })],
  [/^\/api\/ascents$/, () => paged([ascentSummary, followersOnlySummary], 20)],
  [/^\/api\/auth\/email\/resend/, () => ({ status: 204, body: null })],
  [/^\/api\/auth\/logout/, () => ({ status: 204, body: null })],
  [
    /^\/api\/peaks\/search/,
    (url) => paged(searchResults(url.searchParams.get("q"))),
  ],
  [
    /^\/api\/peaks\/nearby/,
    () =>
      paged(
        [
          { ...peak, distanceMeters: 4200 },
          { ...unnamedPeak, distanceMeters: 9100 },
        ],
        20,
      ),
  ],
  [new RegExp(`^/api/peaks/${fixtures.missingPeakId}`), () => notFound("Peak.NotFound")],
  [new RegExp(`^/api/peaks/${fixtures.barePeakId}`), () => bareDetail],
  [new RegExp(`^/api/peaks/${fixtures.unnamedPeakId}`), () => unnamedDetail],
  [/^\/api\/peaks\/[0-9a-f-]{36}/, () => detail],
  [/^\/api\/peaks/, () => paged([peak])],
  [/^\/api\/profiles\/search/, profileSearch],
  [/^\/api\/profiles\/cards/, () => [followerCard, cardOf(privateProfile), cardOf(profile)]],
  [new RegExp(`^/api/profiles/by-slug/${fixtures.privateSlug}`), () => privateProfile],
  [new RegExp(`^/api/profiles/by-slug/${fixtures.followerSlug}$`), () => followerProfile],
  [new RegExp(`^/api/ascents/by-user/${fixtures.privateUserId}`), () => notFound("Ascent.ProfileNotVisible")],
  [/^\/api\/profiles\/by-slug\/missing/, () => notFound("Profile.NotFound")],
  [/^\/api\/profiles\/by-slug\//, () => profile],
  [/^\/api\/profiles\/[0-9a-f-]{36}/, () => profile],
  [/^\/api\/ascents\/by-user\/[0-9a-f-]{36}\/tagged/, () => paged([{ ...ascentSummary, id: fixtures.foreignAscentId, userId: fixtures.followerId }], 20)],
  [/^\/api\/ascents\/by-user\//, () => paged([ascentSummary], 20)],
  [new RegExp(`^/api/ascents/${fixtures.ascentId}`), () => ascent],
  [/^\/api\/ascents\/[0-9a-f-]{36}/, () => notFound("Ascent.NotFound")],
];

const resolve = async (request, url) => {
  const byMethod = methodRoutes.find(
    ([method, pattern]) => method === request.method && pattern.test(url.pathname),
  );

  if (byMethod) {
    return byMethod[2](url, request);
  }

  const withBody = bodyRoutes.find(([pattern]) => pattern.test(url.pathname));

  if (withBody) {
    return withBody[1](await readBody(request));
  }

  const match = routes.find(([pattern]) => pattern.test(url.pathname));

  return match ? match[1](url) : notFound("NotStubbed");
};

createServer((request, response) => {
  const url = new URL(request.url ?? "/", `http://localhost:${port}`);

  void resolve(request, url).then((result) => {
    const status = result.status ?? 200;
    const body = result.body === undefined ? result : result.body;

    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(body === null ? undefined : JSON.stringify(body));
  });
}).listen(port, () => {
  process.stdout.write(`stub gateway listening on ${port}\n`);
});
