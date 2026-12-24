import type { DefaultSession } from "next-auth";
import type { Role } from "@/lib/constants";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
      isSuperAdmin: boolean;
      /** Google accounts, or email/password accounts that confirmed their email code. */
      verified: boolean;
    } & DefaultSession["user"];
  }
  interface User {
    role?: Role;
    isSuperAdmin?: boolean;
  }
}
