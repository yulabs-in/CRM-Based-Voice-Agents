import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Bot, Code2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "@/components/app/PageHeader";
import { isAdmin, ROLE_LABELS, useOrg, type OrgRole } from "@/lib/org";
import { useProfile } from "@/lib/profile";
import { getUsageSettings, updateUsageSettings } from "@/lib/usage.functions";
import type { UsageRounding } from "@/lib/usage";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/_app/settings")({
  head: () => ({
    meta: [
      { title: "Settings — Yulabs" },
      { name: "description", content: "Manage your profile, workspace memberships, and preferences." },
      { property: "og:title", content: "Settings — Yulabs" },
    ],
  }),
  component: Settings,
});

const FIELDS = [
  ["name", "Organization name"],
  ["website", "Website"],
  ["phone", "Phone"],
  ["industry", "Industry"],
  ["business_type", "Business type"],
  ["country", "Country"],
  ["timezone", "Timezone"],
] as const;
const ASSIGNABLE_ROLES: OrgRole[] = ["sales_rep", "sales_manager", "voice_manager", "admin", "owner"];

function Settings() {
  const { org, role, email, userId } = useOrg();
  const { data: profile } = useProfile(userId);
  const qc = useQueryClient();
  const admin = isAdmin(role);

  const [tab, setTab] = useState<"profile" | "workspaces" | "apps">("profile");
  const [f, setF] = useState(
    () => Object.fromEntries(FIELDS.map(([k]) => [k, org[k] ?? ""])) as Record<string, string>,
  );
  const [busy, setBusy] = useState(false);

  const initialRole =
    ((org as { meeting_assignment?: { role?: string } }).meeting_assignment?.role as OrgRole | undefined) ??
    "sales_rep";
  const [assignRole, setAssignRole] = useState<OrgRole>(
    ASSIGNABLE_ROLES.includes(initialRole) ? initialRole : "sales_rep",
  );
  const [savingBooking, setSavingBooking] = useState(false);

  // Profile name dialog state
  const [nameDialog, setNameDialog] = useState(false);
  const [givenName, setGivenName] = useState("");
  const [savingName, setSavingName] = useState(false);

  useEffect(() => {
    if (profile?.full_name) setGivenName(profile.full_name);
  }, [profile?.full_name]);

  async function saveOrg(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase
      .from("organizations")
      .update(f as Record<(typeof FIELDS)[number][0], string>)
      .eq("id", org.id);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Settings saved");
    void qc.invalidateQueries({ queryKey: ["memberships"] });
  }

  async function saveGivenName(e: FormEvent) {
    e.preventDefault();
    const clean = givenName.trim();
    if (!clean) return;
    setSavingName(true);
    const { error } = await supabase.from("profiles").update({ full_name: clean }).eq("id", userId);
    setSavingName(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setNameDialog(false);
    toast.success("Given name updated");
    void qc.invalidateQueries({ queryKey: ["profile", userId] });
  }

  async function saveMeetingAssignment(nextRole: OrgRole) {
    setAssignRole(nextRole);
    setSavingBooking(true);
    const { error } = await supabase
      .from("organizations")
      .update({ meeting_assignment: { mode: "deal_owner_then_round_robin", role: nextRole } })
      .eq("id", org.id);
    setSavingBooking(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Consultation assignment updated");
    void qc.invalidateQueries({ queryKey: ["memberships"] });
  }

  return (
    <div className="animate-rise space-y-6">
      <PageHeader
        title="Settings"
        description="Manage your profile and workspace memberships."
      />

      <div className="flex gap-6 border-b border-black/[0.08]">
        {(
          [
            ["profile", "Profile"],
            ["workspaces", "Workspaces"],
            ["apps", "Connected Apps"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={cn(
              "border-b-2 pb-2.5 text-sm font-medium transition",
              tab === id ? "border-[#0a0a0a] text-[#0a0a0a]" : "border-transparent text-[#5c5c5c] hover:text-black",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "profile" && (
        <div className="max-w-3xl divide-y divide-black/[0.075]">
          <div className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="text-sm font-medium text-[#0a0a0a]">E-Mail Address</p>
              <p className="mt-0.5 text-xs text-[#5c5c5c]">{email}</p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="text-sm font-medium text-[#0a0a0a]">Given Name</p>
              <p className="mt-0.5 text-xs text-[#5c5c5c]">{profile?.full_name || "Not set"}</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => setNameDialog(true)}>
              Update Given Name
            </Button>
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="text-sm font-medium text-[#0a0a0a]">Current Plan</p>
              <p className="mt-0.5 text-xs text-[#5c5c5c]">Manage credits, top-ups, and plan rate</p>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to="/billing">Manage Subscription</Link>
            </Button>
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="text-sm font-medium text-[#0a0a0a]">Usage &amp; Credit Ceilings</p>
              <p className="mt-0.5 text-xs text-[#5c5c5c]">
                Monitor workspace spend, call minutes, and monthly limits.
              </p>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to="/usage">See Details</Link>
            </Button>
          </div>

          <div className="flex items-center justify-between gap-4 py-4">
            <div>
              <p className="text-sm font-medium text-[#0a0a0a]">Full Profile &amp; Avatar</p>
              <p className="mt-0.5 text-xs text-[#5c5c5c]">Update avatar and personal preferences</p>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to="/profile">Open Profile</Link>
            </Button>
          </div>
        </div>
      )}

      {tab === "workspaces" && (
        <div className="space-y-6">
          <form onSubmit={saveOrg} className="max-w-2xl rounded-2xl border border-black/10 bg-white p-6">
            <h2 className="text-base font-semibold text-[#0a0a0a]">Organization details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {FIELDS.map(([k, l]) => (
                <div key={k} className="space-y-1.5">
                  <Label htmlFor={k}>{l}</Label>
                  <Input
                    id={k}
                    disabled={!admin}
                    value={f[k]}
                    onChange={(e) => setF({ ...f, [k]: e.target.value })}
                    className="rounded-[10px] border-black/10"
                  />
                </div>
              ))}
            </div>
            {admin && (
              <Button className="mt-6" disabled={busy}>
                Save changes
              </Button>
            )}
          </form>

          {admin && <UsageSettingsSection orgId={org.id} />}

          {admin && (
            <div className="max-w-2xl space-y-3 rounded-2xl border border-black/10 bg-white p-6">
              <div>
                <h2 className="text-base font-semibold">Consultation booking</h2>
                <p className="text-sm text-[#5c5c5c]">
                  Choose who receives AI-booked consultations when no deal owner is assigned.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <span>Consultations are assigned to: Deal owner, else round-robin among</span>
                <Select
                  value={assignRole}
                  onValueChange={(v) => void saveMeetingAssignment(v as OrgRole)}
                  disabled={savingBooking}
                >
                  <SelectTrigger className="h-9 w-44 rounded-[10px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {ASSIGNABLE_ROLES.map((r) => (
                      <SelectItem key={r} value={r}>
                        {ROLE_LABELS[r]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}
        </div>
      )}

      {tab === "apps" && (
        <div className="max-w-2xl space-y-4">
          <div className="flex flex-col gap-4 rounded-2xl border border-black/10 bg-white p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-base font-semibold">Developer access</h2>
              <p className="text-sm text-[#5c5c5c]">
                Manage REST API keys and MCP server keys for external apps and AI assistants.
              </p>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              <Button variant="outline" size="sm" asChild>
                <Link to="/lead-widget">Lead Widget</Link>
              </Button>
              <Button variant="outline" size="sm" asChild className="gap-1.5">
                <Link to="/developers/api">
                  <Code2 className="h-4 w-4" /> API
                </Link>
              </Button>
              <Button variant="outline" size="sm" asChild className="gap-1.5">
                <Link to="/developers/mcp">
                  <Bot className="h-4 w-4" /> MCP
                </Link>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Update Given Name dialog */}
      <Dialog open={nameDialog} onOpenChange={setNameDialog}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Update Given Name</DialogTitle>
            <DialogDescription>This name appears across your workspace and attribution filters.</DialogDescription>
          </DialogHeader>
          <form onSubmit={saveGivenName} className="space-y-4">
            <Input
              value={givenName}
              onChange={(e) => setGivenName(e.target.value)}
              placeholder="Your name"
              required
              className="rounded-[10px]"
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setNameDialog(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingName}>
                Save
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function UsageSettingsSection({ orgId }: { orgId: string }) {
  const qc = useQueryClient();
  const fetchSettings = useServerFn(getUsageSettings);
  const saveSettings = useServerFn(updateUsageSettings);

  const query = useQuery({
    queryKey: ["usage-settings", orgId],
    queryFn: () => fetchSettings({ data: { organizationId: orgId } }),
  });

  const [costPerMinute, setCostPerMinute] = useState("0");
  const [costPerAttempt, setCostPerAttempt] = useState("0");
  const [monthlyBudget, setMonthlyBudget] = useState("");
  const [hardStop, setHardStop] = useState(false);
  const [rounding, setRounding] = useState<UsageRounding>("per_call_minute");

  useEffect(() => {
    const s = query.data?.settings;
    if (!s) return;
    setCostPerMinute(String(s.cost_per_minute));
    setCostPerAttempt(String(s.cost_per_attempt));
    setMonthlyBudget(s.monthly_budget != null ? String(s.monthly_budget) : "");
    setHardStop(s.hard_stop);
    setRounding(s.rounding);
  }, [query.data]);

  const save = useMutation({
    mutationFn: () =>
      saveSettings({
        data: {
          organizationId: orgId,
          cost_per_minute: Number(costPerMinute) || 0,
          cost_per_attempt: Number(costPerAttempt) || 0,
          monthly_budget: monthlyBudget.trim() ? Number(monthlyBudget) : null,
          hard_stop: hardStop,
          rounding,
        },
      }),
    onSuccess: () => {
      toast.success("Usage & budget settings saved");
      void qc.invalidateQueries({ queryKey: ["usage-settings", orgId] });
      void qc.invalidateQueries({ queryKey: ["usage-dashboard", orgId] });
      void qc.invalidateQueries({ queryKey: ["budget-status", orgId] });
    },
    onError: (err) => toast.error(err.message),
  });

  return (
    <form
      id="usage"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
      className="max-w-2xl space-y-5 rounded-2xl border border-black/10 bg-white p-6"
    >
      <div>
        <h2 className="text-base font-semibold">Usage &amp; calling budget</h2>
        <p className="text-sm text-[#5c5c5c]">
          Configure INR calling rates, minute rounding, and monthly budget alerts.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="cost_per_minute">Cost per minute (₹)</Label>
          <Input
            id="cost_per_minute"
            type="number"
            min="0"
            step="0.01"
            value={costPerMinute}
            onChange={(e) => setCostPerMinute(e.target.value)}
            className="rounded-[10px]"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cost_per_attempt">Cost per attempt (₹, optional)</Label>
          <Input
            id="cost_per_attempt"
            type="number"
            min="0"
            step="0.01"
            value={costPerAttempt}
            onChange={(e) => setCostPerAttempt(e.target.value)}
            className="rounded-[10px]"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="monthly_budget">Monthly budget (₹)</Label>
          <Input
            id="monthly_budget"
            type="number"
            min="0"
            step="1"
            placeholder="No budget limit"
            value={monthlyBudget}
            onChange={(e) => setMonthlyBudget(e.target.value)}
            className="rounded-[10px]"
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="usage_rounding">Minute rounding</Label>
          <Select value={rounding} onValueChange={(v) => setRounding(v as UsageRounding)}>
            <SelectTrigger id="usage_rounding" className="rounded-[10px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="per_call_minute">Per-call minute (round up)</SelectItem>
              <SelectItem value="exact">Exact seconds</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex items-start justify-between gap-4 rounded-xl border border-black/10 bg-[#ecece8] p-4">
        <div className="space-y-1">
          <Label htmlFor="hard_stop" className="font-medium">
            Hard stop on new campaigns
          </Label>
          <p className="text-xs text-[#5c5c5c]">
            When the month&apos;s estimated spend reaches the budget, new campaigns can&apos;t be
            launched. Running campaigns and test calls are not affected.
          </p>
        </div>
        <Switch id="hard_stop" checked={hardStop} onCheckedChange={setHardStop} />
      </div>

      <Button type="submit" disabled={save.isPending}>
        Save usage settings
      </Button>
    </form>
  );
}
