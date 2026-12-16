export type SceneViewSpec =
  | { kind: "chat"; messages: { from: "you" | "ai"; text: string }[] }
  | { kind: "grid"; items: { name: string; meta: string; color: string }[]; select: number }
  | { kind: "form"; fields: { label: string; value: string }[]; submit: string; done: string }
  | { kind: "kanban"; columns: { name: string; cards: string[] }[]; from: number; to: number; win?: boolean }
  | { kind: "list"; head: [string, string, string]; rows: [string, string, string][] }
  | {
      kind: "stats";
      stats: { label: string; value: number; prefix?: string; suffix?: string }[];
      bars: number[];
    }
  | { kind: "code"; code: string; response: string }
  | {
      kind: "call";
      agent: string;
      lines: { who: "agent" | "customer"; text: string }[];
      captured?: string[];
    }
  | { kind: "switch"; crm: string[]; voice: string[] };

export type Scene = { path: string; caption: string; ms: number; view: SceneViewSpec };
export type Tutorial = { title: string; summary: string; doc: string; scenes: Scene[] };

const VOICES = [
  { name: "Shubh", meta: "English (India)", color: "voice-orb-orange" },
  { name: "Aditya", meta: "Hindi", color: "voice-orb-violet" },
  { name: "Ritu", meta: "Tamil", color: "voice-orb-teal" },
  { name: "Kavya", meta: "Telugu", color: "voice-orb-blue" },
  { name: "Arjun", meta: "Marathi", color: "voice-orb-orange" },
  { name: "Meera", meta: "Kannada", color: "voice-orb-teal" },
];

