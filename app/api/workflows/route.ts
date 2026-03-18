// app/api/workflows/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

const CreateWorkflowSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  trigger: z.enum(["ON_LEAD_CREATED", "ON_STATUS_CHANGED", "ON_SCORE_UPDATED"]),
  steps: z.array(z.record(z.unknown())).min(1).max(20),
  isActive: z.boolean().default(true),
});

export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.orgId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  const workflows = await prisma.workflow.findMany({ where: { orgId: session.user.orgId }, orderBy: { createdAt: "desc" } });
  return NextResponse.json({ success: true, data: workflows });
}

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.orgId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    const orgId = session.user.orgId;
    const body = await req.json();
    const parsed = CreateWorkflowSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ success: false, error: parsed.error.issues[0].message }, { status: 400 });
    const workflow = await prisma.workflow.create({ data: { ...parsed.data, orgId } });
    return NextResponse.json({ success: true, data: workflow }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ success: false, error: "Failed to create workflow" }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.orgId) return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    const orgId = session.user.orgId;
    const { id, ...updates } = await req.json();
    if (!id) return NextResponse.json({ success: false, error: "id required" }, { status: 400 });
    const existing = await prisma.workflow.findFirst({ where: { id, orgId } });
    if (!existing) return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
    const workflow = await prisma.workflow.update({ where: { id }, data: updates });
    return NextResponse.json({ success: true, data: workflow });
  } catch (error) {
    return NextResponse.json({ success: false, error: "Failed to update" }, { status: 500 });
  }
}
