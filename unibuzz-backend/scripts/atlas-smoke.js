import assert from "node:assert/strict";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import dotenv from "dotenv";

dotenv.config({ quiet: true });
const productionCookieMode = process.env.ATLAS_TEST_PRODUCTION === "1";
process.env.NODE_ENV = productionCookieMode ? "production" : "test";
process.env.CLIENT_URL = `${process.env.CLIENT_URL || "http://localhost:5173"},https://unibuzzlpu.vercel.app`;

// Load auth cookie settings under production mode while keeping the integration
// server's request logging quiet for both test runs.
if (productionCookieMode) {
  await import("../src/controllers/auth.controller.js");
  process.env.NODE_ENV = "test";
}

const mongoose = (await import("mongoose")).default;
const jwt = (await import("jsonwebtoken")).default;
const { Server } = await import("socket.io");
const { default: connectDB } = await import("../src/config/db.js");
const User = (await import("../src/models/User.js")).default;
const Post = (await import("../src/models/Post.js")).default;
const Comment = (await import("../src/models/Comment.js")).default;
const Community = (await import("../src/models/Community.js")).default;
const Product = (await import("../src/models/Product.js")).default;
const Happening = (await import("../src/models/Happening.js")).default;
const Conversation = (await import("../src/models/Conversation.js")).default;
const Message = (await import("../src/models/Message.js")).default;
const app = (await import("../src/app.js")).default;
const initChatSocket = (await import("../src/sockets/chatSocket.js")).default;
const { getAllowedOrigins } = await import("../src/config/origins.js");

const frontendRequire = createRequire(new URL("../../unibuzz-frontend/package.json", import.meta.url));
const socketClient = frontendRequire("socket.io-client").io;
const suffix = Array.from(crypto.getRandomValues(new Uint8Array(6)), (value) => value.toString(16).padStart(2, "0")).join("");
const testTag = `Atlas${suffix}`;
const testPassword = `Ub@${suffix}26`;
const passwordAfterChange = `Updated@${suffix}`;
const legacyPassword = `Legacy@${suffix}`;
const outsiderPassword = `Outsider@${suffix}`;
const wrongPasswordValue = `Wrong@${suffix}`;
const emailA = `atlas_${suffix}@example.test`;
const emailB = `legacy_${suffix}@example.test`;
const emailC = `outsider_${suffix}@example.test`;
const usernameA = `atlas_${suffix}`;
const usernameB = `legacy_${suffix}`;
const usernameC = `outside_${suffix}`;
const uniqueDigits = (length) => Array.from(crypto.getRandomValues(new Uint8Array(length)), (value, index) => String(index === 0 ? 1 + (value % 9) : value % 10)).join("");
const registrationA = uniqueDigits(40);
const registrationB = uniqueDigits(12);
const userIds = [];
const sockets = [];
let httpServer;
let ioServer;
let baseUrl;

function pass(label) {
  console.log(`${label}=PASS`);
}

function expectStatus(result, status, label) {
  assert.equal(result.response.status, status, label);
  pass(label);
}

function cookiePair(result) {
  const setCookie = result.response.headers.get("set-cookie") || "";
  return { value: setCookie.split(";")[0], full: setCookie };
}

function cookieToken(cookie) {
  return decodeURIComponent(cookie.split("=").slice(1).join("="));
}

