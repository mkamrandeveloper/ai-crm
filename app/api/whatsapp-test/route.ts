// app/api/whatsapp-test/route.ts
// End-to-end test route for WhatsApp provider abstraction layer
// Run: curl -X POST http://localhost:3000/api/whatsapp-test -H "Content-Type: application/json" -d '{"to":"+14155551234","body":"Hello from mock!"}'

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/auth";
import { sendWhatsAppMessage, getActiveProvider } from "@/lib/whatsapp";

const TestSchema = z.object({
  to: z.string().min(7, "Phone number required"),
  body: z.string().min(1, "Message body required").max(4096),
  leadId: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.orgId) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = TestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0].message },
        { status: 400 }
      );
    }

    const providerName = getActiveProvider();
    const result = await sendWhatsAppMessage({ to: parsed.data.to, body: parsed.data.body });

    return NextResponse.json({
      success: result.success,
      data: {
        provider: result.provider,
        externalId: result.messageId,
        activeProviderName: providerName,
        configuredProvider: process.env.WHATSAPP_PROVIDER || "mock",
        message: result.success
          ? `Message sent via ${result.provider}`
          : `Failed: ${result.error}`,
      },
    });
  } catch (error) {
    const err = error as Error;
    return NextResponse.json(
      { success: false, error: err.message },
      { status: 500 }
    );
  }
}

export async function GET() {
  const providerName = getActiveProvider();
  return NextResponse.json({
    success: true,
    data: {
      activeProvider: providerName,
      configuredProvider: process.env.WHATSAPP_PROVIDER || "mock",
      availableProviders: ["mock", "twilio", "meta", "baileys"],
    },
  });
}