export const TUTORIALS = {
  quickstart: {
    title: "Quickstart: your first AI call in 5 steps",
    summary: "Pick a voice, build an agent, import contacts, call, and see results.",
    doc: "quickstart",
    scenes: [
      {
        path: "/voices",
        caption: "1 · Pick a voice in the Voice Library",
        ms: 3200,
        view: { kind: "grid", items: VOICES, select: 1 },
      },
      {
        path: "/agent-builder",
        caption: "2 · Describe your agent in plain words",
        ms: 4200,
        view: {
          kind: "chat",
          messages: [
            { from: "you", text: "Call new leads, confirm interest and book a demo." },
            { from: "ai", text: "Done. I'll ask budget, timeline and pick a demo slot." },
          ],
        },
      },
      {
        path: "/contacts",
        caption: "3 · Import contacts from a CSV",
        ms: 3200,
        view: {
          kind: "list",
          head: ["Name", "Phone", "Status"],
          rows: [
            ["Priya Sharma", "+91 98•••• 3210", "Ready"],
            ["Rahul Verma", "+91 99•••• 1182", "Ready"],
            ["Anita Rao", "+91 97•••• 4471", "Ready"],
            ["Vikram Iyer", "+91 90•••• 2290", "Ready"],
          ],
        },
      },
      {
        path: "/live-calls",
        caption: "4 · Place a test call and listen live",
        ms: 5000,
        view: {
          kind: "call",
          agent: "Aditya",
          lines: [
            { who: "agent", text: "Hi Priya, this is Aditya from Yulabs. Is now a good time?" },
            { who: "customer", text: "Yes, go ahead." },
            { who: "agent", text: "Great! Would Thursday 11am work for a quick demo?" },
            { who: "customer", text: "Thursday works." },
          ],
          captured: ["interest=high", "demo=Thu 11:00"],
        },
      },
      {
        path: "/dashboard",
        caption: "5 · Results land in your dashboard",
        ms: 3400,
        view: {
          kind: "stats",
          stats: [
            { label: "Calls today", value: 248 },
            { label: "Connected", value: 71, suffix: "%" },
            { label: "Demos booked", value: 39 },
          ],
          bars: [0.3, 0.45, 0.4, 0.6, 0.55, 0.75, 0.7, 0.9, 0.85, 1],
        },
      },
    ],
  },
  navigation: {
    title: "Switch between CRM and Voice Agents",
    summary: "Use the switch in the top bar to change which tools the sidebar shows.",
    doc: "workspace-navigation",
    scenes: [
      {
        path: "/dashboard",
        caption: "The switch in the top bar changes the whole sidebar",
        ms: 4200,
        view: {
          kind: "switch",
          crm: ["Overview", "Contacts", "Leads", "Deals", "Sales Pipeline", "Tasks"],
          voice: ["Overview", "Agent Builder", "Voice Library", "Voice Agents", "Call Campaigns", "Live Calls"],
        },
      },
    ],
  },
  voices: {
    title: "Find the right voice",
    summary: "Preview voices in 11 Indian languages and pick a speaking style.",
    doc: "voices",
    scenes: [
      {
        path: "/voices",
        caption: "Browse voices by language and style",
        ms: 3600,
        view: { kind: "grid", items: VOICES, select: 4 },
      },
      {
        path: "/voices/arjun",
        caption: "Press play to hear a sample before you choose",
        ms: 4200,
        view: {
          kind: "call",
          agent: "Arjun · Marathi",
          lines: [
            { who: "agent", text: "नमस्कार! मी Yulabs कडून अर्जुन बोलतोय." },
            { who: "agent", text: "Tone: conversational · Pace: 1.0×" },
          ],
        },
      },
    ],
  },
  "agent-builder": {
    title: "Build an agent by chatting",
    summary: "Describe the goal, refine the script, and set the variables to capture.",
    doc: "agent-builder",
    scenes: [
      {
        path: "/agent-builder",
        caption: "Tell the builder what the agent should do",
        ms: 5200,
        view: {
          kind: "chat",
          messages: [
            { from: "you", text: "Remind customers about renewals due this month." },
            { from: "ai", text: "I'll greet by name, state the plan and due date, then offer a payment link." },
            { from: "you", text: "Speak Hindi first, switch to English if asked." },
            { from: "ai", text: "Updated. Primary language: Hindi, fallback: English." },
          ],
        },
      },
      {
        path: "/agent-builder/settings",
        caption: "Name the agent and choose what to capture",
        ms: 4600,
        view: {
          kind: "form",
          fields: [
            { label: "Agent name", value: "Renewal Reminder" },
            { label: "Voice", value: "Aditya · Hindi" },
            { label: "Capture variables", value: "will_renew, preferred_date" },
          ],
          submit: "Save agent",
          done: "Saved",
        },
      },
    ],
  },
  campaigns: {
    title: "Launch a call campaign",
    summary: "Schedule calls to a contact list with consent checks built in.",
    doc: "calling",
    scenes: [
      {
        path: "/call-campaigns/new",
        caption: "Pick an agent, a list and calling hours",
        ms: 4600,
        view: {
          kind: "form",
          fields: [
            { label: "Agent", value: "Renewal Reminder" },
            { label: "Contact list", value: "Q4 renewals · 1,240 contacts" },
            { label: "Calling hours", value: "Mon–Sat · 10:00–19:00 IST" },
          ],
          submit: "Launch campaign",
          done: "Launched",
        },
      },
      {
        path: "/call-campaigns/q4-renewals",
        caption: "Calls go out in batches; do-not-contact numbers are skipped",
        ms: 3800,
        view: {
          kind: "list",
          head: ["Contact", "Agent", "Status"],
          rows: [
            ["Priya Sharma", "Renewal Reminder", "Calling"],
            ["Rahul Verma", "Renewal Reminder", "Won"],
            ["Anita Rao", "Renewal Reminder", "DNC · Blocked"],
            ["Vikram Iyer", "Renewal Reminder", "Queued"],
            ["Sneha Patel", "Renewal Reminder", "Queued"],
          ],
        },
      },
      {
        path: "/campaign-analytics",
        caption: "Watch connect rate and outcomes as they come in",
        ms: 3400,
        view: {
          kind: "stats",
          stats: [
            { label: "Dialled", value: 1240 },
            { label: "Connected", value: 68, suffix: "%" },
            { label: "Renewed", value: 412 },
          ],
          bars: [0.2, 0.35, 0.5, 0.48, 0.62, 0.7, 0.8, 0.78, 0.92, 1],
        },
      },
    ],
  },
  "live-calls": {
    title: "Listen to live calls and read transcripts",
    summary: "Follow a call as it happens and see the answers it captures.",
    doc: "calling",
    scenes: [
      {
        path: "/live-calls",
        caption: "Each live call shows a running transcript",
        ms: 5600,
        view: {
          kind: "call",
          agent: "Renewal Reminder",
          lines: [
            { who: "agent", text: "Namaste Rahul ji, your plan renews on the 28th." },
            { who: "customer", text: "Can I pay next week?" },
            { who: "agent", text: "Sure, I'll send the link for the 22nd." },
          ],
          captured: ["will_renew=yes", "preferred_date=22 Dec"],
        },
      },
    ],
  },
  pipeline: {
    title: "Move deals through your pipeline",
    summary: "Drag a deal to the next stage; call outcomes update it for you.",
    doc: "crm-pipeline",
    scenes: [
      {
        path: "/pipeline",
        caption: "Drag a deal to the next stage",
        ms: 4200,
        view: {
          kind: "kanban",
          columns: [
            { name: "Qualified", cards: ["Acme Foods", "Nova Labs"] },
            { name: "Proposal", cards: ["Zen Retail"] },
            { name: "Won", cards: ["Orbit Pay"] },
          ],
          from: 0,
          to: 2,
          win: true,
        },
      },
      {
        path: "/reports",
        caption: "Reports update straight away and export to CSV",
        ms: 3400,
        view: {
          kind: "stats",
          stats: [
            { label: "Pipeline", value: 4820000, prefix: "₹" },
            { label: "Win rate", value: 34, suffix: "%" },
            { label: "Deals won", value: 57 },
          ],
          bars: [0.4, 0.5, 0.45, 0.65, 0.6, 0.72, 0.8, 0.88, 0.84, 1],
        },
      },
    ],
  },
  compliance: {
    title: "Keep calls compliant",
    summary: "Add numbers to do-not-contact and see every blocked attempt.",
    doc: "compliance",
    scenes: [
      {
        path: "/do-not-contact",
        caption: "Numbers on the do-not-contact list are never dialled",
        ms: 3800,
        view: {
          kind: "list",
          head: ["Number", "Reason", "Status"],
          rows: [
            ["+91 97•••• 4471", "Customer asked", "DNC"],
            ["+91 88•••• 0913", "No consent", "Blocked"],
            ["+91 70•••• 5512", "Opted out by SMS", "DNC"],
          ],
        },
      },
    ],
  },
  api: {
    title: "Start a call from the API",
    summary: "One HTTP request places a call with your agent.",
    doc: "api",
    scenes: [
      {
        path: "/developers/api",
        caption: "Send one request with your API key",
        ms: 5200,
        view: {
          kind: "code",
          code: `curl -X POST https://api.yulabs.app/v1/calls \\
  -H "Authorization: Bearer $YULABS_API_KEY" \\
  -d '{
    "to": "+919876543210",
    "agent_id": "agent_sales_v4",
    "consent_confirmed": true
  }'`,
          response: `201 Created  { "call_id": "call_8f2c", "status": "queued" }`,
        },
      },
    ],
  },
  overview: {
    title: "How Yulabs fits together",
    summary: "Agents call your contacts, capture answers, and update your CRM and billing automatically.",
    doc: "introduction",
    scenes: [
      {
        path: "/agent-builder",
        caption: "Build a voice agent by describing what it should do",
        ms: 3600,
        view: {
          kind: "chat",
          messages: [
            { from: "you", text: "Qualify inbound leads in Hindi or English." },
            { from: "ai", text: "Ready. I'll capture budget, timeline and city." },
          ],
        },
      },
      {
        path: "/live-calls",
        caption: "The agent calls and captures structured answers",
        ms: 4400,
        view: {
          kind: "call",
          agent: "Lead Qualifier",
          lines: [
            { who: "agent", text: "What budget are you planning for?" },
            { who: "customer", text: "Around two lakh." },
            { who: "agent", text: "And when would you like to start?" },
            { who: "customer", text: "Next month." },
          ],
          captured: ["budget=200000", "timeline=next_month"],
        },
      },
      {
        path: "/pipeline",
        caption: "Qualified leads move into your sales pipeline",
        ms: 3600,
        view: {
          kind: "kanban",
          columns: [
            { name: "New", cards: ["Meera Joshi", "Karan Das"] },
            { name: "Qualified", cards: ["Zen Retail"] },
            { name: "Proposal", cards: ["Orbit Pay"] },
          ],
          from: 0,
          to: 1,
        },
      },
      {
        path: "/billing",
        caption: "You pay only for minutes used, from a prepaid wallet",
        ms: 3200,
        view: {
          kind: "stats",
          stats: [
            { label: "Wallet", value: 18450, prefix: "₹" },
            { label: "Minutes this month", value: 2310 },
            { label: "Avg. per call", value: 3, prefix: "₹", suffix: ".40" },
          ],
          bars: [0.5, 0.42, 0.6, 0.55, 0.7, 0.66, 0.8, 0.74, 0.9, 1],
        },
      },
    ],
  },
  "prompt-guide": {
    title: "Write a prompt that sounds natural on a call",
    summary: "Give the agent a role, a goal, short spoken lines, and rules for interruptions.",
    doc: "prompt-guide",
    scenes: [
      {
        path: "/agent-builder/prompt",
        caption: "Start with role, goal and tone",
        ms: 5600,
        view: {
          kind: "code",
          code: `# Role
You are Aditya, a friendly renewals assistant.

# Goal
Confirm the renewal and a payment date.

# Style
Short sentences. One question at a time.
If interrupted, stop and listen.`,
          response: "✓ Prompt saved · 4 sections · est. 38 sec per call",
        },
      },
      {
        path: "/agent-builder/test",
        caption: "Test it: the agent stops cleanly when interrupted",
        ms: 4600,
        view: {
          kind: "call",
          agent: "Renewal Reminder",
          lines: [
            { who: "agent", text: "Hi Rahul, your plan renews on the 28th, and…" },
            { who: "customer", text: "Sorry, can you call tomorrow?" },
            { who: "agent", text: "Of course. Is 11am tomorrow okay?" },
          ],
          captured: ["callback=tomorrow 11:00"],
        },
      },
    ],
  },
  variables: {
    title: "Personalise calls with variables",
    summary: "Use contact fields in the opening line and capture answers as new fields.",
    doc: "variables",
    scenes: [
      {
        path: "/agent-builder/settings",
        caption: "Insert contact fields into the opening line",
        ms: 4800,
        view: {
          kind: "form",
          fields: [
            { label: "Opening line", value: "Hi {{first_name}}, calling about your {{plan}} plan." },
            { label: "Capture", value: "will_renew, preferred_date" },
          ],
          submit: "Save variables",
          done: "Saved",
        },
      },
      {
        path: "/call-history/call_8f2c",
        caption: "Captured answers are saved on the contact",
        ms: 4400,
        view: {
          kind: "call",
          agent: "Renewal Reminder",
          lines: [
            { who: "agent", text: "Hi Priya, calling about your Growth plan." },
            { who: "customer", text: "Yes, I'll renew on the 20th." },
          ],
          captured: ["will_renew=yes", "preferred_date=20 Dec"],
        },
      },
    ],
  },
  credits: {
    title: "Top up credits and track usage",
    summary: "Add money to your prepaid wallet and see what each call costs.",
    doc: "credits-and-plans",
    scenes: [
      {
        path: "/billing",
        caption: "Choose an amount and top up your wallet",
        ms: 4000,
        view: {
          kind: "form",
          fields: [
            { label: "Plan", value: "Growth · ₹4.50 / min" },
            { label: "Top-up amount", value: "₹10,000" },
          ],
          submit: "Top up",
          done: "Added",
        },
      },
      {
        path: "/credit-usage",
        caption: "Every call shows its minutes and cost",
        ms: 3800,
        view: {
          kind: "list",
          head: ["Call", "Minutes", "Cost"],
          rows: [
            ["Priya Sharma", "2 min", "₹9.00"],
            ["Rahul Verma", "1 min", "₹4.50"],
            ["Anita Rao", "4 min", "₹18.00"],
            ["Wallet top-up", "—", "+₹10,000"],
          ],
        },
      },
    ],
  },
  payments: {
    title: "Connect Razorpay for payments",
    summary: "Admins add Razorpay keys and the webhook so payments update automatically.",
    doc: "payments",
    scenes: [
      {
        path: "/settings/payments",
        caption: "Paste your Razorpay key ID and webhook secret",
        ms: 4600,
        view: {
          kind: "form",
          fields: [
            { label: "Key ID", value: "rzp_test_••••••••3kQ" },
            { label: "Webhook secret", value: "••••••••••••" },
            { label: "Allowed domain", value: "app.yourcompany.in" },
          ],
          submit: "Save & verify",
          done: "Verified",
        },
      },
      {
        path: "/payments",
        caption: "Payments arrive and match to the right deal",
        ms: 3600,
        view: {
          kind: "list",
          head: ["Customer", "Amount", "Status"],
          rows: [
            ["Acme Foods", "₹24,000", "Captured"],
            ["Nova Labs", "₹8,500", "Captured"],
            ["Zen Retail", "₹12,000", "Failed"],
          ],
        },
      },
    ],
  },
  mcp: {
    title: "Connect an AI assistant over MCP",
    summary: "Add the Yulabs MCP server to your assistant and let it work with your CRM.",
    doc: "mcp",
    scenes: [
      {
        path: "/developers/mcp",
        caption: "Add the server and your key to your MCP client",
        ms: 5000,
        view: {
          kind: "code",
          code: `{
  "mcpServers": {
    "yulabs": {
      "url": "https://api.yulabs.app/mcp",
      "headers": { "Authorization": "Bearer $YULABS_API_KEY" }
    }
  }
}`,
          response: "✓ Connected · 14 tools available",
        },
      },
      {
        path: "assistant",
        caption: "Ask your assistant to work with your CRM",
        ms: 4200,
        view: {
          kind: "chat",
          messages: [
            { from: "you", text: "Which leads from this week haven't been called yet?" },
            { from: "ai", text: "6 leads. Want me to add them to the 'Inbound' campaign?" },
          ],
        },
      },
    ],
  },
} satisfies Record<string, Tutorial>;

export type TutorialId = keyof typeof TUTORIALS;
export const TUTORIAL_IDS = Object.keys(TUTORIALS) as TutorialId[];
