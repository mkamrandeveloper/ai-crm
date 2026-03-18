// app/api/dashboard/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";

export async function GET(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.orgId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const orgId = session.user.orgId; // From session — never from request

    // All aggregations scoped by orgId
    const [
      totalLeads,
      leadsByStatus,
      leadsBySource,
      leadsByCategory,
      recentActivity,
      scoreStats,
      newLeadsThisWeek,
      convertedLeads,
    ] = await Promise.all([
      // Total leads in org
      prisma.lead.count({ where: { orgId } }),

      // Leads grouped by status
      prisma.lead.groupBy({
        by: ["status"],
        where: { orgId },
        _count: { id: true },
      }),

      // Leads grouped by source
      prisma.lead.groupBy({
        by: ["source"],
        where: { orgId },
        _count: { id: true },
      }),

      // Leads grouped by category
      prisma.lead.groupBy({
        by: ["category"],
        where: { orgId },
        _count: { id: true },
      }),

      // Recent activity (last 20 events)
      prisma.activity.findMany({
        where: { orgId },
        orderBy: { createdAt: "desc" },
        take: 20,
        include: {
          lead: { select: { id: true, name: true, email: true } },
        },
      }),

      // Average score
      prisma.lead.aggregate({
        where: { orgId },
        _avg: { score: true },
      }),

      // New leads this week
      prisma.lead.count({
        where: {
          orgId,
          createdAt: {
            gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
          },
        },
      }),

      // Converted leads count
      prisma.lead.count({ where: { orgId, status: "converted" } }),
    ]);

    // Build monthly trend (last 6 months)
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const monthlyLeads = await prisma.lead.findMany({
      where: { orgId, createdAt: { gte: sixMonthsAgo } },
      select: { createdAt: true, status: true },
    });

    const monthlyMap: Record<string, { leads: number; converted: number }> = {};
    for (const lead of monthlyLeads) {
      const month = lead.createdAt.toISOString().slice(0, 7); // "YYYY-MM"
      if (!monthlyMap[month]) monthlyMap[month] = { leads: 0, converted: 0 };
      monthlyMap[month].leads++;
      if (lead.status === "converted") monthlyMap[month].converted++;
    }

    const monthlyTrend = Object.entries(monthlyMap)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([month, data]) => ({
        month: new Date(month + "-01").toLocaleDateString("en-US", {
          month: "short",
          year: "numeric",
        }),
        ...data,
      }));

    // Normalize grouped data to Record format
    const statusMap: Record<string, number> = {};
    for (const row of leadsByStatus) {
      statusMap[row.status] = row._count.id;
    }

    const sourceMap: Record<string, number> = {};
    for (const row of leadsBySource) {
      sourceMap[row.source] = row._count.id;
    }

    const categoryMap: Record<string, number> = {};
    for (const row of leadsByCategory) {
      categoryMap[row.category] = row._count.id;
    }

    const conversionRate =
      totalLeads > 0 ? Math.round((convertedLeads / totalLeads) * 100) : 0;

    return NextResponse.json({
      success: true,
      data: {
        totalLeads,
        newLeadsThisWeek,
        conversionRate,
        avgScore: Math.round(scoreStats._avg.score || 0),
        leadsByStatus: statusMap,
        leadsBySource: sourceMap,
        leadsByCategory: categoryMap,
        recentActivity,
        monthlyTrend,
      },
    });
  } catch (error) {
    console.error("[GET /api/dashboard] Error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch dashboard data" },
      { status: 500 }
    );
  }
}
