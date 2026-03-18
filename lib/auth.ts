// lib/auth.ts
import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import prisma from "./prisma";

export const authOptions: NextAuthOptions = {
  session: { strategy: "jwt", maxAge: 30 * 24 * 60 * 60 },
  pages: { signIn: "/login", error: "/login" },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error("Email and password required");
        }
        const user = await prisma.user.findUnique({
          where: { email: credentials.email.toLowerCase() },
        });
        if (!user || !user.password) throw new Error("Invalid credentials");
        const isValid = await bcrypt.compare(credentials.password, user.password);
        if (!isValid) throw new Error("Invalid credentials");
        return { id: user.id, name: user.name, email: user.email, orgId: user.orgId, role: user.role };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.orgId = (user as any).orgId;
        token.role = (user as any).role;
      }
      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id as string;
        session.user.orgId = token.orgId as string;
        session.user.role = token.role as string;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  orgName: string;
}

export async function registerUser(input: RegisterInput) {
  const { name, email, password, orgName } = input;
  const existing = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (existing) return { success: false, error: "Email already registered" };

  const baseSlug = orgName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const slug = `${baseSlug}-${Date.now().toString(36)}`;
  const hashedPassword = await bcrypt.hash(password, 12);

  const result = await prisma.$transaction(async (tx) => {
    const org = await tx.organization.create({
      data: {
        name: orgName, slug,
        settings: { hotThreshold: 70, warmThreshold: 40, whatsappEnabled: false },
      },
    });
    const user = await tx.user.create({
      data: { name, email: email.toLowerCase(), password: hashedPassword, role: "owner", orgId: org.id },
    });
    await tx.workflow.create({
      data: {
        name: "Default Lead Pipeline",
        trigger: "ON_LEAD_CREATED",
        isActive: true,
        orgId: org.id,
        conditions: [],
        actions: [
          { type: "QUALIFY_LEAD", config: {}, delay: 0 },
          { type: "SEND_EMAIL", config: { template: "warm_lead_welcome" }, delay: 300000 },
        ],
      },
    });
    return { org, user };
  });

  return { success: true, userId: result.user.id, orgId: result.org.id };
}
