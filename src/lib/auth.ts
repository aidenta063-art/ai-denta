import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validation/auth.schema";
import { authConfig } from "@/lib/auth.config";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  providers: [
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? [
          Google({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          }),
        ]
      : []),
    Credentials({
      credentials: {
        email: { label: "Email" },
        password: { label: "Password", type: "password" },
      },
      authorize: async (credentials) => {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const { email, password } = parsed.data;
        const user = await prisma.user.findUnique({ where: { email } });
        if (!user?.passwordHash) return null;

        const isValid = await bcrypt.compare(password, user.passwordHash);
        if (!isValid) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        };
      },
    }),
    // Lets the free-guide (PDF) contact form log its submitter straight
    // in, with no password — but ONLY for an account that form itself
    // just created a moment ago. The form never verifies the submitter
    // actually owns the email they typed, so logging in to a
    // *pre-existing* account on the strength of that alone would let
    // anyone take over any account just by knowing its email — see
    // src/services/free-pdf/free-pdf-lead.service.ts, which only issues
    // a token when `created` is true. The role/passwordHash check below
    // is a second, independent guard against ever completing this sign-in
    // for an existing (and especially a staff/admin or password-protected)
    // account, even if a future caller gets that first check wrong — the
    // token itself is still random, single-use, and short-lived, same
    // shape as a magic-link email token, just delivered via redirect
    // instead of email.
    Credentials({
      id: "free-pdf-auto-login",
      name: "Free Guide",
      credentials: {
        email: { label: "Email" },
        token: { label: "Token" },
      },
      authorize: async (credentials) => {
        const email = typeof credentials?.email === "string" ? credentials.email : null;
        const token = typeof credentials?.token === "string" ? credentials.token : null;
        if (!email || !token) return null;

        const record = await prisma.verificationToken.findUnique({
          where: { identifier_token: { identifier: email, token } },
        });
        if (!record || record.expires < new Date()) return null;

        // Single-use: consume it immediately so it can't be replayed.
        await prisma.verificationToken
          .delete({ where: { identifier_token: { identifier: email, token } } })
          .catch(() => {});

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || user.role !== "CLIENT" || user.passwordHash) return null;

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        };
      },
    }),
  ],
});
