import type { ReactNode } from "react";
import type { TutorialId } from "@/components/tutorials/tutorials";

export type DocBlock =
  | { t: "h2"; id: string; text: string }
  | { t: "h3"; text: string }
  | { t: "p"; text: ReactNode }
  | { t: "ul" | "ol"; items: ReactNode[] }
  | { t: "note"; kind: "note" | "tip" | "warning"; title?: string; text: ReactNode }
  | { t: "code"; lang: string; code: string }
  | { t: "table"; head: string[]; rows: ReactNode[][] }
  | { t: "steps"; items: { title: string; body: ReactNode }[] }
  | { t: "video"; id: TutorialId }
  | { t: "gallery" };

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
    description: "What Yulabs Voice CRM does and how voice agents, calling, CRM, and billing fit together.",
    blocks: [
      { t: "video", id: "overview" },
      {
        t: "p",
        text: "Yulabs combines a multi-tenant CRM with autonomous Sarvam AI voice agents. Agents place and handle calls in 11 Indian languages, capture customer answers as structured variables, and sync outcomes straight into leads, deals, tasks, and sales pipeline stages.",
      },
      { t: "h2", id: "how-it-works", text: "How it works" },
      {
        t: "steps",
        items: [
          {
            title: "Build an agent",
            body: "Describe the call objective or upload a script in Agent Builder, choose a language and voice, refine the opening line, and approve CRM sync guardrails.",
          },
          {
            title: "Test on your own number",
            body: "Place a single consent-verified test call from Voice Agents to verify greeting flow, pacing, and answer extraction before dialing customers.",
          },
          {
            title: "Import & call contacts",
            body: "Upload CSV or Excel sheets into Projects, map contact columns cleanly, and launch calling campaigns inside allowed calling hours.",
          },
          {
            title: "Review transcripts & recordings",
            body: "Listen back with the interactive waveform scrubber, inspect extracted agent variables, and follow interested callers in Leads & Pipeline.",
          },
          {
            title: "Pay per started minute",
            body: "Workspaces run on prepaid Indian-rupee credits (1 credit = Rs 1), deducted per started connected minute when the call finishes.",
          },
        ],
      },
      { t: "h2", id: "core-concepts", text: "Core concepts" },
      {
        t: "table",
        head: ["Concept", "What it is"],
        rows: [
          ["Workspace", "An isolated organization protected by Supabase Row Level Security and org-scoped private storage."],
          ["Agent", "A configured voice persona with instructions, language, Sarvam voice model, opening line, and extracted variables."],
          ["Project", "A segmented contact list inside a workspace where CSV/XLSX imports and campaigns are organized."],
          ["Campaign", "A batched cohort calling run sent to Sarvam Campaigns with a calling window and consent confirmation."],
          ["Credits", "Prepaid balance in INR. Unconnected calls cost Rs 0; connected minutes are deducted on completion."],
          ["Outcome & Answers", "Structured variables (final_agent_variables) saved to calls.answers alongside sentiment and disposition."],
          ["Do-not-contact", "Workspace registry checked on every outbound call, campaign, API trigger, and lead widget."],
        ],
      },
      {
        t: "note",
        kind: "tip",
        text: (
          <>
            New here? Start with the{" "}
            <a className="underline" href="/docs/quickstart">
              Quickstart guide
            </a>{" "}
            to go from sign-up to your first test call in minutes.
          </>
        ),
      },
    ],
  },
  {
    slug: "tutorials",
    group: "Get started",
    title: "Video tutorials",
    description: "Short animated walkthroughs of every part of Yulabs, from your first call to the API.",
    blocks: [
      {
        t: "p",
        text: "Each tutorial plays a short walkthrough of one part of the product. Click a step in the progress bar to jump to it, or press play to watch from the start.",
      },
      { t: "gallery" },
    ],
  },
  {
    slug: "quickstart",
    group: "Get started",
    title: "Quickstart",
    description: "Set up your workspace, build an agent, import contacts, and place your first call.",
    blocks: [
      { t: "video", id: "quickstart" },
      {
        t: "steps",
        items: [
          {
            title: "Create your workspace & finish onboarding",
            body: "Sign up with Google or email, complete the onboarding flow (platform use, name & primary language, role/workflows, capabilities, and team invites), and land on your workspace dashboard.",
          },
          {
            title: "Pick a voice in Voice Library",
            body: (
              <>
                Open <strong>Voice Library</strong>, filter by language (11 Indian languages + English), gender, or pack (Classic vs. Flash), and press <strong>Listen</strong> to audition real samples.
              </>
            ),
          },
          {
            title: "Build the agent by chatting",
            body: (
              <>
                Open <strong>Agent Builder</strong>, paste your script or attach a file, confirm language, voice, agent name, job, refine your opening line with inline AI actions, and complete the launch approval card.
              </>
            ),
          },
          {
            title: "Verify or link the Sarvam Agent ID",
            body: "Every new workspace receives default Sarvam setup IDs, or you can link a custom Sarvam agent ID in Voice Agents. Unlinked custom agents stay inactive so they never dial with the wrong script.",
          },
          {
            title: "Import contacts or create a project",
            body: (
              <>
                Upload a CSV or Excel sheet in <strong>Projects</strong> or add records in <strong>Contacts</strong>. Custom columns automatically become call variables.
              </>
            ),
          },
          {
            title: "Place a test call",
            body: (
              <>
                In <strong>Voice Agents</strong>, enter your mobile number, confirm consent, click <strong>Call now</strong>, and watch live progress in <strong>Live Calls</strong>.
              </>
            ),
          },
          {
            title: "Top up credits",
            body: (
              <>
                Open <strong>Credits &amp; Billing</strong> to subscribe to Starter, Pro, or Business, or top up any amount starting from Rs 1.
              </>
            ),
          },
        ],
      },
      {
        t: "note",
        kind: "warning",
        title: "Consent & one-call guard",
        text: "All calls require explicit consent confirmation. Only one active call per phone number runs at a time, and Do-Not-Contact numbers are always skipped.",
      },
    ],
  },
  {
    slug: "workspace-navigation",
    group: "Get started",
    title: "Workspace & Navigation",
    description: "Sidebar controls, quick search (⌘K), multi-organization switching, and roles.",
    blocks: [
      { t: "video", id: "navigation" },
      {
        t: "p",
        text: "The CRM workspace uses a collapsible navigation rail, instant keyboard command palette, and strict role-based permissions across organizations.",
      },
      { t: "h2", id: "sidebar", text: "Collapsible sidebar & menu filter" },
      {
        t: "ul",
        items: [
          <>Click the collapse icon in the top-left header or inside the rail to shrink the sidebar from {c("224px")} down to a {c("52px")} icon rail with hover tooltips.</>,
          <>Use the <strong>Filter menu…</strong> search field inside the sidebar header to narrow navigation links without leaving the page.</>,
          <>Use the workspace switcher dropdown next to the Yulabs logo to switch between organizations you belong to or create a new organization.</>,
        ],
      },
      { t: "h2", id: "command-k", text: "Command Palette (⌘K / Ctrl+K)" },
      {
        t: "p",
        text: (
          <>
            Press {c("⌘K")} (macOS) or {c("Ctrl+K")} (Windows/Linux) anywhere in the app—or click{" "}
            <strong>Search everything…</strong> in the top bar—to jump directly to Quick Actions (Create a voice agent, Explore Voice Library, Launch Call Campaign), your 4 most recent calls, Voice Library speakers, and CRM pages.
          </>
        ),
      },
      { t: "h2", id: "roles", text: "Team roles & permissions" },
      {
        t: "table",
        head: ["Role", "Capabilities"],
        rows: [
          ["Owner", "Full workspace control, billing & plan purchases, API keys, KYC verification, DNC removals."],
          ["Admin", "Create/edit agents, launch campaigns, purchase credits, manage team members and API keys."],
          ["Member", "Create/update CRM records, build agents, launch campaigns, and log calls."],
          ["Read Only", "Inspect dashboards, analytics, transcripts, and reports without making changes."],
        ],
      },
    ],
  },
  {
    slug: "agent-builder",
    group: "Build agents",
    title: "Build an agent by chatting",
    description: "Turn any script or brief into a configured voice agent with interactive thinking trace, streaming replies, and launch approvals.",
    blocks: [
      { t: "video", id: "agent-builder" },
      {
        t: "p",
        text: "Agent Builder is an edge-to-edge conversational workflow. Paste a call script, upload a document, or dictate with your microphone—the builder extracts variables, suggests the language, lets you audition voices, polishes your greeting inline, and walks through final launch approvals.",
      },
      { t: "h2", id: "what-to-send", text: "Step 1 — Script input & attachments" },
      {
        t: "ul",
        items: [
          "Paste a prompt, FAQs, objection-handling notes, or a short description of what the agent should accomplish.",
          <>Attach a script file ({c(".txt")}, {c(".md")}, {c(".json")}, {c(".csv")}, or {c(".rtf")}, up to 2 MB). Files are parsed locally in your browser.</>,
          "Or choose one of the starter templates (Sales qualification, Renewal reminder, Appointment confirmation) on the landing composer.",
        ],
      },
      { t: "h2", id: "trace-and-polish", text: "Thinking trace & inline greeting polish" },
      {
        t: "ul",
        items: [
          <>After submitting your script, an expandable <strong>Thinking</strong> trace breaks down script length, detected curly-brace placeholders, inferred purpose, and recommended language.</>,
          <>During the opening-line step, the <strong>Selection Actions Bar</strong> attaches below your greeting so you can click <strong>Improve</strong>, <strong>Shorten</strong>, <strong>Tone</strong>, <strong>Grammar</strong>, or type custom instructions and click <strong>Keep</strong> to apply the streamed rewrite.</>,
        ],
      },
      { t: "h2", id: "questions", text: "Configuration flow & approvals" },
      {
        t: "ol",
        items: [
          "Confirm language (suggested automatically from Unicode script or text cues).",
          "Choose Male or Female voice, then audition & select a voice speaker.",
          "Name the agent (pre-filled if found in your script) and confirm its primary job (sales, support, reminders, surveys, or collections).",
          "Refine the opening line and optionally paste an existing Sarvam agent ID.",
          "Complete the 3-step Approval Card (consent mode, post-call CRM sync preferences, and launch confirmation) to save the agent.",
        ],
      },
      {
        t: "note",
        kind: "note",
        title: "Inactive until linked",
        text: "Agents saved without a Sarvam agent ID stay inactive in Voice Agents until linked, preventing unconfigured calls from going out.",
      },
    ],
  },
  {
    slug: "prompt-guide",
    group: "Build agents",
    title: "Prompt guide",
    description: "Write spoken voice scripts that handle interruptions cleanly and collect structured answers.",
    blocks: [
      { t: "video", id: "prompt-guide" },
      {
        t: "p",
        text: "Spoken phone calls differ from text chat. Keep sentences concise, ask one question at a time, spell out prices and dates naturally, and define explicit fallback behavior.",
      },
      { t: "h2", id: "structure", text: "Recommended prompt structure" },
      {
        t: "table",
        head: ["Section", "What to write"],
        rows: [
          ["Persona", "Who the agent represents. Must clearly identify as an AI calling assistant when asked."],
          ["Environment", "Call context and available contact placeholders such as {customer_name} or {renewal_date}."],
          ["Objective", "One concrete goal (e.g., qualify lead and schedule callback) plus what it must never promise."],
          ["Speaking style", "Natural Indian conversational cadence, short sentences, maximum 2–3 minutes."],
          ["Conversation guidelines", "Greet → confirm identity & consent → state reason in one line → ask at most 3 questions → close cleanly."],
          ["Facts", "Verified pricing, hours, product names, and escalation numbers."],
          ["Guardrails", "Never ask for OTPs/card PINs; stop calling immediately and record do-not-call if requested."],
          ["Output variables", "Define fields for Sarvam to populate in final_agent_variables (disposition, summary, callback_time)."],
        ],
      },
      { t: "h2", id: "example", text: "Example prompt" },
      {
        t: "code",
        lang: "text",
        code: `Persona
You are Priya, the AI calling assistant for Acme Insurance. Never claim to be human.

Objective
Confirm interest in renewing {policy_name} due on {renewal_date} and schedule a callback with a licensed advisor.

Speaking style
Warm, conversational, short sentences. Ask one question at a time and pause for answers.

Guardrails
Never quote unapproved discounts or request payment details on the call. If asked to stop calling, apologize politely, confirm removal, and end the call.`,
      },
      { t: "h2", id: "tips", text: "Production best practices" },
      {
        t: "ul",
        items: [
          "Write amounts the way a person says them (\"four thousand nine hundred ninety-nine rupees\" or \"Rs 4,999\").",
          "Always handle wrong person, busy line, callback later, and do-not-contact paths.",
          "Configure greeting_no_name in Voice Agents for contacts missing a first name.",
          "Run a live test call to your own mobile after every prompt edit.",
        ],
      },
    ],
  },
  {
    slug: "variables",
    group: "Build agents",
    title: "Variables and personalization",
    description: "Pass CRM contact columns into opening lines and extract structured post-call answers.",
    blocks: [
      { t: "video", id: "variables" },
      {
        t: "p",
        text: (
          <>
            Curly-brace placeholders like {c("{customer_name}")} or {c("{{renewal_date}}")} are populated automatically per target before each call starts.
          </>
        ),
      },
      { t: "h2", id: "inbound-vars", text: "Available contact placeholders" },
      {
        t: "table",
        head: ["Placeholder", "Source"],
        rows: [
          [c("{customer_name}"), "Full contact name (first + last)"],
          [c("{first_name}"), "Contact first name"],
          [c("{city}"), "Contact city"],
          [c("{renewal_date}"), "Any mapped custom column from CSV/XLSX import (stored in snake_case)"],
        ],
      },
      { t: "h2", id: "output-vars", text: "Captured post-call variables" },
      {
        t: "p",
        text: (
          <>
            When Sarvam finishes a call, its webhook delivers {c("final_agent_variables")} / {c("output_agent_variables")}. Yulabs saves them into {c("calls.answers")} and {c("campaign_targets.answers")}, then runs {c("summarizeAnswers")} to compute disposition, sentiment, leads, and follow-up tasks without extra external AI calls.
          </>
        ),
      },
      {
        t: "note",
        kind: "warning",
        title: "Missing values",
        text: "Never build a sentence that sounds broken if a variable is blank. Configure a separate Opening line when name is unknown on each voice agent.",
      },
    ],
  },
  {
    slug: "voices",
    group: "Build agents",
    title: "Voices",
    description: "Browse, preview, and select multilingual Indian & English voices.",
    blocks: [
      { t: "video", id: "voices" },
      {
        t: "p",
        text: "Voice Library provides curated speakers across Classic and Flash voice packs covering 11 languages, with instant browser audio previews cached in storage.",
      },
      {
        t: "table",
        head: ["Pack", "Voices", "Languages"],
        rows: [
          ["Classic (bulbul:v3)", "37 curated voices", "Hindi, English (India), Tamil, Telugu, Kannada, Malayalam, Marathi, Bengali, Gujarati, Punjabi, Odia"],
          ["Flash", "Persona voices across styles", "Hindi, English (India), Bengali, Gujarati, Kannada, Marathi, Punjabi, Tamil, Telugu"],
        ],
      },
      { t: "h2", id: "choosing", text: "How to audition & pick a voice" },
      {
        t: "ul",
        items: [
          "Filter by language, inferred gender (Male / Female), pack (Classic / Flash), or search by speaker name/style.",
          "Click Listen to hear the speaker read a localized sample sentence in the active language.",
          "Choose conversational or steady styles for B2C follow-ups and formal styles for compliance or payment reminders.",
        ],
      },
      {
        t: "note",
        kind: "note",
        text: "Generating brand-new voice preview samples is rate-limited to 12 requests per minute per user; previously cached samples play back immediately without counting against the limit.",
      },
    ],
  },
  {
    slug: "calling",
    group: "Run calls",
    title: "Campaigns, live calls & recordings",
    description: "Import contacts, run compliant campaigns, monitor live calls, and review recordings with the waveform pin scrubber.",
    blocks: [
      { t: "video", id: "campaigns" },
      { t: "video", id: "live-calls" },
      { t: "h2", id: "test-call", text: "1. Single test calls" },
      {
        t: "p",
        text: "Open Voice Agents → Test call, enter a mobile number (+91 is applied automatically to 10-digit Indian numbers), check the explicit consent confirmation box, and click Call now. Only one active call per number is allowed at once.",
      },
      { t: "h2", id: "imports-campaigns", text: "2. Projects, CSV/XLSX imports & campaigns" },
      {
        t: "steps",
        items: [
          {
            title: "Import a contact sheet",
            body: "Open Projects, upload a .csv or .xlsx file, and map phone, name, and any custom columns (e.g., policy type, renewal date).",
          },
          {
            title: "Configure schedule & consent",
            body: "Choose an active voice agent, verify allowed calling days and hours (local timezone), and confirm contact consent.",
          },
          {
            title: "Stream cohort calls",
            body: "Launch the campaign to stream cohorts of up to 1,000 targets per batch to the Sarvam Campaigns API. Each target carries user_identifier = campaign_targets.id.",
          },
        ],
      },
      { t: "h2", id: "live-calls", text: "3. Live Calls & Stop Controls" },
      {
        t: "p",
        text: "Live Calls polls active campaigns and queued/in-progress calls every 5 seconds, showing real-time progress bars, calling-window notices, and one-click Stop controls for individual calls or entire campaigns.",
      },
      { t: "h2", id: "recordings", text: "4. Call Recordings & Waveform Pin Scrubber" },
      {
        t: "p",
        text: "Completed call audio is copied securely into your workspace's private call-recordings storage bucket. In Call Recordings and the Call Detail sheet, each recording opens in the Waveform Scrubber Player:",
      },
      {
        t: "ul",
        items: [
          "Click Play/Pause or press Space to stream audio; bars to the left of the playhead darken immediately as playback progresses.",
          "Drag the overhanging map-pin playhead smoothly across the 72-bar waveform to seek (playback pauses while dragging and resumes automatically on release).",
          <>Use keyboard shortcuts when focused on the track: {c("← / →")} (±1s), {c("PageUp / PageDown")} (±5s), {c("Home / End")}.</>,
        ],
      },
    ],
  },
  {
    slug: "compliance",
    group: "Run calls",
    title: "Do-not-contact and consent",
    description: "Consent confirmation gates, E.164 normalization, and the append-only compliance audit log.",
    blocks: [
      { t: "video", id: "compliance" },
      {
        t: "p",
        text: "Every outbound calling surface—Test Call, Call Campaigns, REST API /api/v1/calls, and the public lead capture widget—checks your workspace Do-Not-Contact registry before dialing.",
      },
      { t: "h2", id: "safeguards", text: "Built-in compliance safeguards" },
      {
        t: "ul",
        items: [
          "Explicit consent checkbox required on both test calls and campaign launches.",
          "Phone numbers are normalized consistently so +91, leading-zero, and spaced formats match the same registry entry.",
          "Contacts requesting to stop during a call are automatically added to Do-Not-Contact from the webhook outcome.",
          "Only workspace owners and admins can reactivate a DNC number, and a written reason is mandatory.",
          "Every consent, block, DNC addition, removal, and prevented attempt is written to an append-only compliance log exportable to CSV.",
        ],
      },
      {
        t: "note",
        kind: "warning",
        text: "Never reactivate a Do-Not-Contact entry unless the recipient explicitly opted back in.",
      },
    ],
  },
  {
    slug: "crm-pipeline",
    group: "CRM & Analytics",
    title: "Leads, Deals, Pipeline & Reports",
    description: "Turn AI call outcomes into qualified leads, Kanban deals, pixel-fireworks win celebrations, and CSV exports.",
    blocks: [
      { t: "video", id: "pipeline" },
      { t: "h2", id: "leads-deals", text: "Leads & Contacts" },
      {
        t: "ul",
        items: [
          <><strong>Contacts</strong>: unified directory linked to Projects, call history, custom fields, and Do-Not-Contact status.</>,
          <><strong>Leads</strong>: view Interested callers ({c("qualified")}, {c("converted")}) or All leads, complete with extracted call summary chips.</>,
          <><strong>Deals &amp; Sales Pipeline</strong>: manage opportunities across Qualification (20%), Proposal (40%), Negotiation (60%), Closed Won (100%), and Lost (0%).</>,
        ],
      },
      { t: "h2", id: "win-celebrations", text: "Closed Won & Lead Conversion Celebrations" },
      {
        t: "p",
        text: "Moving a deal to Closed Won (in Deals or by dragging a card in Sales Pipeline) or updating a lead to Qualified/Converted fires non-blocking pixel-art fireworks and a status toast across the workspace (honoring reduced-motion preferences).",
      },
      { t: "h2", id: "reports", text: "Reports & Ready Audio Exports" },
      {
        t: "p",
        text: "Open Reports to filter Sales, Payments, Calls, KYC, and Team performance by date range and team hierarchy. Exporting any tab generates a clean CSV file and—when sound cues are enabled—plays a subtle Web Audio glass chime alongside an export-ready download card.",
      },
    ],
  },
  {
    slug: "credits-and-plans",
    group: "Billing",
    title: "Credits and plans",
    description: "Transparent INR prepaid billing, per-minute rates, plans, and payment receipts.",
    blocks: [
      { t: "video", id: "credits" },
      {
        t: "p",
        text: "Yulabs bills in Indian rupees: 1 credit equals Rs 1. Only connected call minutes are charged (rounded up per started minute when the call ends). Unanswered or failed calls cost Rs 0.",
      },
      { t: "h2", id: "plans", text: "Plans & rates" },
      {
        t: "table",
        head: ["Plan", "Monthly Price", "Credits Added", "Call Rate / Min"],
        rows: [
          ["Pay as you go", "Top up from Rs 1", "Exact amount paid", "Rs 5.00 (Rs 3 engine + Rs 2 platform)"],
          ["Starter", "Rs 999 / mo", "Rs 999 (up to 3 agents)", "Rs 5.00"],
          ["Pro (Popular)", "Rs 4,999 / mo", "Rs 5,499 (+10% bonus, up to 15 agents)", "Rs 4.50"],
          ["Business", "Rs 19,999 / mo", "Rs 23,999 (+20% bonus, unlimited agents)", "Rs 4.00"],
        ],
      },
      { t: "h2", id: "annual", text: "Annual billing & wallet behavior" },
      {
        t: "ul",
        items: [
          "Selecting Yearly billing on Pricing grants 2 months free (10 months billed across 12 months).",
          "Prepaid credits never expire and remain in your workspace wallet.",
          "After Razorpay checkout finishes, Billing Success displays an animated itemized confirmation receipt with transaction reference and updated credit balance.",
          "Every top-up and call charge is logged chronologically in Credit Usage with CSV export.",
        ],
      },
      { t: "note", kind: "note", text: "Only workspace owners and admins can purchase plans or top up wallet credits." },
    ],
  },
  {
    slug: "payments",
    group: "Billing",
    title: "Set up payments",
    description: "Configure Razorpay keys, webhooks, and domain allowlists for billing (admins).",
    blocks: [
      { t: "video", id: "payments" },
      {
        t: "steps",
        items: [
          {
            title: "Create Razorpay API keys",
            body: "Generate your live or test Key ID and Key Secret in the Razorpay Dashboard. Never commit keys into source files.",
          },
          {
            title: "Whitelist your domain",
            body: "Add your production domain in Razorpay Account & Settings → Website and app settings so checkout popups are authorized.",
          },
          {
            title: "Set server environment secrets",
            body: (
              <>
                Configure {c("RAZORPAY_KEY_ID")} and {c("RAZORPAY_KEY_SECRET")} in your host secrets or {c(".env.local")}.
              </>
            ),
          },
          {
            title: "Register the webhook",
            body: (
              <>
                Point a Razorpay webhook to {c("https://YOUR-SITE/api/public/razorpay-webhook")} subscribed to {c("payment.captured")} and {c("order.paid")}, and set {c("RAZORPAY_WEBHOOK_SECRET")}.
              </>
            ),
          },
          { title: "Verify end-to-end", body: "Complete a Rs 1 Pay-as-you-go top-up and confirm the entry appears in Credit Usage." },
        ],
      },
      { t: "h2", id: "troubleshooting", text: "Troubleshooting" },
      {
        t: "table",
        head: ["Error message", "Fix"],
        rows: [
          [
            "Payment blocked as website does not match registered website(s)",
            "Register the deployed domain inside Razorpay Account & Settings.",
          ],
          ["Payments are not configured yet", "Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET on the server."],
          ["Webhook returns 401", "Ensure RAZORPAY_WEBHOOK_SECRET matches the secret saved in Razorpay."],
        ],
      },
    ],
  },
  {
    slug: "api",
    group: "Developers",
    title: "REST API & Webhooks",
    description: "Trigger consent-verified calls, manage CRM resources, and receive Sarvam webhooks.",
    blocks: [
      { t: "video", id: "api" },
      {
        t: "p",
        text: "Admins can generate hashed organization-scoped API keys under Developers → API to read/write contacts, leads, deals, and initiate calls programmatically.",
      },
      { t: "h2", id: "auth", text: "Authentication" },
      { t: "p", text: "Pass your API key as a Bearer token. Invalid or revoked keys return HTTP 401." },
      {
        t: "code",
        lang: "bash",
        code: `curl -X GET https://YOUR-SITE/api/v1/contacts \\
  -H "Authorization: Bearer YOUR_API_KEY"`,
      },
      { t: "h2", id: "endpoints", text: "Endpoints" },
      {
        t: "table",
        head: ["Endpoint", "Purpose"],
        rows: [
          [c("GET / POST /api/v1/contacts"), "List workspace contacts or create a normalized contact"],
          [c("GET / POST /api/v1/leads"), "Read qualified/interested leads or create a lead"],
          [c("GET / POST /api/v1/deals"), "Read pipeline deals or create a deal"],
          [c("GET / POST /api/v1/calls"), "Place a single consent-confirmed outbound call or fetch call records"],
        ],
      },
      { t: "h2", id: "trigger-call", text: "Placing an outbound call" },
      {
        t: "code",
        lang: "bash",
        code: `curl -X POST https://YOUR-SITE/api/v1/calls \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "phone": "+919876543210",
    "agent_id": "YOUR_AGENT_UUID",
    "consent_confirmed": true,
    "customer_name": "Priya Nair"
  }'`,
      },
      { t: "h2", id: "webhooks", text: "Sarvam webhooks & PUBLIC_APP_URL" },
      {
        t: "ul",
        items: [
          <>Single calls report completion to {c("/api/public/sarvam-call-webhook")} using a per-call hashed token in call metadata.</>,
          <>Campaign calls report to {c("/api/public/sarvam-campaign-webhook?c=&t=")} with per-campaign hashed verification tokens.</>,
          <>Set {c("PUBLIC_APP_URL")} to your public HTTPS deployment URL (not localhost) so Sarvam callbacks reach your server.</>,
        ],
      },
      {
        t: "note",
        kind: "note",
        text: "Outbound calls to numbers present on the Do-Not-Contact registry are blocked with HTTP 409 do_not_contact. Calls with empty credit wallets return 402.",
      },
    ],
  },
  {
    slug: "mcp",
    group: "Developers",
    title: "MCP Server & Lead Widget",
    description: "Connect AI assistants via Model Context Protocol and embed the public lead callback widget.",
    blocks: [
      { t: "video", id: "mcp" },
      {
        t: "p",
        text: "Yulabs exposes workspace-scoped CRM tools over MCP and provides an embeddable lead capture widget that triggers immediate consent-verified AI callbacks.",
      },
      { t: "h2", id: "mcp-server", text: "MCP Server setup" },
      {
        t: "p",
        text: "Create a developer API key in Developers → MCP inside your workspace, then configure your MCP client with your server endpoint and Bearer token. All MCP tool calls respect organization RLS boundaries and DNC enforcement.",
      },
      { t: "h2", id: "lead-widget", text: "Embeddable Lead Widget" },
      {
        t: "p",
        text: (
          <>
            Share the hosted widget script ({c("/widget.js")}) from <strong>Lead Widget</strong> inside the CRM to collect visitor name, phone number, and explicit callback consent on your marketing site.
          </>
        ),
      },
      {
        t: "code",
        lang: "html",
        code: `<script
  src="https://YOUR-SITE/widget.js"
  data-widget-key="YOUR_PUBLIC_WIDGET_KEY"
  async
></script>`,
      },
      {
        t: "note",
        kind: "tip",
        text: "Widget submissions run through the same Do-Not-Contact check, rate limiting, and wallet balance checks as API and dashboard calls.",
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
