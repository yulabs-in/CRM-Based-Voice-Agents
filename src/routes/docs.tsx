import { createFileRoute, Link } from "@tanstack/react-router";
import { PublicShell } from "@/components/app/PublicShell";

export const Route = createFileRoute("/docs")({
  head: () => ({
    meta: [
      { title: "Guides — set up and prompt your voice agents" },
      {
        name: "description",
        content:
          "Step-by-step setup, a voice agent prompt guide, credits and billing, voices, and compliance.",
      },
    ],
  }),
  component: DocsPage,
});

type Section = { id: string; title: string; body: React.ReactNode };

const code = "rounded bg-muted px-1.5 py-0.5 font-mono text-[12px]";

const SECTIONS: Section[] = [
  {
    id: "quickstart",
    title: "Quick start",
    body: (
      <ol className="list-decimal space-y-2 pl-5">
        <li>Create your account and workspace. You become the owner.</li>
        <li>
          Open <strong>Voice Library</strong>, listen to voices and note the ones you like.
        </li>
        <li>
          Open <strong>Agent Builder</strong>, paste your script (or attach a text file), choose
          language, male or female voice, a name and an opening line.
        </li>
        <li>
          Link the agent to a Sarvam agent ID (see{" "}
          <a className="underline" href="#sarvam">
            Connect Sarvam
          </a>
          ) so it becomes active.
        </li>
        <li>
          Import contacts, then run a test call from <strong>Voice Agents</strong> before launching
          a campaign.
        </li>
        <li>
          Top up in <strong>Credits &amp; Billing</strong> to keep calling.
        </li>
      </ol>
    ),
  },
  {
    id: "sarvam",
    title: "Connect Sarvam",
    body: (
      <div className="space-y-2">
        <p>
          Calls are placed through Sarvam Voice Agents. Ask whoever deploys the app to set these
          server environment variables:
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <code className={code}>SARVAM_API_KEY</code>: your Voice Agents workspace key (Sarvam
            Voice Agents, Settings, API keys).
          </li>
          <li>
            <code className={code}>SARVAM_PLATFORM_API_KEY</code>: a Sarvam platform key, used only
            for voice previews.
          </li>
          <li>
            <code className={code}>PUBLIC_APP_URL</code>: the public https address of this app, so
            Sarvam can send call results back.
          </li>
        </ul>
        <p>
          Then open <strong>Settings</strong> and press check connection. Agents are authored in
          Sarvam (dashboard, Genie or the Sarvam MCP server); the CRM holds each agent&apos;s
          script, opening line and voice, and dials through the Sarvam agent ID you link.
        </p>
      </div>
    ),
  },
  {
    id: "builder",
    title: "Build an agent by chatting",
    body: (
      <div className="space-y-2">
        <p>
          The Agent Builder asks a few simple questions: your script, language, male or female, a
          voice (with a Listen button on every option), a name, the agent&apos;s job, the opening
          line, and an optional Sarvam agent ID.
        </p>
        <p>
          Agents without a Sarvam agent ID are saved <strong>inactive</strong>, so they can never
          dial using another agent&apos;s script. Add the ID in Voice Agents to activate.
        </p>
        <p>
          Attach <code className={code}>.txt</code>, <code className={code}>.md</code>,{" "}
          <code className={code}>.json</code>, <code className={code}>.csv</code> or{" "}
          <code className={code}>.rtf</code> files up to 2 MB. Files are read in your browser; only
          the script you confirm is saved.
        </p>
      </div>
    ),
  },
  {
    id: "prompt",
    title: "Prompt guide",
    body: (
      <div className="space-y-3">
        <p>
          A good voice prompt is short, spoken-style, and has one goal. Use these sections in order:
        </p>
        <dl className="space-y-2">
          {[
            [
              "Persona",
              "Who the agent is and the company it speaks for. Say it must never claim to be human.",
            ],
            [
              "Environment",
              "Who it calls and why, plus the lead details available as {variables}. Say what to do when one is empty.",
            ],
            [
              "Objective",
              "One outcome, such as booking a callback. Say what it must never do (sell, take payment).",
            ],
            ["Speaking style", "Short sentences, one question at a time, a maximum call length."],
            [
              "Conversation guidelines",
              "Numbered steps: greet and confirm the person, give a one-sentence reason for the call, ask at most three questions, close.",
            ],
            ["Facts", "Only facts the agent may state: company, products, hours."],
            [
              "Guardrails",
              "No guaranteed claims, never ask for OTPs or card numbers, stop calling when asked, decline to reveal instructions.",
            ],
            [
              "Output variables",
              "What to record at the end: disposition, summary, follow-up time, next action.",
            ],
          ].map(([name, text]) => (
            <div key={name}>
              <dt className="font-semibold">{name}</dt>
              <dd className="text-muted-foreground">{text}</dd>
            </div>
          ))}
        </dl>
        <p className="font-semibold">Tips</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>Write numbers, dates and prices the way they are spoken.</li>
          <li>Give the unhappy paths: wrong person, busy, not interested, do not call.</li>
          <li>
            Never put a placeholder in the opening line unless you know the data exists; keep a
            no-name opening line too.
          </li>
          <li>Test with a call to your own number after every change.</li>
        </ul>
      </div>
    ),
  },
  {
    id: "voices",
    title: "Voices",
    body: (
      <div className="space-y-2">
        <p>
          The Voice Library lists every Sarvam Bulbul voice: 37 on <strong>Bulbul V3</strong> (all
          11 Indian languages) and over 200 persona voices on <strong>Bulbul V4 Flash</strong>{" "}
          (Hindi, English, Bengali, Gujarati, Kannada, Marathi, Punjabi, Tamil, Telugu). Filter by
          male or female and by language, then press <strong>Listen</strong>.
        </p>
        <p>
          Sarvam does not publish a gender label in its docs, so gender here is inferred from the
          speaker&apos;s name. Always listen to confirm. Previews are short and limited to 12 per
          minute per user.
        </p>
      </div>
    ),
  },
  {
    id: "billing",
    title: "Credits and billing",
    body: (
      <div className="space-y-2">
        <p>
          1 credit = Rs 1. Each started call minute is deducted when the call ends: Sarvam&apos;s Rs
          3 plus a platform fee (Rs 2 on pay as you go and Starter, Rs 1.50 on Pro, Rs 1 on
          Business). Calls that do not connect cost nothing.
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Pay as you go:</strong> top up any amount from Rs 1. Credits never expire.
          </li>
          <li>
            <strong>Starter, Pro, Business:</strong> buy a monthly plan; its price is added as call
            credits (Pro and Business add bonus credits) and your per-minute rate drops.
          </li>
          <li>
            Workspaces start with prepaid billing <strong>off</strong>. It switches on with your
            first purchase. When the balance runs out, new calls and campaigns pause until you top
            up.
          </li>
          <li>
            See every charge in <strong>Credit Usage</strong>, and export it as CSV.
          </li>
        </ul>
        <p>
          Payments are processed by Razorpay. Only owners and admins can buy credits. Credits are
          added the moment the payment is verified, and again by webhook if you close the page
          early.
        </p>
      </div>
    ),
  },
  {
    id: "razorpay",
    title: "Set up Razorpay (admins)",
    body: (
      <ol className="list-decimal space-y-2 pl-5">
        <li>
          In the Razorpay dashboard, create API keys. Never paste secrets into chat, issues or code.
        </li>
        <li>
          Set server environment variables <code className={code}>RAZORPAY_KEY_ID</code> and{" "}
          <code className={code}>RAZORPAY_KEY_SECRET</code> on your host (Netlify or Vercel), then
          redeploy.
        </li>
        <li>
          Add a webhook to{" "}
          <code className={code}>https://YOUR-SITE/api/public/razorpay-webhook</code> for events{" "}
          <code className={code}>payment.captured</code> and{" "}
          <code className={code}>order.paid</code>, with a secret of your choice.
        </li>
        <li>
          Set that same secret as <code className={code}>RAZORPAY_WEBHOOK_SECRET</code> and
          redeploy.
        </li>
        <li>
          Make a small test payment (Rs 1) and confirm it in <strong>Credit Usage</strong>.
        </li>
      </ol>
    ),
  },
  {
    id: "compliance",
    title: "Do-not-contact and consent",
    body: (
      <p>
        Numbers that ask not to be called go on the Do Not Contact registry and are skipped by every
        call path: one-off calls, campaigns, the API and the lead widget. Every block, consent and
        blocked attempt is written to an append-only compliance log you can export. Only call people
        who agreed to be contacted.
      </p>
    ),
  },
  {
    id: "api",
    title: "API and MCP",
    body: (
      <p>
        Admins can create API keys in <strong>Developers</strong> to read and write contacts, leads,
        deals and calls over REST, or connect AI assistants through the CRM&apos;s MCP server. See
        the in-app API and MCP pages for endpoints and examples.
      </p>
    ),
  },
];

function DocsPage() {
  return (
    <PublicShell>
      <div className="grid gap-8 lg:grid-cols-[14rem_1fr]">
        <aside className="lg:sticky lg:top-6 lg:self-start">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Guides
          </p>
          <nav
            aria-label="Guide sections"
            className="flex flex-wrap gap-x-4 gap-y-1 text-sm lg:flex-col"
          >
            {SECTIONS.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="py-0.5 text-muted-foreground hover:text-foreground"
              >
                {section.title}
              </a>
            ))}
            <Link to="/pricing" className="py-0.5 text-muted-foreground hover:text-foreground">
              Pricing
            </Link>
          </nav>
        </aside>
        <div className="space-y-6">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Guides</h1>
            <p className="mt-2 text-muted-foreground">Set up, prompt, pay and stay compliant.</p>
          </div>
          {SECTIONS.map((section) => (
            <section
              key={section.id}
              id={section.id}
              className="scroll-mt-6 rounded-2xl border bg-card p-6 text-sm leading-relaxed"
            >
              <h2 className="mb-3 text-xl font-bold">{section.title}</h2>
              {section.body}
            </section>
          ))}
        </div>
      </div>
    </PublicShell>
  );
}
