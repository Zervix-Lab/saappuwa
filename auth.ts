import { randomUUID, createHash } from "node:crypto";
import { MongoDBAdapter } from "@auth/mongodb-adapter";
import NextAuth, { CredentialsSignin } from "next-auth";
import { encode as encodeJwt } from "next-auth/jwt";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { GOOGLE_AUTH, type Role } from "@/lib/constants";
import { connectDB, getMongoClient } from "@/lib/db";
import { burnPasswordCheck, verifyPassword } from "@/lib/password";
import { rateLimit } from "@/lib/rate-limit";
import { User } from "@/models/User";

/**
 * Auth.js v5: Google OR email + password, MongoDB adapter, DATABASE sessions.
 * Database (not JWT) sessions mean role changes (seed-admins, demotion) take
 * effect on the very next request, and a session can be revoked by deleting it.
 * The adapter reuses Mongoose's MongoClient, so there is one connection pool.
 *
 * Email/password: Auth.js only issues JWTs for the Credentials provider, so
 * `jwt.encode` below creates a normal database session instead and returns its
 * token: both kinds of login end up as identical rows in `sessions`.
 */
const adapter = MongoDBAdapter(getMongoClient);
const SESSION_MAX_AGE = 30 * 24 * 60 * 60;

/** Shown on the login form as "too many attempts" (code reaches the server action). */
class TooManyAttempts extends CredentialsSignin {
  code = "rate_limited";
}

const ipHash = (req: Request) =>
  createHash("sha256")
    .update(`${(req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim()}|${process.env.AUTH_SECRET ?? ""}`)
    .digest("base64url")
    .slice(0, 16);

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter,
  session: { strategy: "database", maxAge: SESSION_MAX_AGE, updateAge: 24 * 60 * 60 },
  providers: [
    // An existing email/password account is NOT auto-linked to a Google login
    // with the same email (OAuthAccountNotLinked): password sign-ups aren't
    // email-verified, so auto-linking could hand that account to its creator.
    // Auth.js refuses a credentials-only setup with database sessions ("UnsupportedStrategy"), so while
    // Google is on hold a placeholder OAuth provider keeps the config valid. Nothing links to it and it
    // has no client id, so it can't sign anyone in.
    GOOGLE_AUTH ? Google : { id: "disabled", name: "Disabled", type: "oauth" as const, clientId: "disabled", authorization: "https://invalid.invalid/", token: "https://invalid.invalid/", userinfo: "https://invalid.invalid/" },
    Credentials({
      id: "credentials",
      credentials: { email: {}, password: {} },
      async authorize(credentials, request) {
        const email = typeof credentials?.email === "string" ? credentials.email.trim().toLowerCase().slice(0, 254) : "";
        const password = typeof credentials?.password === "string" ? credentials.password.slice(0, 128) : "";
        if (!email || !password) return null;
        await connectDB();
        // Brute-force guard: per account and per network (hashed IP, never stored raw).
        const [okEmail, okIp] = await Promise.all([rateLimit(`login:${email}`, 10, 900), rateLimit(`login-ip:${ipHash(request)}`, 30, 900)]);
        if (!okEmail || !okIp) throw new TooManyAttempts();
        const user = await User.findOne({ email }).select("+passwordHash name email image").lean();
        if (!user?.passwordHash) {
          await burnPasswordCheck(password); // same timing as a real check
          return null;
        }
        if (!(await verifyPassword(password, user.passwordHash))) return null;
        return { id: String(user._id), name: user.name ?? null, email: user.email, image: user.image ?? null };
      },
    }),
  ],
  pages: { signIn: "/login", error: "/login" },
  trustHost: true,
  callbacks: {
    // Only runs for Credentials logins (database strategy otherwise): mark the token.
    jwt({ token, account }) {
      if (account?.provider === "credentials") token.dbSession = true;
      return token;
    },
    // `user` is the database record (includes our role fields).
    session({ session, user }) {
      const u = user as typeof user & { role?: Role; isSuperAdmin?: boolean; passwordHash?: string };
      session.user.id = u.id;
      // Google proves the email; password accounts must confirm an emailed code first.
      session.user.verified = !u.passwordHash || !!u.emailVerified;
      session.user.role = u.role === "admin" ? "admin" : "seller";
      session.user.isSuperAdmin = u.role === "admin" && u.isSuperAdmin === true;
      return { ...session, user: { id: session.user.id, name: session.user.name, email: session.user.email, image: session.user.image, role: session.user.role, isSuperAdmin: session.user.isSuperAdmin, verified: session.user.verified } };
    },
  },
  jwt: {
    async encode(params) {
      if (params.token?.dbSession && params.token.sub) {
        const sessionToken = randomUUID();
        await adapter.createSession!({ sessionToken, userId: params.token.sub, expires: new Date(Date.now() + SESSION_MAX_AGE * 1000) });
        return sessionToken; // becomes the normal session cookie
      }
      return encodeJwt(params);
    },
  },
  events: {
    // Every new account starts as a seller. Admins are promoted only by
    // scripts/seed-admins.ts — there is deliberately no UI for it.
    async createUser({ user }) {
      if (!user.id) return;
      await connectDB();
      await User.updateOne({ _id: user.id }, { $set: { role: "seller", isSuperAdmin: false, createdAt: new Date() } });
    },
  },
});
