const EMAIL_PATTERN = /^[A-Z0-9](?:[A-Z0-9.!#$%&'*+/=?^_`{|}~-]{0,62}[A-Z0-9])?@(?:[A-Z0-9](?:[A-Z0-9-]{0,61}[A-Z0-9])?\.)+[A-Z]{2,63}$/i;
const COLLEGE_REGISTRATION_NUMBER_PATTERN = /^[0-9]{8,}$/;

export function normalizeEmail(value) {
  return typeof value === "string" ? value.trim().toLowerCase() : "";
}

export function isValidEmail(value) {
  if (typeof value !== "string") return false;
  const email = normalizeEmail(value);
  if (email.length > 254) return false;
  const [localPart] = email.split("@");
  return Boolean(localPart && localPart.length <= 64 && !localPart.includes("..") && EMAIL_PATTERN.test(email));
}

export function isValidPassword(value) {
  return typeof value === "string" && value.length >= 8 && /[^A-Za-z0-9\s]/.test(value);
}

export function isValidCollegeRegistrationNumber(value) {
  return typeof value === "string" && COLLEGE_REGISTRATION_NUMBER_PATTERN.test(value);
}

export function isSafeAssetUrl(value) {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith("/")) return !trimmed.startsWith("//");
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function getLoginIdentityQuery(identifier) {
  if (typeof identifier !== "string") return null;
  const trimmedIdentifier = identifier.trim();
  if (!trimmedIdentifier) return null;

  const normalizedEmail = normalizeEmail(trimmedIdentifier);
  if (isValidEmail(normalizedEmail)) return { email: normalizedEmail };
  if (isValidCollegeRegistrationNumber(trimmedIdentifier)) {
    return { collegeRegistrationNumber: trimmedIdentifier };
  }

  // Keep accepting legacy username-based sessions for existing clients.
  return { username: normalizedEmail };
}
