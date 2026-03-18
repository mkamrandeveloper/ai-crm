// app/api/leads/[id]/qualify/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import { qualifyLead } from "@/lib/ai";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.orgId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const orgId = session.user.orgId;

    // Verify lead ownership — both id AND orgId required in WHERE clause
    const lead = await prisma.lead.findFirst({
      where: { id: params.id, orgId }, // ← Tenant isolation enforced
    });

    if (!lead) {
      return NextResponse.json({ success: false, error: "Lead not found" }, { status: 404 });
    }

    // Optional: incoming message from request body (e.g., WhatsApp message)
    const body = await req.json().catch(() => ({}));
    const incomingMessage = body?.message as string | undefined;

    // Run AI qualification
    const qualification = await qualifyLead(
      {
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        source: lead.source,
        notes: lead.notes,
        metadata: lead.metadata as Record<string, any>,
      },
      incomingMessage
    );

    // Persist qualification results — verify ownership first, then update by unique id
    const updated = await prisma.lead.update({
      where: { id: params.id },
      data: {
        score: qualification.score,
        category: qualification.category,
        notes: [lead.notes, `AI Assessment: ${qualification.summary}`]
          .filter(Boolean)
          .join("\n\n"),
      },
    });

    // Log qualification activity (using correct Activity model fields: type + data)
    await prisma.activity.create({
      data: {
        type: "ai_qualified",
        data: {
          score: qualification.score,
          category: qualification.category,
          summary: qualification.summary,
        },
        orgId,
        leadId: params.id,
      },
    });

    return NextResponse.json({
      success: true,
      data: {
        lead: updated,
        qualification,
      },
    });
  } catch (error) {
    console.error("[POST /api/leads/:id/qualify] Error:", error);
    return NextResponse.json(
      { success: false, error: "Qualification failed" },
      { status: 500 }
    );
  }
}
