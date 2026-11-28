import { createFileRoute } from "@tanstack/react-router";

// Razorpay -> CRM webhook. Credits a payment even if the buyer closed the tab before checkout returned.
// Configure in Razorpay Dashboard > Webhooks: URL <your site>/api/public/razorpay-webhook, events payment.captured and order.paid,
// and set the same secret as RAZORPAY_WEBHOOK_SECRET on the server.
export const Route = createFileRoute("/api/public/razorpay-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env["RAZORPAY_WEBHOOK_SECRET"]?.trim();
        if (!secret) return new Response("Webhook not configured", { status: 503 });
        const raw = await request.text();
        const signature = request.headers.get("x-razorpay-signature") ?? "";
        const { verifyWebhookSignature } = await import("@/lib/razorpay.server");
        if (!verifyWebhookSignature(raw, signature, secret))
          return new Response("Invalid signature", { status: 401 });

        let event: {
          event?: string;
          payload?: {
            payment?: {
              entity?: { id?: string; order_id?: string; amount?: number; status?: string };
            };
          };
        };
        try {
          event = JSON.parse(raw);
        } catch {
          return new Response("Bad payload", { status: 400 });
        }
        if (!["payment.captured", "order.paid"].includes(event.event ?? ""))
          return Response.json({ ok: true, ignored: event.event ?? null });

        const payment = event.payload?.payment?.entity;
        if (!payment?.id || !payment.order_id || typeof payment.amount !== "number")
          return new Response("Missing payment", { status: 400 });
        try {
          const { settlePaidOrder } = await import("@/lib/billing.server");
          const result = await settlePaidOrder(payment.order_id, payment.id, payment.amount);
          return Response.json({ ok: true, credited: result.credited });
        } catch (error) {
          const message = error instanceof Error ? error.message : "failed";
          // Unknown order: not ours (shared Razorpay account) — acknowledge so Razorpay stops retrying.
          if (message === "Unknown payment order")
            return Response.json({ ok: true, ignored: "unknown order" });
          console.error("[razorpay-webhook]", message);
          return new Response("Could not process", { status: 500 });
        }
      },
    },
  },
});
