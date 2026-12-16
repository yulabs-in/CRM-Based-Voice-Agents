import { createFileRoute } from "@tanstack/react-router";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database } from "@/integrations/supabase/types";
import { asApp } from "@/lib/supabase";
import { findVoice, PREVIEW_TEXT } from "@/lib/voices";
import { supabaseAdmin } from "@/lib/supabase-admin.server";

const BridgeSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("preview_voice"),
    payload: z.object({
      voiceId: z.string().min(2).max(80),
      languageCode: z.string().regex(/^[a-z]{2}-IN$/),
    }),
  }),
  z.object({
    action: z.literal("start_call"),
    payload: z.object({
      organizationId: z.string().uuid(),
      agentId: z.string().uuid(),
      phone: z.string().trim().min(8).max(40),
      contactId: z.string().uuid().optional().nullable(),
      customerName: z.string().trim().max(120).optional().nullable(),
      consentConfirmed: z.literal(true),
    }),
  }),
  z.object({
    action: z.literal("billing_overview"),
    payload: z.object({
      organizationId: z.string().uuid(),
    }),
  }),
  z.object({
    action: z.literal("create_checkout_order"),
    payload: z.object({
      organizationId: z.string().uuid(),
      purpose: z.enum(["topup", "plan"]),
      rupees: z.number().optional(),
      plan: z.enum(["starter", "pro", "business"]).optional(),
    }),
  }),
  z.object({
    action: z.literal("confirm_checkout_payment"),
    payload: z.object({
      organizationId: z.string().uuid(),
      razorpayOrderId: z.string().min(5).max(100),
      razorpayPaymentId: z.string().min(5).max(100),
      razorpaySignature: z.string().min(10).max(200),
    }),
  }),
]);

function jsonRes(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

async function authenticateBearer(request: Request) {
  const SUPABASE_URL = process.env["SUPABASE_URL"];
  const SUPABASE_PUBLISHABLE_KEY = process.env["SUPABASE_PUBLISHABLE_KEY"];
  if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
    throw new Error("Missing Supabase environment variables");
  }
  const auth = request.headers.get("authorization") || "";
  if (!auth.startsWith("Bearer ")) return null;
  const token = auth.slice(7).trim();
  if (token.split(".").length !== 3) return null;

  const client = createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    global: {
      headers: {
        apikey: SUPABASE_PUBLISHABLE_KEY,
        Authorization: `Bearer ${token}`,
      },
    },
    auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await client.auth.getClaims(token);
  if (error || !data?.claims?.sub) return null;
  return { supabase: asApp(client), userId: data.claims.sub };
}

