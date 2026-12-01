import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AudioLines,
  BarChart3,
  Bot,
  Check,
  ChevronLeft,
  Code2,
  FileText,
  IdCard,
  KanbanSquare,
  Loader2,
  Megaphone,
  PhoneCall,
  Plus,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Users,
  Workflow,
  X,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ROLE_LABELS, type OrgRole } from "@/lib/org";
import { formatRupees, PLANS, type PlanId } from "@/lib/pricing";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({
    meta: [
      { title: "Set up your workspace — Yulabs" },
      { name: "description", content: "Choose your platform, personalize your workspace, and get started." },
    ],
  }),
  component: Onboarding,
});

const LANGUAGES = ["English", "Hindi", "Tamil", "Telugu", "Kannada", "Marathi", "Bengali", "Gujarati"];

const PERSONAS = [
  "Outbound sales calls",
  "Lead qualification & CRM",
  "Consultation & appointment booking",
  "Customer support & triage",
  "Policy & payment renewals",
  "Surveys & feedback",
  "Real estate outreach",
  "Education & admissions",
  "Personal use / exploring",
] as const;

const FOLLOWUP_WORKFLOWS = [
  "Outbound AI voice campaigns",
  "Automated pipeline & lead sync",
  "Consultation booking & reminders",
  "Call transcripts & intelligence",
] as const;

const CAPABILITY_TILES = [
  { id: "Voice Agents", icon: Bot, tint: "bg-orange-50 text-orange-600" },
  { id: "Call Campaigns", icon: Megaphone, tint: "bg-rose-50 text-rose-600" },
  { id: "Voice Library", icon: AudioLines, tint: "bg-violet-50 text-violet-600" },
  { id: "Sales Pipeline", icon: KanbanSquare, tint: "bg-emerald-50 text-emerald-600" },
  { id: "Call Analytics", icon: BarChart3, tint: "bg-sky-50 text-sky-600" },
  { id: "Transcripts", icon: FileText, tint: "bg-amber-50 text-amber-600" },
  { id: "Automations", icon: Workflow, tint: "bg-indigo-50 text-indigo-600" },
  { id: "Sales Orders", icon: ReceiptText, tint: "bg-teal-50 text-teal-600" },
  { id: "Client KYC", icon: IdCard, tint: "bg-pink-50 text-pink-600" },
  { id: "API & MCP", icon: Code2, tint: "bg-stone-100 text-stone-700" },
] as const;

