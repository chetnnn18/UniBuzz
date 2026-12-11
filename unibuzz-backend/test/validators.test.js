import test from "node:test";
import assert from "node:assert/strict";
import {
  isValidCollegeRegistrationNumber,
  isValidEmail,
  isValidPassword,
  getLoginIdentityQuery,
  normalizeEmail,
} from "../src/utils/validators.js";
import { validateMongoUri } from "../src/config/env.js";

test("email validation trims and normalizes addresses while rejecting malformed input", () => {
  assert.equal(normalizeEmail("  Student+LPU@Example.EDU  "), "student+lpu@example.edu");
  assert.equal(isValidEmail("  Student+LPU@Example.EDU  "), true);
  for (const email of ["123", "abc", "hello", "a@", "@example.edu", "a..b@example.edu", "a@b", "a b@example.edu"]) {
    assert.equal(isValidEmail(email), false, `expected ${email} to be rejected`);
  }
});

test("password policy requires eight characters and a non-whitespace special character", () => {
  for (const password of ["123", "password", "password123", "12345678", "Pass word"]) {
    assert.equal(isValidPassword(password), false, `expected a weak password to be rejected`);
  }
  assert.equal(isValidPassword("Pass@123"), true);
  assert.equal(isValidPassword("UniBuzz@2026"), true);
});

test("college registration number accepts eight or more ASCII digits only", () => {
  for (const number of ["12345678", "123456789", "1234567890", "123456789012345678901234567890"]) {
    assert.equal(isValidCollegeRegistrationNumber(number), true);
  }
  for (const number of ["1234567", "1234abcd", "1234@678", "1234 678", " 12345678", "12345678 ", 12345678]) {
    assert.equal(isValidCollegeRegistrationNumber(number), false);
  }
});

test("login identifiers resolve to normalized email, registration number, or legacy username lookups", () => {
  assert.deepEqual(getLoginIdentityQuery("  Student+LPU@Example.EDU  "), { email: "student+lpu@example.edu" });
  assert.deepEqual(getLoginIdentityQuery(" 0012345678 "), { collegeRegistrationNumber: "0012345678" });
  assert.deepEqual(getLoginIdentityQuery(" Uni_Buzz.1 "), { username: "uni_buzz.1" });
  assert.equal(getLoginIdentityQuery("   "), null);
});

test("validateMongoUri accepts valid Atlas URIs and rejects unencoded or invalid host URIs", () => {
  assert.equal(
    validateMongoUri("mongodb+srv://user:p%40ss@cluster0.abcde.mongodb.net/unibuzz?retryWrites=true&w=majority"),
    "mongodb+srv://user:p%40ss@cluster0.abcde.mongodb.net/unibuzz?retryWrites=true&w=majority"
  );
  assert.throws(() => validateMongoUri(""), /not configured/i);
  assert.throws(() => validateMongoUri("https://example.com/db"), /mongodb/i);
  assert.throws(() => validateMongoUri("mongodb+srv://user:pass@$0903/unibuzz"), /invalid cluster hostname|malformed/i);
});