export const Route = createFileRoute("/api/mobile/bridge")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const auth = await authenticateBearer(request);
          if (!auth) return jsonRes({ error: "Unauthorized" }, 401);

          const raw = await request.json().catch(() => null);
          const parsed = BridgeSchema.safeParse(raw);
          if (!parsed.success) {
            return jsonRes({ error: parsed.error.issues[0]?.message || "Invalid request" }, 400);
          }

          if (parsed.data.action === "preview_voice") {
            const { voiceId, languageCode } = parsed.data.payload;
            const voice = findVoice(voiceId);
            if (!voice) return jsonRes({ error: "Unknown voice" }, 400);
            if (!voice.languages.includes(languageCode)) {
              return jsonRes({ error: "Voice does not support that language" }, 400);
            }
            const bucket = supabaseAdmin.storage.from("voice-previews");
            const path = `${voice.model.replace(":", "-")}/${languageCode}/${voice.id}.mp3`;
            const publicUrl = bucket.getPublicUrl(path).data.publicUrl;
            const stored = await fetch(publicUrl, { method: "HEAD" }).catch(() => null);
            if (stored?.ok) return jsonRes({ data: { url: publicUrl, cached: true } });

            const key = process.env["SARVAM_PLATFORM_API_KEY"]?.trim() || process.env["SARVAM_API_KEY"]?.trim();
            if (!key) return jsonRes({ error: "Voice previews need SARVAM_PLATFORM_API_KEY" }, 503);

            const text = PREVIEW_TEXT[languageCode] || PREVIEW_TEXT["en-IN"]!;
            const tts = await fetch("https://api.sarvam.ai/text-to-speech", {
              method: "POST",
              headers: { "Content-Type": "application/json", "api-subscription-key": key },
              body: JSON.stringify({
                text,
                target_language_code: languageCode,
                language_code: languageCode,
                speaker: voice.id,
                model: voice.model,
                output_audio_codec: "mp3",
                speech_sample_rate: 24000,
              }),
            });
            const ttsBody = (await tts.json().catch(() => null)) as { audios?: string[] } | null;
            const base64 = ttsBody?.audios?.[0];
            if (!tts.ok || !base64) return jsonRes({ error: "Could not synthesize preview" }, 502);
            return jsonRes({ data: { url: `data:audio/mpeg;base64,${base64}`, cached: false } });
          }

          const orgId = parsed.data.payload.organizationId;
          const { data: membership } = await auth.supabase
            .from("memberships")
            .select("role")
            .eq("organization_id", orgId)
            .eq("user_id", auth.userId)
            .maybeSingle();

          if (!membership) return jsonRes({ error: "Forbidden" }, 403);

          if (parsed.data.action === "billing_overview") {
            const { loadOrgBilling } = await import("@/lib/billing.server");
            const { isRazorpayConfigured } = await import("@/lib/razorpay.server");
            const billing = await loadOrgBilling(orgId);
            return jsonRes({
              data: {
                ...billing,
                paymentsConfigured: isRazorpayConfigured(),
                canManage: ["owner", "admin"].includes(membership.role),
              },
            });
          }

          if (parsed.data.action === "create_checkout_order") {
            if (!["owner", "admin"].includes(membership.role)) {
              return jsonRes({ error: "Only organization owners or admins can add credits" }, 403);
            }
            const { createCheckoutPaymentOrder } = await import("@/lib/billing.server");
            const order = await createCheckoutPaymentOrder({
              organizationId: orgId,
              userId: auth.userId,
              purpose: parsed.data.payload.purpose,
              rupees: parsed.data.payload.rupees,
              plan: parsed.data.payload.plan,
            });
            const origin = new URL(request.url).origin;
            const checkoutUrl = `${origin}/api/public/mobile-checkout?order_id=${encodeURIComponent(order.orderId)}`;
            return jsonRes({ data: { ...order, checkoutUrl } });
          }

          if (parsed.data.action === "confirm_checkout_payment") {
            if (!["owner", "admin"].includes(membership.role)) {
              return jsonRes({ error: "Only organization owners or admins can confirm billing" }, 403);
            }
            const { confirmCheckoutPayment } = await import("@/lib/billing.server");
            const result = await confirmCheckoutPayment({
              organizationId: orgId,
              razorpayOrderId: parsed.data.payload.razorpayOrderId,
              razorpayPaymentId: parsed.data.payload.razorpayPaymentId,
              razorpaySignature: parsed.data.payload.razorpaySignature,
            });
            return jsonRes({ data: result });
          }

          if (parsed.data.action === "start_call") {
            const allowedRoles = [
              "owner",
              "admin",
              "sales_manager",
              "team_lead",
              "sales_rep",
              "voice_manager",
              "support_agent",
            ];
            if (!allowedRoles.includes(membership.role)) {
              return jsonRes({ error: "You do not have permission to place calls" }, 403);
            }
            const { placeOutboundCall } = await import("@/lib/api/calls.server");
            const origin = new URL(request.url).origin;
            const p = parsed.data.payload;
            const result = await placeOutboundCall(
              orgId,
              {
                phone: p.phone,
                agent_id: p.agentId,
                contact_id: p.contactId ?? null,
                variables: p.customerName ? { customer_name: p.customerName } : undefined,
                consent_confirmed: true,
              },
              origin,
            );
            return jsonRes({ data: result }, 201);
          }

          return jsonRes({ error: "Unsupported action" }, 400);
        } catch (err) {
          const message = err instanceof Error ? err.message : "Server error";
          return jsonRes({ error: message }, 400);
        }
      },
    },
  },
});