function Onboarding() {
  const navigate = useNavigate();
  const qc = useQueryClient();

  const [stepId, setStepId] = useState<
    "platform" | "about" | "persona" | "workflows" | "interests" | "team" | "pricing"
  >("platform");
  const [busy, setBusy] = useState(false);

  const [platform, setPlatform] = useState<"agents" | "crm">("agents");
  const [orgName, setOrgName] = useState("");
  const [language, setLanguage] = useState("English");
  const [referral, setReferral] = useState("");
  const [ageConfirmed, setAgeConfirmed] = useState(true);
  const [ageError, setAgeError] = useState(false);
  const [nameError, setNameError] = useState(false);

  const [persona, setPersona] = useState<string | null>(null);
  const [selectedWorkflows, setSelectedWorkflows] = useState<string[]>([]);
  const [interests, setInterests] = useState<string[]>(["Voice Agents", "Call Campaigns"]);
  const [invites, setInvites] = useState<{ email: string; role: OrgRole }[]>([]);
  const [draftInvite, setDraftInvite] = useState("");
  const [yearly, setYearly] = useState(false);

  // Conditional follow-up step expands the dot pager from 6 to 7 dots when a core CRM/calling persona is selected
  const hasWorkflowBranch = Boolean(persona && persona !== "Personal use / exploring");
  const orderedSteps = (
    hasWorkflowBranch
      ? ["platform", "about", "persona", "workflows", "interests", "team", "pricing"]
      : ["platform", "about", "persona", "interests", "team", "pricing"]
  ) as (typeof stepId)[];

  const currentIdx = Math.max(0, orderedSteps.indexOf(stepId));

  function goBack() {
    if (currentIdx > 0) setStepId(orderedSteps[currentIdx - 1]!);
  }

  function goNext() {
    if (stepId === "about") {
      const missingName = orgName.trim().length < 2;
      setNameError(missingName);
      setAgeError(!ageConfirmed);
      if (missingName || !ageConfirmed) return;
    }
    if (currentIdx < orderedSteps.length - 1) {
      setStepId(orderedSteps[currentIdx + 1]!);
    }
  }

  function toggleWorkflow(item: string) {
    setSelectedWorkflows((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item],
    );
  }

  function toggleInterest(id: string) {
    setInterests((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }

  async function finish(destination: string, selectedPlan?: PlanId) {
    setBusy(true);
    try {
      const cleanName = orgName.trim() || "My Workspace";
      const slug =
        cleanName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") +
        "-" +
        Math.random().toString(36).slice(2, 6);

      const { data: org, error } = await supabase
        .from("organizations")
        .insert({
          name: cleanName,
          business_type: persona ?? "Other",
          country: "India",
          slug,
          onboarding_completed: true,
          onboarding_step: orderedSteps.length,
        })
        .select("id")
        .single();
      if (error) throw error;

      if (invites.length) {
        const { error: e2 } = await supabase
          .from("invitations")
          .insert(invites.map((i) => ({ ...i, organization_id: org.id })));
        if (e2) throw e2;
      }

      localStorage.setItem("yulabs.org", org.id);
      await qc.invalidateQueries({ queryKey: ["memberships"] });
      toast.success("Workspace ready");

      if (selectedPlan && selectedPlan !== "payg") {
        void navigate({ to: "/billing", search: { plan: selectedPlan } });
      } else {
        void navigate({ to: destination });
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not create workspace");
    } finally {
      setBusy(false);
    }
  }

  const offerPlans = PLANS.filter((p) => p.id !== "payg");

  return (
    <div className="flex min-h-screen flex-col justify-between bg-[#f7f7f4] px-4 py-12 text-[#0a0a0a]">
      <div className="flex flex-1 items-center justify-center">
        {/* 1. Choose your platform */}
        {stepId === "platform" && (
          <div className="w-full max-w-3xl animate-rise text-center">
            <h1 className="font-display text-[28px] font-medium tracking-tight">Choose your platform</h1>
            <p className="mt-1.5 text-sm text-[#5c5c5c]">Switch between platforms at any time</p>

            <div className="mt-8 grid gap-4 text-left md:grid-cols-2">
              <button
                type="button"
                onClick={() => setPlatform("agents")}
                className={cn(
                  "rounded-2xl border bg-white p-5 transition",
                  platform === "agents"
                    ? "border-2 border-[#0a0a0a]"
                    : "border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] hover:border-[#0a0a0a]/30",
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="size-10 shrink-0 rounded-xl voice-orb-orange" />
                  <div>
                    <p className="text-sm font-semibold">Yulabs Voice Agents</p>
                    <p className="text-xs text-[#5c5c5c]">Build, test, and run multilingual AI calls</p>
                  </div>
                </div>
                <p className="mt-5 text-[11px] font-medium text-[#8a8a8a]">Features</p>
                <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs text-[#26251e]">
                  <span className="flex items-center gap-2"><Sparkles className="size-3.5 text-[#5c5c5c]" /> Agent Builder</span>
                  <span className="flex items-center gap-2"><AudioLines className="size-3.5 text-[#5c5c5c]" /> Voice Library</span>
                  <span className="flex items-center gap-2"><Megaphone className="size-3.5 text-[#5c5c5c]" /> Call Campaigns</span>
                  <span className="flex items-center gap-2"><PhoneCall className="size-3.5 text-[#5c5c5c]" /> Live Calls</span>
                  <span className="flex items-center gap-2"><FileText className="size-3.5 text-[#5c5c5c]" /> Transcripts</span>
                  <span className="flex items-center gap-2"><ShieldCheck className="size-3.5 text-[#5c5c5c]" /> DNC Registry</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPlatform("crm")}
                className={cn(
                  "rounded-2xl border bg-white p-5 transition",
                  platform === "crm"
                    ? "border-2 border-[#0a0a0a]"
                    : "border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] hover:border-[#0a0a0a]/30",
                )}
              >
                <div className="flex items-center gap-3">
                  <span className="size-10 shrink-0 rounded-xl voice-orb-teal" />
                  <div>
                    <p className="text-sm font-semibold">Yulabs Sales &amp; CRM</p>
                    <p className="text-xs text-[#5c5c5c]">Manage contacts, deals, orders, and renewals</p>
                  </div>
                </div>
                <p className="mt-5 text-[11px] font-medium text-[#8a8a8a]">Features</p>
                <div className="mt-2.5 grid grid-cols-2 gap-x-3 gap-y-2.5 text-xs text-[#26251e]">
                  <span className="flex items-center gap-2"><Users className="size-3.5 text-[#5c5c5c]" /> Contacts &amp; Leads</span>
                  <span className="flex items-center gap-2"><KanbanSquare className="size-3.5 text-[#5c5c5c]" /> Sales Pipeline</span>
                  <span className="flex items-center gap-2"><ReceiptText className="size-3.5 text-[#5c5c5c]" /> Sales Orders</span>
                  <span className="flex items-center gap-2"><IdCard className="size-3.5 text-[#5c5c5c]" /> Client KYC</span>
                  <span className="flex items-center gap-2"><Workflow className="size-3.5 text-[#5c5c5c]" /> Automations</span>
                  <span className="flex items-center gap-2"><BarChart3 className="size-3.5 text-[#5c5c5c]" /> Analytics</span>
                </div>
              </button>
            </div>

            <div className="mt-8 flex justify-center">
              <Button className="rounded-full px-6" onClick={goNext}>
                Continue
              </Button>
            </div>
          </div>
        )}

        {/* 2. Personalize your experience + age-check validation */}
        {stepId === "about" && (
          <div className="w-full max-w-[512px] animate-rise">
            <h1 className="font-display text-2xl font-medium tracking-tight">
              Help us personalize your experience
            </h1>

            <div className="mt-6 space-y-5">
              <div className="space-y-1.5">
                <Label htmlFor="org-name" className="text-xs font-medium text-[#0a0a0a]">
                  What&apos;s your workspace name?
                </Label>
                <Input
                  id="org-name"
                  autoFocus
                  value={orgName}
                  onChange={(e) => {
                    setOrgName(e.target.value);
                    if (e.target.value.trim().length >= 2) setNameError(false);
                  }}
                  placeholder="Acme Realty"
                  className="h-10 rounded-[10px] border-[color-mix(in_srgb,#0a0a0a_14%,#f7f7f4)] bg-white"
                />
                {nameError && (
                  <p className="text-xs text-red-600" role="alert">
                    Enter at least 2 characters for your workspace name.
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="pref-lang" className="text-xs font-medium text-[#0a0a0a]">
                  What&apos;s your preferred language?
                </Label>
                <select
                  id="pref-lang"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="h-10 w-full rounded-[10px] border border-[color-mix(in_srgb,#0a0a0a_14%,#f7f7f4)] bg-white px-3 text-sm"
                >
                  {LANGUAGES.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="referral" className="text-xs font-medium text-[#0a0a0a]">
                  How did you hear about us? <span className="text-[#8a8a8a]">(optional)</span>
                </Label>
                <Input
                  id="referral"
                  value={referral}
                  onChange={(e) => setReferral(e.target.value)}
                  placeholder="A newsletter, search, colleague..."
                  className="h-10 rounded-[10px] border-[color-mix(in_srgb,#0a0a0a_14%,#f7f7f4)] bg-white"
                />
              </div>

              <div>
                <label className="flex cursor-pointer items-start gap-2.5 text-sm leading-snug">
                  <input
                    type="checkbox"
                    checked={ageConfirmed}
                    onChange={(e) => {
                      setAgeConfirmed(e.target.checked);
                      if (e.target.checked) setAgeError(false);
                    }}
                    className="mt-0.5 size-4 rounded accent-[#0a0a0a]"
                  />
                  <span>
                    By checking this box, you confirm you have reached the age of 18 years old (or
                    the age of legal majority where you live).
                  </span>
                </label>
                {ageError && (
                  <p className="mt-1.5 pl-6 text-xs text-red-600" role="alert">
                    You must be an adult to use Yulabs
                  </p>
                )}
              </div>

              <div className="flex items-center gap-3 pt-1">
                <Button type="button" variant="ghost" onClick={goBack} className="rounded-full">
                  Back
                </Button>
                <Button type="button" onClick={goNext} className="rounded-full px-6">
                  Next
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* 3. Two-column persona question */}
        {stepId === "persona" && (
          <div className="grid w-full max-w-3xl animate-rise gap-8 md:grid-cols-12">
            <div className="flex flex-col justify-between md:col-span-5">
              <div>
                <p className="font-display text-xl text-[#8a8a8a]">Let&apos;s tailor the experience.</p>
                <h1 className="font-display mt-1 text-2xl font-medium tracking-tight text-[#0a0a0a]">
                  What would you like to use Yulabs for?
                </h1>
              </div>
              <button
                type="button"
                onClick={goBack}
                aria-label="Back"
                className="mt-8 hidden size-8 place-items-center rounded-full text-[#5c5c5c] hover:bg-[#ecece8] md:grid"
              >
                <ChevronLeft className="size-4" />
              </button>
            </div>

            <div className="space-y-4 md:col-span-7">
              <p className="text-xs font-medium text-[#8a8a8a]">Select one</p>
              <ul className="space-y-2.5" role="radiogroup" aria-label="Use case">
                {PERSONAS.map((item) => {
                  const selected = persona === item;
                  return (
                    <li key={item}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setPersona(item)}
                        className="flex w-full items-center gap-3 text-left text-sm font-medium text-[#0a0a0a]"
                      >
                        <span
                          className={cn(
                            "grid size-5 shrink-0 place-items-center rounded-full border transition",
                            selected
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-black/20 bg-white",
                          )}
                        >
                          {selected && <Check className="size-3" />}
                        </span>
                        <span>{item}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="flex items-center gap-2 pt-3">
                <Button type="button" variant="ghost" onClick={goBack} className="md:hidden">
                  Back
                </Button>
                <Button
                  type="button"
                  variant={persona ? "default" : "outline"}
                  onClick={goNext}
                  className="rounded-full px-6"
                >
                  {persona ? "Continue" : "Skip"}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* 4. Conditional follow-up workflows */}
        {stepId === "workflows" && (
          <div className="grid w-full max-w-3xl animate-rise gap-8 md:grid-cols-12">
            <div className="flex flex-col justify-between md:col-span-5">
              <div>
                <p className="font-display text-xl text-[#8a8a8a]">Let&apos;s tailor the experience.</p>
                <h1 className="font-display mt-1 text-2xl font-medium tracking-tight text-[#0a0a0a]">
                  Which voice workflows do you run?
                </h1>
              </div>
              <button
                type="button"
                onClick={goBack}
                aria-label="Back"
                className="mt-8 hidden size-8 place-items-center rounded-full text-[#5c5c5c] hover:bg-[#ecece8] md:grid"
              >
                <ChevronLeft className="size-4" />
              </button>
            </div>

            <div className="space-y-4 md:col-span-7">
              <p className="text-xs font-medium text-[#8a8a8a]">Select one or more</p>
              <ul className="space-y-2.5">
                {FOLLOWUP_WORKFLOWS.map((item) => {
                  const selected = selectedWorkflows.includes(item);
                  return (
                    <li key={item}>
                      <button
                        type="button"
                        role="checkbox"
                        aria-checked={selected}
                        onClick={() => toggleWorkflow(item)}
                        className="flex w-full items-center gap-3 text-left text-sm font-medium text-[#0a0a0a]"
                      >
                        <span
                          className={cn(
                            "grid size-5 shrink-0 place-items-center rounded-full border transition",
                            selected
                              ? "border-blue-600 bg-blue-600 text-white"
                              : "border-black/20 bg-white",
                          )}
                        >
                          {selected && <Check className="size-3" />}
                        </span>
                        <span>{item}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <div className="flex items-center gap-2 pt-3">
                <Button type="button" variant="ghost" onClick={goBack} className="md:hidden">
                  Back
                </Button>
                <Button
                  type="button"
                  variant={selectedWorkflows.length ? "default" : "outline"}
                  onClick={goNext}
                  className="rounded-full px-6"
                >
                  {selectedWorkflows.length ? "Continue" : "Skip"}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* 5. 5x2 Capability interest tiles */}
        {stepId === "interests" && (
          <div className="w-full max-w-3xl animate-rise text-center">
            <h1 className="font-display text-2xl font-medium tracking-tight text-[#0a0a0a]">
              What would you like to do with Yulabs?
            </h1>
            <p className="mt-1 text-sm text-[#5c5c5c]">Select all that apply</p>

            <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-5">
              {CAPABILITY_TILES.map((tile) => {
                const selected = interests.includes(tile.id);
                return (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => toggleInterest(tile.id)}
                    className={cn(
                      "flex h-28 flex-col items-center justify-center gap-2.5 rounded-xl border bg-white p-3 transition",
                      selected
                        ? "border-2 border-[#0a0a0a]"
                        : "border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] hover:border-[#0a0a0a]/30",
                    )}
                  >
                    <span className={cn("grid size-10 place-items-center rounded-xl", tile.tint)}>
                      <tile.icon className="size-5" />
                    </span>
                    <span className="text-xs font-medium text-[#0a0a0a]">{tile.id}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-7 flex items-center justify-center gap-3">
              <Button type="button" variant="ghost" onClick={goBack} className="rounded-full">
                Back
              </Button>
              <Button type="button" onClick={goNext} className="rounded-full px-6">
                Continue
              </Button>
            </div>
          </div>
        )}

        {/* 6. Optional team invites */}
        {stepId === "team" && (
          <div className="w-full max-w-[512px] animate-rise">
            <h1 className="font-display text-2xl font-medium tracking-tight">Invite your team</h1>
            <p className="mt-1 text-sm text-[#5c5c5c]">
              Teammates join automatically when they sign in with this email. You can skip this step.
            </p>
            <form
              className="mt-6 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                if (draftInvite.includes("@")) {
                  setInvites([...invites, { email: draftInvite.trim(), role: "sales_rep" }]);
                  setDraftInvite("");
                }
              }}
            >
              <Input
                type="email"
                value={draftInvite}
                onChange={(e) => setDraftInvite(e.target.value)}
                placeholder="teammate@company.com"
                className="rounded-[10px] border-[color-mix(in_srgb,#0a0a0a_14%,#f7f7f4)] bg-white"
              />
              <Button type="submit" variant="outline" className="bg-white">
                <Plus /> Add
              </Button>
            </form>
            <ul className="mt-4 space-y-2">
              {invites.map((iv, i) => (
                <li
                  key={i}
                  className="flex items-center gap-2 rounded-xl border border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)] bg-white px-3 py-2 text-sm"
                >
                  <span className="flex-1 truncate">{iv.email}</span>
                  <select
                    value={iv.role}
                    onChange={(e) =>
                      setInvites(
                        invites.map((x, j) => (j === i ? { ...x, role: e.target.value as OrgRole } : x)),
                      )
                    }
                    className="rounded-lg border border-black/10 bg-[#f7f7f4] px-2 py-1 text-xs"
                  >
                    {(Object.keys(ROLE_LABELS) as OrgRole[])
                      .filter((r) => r !== "owner")
                      .map((r) => (
                        <option key={r} value={r}>
                          {ROLE_LABELS[r]}
                        </option>
                      ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setInvites(invites.filter((_, j) => j !== i))}
                    aria-label="Remove"
                  >
                    <X className="size-4 text-[#8a8a8a]" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex items-center justify-between">
              <Button type="button" variant="ghost" onClick={goBack} className="rounded-full">
                Back
              </Button>
              <Button type="button" onClick={goNext} className="rounded-full px-6">
                {invites.length ? "Continue" : "Skip"}
              </Button>
            </div>
          </div>
        )}

        {/* 7. Onboarding plan offer */}
        {stepId === "pricing" && (
          <div className="w-full max-w-4xl animate-rise">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl font-medium tracking-tight text-[#0a0a0a]">
                  Do more with Yulabs
                </h1>
                <p className="mt-1 text-sm text-[#5c5c5c]">Select a plan based on your needs</p>
              </div>
              <div className="flex items-center gap-2 text-xs">
                <button
                  type="button"
                  onClick={() => setYearly(false)}
                  className={cn("font-medium", !yearly ? "text-[#0a0a0a]" : "text-[#8a8a8a]")}
                >
                  Monthly
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={yearly}
                  aria-label="Toggle yearly billing"
                  onClick={() => setYearly((v) => !v)}
                  className={cn(
                    "relative h-5 w-9 rounded-full transition",
                    yearly ? "bg-[#0a0a0a]" : "bg-black/20",
                  )}
                >
                  <span
                    className={cn(
                      "absolute top-0.5 size-4 rounded-full bg-white transition-transform",
                      yearly ? "left-4.5" : "left-0.5",
                    )}
                  />
                </button>
                <button
                  type="button"
                  onClick={() => setYearly(true)}
                  className={cn("font-medium", yearly ? "text-[#0a0a0a]" : "text-[#8a8a8a]")}
                >
                  Yearly
                </button>
                <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                  2 months free
                </span>
              </div>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-3">
              {offerPlans.map((plan) => {
                const isPopular = Boolean(plan.highlight);
                const price = yearly ? Math.round((plan.pricePaise * 10) / 12) : plan.pricePaise;
                return (
                  <div
                    key={plan.id}
                    className={cn(
                      "relative flex flex-col rounded-2xl border bg-white p-5",
                      isPopular
                        ? "border-2 border-[#0a0a0a] shadow-float"
                        : "border-[color-mix(in_srgb,#0a0a0a_12%,#f7f7f4)]",
                    )}
                  >
                    {isPopular && (
                      <span className="mb-2 w-fit rounded-full bg-[#ecece8] px-2.5 py-0.5 text-[11px] font-medium text-[#0a0a0a]">
                        ★ Most Popular
                      </span>
                    )}
                    <h2 className="font-display text-lg font-medium text-[#0a0a0a]">{plan.name}</h2>
                    <p className="mt-2 font-display text-2xl font-medium text-[#0a0a0a]">
                      {formatRupees(price)}
                      <span className="text-xs font-normal text-[#5c5c5c]"> / month</span>
                    </p>
                    <p className="mt-1 text-xs text-[#5c5c5c]">{plan.tagline}</p>

                    <ul className="mt-4 flex-1 space-y-2 text-xs text-[#26251e]">
                      {plan.features.slice(0, 4).map((feat) => (
                        <li key={feat} className="flex items-start gap-2">
                          <Check className="mt-0.5 size-3.5 shrink-0 text-[#0a0a0a]" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>

                    <Button
                      variant={isPopular ? "default" : "outline"}
                      disabled={busy}
                      onClick={() => void finish("/billing", plan.id)}
                      className="mt-5 w-full rounded-[10px]"
                    >
                      {busy && <Loader2 className="size-3.5 animate-spin" />}
                      Select plan
                    </Button>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 rounded-xl bg-[#ecece8] px-4 py-3 text-center text-xs text-[#5c5c5c]">
              <strong className="font-medium text-[#0a0a0a]">Pro is the best way to get started</strong>
              <span className="block text-[11px]">
                Lower per-minute calling rate with bonus credits and full campaign analytics.
              </span>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => void finish("/dashboard")}
                className="rounded-[10px] bg-white"
              >
                {busy && <Loader2 className="size-3.5 animate-spin" />}
                Skip
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={busy}
                onClick={() => void finish("/pricing")}
                className="rounded-[10px] bg-white"
              >
                Explore all plans
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Dynamic dot pager */}
      <div className="mt-8 flex items-center justify-center gap-1.5" aria-label="Onboarding progress">
        {orderedSteps.map((s, idx) => (
          <span
            key={s}
            className={cn(
              "h-1.5 rounded-full transition-all",
              idx === currentIdx ? "w-5 bg-[#0a0a0a]" : "w-1.5 bg-black/15",
            )}
          />
        ))}
      </div>
    </div>
  );
}