async function request(path, { method = "GET", body, cookie, bearer, origin } = {}) {
  const headers = new Headers();
  if (body !== undefined) headers.set("content-type", "application/json");
  if (cookie) headers.set("cookie", cookie);
  if (bearer) headers.set("authorization", `Bearer ${bearer}`);
  if (origin) headers.set("origin", origin);
  const response = await fetch(`${baseUrl}/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = {};
  try { data = await response.json(); } catch { /* Keep non-JSON responses empty. */ }
  return { response, data };
}

async function connectSocket(token) {
  const socket = socketClient(baseUrl, {
    auth: { token },
    transports: ["websocket"],
    reconnection: false,
    timeout: 5000,
  });
  sockets.push(socket);
  await new Promise((resolvePromise, rejectPromise) => {
    const timeout = setTimeout(() => rejectPromise(new Error("Socket connection timeout")), 6000);
    socket.once("connect", () => { clearTimeout(timeout); resolvePromise(); });
    socket.once("connect_error", () => { clearTimeout(timeout); rejectPromise(new Error("Socket connection rejected")); });
  });
  return socket;
}

async function cleanup() {
  for (const socket of sockets) socket.disconnect();
  if (ioServer) await new Promise((resolvePromise) => ioServer.close(() => resolvePromise()));
  else if (httpServer?.listening) await new Promise((resolvePromise) => httpServer.close(() => resolvePromise()));

  if (mongoose.connection.readyState === 1) {
    try {
      if (userIds.length) {
        const testConversations = await Conversation.find({ participants: { $in: userIds } }).select("_id");
        const conversationIds = testConversations.map((item) => item._id);
        const testPosts = await Post.find({ author: { $in: userIds } }).select("_id");
        const postIds = testPosts.map((item) => item._id);
        await Message.deleteMany({ conversation: { $in: conversationIds } });
        await Conversation.deleteMany({ _id: { $in: conversationIds } });
        await Comment.deleteMany({ $or: [{ author: { $in: userIds } }, { post: { $in: postIds } }] });
        await Post.deleteMany({ _id: { $in: postIds } });
        await Product.deleteMany({ seller: { $in: userIds } });
        await Happening.deleteMany({ postedBy: { $in: userIds } });
        await Community.deleteMany({ creator: { $in: userIds } });
        await User.deleteMany({ _id: { $in: userIds } });
      }
      console.log("atlas_test_record_cleanup=PASS");
    } catch {
      console.error("atlas_test_record_cleanup=FAIL");
      process.exitCode = 1;
    }
    await mongoose.disconnect();
  }
}

try {
  await connectDB();
  await Promise.all([Post.init(), Comment.init(), Community.init(), Product.init(), Happening.init(), Conversation.init(), Message.init()]);
  const indexes = await User.collection.indexes();
  const registrationIndex = indexes.find((index) => index.name === "collegeRegistrationNumber_1");
  assert.ok(registrationIndex?.unique, "registration number unique index should exist in Atlas");
  assert.equal(registrationIndex.partialFilterExpression?.collegeRegistrationNumber?.$type, "string", "legacy missing values should be excluded from the index");
  pass("atlas_registration_number_partial_unique_index");
  console.log(`atlas_database=${mongoose.connection.name}`);

  const previousMode = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  assert.ok(getAllowedOrigins().includes("https://unibuzzlpu.vercel.app"), "production CORS should allow the Vercel frontend");
  process.env.NODE_ENV = previousMode;

  const { default: currentApp } = await import("../src/app.js");
  httpServer = createServer(currentApp);
  ioServer = new Server(httpServer, { cors: { origin: getAllowedOrigins(), credentials: true } });
  initChatSocket(ioServer);
  currentApp.set("io", ioServer);
  await new Promise((resolvePromise, rejectPromise) => {
    httpServer.once("error", rejectPromise);
    httpServer.listen(0, "127.0.0.1", resolvePromise);
  });
  baseUrl = `http://127.0.0.1:${httpServer.address().port}`;
  const health = await request("/health", { origin: "https://unibuzzlpu.vercel.app" });
  expectStatus(health, 200, "health_route");
  assert.equal(health.response.headers.get("access-control-allow-origin"), "https://unibuzzlpu.vercel.app", "Vercel CORS response");
  assert.equal(health.response.headers.get("access-control-allow-credentials"), "true", "credentialed CORS response");
  pass("vercel_cors_credentials");
  const deniedOrigin = await request("/health", { origin: "https://unapproved.example" });
  expectStatus(deniedOrigin, 403, "unapproved_origin_rejected");
  const preflight = await fetch(`${baseUrl}/api/auth/login`, {
    method: "OPTIONS",
    headers: { origin: "https://unibuzzlpu.vercel.app", "access-control-request-method": "POST", "access-control-request-headers": "content-type" },
  });
  assert.equal(preflight.status, 204, "credentialed frontend preflight should be allowed");
  pass("vercel_credentialed_preflight");
  const repeatedQuery = await request("/health?check=one&check=two");
  expectStatus(repeatedQuery, 400, "repeated_query_parameters_rejected");
  const malformedJson = await fetch(`${baseUrl}/api/auth/register`, { method: "POST", headers: { "content-type": "application/json" }, body: "{" });
  assert.equal(malformedJson.status, 400, "malformed JSON should return a client error");
  pass("malformed_json_rejected_safely");

  const baseRegistration = {
    name: `Atlas Test ${suffix}`,
    username: usernameA,
    email: emailA,
    collegeRegistrationNumber: registrationA,
    password: testPassword,
  };

  for (const invalidEmail of ["123", "abc", "hello", "bad@", "a..b@example.edu"]) {
    const result = await request("/auth/register", { method: "POST", body: { ...baseRegistration, email: invalidEmail } });
    assert.equal(result.response.status, 400, "invalid email should be rejected by backend");
    assert.equal(result.response.headers.get("set-cookie"), null, "invalid registration must not issue a cookie");
  }
  pass("invalid_email_registration_rejected");
  const weakPassword = await request("/auth/register", { method: "POST", body: { ...baseRegistration, password: "password123" } });
  expectStatus(weakPassword, 400, "weak_password_rejected");
  const missingRegistration = { ...baseRegistration };
  delete missingRegistration.collegeRegistrationNumber;
  const missingNumber = await request("/auth/register", { method: "POST", body: missingRegistration });
  expectStatus(missingNumber, 400, "missing_registration_number_rejected");
  for (const invalidNumber of ["1234567", "1234abcd", "1234@678", "1234 678", " 12345678"]) {
    const result = await request("/auth/register", { method: "POST", body: { ...baseRegistration, collegeRegistrationNumber: invalidNumber } });
    assert.equal(result.response.status, 400, "invalid registration number should be rejected by backend");
  }
  pass("invalid_registration_number_rejected");

  const registered = await request("/auth/register", {
    method: "POST",
    body: { ...baseRegistration, email: ` ${emailA.toUpperCase()} ` },
  });
  if (registered.data.user?._id) userIds.push(registered.data.user._id);
  expectStatus(registered, 201, "valid_registration_with_40_digit_number");
  const registerCookie = cookiePair(registered);
  assert.ok(registerCookie.value.startsWith("token="), "successful registration should issue an auth cookie");
  assert.match(registerCookie.full, /HttpOnly/i, "auth cookie must be HttpOnly");
  if (productionCookieMode) {
    assert.match(registerCookie.full, /Secure/i, "production auth cookie must be Secure");
    assert.match(registerCookie.full, /SameSite=None/i, "production auth cookie must allow cross-site frontend requests");
  } else {
    assert.match(registerCookie.full, /SameSite=Lax/i, "local auth cookie should use SameSite=Lax");
  }
  pass("registration_http_only_cookie");
  const userAId = registered.data.user._id;
  const storedA = await User.findById(userAId).select("+password");
  assert.ok(storedA, "new user should be stored in Atlas");
  assert.equal(storedA.email, emailA, "email should be trimmed and lowercased");
  assert.equal(storedA.collegeRegistrationNumber, registrationA, "long numeric registration number should be stored unchanged");
  assert.notEqual(storedA.password, testPassword, "password must not be stored as plaintext");
  assert.equal(await storedA.comparePassword(testPassword), true, "stored password hash should verify");
  pass("registration_document_and_bcrypt_hash_verified_in_atlas");

  const duplicateEmail = await request("/auth/register", {
    method: "POST",
    body: { ...baseRegistration, username: `alt_${suffix}`, email: emailA.toUpperCase(), collegeRegistrationNumber: uniqueDigits(12) },
  });
  expectStatus(duplicateEmail, 409, "duplicate_email_rejected");
  assert.equal(duplicateEmail.data.message, "An account already exists with one or more of these details", "duplicate error must not expose account existence details");
  const duplicateNumber = await request("/auth/register", {
    method: "POST",
    body: { ...baseRegistration, username: `dup_${suffix}`, email: `dup_${suffix}@example.test` },
  });
  expectStatus(duplicateNumber, 409, "duplicate_registration_number_rejected");
  let indexRejectedDuplicate = false;
  try {
    await User.create({ name: "Duplicate Index Probe", username: `idx_${suffix}`, email: `idx_${suffix}@example.test`, collegeRegistrationNumber: registrationA, password: testPassword });
  } catch (error) {
    indexRejectedDuplicate = error.code === 11000;
  }
  assert.equal(indexRejectedDuplicate, true, "Atlas unique index must reject duplicate registration numbers");
  pass("atlas_unique_index_rejects_duplicate_registration_number");

  const usersBeforeFailedLogins = await User.countDocuments();
  const unknownEmailLogin = await request("/auth/login", { method: "POST", body: { identifier: `absent_${suffix}@example.test`, password: testPassword } });
  const unknownRegistrationLogin = await request("/auth/login", { method: "POST", body: { identifier: uniqueDigits(12), password: testPassword } });
  const incorrectEmailPassword = await request("/auth/login", { method: "POST", body: { identifier: emailA, password: wrongPasswordValue } });
  const incorrectRegistrationPassword = await request("/auth/login", { method: "POST", body: { identifier: registrationA, password: wrongPasswordValue } });
  expectStatus(unknownEmailLogin, 401, "unknown_email_login_rejected");
  expectStatus(unknownRegistrationLogin, 401, "unknown_registration_number_login_rejected");
  expectStatus(incorrectEmailPassword, 401, "incorrect_email_password_rejected");
  expectStatus(incorrectRegistrationPassword, 401, "incorrect_registration_number_password_rejected");
  const failedLogins = [unknownEmailLogin, unknownRegistrationLogin, incorrectEmailPassword, incorrectRegistrationPassword];
  assert.ok(failedLogins.every((result) => result.data.message === "Invalid credentials"), "both login methods must return the same generic failure message");
  assert.ok(failedLogins.every((result) => result.response.headers.get("set-cookie") === null), "failed login methods must not issue cookies");
  assert.equal(await User.countDocuments(), usersBeforeFailedLogins, "login attempts must never create accounts");
  pass("failed_logins_issue_no_cookie_or_account");

  const loginA = await request("/auth/login", { method: "POST", body: { identifier: ` ${emailA.toUpperCase()} `, password: testPassword } });
  expectStatus(loginA, 200, "login_with_registered_email");
  let cookieA = cookiePair(loginA).value;
  let tokenA = cookieToken(cookieA);
  const emailProfile = await request("/auth/me", { cookie: cookieA });
  expectStatus(emailProfile, 200, "email_login_authenticated_profile");
  assert.equal(emailProfile.data.user._id, userAId, "email login should authenticate the registered account");

  const registrationLogin = await request("/auth/login", { method: "POST", body: { identifier: ` ${registrationA} `, password: testPassword } });
  expectStatus(registrationLogin, 200, "login_with_registered_college_registration_number");
  const registrationCookie = cookiePair(registrationLogin);
  assert.match(registrationCookie.full, /HttpOnly/i, "registration-number login must use the same HttpOnly cookie policy");
  if (productionCookieMode) {
    assert.match(registrationCookie.full, /Secure/i, "production registration-number login cookie must be Secure");
    assert.match(registrationCookie.full, /SameSite=None/i, "production registration-number login cookie must allow cross-site frontend requests");
  } else {
    assert.match(registrationCookie.full, /SameSite=Lax/i, "local registration-number login cookie should use SameSite=Lax");
  }
  const registrationProfile = await request("/auth/me", { cookie: registrationCookie.value });
  expectStatus(registrationProfile, 200, "registration_number_login_authenticated_profile");
  assert.equal(registrationProfile.data.user._id, userAId, "registration-number login should authenticate the same registered account");

  const usernameLogin = await request("/auth/login", { method: "POST", body: { identifier: usernameA, password: testPassword } });
  expectStatus(usernameLogin, 200, "legacy_username_login_compatibility");

  const invalidCurrentPassword = await request("/auth/me/password", { method: "PATCH", cookie: cookieA, body: { currentPassword: wrongPasswordValue, newPassword: passwordAfterChange } });
  expectStatus(invalidCurrentPassword, 401, "password_change_rejects_incorrect_current_password");
  const weakNewPassword = await request("/auth/me/password", { method: "PATCH", cookie: cookieA, body: { currentPassword: testPassword, newPassword: "password123" } });
  expectStatus(weakNewPassword, 400, "password_change_rejects_weak_new_password");
  const changedPassword = await request("/auth/me/password", { method: "PATCH", cookie: cookieA, body: { currentPassword: testPassword, newPassword: passwordAfterChange } });
  expectStatus(changedPassword, 200, "password_change_with_valid_credentials");
  const rotatedCookie = cookiePair(changedPassword);
  assert.ok(rotatedCookie.value.startsWith("token="), "password change should rotate the auth cookie");
  assert.match(rotatedCookie.full, /HttpOnly/i, "rotated auth cookie must remain HttpOnly");
  const oldPasswordSession = await request("/auth/me", { cookie: cookieA });
  expectStatus(oldPasswordSession, 401, "password_change_revokes_previous_sessions");
  const registrationSessionAfterPasswordChange = await request("/auth/me", { cookie: registrationCookie.value });
  expectStatus(registrationSessionAfterPasswordChange, 401, "registration_number_login_session_uses_same_revocation_rules");
  cookieA = rotatedCookie.value;
  tokenA = cookieToken(cookieA);
  assert.equal(await (await User.findById(userAId).select("+password")).comparePassword(passwordAfterChange), true, "new password should be securely stored");
  const oldPasswordLogin = await request("/auth/login", { method: "POST", body: { identifier: emailA, password: testPassword } });
  expectStatus(oldPasswordLogin, 401, "old_password_rejected_after_change");
  const newPasswordLogin = await request("/auth/login", { method: "POST", body: { identifier: emailA, password: passwordAfterChange } });
  expectStatus(newPasswordLogin, 200, "new_password_login");
  pass("password_change_hashes_password_and_rotates_session");
  const meA = await request("/auth/me", { cookie: cookieA });
  expectStatus(meA, 200, "authenticated_profile");
  assert.equal(meA.data.user.email, emailA, "authenticated profile should match registered account");
  assert.equal(Object.hasOwn(meA.data.user, "tokenVersion"), false, "session metadata must not be exposed");
  pass("safe_authenticated_profile_response");

  const missingAuth = await request("/communities/mine");
  expectStatus(missingAuth, 401, "protected_route_rejects_missing_authentication");
  const missingPostAuth = await request("/posts", { method: "POST", body: { title: "Blocked" } });
  expectStatus(missingPostAuth, 401, "protected_write_route_rejects_missing_authentication");
  const invalidAuth = await request("/auth/me", { bearer: "not-a-valid-token" });
  expectStatus(invalidAuth, 401, "protected_route_rejects_invalid_token");
  const expiredToken = jwt.sign({ id: userAId, ver: 1 }, process.env.JWT_SECRET, { expiresIn: -1 });
  const expiredAuth = await request("/auth/me", { bearer: expiredToken });
  expectStatus(expiredAuth, 401, "protected_route_rejects_expired_token");

  const legacy = await User.create({ name: `Legacy Fixture ${suffix}`, username: usernameB, email: emailB, password: legacyPassword });
  userIds.push(legacy._id);
  const outsider = await User.create({ name: `Outsider Fixture ${suffix}`, username: usernameC, email: emailC, password: outsiderPassword });
  userIds.push(outsider._id);
  const legacyLogin = await request("/auth/login", { method: "POST", body: { identifier: emailB, password: legacyPassword } });
  expectStatus(legacyLogin, 200, "legacy_account_without_registration_number_can_login");
  const cookieB = cookiePair(legacyLogin).value;
  const legacyMe = await request("/auth/me", { cookie: cookieB });
  expectStatus(legacyMe, 200, "legacy_account_profile_access");
  assert.equal(legacyMe.data.user.collegeRegistrationNumber, undefined, "legacy account must not get a fake registration number");
  const duplicateCompletion = await request("/auth/me/college-registration-number", { method: "PATCH", cookie: cookieB, body: { collegeRegistrationNumber: registrationA } });
  expectStatus(duplicateCompletion, 409, "legacy_registration_number_collision_rejected");
  const completeLegacy = await request("/auth/me/college-registration-number", { method: "PATCH", cookie: cookieB, body: { collegeRegistrationNumber: registrationB } });
  expectStatus(completeLegacy, 200, "legacy_account_can_complete_registration_number");
  assert.equal((await User.findById(legacy._id)).collegeRegistrationNumber, registrationB, "legacy number should persist in Atlas");
  const secondCompletion = await request("/auth/me/college-registration-number", { method: "PATCH", cookie: cookieB, body: { collegeRegistrationNumber: uniqueDigits(12) } });
  expectStatus(secondCompletion, 409, "registration_number_is_immutable_after_completion");

  const invalidCors = await request("/health", { origin: "https://unapproved.example" });
  assert.equal(invalidCors.response.status, 403, "unapproved origin should be rejected");

  const profileUpdate = await request("/auth/me", { method: "PATCH", cookie: cookieA, body: { bio: `Atlas profile ${suffix}` } });
  expectStatus(profileUpdate, 200, "profile_update");
  assert.equal((await User.findById(userAId)).bio, `Atlas profile ${suffix}`, "profile changes should persist in Atlas");
  const publicProfile = await request(`/users/${usernameA}`);
  expectStatus(publicProfile, 200, "public_profile_lookup");
  assert.equal(Object.hasOwn(publicProfile.data.data, "collegeRegistrationNumber"), false, "registration number must not appear on public profiles");
  const prefsB = await request("/auth/me/preferences", { method: "PATCH", cookie: cookieB, body: { privacyPrefs: { allowDmsFromAnyone: true, showProfile: false }, notificationPrefs: { dms: false } } });
  expectStatus(prefsB, 200, "settings_preferences_update");
  assert.equal((await User.findById(legacy._id)).privacyPrefs.allowDmsFromAnyone, true, "privacy preference should persist in Atlas");
  const privateProfile = await request(`/users/${usernameB}`);
  expectStatus(privateProfile, 403, "private_profile_access_denied");
  await request("/auth/me/preferences", { method: "PATCH", cookie: cookieB, body: { privacyPrefs: { showProfile: true } } });

  const postCreated = await request("/posts", { method: "POST", cookie: cookieA, body: { company: `Atlas ${suffix}`, title: `${testTag} integration post`, content: `Temporary Atlas content ${suffix}`, tags: [testTag] } });
  expectStatus(postCreated, 201, "post_create");
  const postId = postCreated.data.data.id;
  assert.ok(await Post.exists({ _id: postId, author: userAId }), "post should be persisted with the test owner");
  const postRead = await request(`/posts/${postId}`);
  expectStatus(postRead, 200, "post_retrieve");
  const votePost = await request(`/posts/${postId}/vote`, { method: "POST", cookie: cookieA, body: { value: 1 } });
  expectStatus(votePost, 200, "post_vote");
  assert.ok((await Post.findById(postId)).votes.some((vote) => String(vote.user) === String(userAId) && vote.value === 1), "post vote should persist");
  const unvotePost = await request(`/posts/${postId}/vote`, { method: "POST", cookie: cookieA, body: { value: 1 } });
  expectStatus(unvotePost, 200, "post_vote_toggle_off");
  const savePost = await request(`/posts/${postId}/save`, { method: "POST", cookie: cookieA });
  expectStatus(savePost, 200, "post_save");
  assert.ok((await User.findById(userAId)).savedPosts.some((id) => String(id) === String(postId)), "saved post should persist on the user");
  const savedFeed = await request("/posts?tab=saved", { cookie: cookieA });
  expectStatus(savedFeed, 200, "saved_posts_feed");
  assert.ok(savedFeed.data.data.some((post) => String(post.id) === String(postId)), "saved feed should include the post");
  const unsavePost = await request(`/posts/${postId}/save`, { method: "POST", cookie: cookieA });
  expectStatus(unsavePost, 200, "post_unsave");
  const companyList = await request("/posts/companies");
  expectStatus(companyList, 200, "post_company_filters");
  const trendingPosts = await request("/posts/trending");
  expectStatus(trendingPosts, 200, "trending_posts");
  const postUpdate = await request(`/posts/${postId}`, { method: "PATCH", cookie: cookieA, body: { title: `${testTag} updated post` } });
  expectStatus(postUpdate, 200, "post_update_by_owner");
  const postOtherUpdate = await request(`/posts/${postId}`, { method: "PATCH", cookie: cookieB, body: { title: "Unauthorized edit" } });
  expectStatus(postOtherUpdate, 403, "post_update_by_non_owner_rejected");

  const commentCreated = await request(`/posts/${postId}/comments`, { method: "POST", cookie: cookieB, body: { content: `Temporary comment ${suffix}` } });
  expectStatus(commentCreated, 201, "comment_create");
  const commentId = commentCreated.data.data._id;
  assert.ok(await Comment.exists({ _id: commentId, post: postId, author: legacy._id }), "comment should be persisted");
  const commentsRead = await request(`/posts/${postId}/comments`);
  expectStatus(commentsRead, 200, "comment_retrieve");
  const wrongCommentDelete = await request(`/comments/${commentId}`, { method: "DELETE", cookie: cookieA });
  expectStatus(wrongCommentDelete, 403, "comment_delete_by_non_owner_rejected");
  const commentDelete = await request(`/comments/${commentId}`, { method: "DELETE", cookie: cookieB });
  expectStatus(commentDelete, 200, "comment_delete_by_owner");
  assert.equal(await Comment.exists({ _id: commentId }), null, "comment delete should remove Atlas document");
  const postDelete = await request(`/posts/${postId}`, { method: "DELETE", cookie: cookieA });
  expectStatus(postDelete, 200, "post_delete_by_owner");
  assert.equal(await Post.exists({ _id: postId }), null, "post delete should remove Atlas document");

  const communityName = `Atlas Test Community ${suffix}`;
  const communityCreated = await request("/communities", { method: "POST", cookie: cookieA, body: { name: communityName, description: `Temporary community ${suffix}`, category: "Tech", privacy: "public" } });
  expectStatus(communityCreated, 201, "community_create");
  const communityId = communityCreated.data.data.id;
  assert.ok(await Community.exists({ _id: communityId, creator: userAId }), "community should be persisted");
  const myCommunities = await request("/communities/mine", { cookie: cookieA });
  expectStatus(myCommunities, 200, "managed_community_list");
  const communityRead = await request(`/communities/${communityId}`);
  expectStatus(communityRead, 200, "community_retrieve");
  const communitySearch = await request(`/communities?search=${encodeURIComponent(suffix)}`);
  expectStatus(communitySearch, 200, "community_search");
  const join = await request(`/communities/${communityId}/join`, { method: "POST", cookie: cookieB });
  expectStatus(join, 200, "community_join");
  assert.ok((await Community.findById(communityId)).members.some((member) => String(member) === String(legacy._id)), "community membership should persist");
  const unauthorizedCommunityEdit = await request(`/communities/${communityId}`, { method: "PATCH", cookie: cookieB, body: { description: "Unauthorized" } });
  expectStatus(unauthorizedCommunityEdit, 403, "community_update_by_non_moderator_rejected");
  const communityUpdate = await request(`/communities/${communityId}`, { method: "PATCH", cookie: cookieA, body: { description: `Updated ${suffix}` } });
  expectStatus(communityUpdate, 200, "community_update_by_moderator");
  const leave = await request(`/communities/${communityId}/join`, { method: "POST", cookie: cookieB });
  expectStatus(leave, 200, "community_leave");
  assert.equal((await Community.findById(communityId)).members.some((member) => String(member) === String(legacy._id)), false, "community leave should persist");
  const unauthorizedCommunityDelete = await request(`/communities/${communityId}`, { method: "DELETE", cookie: cookieB });
  expectStatus(unauthorizedCommunityDelete, 403, "community_delete_by_non_creator_rejected");
  const communityDelete = await request(`/communities/${communityId}`, { method: "DELETE", cookie: cookieA });
  expectStatus(communityDelete, 200, "community_delete_by_creator");
  assert.equal(await Community.exists({ _id: communityId }), null, "community delete should remove Atlas document");

  const privateCommunity = await request("/communities", { method: "POST", cookie: cookieA, body: { name: `Atlas Private ${suffix}`, description: `Private test ${suffix}`, category: "Tech", privacy: "private" } });
  expectStatus(privateCommunity, 201, "private_community_create");
  const privateCommunityId = privateCommunity.data.data.id;
  const privateCommunityRead = await request(`/communities/${privateCommunityId}`, { cookie: cookieB });
  expectStatus(privateCommunityRead, 404, "private_community_direct_access_denied");
  const privateCommunitySearch = await request(`/communities?search=${encodeURIComponent(suffix)}`, { cookie: cookieB });
  expectStatus(privateCommunitySearch, 200, "private_community_list_access");
  assert.equal(privateCommunitySearch.data.data.some((item) => item.id === privateCommunityId), false, "private community should not appear for non-members");
  pass("private_community_hidden_from_non_members");
  const privateJoinRequest = await request(`/communities/${privateCommunityId}/join`, { method: "POST", cookie: cookieB });
  expectStatus(privateJoinRequest, 200, "private_community_join_request");
  assert.equal((await Community.findById(privateCommunityId)).joinRequests.length, 1, "private join request should persist");
  const unauthorizedRequests = await request(`/communities/${privateCommunityId}/requests`, { cookie: cookieB });
  expectStatus(unauthorizedRequests, 403, "private_join_requests_hidden_from_non_moderator");
  const requests = await request(`/communities/${privateCommunityId}/requests`, { cookie: cookieA });
  expectStatus(requests, 200, "private_join_requests_visible_to_moderator");
  const approveRequest = await request(`/communities/${privateCommunityId}/requests/${legacy._id}`, { method: "PATCH", cookie: cookieA, body: { approved: true } });
  expectStatus(approveRequest, 200, "private_join_request_approval");
  assert.ok((await Community.findById(privateCommunityId)).members.some((id) => String(id) === String(legacy._id)), "approval should persist membership");
  const memberCommunityRead = await request(`/communities/${privateCommunityId}`, { cookie: cookieB });
  expectStatus(memberCommunityRead, 200, "private_community_access_for_member");
  const privateCommunityDelete = await request(`/communities/${privateCommunityId}`, { method: "DELETE", cookie: cookieA });
  expectStatus(privateCommunityDelete, 200, "private_community_delete_by_creator");

  const badPrice = await request("/marketplace", { method: "POST", cookie: cookieA, body: { title: `Bad price ${suffix}`, price: -1 } });
  expectStatus(badPrice, 400, "negative_marketplace_price_rejected");
  const productCreated = await request("/marketplace", { method: "POST", cookie: cookieA, body: { title: `${testTag} temporary listing`, description: "Integration test item", price: 250, category: "Books", condition: "Good" } });
  expectStatus(productCreated, 201, "marketplace_listing_create");
  const productId = productCreated.data.data._id;
  assert.ok(await Product.exists({ _id: productId, seller: userAId }), "listing should be persisted");
  const productRead = await request(`/marketplace/${productId}`);
  expectStatus(productRead, 200, "marketplace_listing_retrieve");
  const productSearch = await request(`/marketplace?search=${encodeURIComponent(testTag)}`);
  expectStatus(productSearch, 200, "marketplace_search");
  const productUpdate = await request(`/marketplace/${productId}`, { method: "PATCH", cookie: cookieA, body: { price: 275 } });
  expectStatus(productUpdate, 200, "marketplace_listing_update_by_owner");
  assert.equal((await Product.findById(productId)).price, 275, "listing price should persist");
  const productBadPrice = await request(`/marketplace/${productId}`, { method: "PATCH", cookie: cookieA, body: { price: -5 } });
  expectStatus(productBadPrice, 400, "negative_marketplace_price_update_rejected");
  const productOtherUpdate = await request(`/marketplace/${productId}`, { method: "PATCH", cookie: cookieB, body: { price: 1 } });
  expectStatus(productOtherUpdate, 403, "marketplace_listing_update_by_non_owner_rejected");

  const studentHappening = await request("/happenings", { method: "POST", cookie: cookieA, body: { title: `Unauthorized ${suffix}`, category: "Event" } });
  expectStatus(studentHappening, 403, "happening_create_requires_moderator");
  await User.updateOne({ _id: userAId }, { $set: { role: "moderator" } });
  const happeningCreated = await request("/happenings", { method: "POST", cookie: cookieA, body: { title: `${testTag} temporary event`, company: "Campus", category: "Event" } });
  expectStatus(happeningCreated, 201, "happening_create_by_moderator");
  const happeningId = happeningCreated.data.data._id;
  assert.ok(await Happening.exists({ _id: happeningId, postedBy: userAId }), "happening should be persisted");
  const happeningList = await request("/happenings?category=Event");
  expectStatus(happeningList, 200, "happening_retrieve");
  const happeningDelete = await request(`/happenings/${happeningId}`, { method: "DELETE", cookie: cookieA });
  expectStatus(happeningDelete, 200, "happening_delete_by_moderator");
  assert.equal(await Happening.exists({ _id: happeningId }), null, "happening delete should remove Atlas document");

  const search = await request(`/search?q=${encodeURIComponent(suffix)}`);
  expectStatus(search, 200, "global_search");
  assert.ok(search.data.data.users.some((user) => user.username === usernameA), "search should return the test user's public profile");
  pass("global_search_returns_atlas_user");

  const dmCreate = await request("/chat/conversations/dm", { method: "POST", cookie: cookieA, body: { userId: String(legacy._id) } });
  expectStatus(dmCreate, 201, "direct_message_conversation_create");
  const dmId = dmCreate.data.data._id;
  assert.ok(await Conversation.exists({ _id: dmId, participants: { $all: [userAId, legacy._id] } }), "DM conversation should persist");
  const conversationList = await request("/chat/conversations?type=dm", { cookie: cookieA });
  expectStatus(conversationList, 200, "direct_message_conversation_list");
  const initialMessages = await request(`/chat/conversations/${dmId}/messages`, { cookie: cookieA });
  expectStatus(initialMessages, 200, "message_history_retrieve");
  const restText = `REST message ${suffix}`;
  const restMessage = await request(`/chat/conversations/${dmId}/messages`, { method: "POST", cookie: cookieA, body: { text: restText } });
  expectStatus(restMessage, 201, "rest_message_send");
  const restMessageId = restMessage.data.data._id;
  assert.ok(await Message.exists({ _id: restMessageId, conversation: dmId, sender: userAId }), "REST message should persist in Atlas");

  const groupCreate = await request("/chat/conversations/group", { method: "POST", cookie: cookieA, body: { name: `Atlas group ${suffix}`, participantIds: [String(legacy._id)] } });
  expectStatus(groupCreate, 201, "group_conversation_create");
  const groupId = groupCreate.data.data._id;
  assert.ok(await Conversation.exists({ _id: groupId, type: "group" }), "group conversation should persist");

  const socketA = await connectSocket(tokenA);
  socketA.emit("join_conversation", { conversationId: String(dmId) });
  await new Promise((resolvePromise) => setTimeout(resolvePromise, 150));
  const socketText = `Socket message ${suffix}`;
  const broadcast = new Promise((resolvePromise, rejectPromise) => {
    const timeout = setTimeout(() => rejectPromise(new Error("Socket broadcast timeout")), 6000);
    socketA.once("message:new", (message) => { clearTimeout(timeout); resolvePromise(message); });
  });
  const socketAck = await new Promise((resolvePromise, rejectPromise) => {
    const timeout = setTimeout(() => rejectPromise(new Error("Socket acknowledgement timeout")), 6000);
    socketA.timeout(5000).emit("send_message", { conversationId: String(dmId), text: socketText }, (error, response) => {
      clearTimeout(timeout);
      if (error) rejectPromise(new Error("Socket send acknowledgement timed out"));
      else resolvePromise(response);
    });
  });
  assert.equal(socketAck.success, true, "socket message acknowledgement should succeed");
  assert.equal((await broadcast).text, socketText, "socket message should broadcast to joined participant");
  assert.ok(await Message.exists({ conversation: dmId, sender: userAId, text: socketText }), "socket message should persist in Atlas");
  pass("socket_authenticated_message_persisted_and_broadcast");
  const socketC = await connectSocket(cookieToken(cookiePair(await request("/auth/login", { method: "POST", body: { identifier: emailC, password: outsiderPassword } })).value));
  const outsiderAck = await new Promise((resolvePromise, rejectPromise) => {
    const timeout = setTimeout(() => rejectPromise(new Error("Outsider acknowledgement timeout")), 6000);
    socketC.timeout(5000).emit("send_message", { conversationId: String(dmId), text: "Unauthorized socket message" }, (error, response) => {
      clearTimeout(timeout);
      if (error) rejectPromise(new Error("Outsider socket acknowledgement timed out"));
      else resolvePromise(response);
    });
  });
  assert.equal(outsiderAck.success, false, "non-participant socket message must be rejected");
  pass("socket_non_participant_message_rejected");

  const productDelete = await request(`/marketplace/${productId}`, { method: "DELETE", cookie: cookieA });
  expectStatus(productDelete, 200, "marketplace_listing_delete_by_owner");
  assert.equal(await Product.exists({ _id: productId }), null, "listing delete should remove Atlas document");

  const logout = await request("/auth/logout", { method: "POST", cookie: cookieA });
  expectStatus(logout, 200, "logout");
  assert.match(logout.response.headers.get("set-cookie") || "", /Expires=/i, "logout should clear the browser cookie");
  const revokedSession = await request("/auth/me", { cookie: cookieA });
  expectStatus(revokedSession, 401, "logout_revokes_existing_jwt_session");
  const socketDisconnected = new Promise((resolvePromise) => {
    if (!socketA.connected) resolvePromise();
    else socketA.once("disconnect", resolvePromise);
  });
  socketA.emit("typing", { conversationId: String(dmId), isTyping: true });
  await Promise.race([socketDisconnected, new Promise((resolvePromise) => setTimeout(resolvePromise, 5000))]);
  assert.equal(socketA.connected, false, "socket session should disconnect after its JWT is revoked");
  pass("logout_revokes_open_socket_session");
  let revokedSocketRejected = false;
  try {
    await connectSocket(tokenA);
  } catch {
    revokedSocketRejected = true;
  }
  assert.equal(revokedSocketRejected, true, "revoked JWT must not open a new socket connection");
  pass("revoked_socket_token_rejected");

  console.log("atlas_rest_socket_integration=PASS");
} catch (error) {
  console.error(`atlas_integration_failure=${error?.name || "Error"}`);
  console.error("atlas_integration_failure_detail=See the failed assertion above; no credentials are logged.");
  process.exitCode = 1;
} finally {
  await cleanup();
}
