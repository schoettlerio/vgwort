import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { DrizzleAdapter } from "@auth/drizzle-adapter";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

import {
  accounts,
  getDb,
  hasDatabase,
  users,
  verificationTokens,
} from "@/lib/db";
import { emailTemplates, sendEmail } from "@/lib/email";
import { checkRateLimit, RATE_LIMITS } from "@/lib/rate-limit";

const db = hasDatabase() ? getDb() : null;

const emailProvider = db
  ? ({
      id: "resend",
      type: "email" as const,
      name: "Email",
      from: process.env.EMAIL_FROM ?? "Zaehlmarke.de <noreply@zaehlmarke.de>",
      maxAge: 15 * 60,
      async sendVerificationRequest({
        identifier: email,
        url,
      }: {
        identifier: string;
        url: string;
      }) {
        await sendEmail({ to: email, ...emailTemplates.magicLink(url) });
      },
    } as const)
  : null;

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: db
    ? DrizzleAdapter(db, {
        usersTable: users,
        accountsTable: accounts,
        verificationTokensTable: verificationTokens,
      })
    : undefined,
  providers: [
    Credentials({
      id: "credentials",
      name: "Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!db) return null;

        const email =
          typeof credentials?.email === "string"
            ? credentials.email.trim().toLowerCase()
            : "";
        const password =
          typeof credentials?.password === "string"
            ? credentials.password
            : "";

        if (!email || !password) return null;

        // Throttle per account so credential stuffing against a single user
        // runs out of attempts long before it finds the password.
        const limited = await checkRateLimit(
          `login:${email}`,
          RATE_LIMITS.login,
        );
        if (!limited.allowed) return null;

        const user = await db.query.users.findFirst({
          where: eq(users.email, email),
        });

        if (!user?.passwordHash) return null;
        if (!user.emailVerified) return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        return {
          id: user.id,
          email: user.email,
          name: user.name ?? undefined,
        };
      },
    }),
    ...(emailProvider ? [emailProvider] : []),
  ],
  pages: {
    signIn: "/login",
    verifyRequest: "/login/verify",
  },
  callbacks: {
    async session({ session, token }) {
      if (session.user && token.sub) {
        session.user.id = token.sub;
      }
      return session;
    },
    jwt({ token, user }) {
      if (user) {
        token.sub = user.id;
      }
      return token;
    },
  },
  session: { strategy: "jwt" },
  secret: process.env.AUTH_SECRET,
  trustHost: true,
});
