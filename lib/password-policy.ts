/**
 * Rejects passwords that are trivially guessed even though they pass the
 * 8-character minimum: well-known leaked passwords, keyboard runs, one
 * repeated character, or the user's own email name. Kept tiny on purpose
 * (server-only, no big wordlist); the login rate limits handle the rest.
 */
const COMMON = new Set([
  "password", "password1", "password12", "password123", "password1234", "passw0rd", "p@ssw0rd", "p@ssword",
  "12345678", "123456789", "1234567890", "0123456789", "87654321", "11111111", "00000000", "12341234",
  "qwertyui", "qwertyuiop", "qwerty123", "qwerty12", "asdfghjk", "asdfghjkl", "zxcvbnm1", "1q2w3e4r", "1qaz2wsx",
  "iloveyou", "iloveyou1", "sunshine", "princess", "football", "baseball", "superman", "welcome1", "welcome123",
  "letmein1", "trustno1", "abc12345", "abcd1234", "abcdefgh", "admin123", "admin@123", "administrator",
  "changeme", "default1", "secret12", "monkey12", "dragon12", "master12", "computer", "internet",
  "saappuwa", "saappuwa1", "saappuwa123", "saappu123", "srilanka", "srilanka1", "srilanka123", "colombo1", "colombo123",
]);

export function isWeakPassword(password: string, email?: string): boolean {
  const p = password.toLowerCase();
  if (COMMON.has(p)) return true;
  if (/^(.)\1+$/.test(p)) return true; // aaaaaaaa
  // Same password with a trailing digit/symbol run (password!!!, admin@1234…).
  const stem = p.replace(/[\d!@#$%^&*.]+$/, "");
  if (stem.length >= 4 && stem !== p && COMMON.has(stem)) return true;
  if (/^\d+$/.test(p) && isRun(p)) return true; // 23456789
  const local = email?.split("@")[0]?.toLowerCase();
  const localStem = local?.replace(/[\d._-]+$/, "");
  if (local && (p === local || (localStem && localStem.length >= 4 && stem === localStem))) return true; // kamala, kamala2024!
  return false;
}

function isRun(digits: string): boolean {
  let up = true, down = true;
  for (let i = 1; i < digits.length; i++) {
    const d = digits.charCodeAt(i) - digits.charCodeAt(i - 1);
    if (d !== 1 && d !== -9) up = false;
    if (d !== -1 && d !== 9) down = false;
  }
  return up || down;
}
