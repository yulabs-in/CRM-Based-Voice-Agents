import type { ReactNode } from "react";

export type DocBlock =
  | { t: "h2"; id: string; text: string }
  | { t: "h3"; text: string }
  | { t: "p"; text: ReactNode }
  | { t: "ul" | "ol"; items: ReactNode[] }
  | { t: "note"; kind: "note" | "tip" | "warning"; title?: string; text: ReactNode }
  | { t: "code"; lang: string; code: string }
  | { t: "table"; head: string[]; rows: ReactNode[][] }
  | { t: "steps"; items: { title: string; body: ReactNode }[] };

export type DocPage = {
  slug: string;
  group: string;
  title: string;
  description: string;
  blocks: DocBlock[];
};

const c = (text: string) => (
  <code className="rounded bg-muted px-1.5 py-0.5 font-mono text-[12px]">{text}</code>
);

export const DOC_PAGES: DocPage[] = [
  {
    slug: "introduction",
    group: "Get started",
    title: "Introduction",
    description: "What the platform does and how the pieces fit together.",
    blocks: [
      {
        t: "p",
        text: "This platform combines a CRM with AI voice agents. Agents place and answer phone calls in Indian languages, capture what the customer said, and write the outcome straight into your leads, deals, tasks and meetings.",
      },
      { t: "h2", id: "how-it-works", text: "How it works" },
      {
        t: "steps",
        items: [
          {
            title: "Build an agent",
            body: "Describe the job in a script, choose a language and a voice, and give the agent an opening line.",
          },
          {
            title: "Test it",
            body: "Place a test call to your own phone before any customer hears it.",
          },
          {
            title: "Call your contacts",
            body: "Import contacts, then run a campaign or place one-off calls from the CRM.",
          },
          {
            title: "Review outcomes",
            body: "Transcripts, recordings, summaries and next steps land on each contact automatically.",
          },
          {
            title: "Pay for what you use",
            body: "Calls are paid from prepaid credits, billed per started minute.",
          },
        ],
      },
      { t: "h2", id: "core-concepts", text: "Core concepts" },
      {
        t: "table",
        head: ["Concept", "What it is"],
        rows: [
          ["Agent", "A voice persona with a script, language, voice and opening line."],
          ["Campaign", "A batch of calls from one agent to a list of contacts."],
          [
            "Credits",
            "Prepaid balance in rupees. Each started call minute is deducted when the call ends.",
          ],
          [
            "Outcome",
            "What happened on the call: interested, callback, wrong person, do not call and so on.",
          ],
          ["Do-not-contact", "A registry of numbers that must never be called again."],
        ],
      },
      {
        t: "note",
        kind: "tip",
        text: (
          <>
            New here? Follow the{" "}
            <a className="underline" href="/docs/quickstart">
              Quickstart
            </a>{" "}
            to place your first call in about ten minutes.
          </>
        ),
      },
    ],
  },
  {
    slug: "quickstart",
    group: "Get started",
    title: "Quickstart",
    description: "Create an agent, test it and top up credits.",
    blocks: [
      {
        t: "steps",
        items: [
          {
            title: "Create your workspace",
            body: "Sign up and create a workspace. You become the owner and can invite your team.",
          },
          {
            title: "Pick a voice",
            body: (
              <>
                Open <strong>Voice Library</strong>, filter by male or female and language, and
                press <strong>Listen</strong> on a few voices.
              </>
            ),
          },
          {
            title: "Build the agent",
            body: (
              <>
                Open <strong>Agent Builder</strong>, send your script (or attach a text file), and
                answer a few questions: language, male or female voice, name, job and opening line.
              </>
            ),
          },
          {
            title: "Link the agent",
            body: "Add the voice engine agent ID so the agent can place calls. Until then it stays inactive, which keeps it from calling with another agent's script.",
          },
          {
            title: "Import contacts",
            body: (
              <>
                Add contacts in <strong>Contacts</strong> or import a CSV in{" "}
                <strong>Projects</strong>.
              </>
            ),
          },
          {
            title: "Place a test call",
            body: (
              <>
                From <strong>Voice Agents</strong>, call your own number and listen to the whole
                flow.
              </>
            ),
          },
          {
            title: "Top up credits",
            body: (
              <>
                Open <strong>Credits &amp; Billing</strong>, choose a plan or add any amount from Rs
                1.
              </>
            ),
          },
        ],
      },
      {
        t: "note",
        kind: "warning",
        title: "Consent",
        text: "Only call people who agreed to be contacted. Numbers that ask to stop are blocked automatically.",
      },
    ],
  },
  {
    slug: "agent-builder",
    group: "Build agents",
    title: "Build an agent by chatting",
    description: "Turn a script into a working agent in a few questions.",
    blocks: [
      {
        t: "p",
        text: "The Agent Builder is a chat. You send your material, and it asks only what it still needs.",
      },
      { t: "h2", id: "what-to-send", text: "What to send" },
      {
        t: "ul",
        items: [
          "Paste your script, FAQs, pricing or a plain description of the job.",
          <>
            Or attach a file: {c(".txt")}, {c(".md")}, {c(".json")}, {c(".csv")} or {c(".rtf")}, up
            to 2 MB.
          </>,
          "Files are read in your browser. Only the script you confirm is saved.",
        ],
      },
      { t: "h2", id: "questions", text: "The questions it asks" },
      {
        t: "ol",
        items: [
          "Language (it suggests one from your script).",
          "Male or female voice.",
          "A voice, from a short list with a Listen button on each.",
          "The agent's name.",
          "The agent's main job: sales, support, reminders, surveys or collections.",
          "The opening line (it proposes one from your script).",
          "Optional: the voice engine agent ID if you already created the agent there.",
        ],
      },
      {
        t: "note",
        kind: "note",
        title: "Inactive until linked",
        text: "Agents without an agent ID are saved as inactive. Open the agent in Voice Agents and add the ID to activate it.",
      },
    ],
  },
  {
    slug: "prompt-guide",
    group: "Build agents",
    title: "Prompt guide",
    description: "Write scripts that sound right on a real call.",
    blocks: [
      {
        t: "p",
        text: "A good voice prompt is short, written the way people speak, and has one goal. Use these sections in order.",
      },
      { t: "h2", id: "structure", text: "Recommended structure" },
      {
        t: "table",
        head: ["Section", "What to write"],
        rows: [
          [
            "Persona",
            "Who the agent is and the company it speaks for. It must never claim to be human.",
          ],
          ["Environment", "Who it calls and why, plus the lead details available as variables."],
          ["Objective", "One outcome, such as booking a callback. State what it must never do."],
          ["Speaking style", "Short sentences, one question at a time, a maximum call length."],
          [
            "Conversation guidelines",
            "Numbered steps: greet, confirm the person, one-sentence reason, at most three questions, close.",
          ],
          ["Facts", "Only facts the agent may state: company, products, hours."],
          [
            "Guardrails",
            "No guaranteed claims, never ask for OTPs or card numbers, stop calling when asked.",
          ],
          [
            "Output variables",
            "What to record at the end: disposition, summary, follow-up time, next action.",
          ],
        ],
      },
      { t: "h2", id: "example", text: "Example" },
      {
        t: "code",
        lang: "text",
        code: `Persona
You are the AI calling assistant for Acme Insurance. Never claim to be human.

Objective
Find out what the customer needs and book a callback with a licensed advisor. Never take payment on the call.

Speaking style
Short sentences. One question at a time. The whole call stays under three minutes.

Guardrails
If the person asks you to stop calling, say the calls will stop, thank them and end the call.`,
      },
      { t: "h2", id: "tips", text: "Tips" },
      {
        t: "ul",
        items: [
          "Write numbers, dates and prices the way they are spoken.",
          "Cover the unhappy paths: wrong person, busy, not interested, do not call.",
          "Keep a second opening line for when the name is unknown.",
          "Test with a call to your own number after every change.",
        ],
      },
    ],
  },
  {
    slug: "variables",
    group: "Build agents",
    title: "Variables and personalization",
    description: "Use contact details inside the opening line and script.",
    blocks: [
      {
        t: "p",
        text: (
          <>
            Placeholders in curly braces are filled in for every call from the contact&apos;s
            record, for example {c("{customer_name}")}.
          </>
        ),
      },
      {
        t: "table",
        head: ["Placeholder", "Filled from"],
        rows: [
          [c("{customer_name}"), "Full name"],
          [c("{first_name}"), "First name"],
          [c("{city}"), "City"],
          [c("{renewal_date}"), "Any imported column with that header"],
        ],
      },
      {
        t: "note",
        kind: "tip",
        text: "Imported lead-file columns become variables using their snake_case header, so a column called Renewal Date is available as renewal_date.",
      },
      {
        t: "note",
        kind: "warning",
        title: "Empty values",
        text: "If a value is missing the agent skips it. Never write a script that depends on a variable that may be empty, and keep an opening line for unknown names.",
      },
    ],
  },
  {
    slug: "voices",
    group: "Build agents",
    title: "Voices",
    description: "Browse, listen to and choose a voice.",
    blocks: [
      {
        t: "p",
        text: "The Voice Library lists every available voice in two packs, with a Listen button on each one.",
      },
      {
        t: "table",
        head: ["Pack", "Voices", "Languages"],
        rows: [
          ["Classic", "37 voices", "All 11 supported languages"],
          [
            "Flash",
            "200+ persona voices by style",
            "Hindi, English, Bengali, Gujarati, Kannada, Marathi, Punjabi, Tamil, Telugu",
          ],
        ],
      },
      { t: "h2", id: "choosing", text: "Choosing a voice" },
      {
        t: "ul",
        items: [
          "Filter by male or female, language and pack.",
          "Press Listen to hear a short sample. Samples are generated once and then load instantly.",
          "Gender is inferred from the speaker name, so always listen to confirm.",
          "For customer calls, pick a conversational style rather than a dramatic or news style.",
        ],
      },
      {
        t: "note",
        kind: "note",
        text: "Voice previews are limited to 12 new samples per minute per user. Samples that were already generated do not count.",
      },
    ],
  },
  {
    slug: "calling",
    group: "Run calls",
    title: "Campaigns and calling",
    description: "Test, launch and monitor calls.",
    blocks: [
      { t: "h2", id: "test-call", text: "Test call" },
      {
        t: "p",
        text: "Place a call to your own number from Voice Agents before anything else. Listen for the opening line, interruptions and how it ends.",
      },
      { t: "h2", id: "campaigns", text: "Campaigns" },
      {
        t: "steps",
        items: [
          { title: "Choose contacts", body: "Pick a project or a list of contacts." },
          { title: "Choose an agent", body: "Only active agents can be used." },
          { title: "Confirm consent", body: "You confirm that the contacts agreed to be called." },
          {
            title: "Launch",
            body: "Calls go out in batches. Watch progress live in Call Campaigns.",
          },
        ],
      },
      { t: "h2", id: "after-calls", text: "After a call" },
      {
        t: "ul",
        items: [
          "The transcript, recording, summary and outcome are saved on the contact.",
          "Interested callers become leads; agreed times become meetings and tasks.",
          "People who ask to stop calling are blocked from every future call.",
        ],
      },
      {
        t: "note",
        kind: "note",
        title: "Out of credits",
        text: "When a workspace that uses prepaid billing has no credits left, new calls and campaigns pause until you top up.",
      },
    ],
  },
  {
    slug: "compliance",
    group: "Run calls",
    title: "Do-not-contact and consent",
    description: "Stay compliant with a registry and an audit log.",
    blocks: [
      {
        t: "p",
        text: "The do-not-contact registry is checked on every outbound path: one-off calls, campaigns, the API and the lead widget.",
      },
      {
        t: "ul",
        items: [
          "Numbers are stored in a standard international format, so different spellings of one number match.",
          "Callers who ask to stop are added automatically during the call.",
          "Only owners and admins can remove a number, and they must give a reason.",
          "Every block, consent, removal and blocked attempt is written to an append-only compliance log that can be exported as CSV.",
        ],
      },
      {
        t: "note",
        kind: "warning",
        text: "Only reactivate a number if the person has asked to be contacted again.",
      },
    ],
  },
  {
    slug: "credits-and-plans",
    group: "Billing",
    title: "Credits and plans",
    description: "How credits, plans and per-minute rates work.",
    blocks: [
      {
        t: "p",
        text: "Credits are prepaid rupees: 1 credit equals Rs 1. Each started call minute is deducted when the call ends. Calls that do not connect are free.",
      },
      { t: "h2", id: "plans", text: "Plans" },
      {
        t: "table",
        head: ["Plan", "Price", "Credits added", "Per call minute"],
        rows: [
          ["Pay as you go", "Any amount from Rs 1", "Same as paid", "Rs 5.00"],
          ["Starter", "Rs 999", "Rs 999", "Rs 5.00"],
          ["Pro", "Rs 4,999", "Rs 5,499", "Rs 4.50"],
          ["Business", "Rs 19,999", "Rs 23,999", "Rs 4.00"],
        ],
      },
      { t: "h2", id: "billing-on", text: "When billing turns on" },
      {
        t: "p",
        text: "A workspace starts with prepaid billing off. It switches on with the first purchase, and from then on calls are charged and paused at zero credits.",
      },
      { t: "h2", id: "where", text: "Where to see it" },
      {
        t: "ul",
        items: [
          <>
            <strong>Credits &amp; Billing</strong>: balance, plan, rate and top-up.
          </>,
          <>
            <strong>Credit Usage</strong>: every top-up and call charge with the running balance,
            exportable as CSV.
          </>,
        ],
      },
      { t: "note", kind: "note", text: "Only owners and admins can buy credits or plans." },
    ],
  },
  {
    slug: "payments",
    group: "Billing",
    title: "Set up payments",
    description: "Connect Razorpay for top-ups and plans (admins).",
    blocks: [
      {
        t: "steps",
        items: [
          {
            title: "Create API keys",
            body: "In the Razorpay dashboard, create a key pair. Never paste secrets into chat, issues or code.",
          },
          {
            title: "Register your website",
            body: "In Account & Settings, add the website where payments happen. Razorpay blocks payments from sites that are not registered.",
          },
          {
            title: "Add server variables",
            body: (
              <>
                Set {c("RAZORPAY_KEY_ID")} and {c("RAZORPAY_KEY_SECRET")} on your host, then
                redeploy.
              </>
            ),
          },
          {
            title: "Add the webhook",
            body: (
              <>
                Create a webhook to {c("https://YOUR-SITE/api/public/razorpay-webhook")} for the
                events {c("payment.captured")} and {c("order.paid")}, with a secret of your choice.
              </>
            ),
          },
          {
            title: "Set the webhook secret",
            body: <>Add the same secret as {c("RAZORPAY_WEBHOOK_SECRET")} and redeploy.</>,
          },
          { title: "Test", body: "Make a Rs 1 payment and confirm it in Credit Usage." },
        ],
      },
      { t: "h2", id: "troubleshooting", text: "Troubleshooting" },
      {
        t: "table",
        head: ["Message", "Fix"],
        rows: [
          [
            "Payment blocked as website does not match registered website(s)",
            "Add your site in Razorpay under Account & Settings.",
          ],
          ["Payments are not configured yet", "The key id or key secret is missing on the server."],
          ["Webhook returns 401", "The webhook secret in Razorpay and on the server do not match."],
        ],
      },
    ],
  },
  {
    slug: "api",
    group: "Developers",
    title: "API and MCP",
    description: "Connect your own systems.",
    blocks: [
      {
        t: "p",
        text: "Admins can create API keys under Developers to read and write contacts, leads, deals and calls, or connect AI assistants through the MCP server.",
      },
      { t: "h2", id: "auth", text: "Authentication" },
      { t: "p", text: "Send the key as a bearer token. Requests without a valid key return 401." },
      {
        t: "code",
        lang: "bash",
        code: `curl https://YOUR-SITE/api/v1/contacts \\
  -H "Authorization: Bearer YOUR_API_KEY"`,
      },
      { t: "h2", id: "endpoints", text: "Endpoints" },
      {
        t: "table",
        head: ["Path", "Purpose"],
        rows: [
          [c("/api/v1/contacts"), "List and create contacts"],
          [c("/api/v1/leads"), "List and create leads"],
          [c("/api/v1/deals"), "List and create deals"],
          [c("/api/v1/calls"), "Place a call and read call records"],
        ],
      },
      {
        t: "note",
        kind: "note",
        text: "Calls to numbers on the do-not-contact registry are refused with a 409 do_not_contact error.",
      },
    ],
  },
];

export const DOC_GROUPS = [...new Set(DOC_PAGES.map((page) => page.group))];

export function findDoc(slug: string): DocPage | undefined {
  return DOC_PAGES.find((page) => page.slug === slug);
}

export function docNeighbours(slug: string): { prev?: DocPage; next?: DocPage } {
  const index = DOC_PAGES.findIndex((page) => page.slug === slug);
  return { prev: DOC_PAGES[index - 1], next: DOC_PAGES[index + 1] };
}

export function docHeadings(page: DocPage): { id: string; text: string }[] {
  return page.blocks.flatMap((block) =>
    block.t === "h2" ? [{ id: block.id, text: block.text }] : [],
  );
}
