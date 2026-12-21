// Checks and generation for the logins an owner creates for staff. Shared by
// the staff forms (to explain what is missing while typing) and the server
// actions (which re-check everything, since the browser is not trusted).

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72; // bcrypt ignores everything past 72 bytes

export const EMAIL_MESSAGE = "Enter a valid email address, like name@example.com";

// --- Email ------------------------------------------------------------------

const LOCAL_PART = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~.-]+$/;
const DOMAIN_LABEL = /^[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?$/;
const TLD = /^[A-Za-z]{2,}$/;

// The structure only: one "@", a sensible local part, and a dotted domain
// with a real-looking ending. Whether the mailbox exists is not knowable here.
export function isValidEmail(value: string): boolean {
  const email = value.trim();
  if (email.length === 0 || email.length > 254) return false;

  const at = email.indexOf("@");
  if (at < 1 || at !== email.lastIndexOf("@")) return false;

  const local = email.slice(0, at);
  const domain = email.slice(at + 1);

  if (local.length > 64 || !LOCAL_PART.test(local)) return false;
  if (local.startsWith(".") || local.endsWith(".") || local.includes("..")) return false;

  const labels = domain.split(".");
  if (labels.length < 2) return false;
  if (!labels.every((l) => l.length >= 1 && l.length <= 63 && DOMAIN_LABEL.test(l))) return false;
  return TLD.test(labels[labels.length - 1]);
}

// --- Password ---------------------------------------------------------------

export interface PasswordRule {
  id: "length" | "lower" | "upper" | "digit" | "symbol" | "space" | "common";
  label: string;
  test: (password: string) => boolean;
}

// Shown as a checklist under the field, and applied in this order on the
// server: the first failing rule becomes the error message.
export const PASSWORD_RULES: readonly PasswordRule[] = [
  {
    id: "length",
    label: `${PASSWORD_MIN}–${PASSWORD_MAX} characters`,
    test: (p) => p.length >= PASSWORD_MIN && p.length <= PASSWORD_MAX,
  },
  { id: "upper", label: "An uppercase letter", test: (p) => /[A-Z]/.test(p) },
  { id: "lower", label: "A lowercase letter", test: (p) => /[a-z]/.test(p) },
  { id: "digit", label: "A number", test: (p) => /[0-9]/.test(p) },
  { id: "symbol", label: "A symbol, like @ # $ % & *", test: (p) => /[^A-Za-z0-9\s]/.test(p) },
  { id: "space", label: "No spaces", test: (p) => !/\s/.test(p) },
  {
    id: "common",
    label: "Not an obvious word or sequence",
    test: (p) => !/password|qwerty|12345|abcde|letmein|welcome/i.test(p),
  },
];

export function passwordProblems(password: string): PasswordRule[] {
  return PASSWORD_RULES.filter((rule) => !rule.test(password));
}

export function isStrongPassword(password: string): boolean {
  return passwordProblems(password).length === 0;
}

// One sentence for the first thing wrong, or null when the password is fine.
export function passwordError(password: string): string | null {
  const first = passwordProblems(password)[0];
  if (!first) return null;
  switch (first.id) {
    case "length":
      return password.length > PASSWORD_MAX
        ? "Password is too long"
        : `Password must be at least ${PASSWORD_MIN} characters`;
    case "upper":
      return "Password needs an uppercase letter";
    case "lower":
      return "Password needs a lowercase letter";
    case "digit":
      return "Password needs a number";
    case "symbol":
      return "Password needs a symbol, like @ # $ % & *";
    case "space":
      return "Password cannot contain spaces";
    default:
      return "Password is too easy to guess";
  }
}

// Unambiguous characters only, so a password read out loud at the counter
// survives the trip. Always satisfies every rule above.
const UPPER = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const LOWER = "abcdefghjkmnpqrstuvwxyz";
const DIGITS = "23456789";
const SYMBOLS = "@#$%&*?!";

function randomIndex(max: number): number {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return buf[0] % max;
}

export function generateStrongPassword(length = 12): string {
  const pools = [UPPER, LOWER, DIGITS, SYMBOLS];
  const all = pools.join("");
  const chars = pools.map((pool) => pool[randomIndex(pool.length)]);
  while (chars.length < length) chars.push(all[randomIndex(all.length)]);
  // Fisher–Yates, so the guaranteed characters are not always at the front.
  for (let i = chars.length - 1; i > 0; i--) {
    const j = randomIndex(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  const password = chars.join("");
  // Vanishingly rare: a generated string that trips the "obvious word" rule.
  return isStrongPassword(password) ? password : generateStrongPassword(length);
}
