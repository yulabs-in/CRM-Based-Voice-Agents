import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin as typedAdmin } from "@/lib/supabase-admin.server";
import { getPlan } from "@/lib/pricing";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const supabaseAdmin = typedAdmin as unknown as SupabaseClient<any>;

const ConfirmBody = z.object({
  razorpay_order_id: z.string().min(5).max(100),
  razorpay_payment_id: z.string().min(5).max(100),
  razorpay_signature: z.string().min(10).max(200),
});

function safeJson(obj: unknown): string {
  return JSON.stringify(obj).replace(/</g, "\\u003c");
}

export const Route = createFileRoute("/api/public/mobile-checkout")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const url = new URL(request.url);
          const orderId = (url.searchParams.get("order_id") ?? "").trim();
          if (!/^order_[A-Za-z0-9]+$/.test(orderId)) {
            return new Response("Invalid order_id", { status: 400 });
          }

          const { data: order } = await supabaseAdmin
            .from("payment_orders")
            .select("razorpay_order_id, amount_paise, purpose, plan, status")
            .eq("razorpay_order_id", orderId)
            .maybeSingle();

          if (!order) return new Response("Order not found", { status: 404 });
          if (order.status === "paid") {
            return Response.redirect(`yulabs://billing?paid_order=${encodeURIComponent(orderId)}`, 302);
          }

          const { razorpayKeys } = await import("@/lib/razorpay.server");
          const { keyId } = razorpayKeys();
          const description =
            order.purpose === "plan" ? `${getPlan(order.plan).name} plan` : "Yulabs Call Credits";

          const optionsJson = safeJson({
            key: keyId,
            order_id: order.razorpay_order_id,
            amount: Number(order.amount_paise),
            currency: "INR",
            name: "Yulabs CRM",
            description,
            theme: { color: "#0a0a0a" },
          });

          const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Complete Payment — Yulabs</title>
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #f7f7f4; color: #0a0a0a; display: flex; min-height: 100vh; align-items: center; justify-content: center; padding: 20px; }
    .card { max-width: 380px; width: 100%; background: #fff; border: 1px solid rgba(10,10,10,0.12); border-radius: 20px; padding: 24px; text-align: center; }
    h1 { font-size: 20px; margin: 0 0 8px; }
    p { font-size: 14px; color: #5c5c5c; margin: 0 0 18px; }
    button { background: #0a0a0a; color: #fff; border: 0; border-radius: 999px; padding: 12px 24px; font-weight: 600; font-size: 14px; cursor: pointer; width: 100%; }
  </style>
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
</head>
<body>
  <div class="card">
    <h1 id="title">Opening Razorpay Checkout…</h1>
    <p id="msg">Please complete your UPI, card, or netbanking payment securely.</p>
    <button id="retryBtn" onclick="openPay()" style="display:none">Open Razorpay</button>
  </div>
  <script>
    const opts = ${optionsJson};
    opts.handler = async function (response) {
      document.getElementById('title').textContent = 'Verifying payment…';
      document.getElementById('msg').textContent = 'Adding credits to your workspace wallet.';
      const res = await fetch('/api/public/mobile-checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(response)
      });
      if (res.ok) {
        document.getElementById('title').textContent = 'Payment complete!';
        document.getElementById('msg').textContent = 'Returning to Yulabs CRM…';
        window.location.href = 'yulabs://billing?paid_order=' + encodeURIComponent(response.razorpay_order_id) + '&payment_id=' + encodeURIComponent(response.razorpay_payment_id);
      } else {
        const err = await res.json().catch(() => ({}));
        document.getElementById('title').textContent = 'Verification pending';
        document.getElementById('msg').textContent = err.error || 'Return to the app to refresh your wallet.';
      }
    };
    opts.modal = { ondismiss: function () { document.getElementById('retryBtn').style.display = 'block'; } };
    function openPay() {
      if (!window.Razorpay) {
        document.getElementById('msg').textContent = 'Could not load Razorpay. Check your connection.';
        document.getElementById('retryBtn').style.display = 'block';
        return;
      }
      const rzp = new window.Razorpay(opts);
      rzp.on('payment.failed', function (r) {
        document.getElementById('title').textContent = 'Payment not completed';
        document.getElementById('msg').textContent = (r && r.error && r.error.description) || 'No money was charged.';
        document.getElementById('retryBtn').style.display = 'block';
      });
      rzp.open();
    }
    window.addEventListener('load', openPay);
  </script>
</body>
</html>`;
          return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
        } catch (e) {
          return new Response(e instanceof Error ? e.message : "Could not open checkout", { status: 500 });
        }
      },

      POST: async ({ request }) => {
        try {
          const raw = await request.json().catch(() => null);
          const parsed = ConfirmBody.safeParse(raw);
          if (!parsed.success) {
            return Response.json({ error: "Invalid Razorpay payment payload" }, { status: 400 });
          }
          const { confirmCheckoutPayment } = await import("@/lib/billing.server");
          const result = await confirmCheckoutPayment({
            razorpayOrderId: parsed.data.razorpay_order_id,
            razorpayPaymentId: parsed.data.razorpay_payment_id,
            razorpaySignature: parsed.data.razorpay_signature,
          });
          return Response.json({ ok: true, ...result });
        } catch (e) {
          return Response.json(
            { error: e instanceof Error ? e.message : "Verification failed" },
            { status: 400 },
          );
        }
      },
    },
  },
});
