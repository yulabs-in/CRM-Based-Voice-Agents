import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  AudioLines,
  BookOpen,
  Building,
  Check,
  ChevronsUpDown,
  CornerDownLeft,
  FolderOpen,
  LogOut,
  Megaphone,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Send,
  Sparkles,
  User,
  X,
  PlayCircle,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { isAdmin, ROLE_LABELS, useOrg } from "@/lib/org";
import { initials, useProfile } from "@/lib/profile";
import { VOICES } from "@/lib/voices";
import { Logo } from "./Logo";
import { NAV, type NavGroup } from "./nav";
import { RecordingAutoFetch } from "./RecordingAutoFetch";
import { RealtimeSync } from "./RealtimeSync";
import { PixelFireworksHost } from "@/components/ui/pixel-fireworks";
import { NotificationBell } from "./NotificationBell";
import { BudgetBanner } from "./BudgetBanner";

function SidebarGlideGroup({
  collapsed,
  children,
}: {
  collapsed: boolean;
  children: ReactNode;
}) {
  const groupRef = useRef<HTMLUListElement>(null);
  const [hl, setHl] = useState({ top: 0, height: 0, on: false });

  function moveTo(target: EventTarget | null) {
    const group = groupRef.current;
    const row = (target as HTMLElement | null)?.closest?.("[data-nav-row]") as HTMLElement | null;
    if (!group || !row || !group.contains(row)) return;
    const gRect = group.getBoundingClientRect();
    const rRect = row.getBoundingClientRect();
    setHl({ top: rRect.top - gRect.top, height: rRect.height, on: true });
  }

  return (
    <ul
      ref={groupRef}
      onMouseOver={(e) => moveTo(e.target)}
      onMouseLeave={() => setHl((cur) => ({ ...cur, on: false }))}
      onFocus={(e) => moveTo(e.target)}
      onBlur={(e) => {
        if (!groupRef.current?.contains(e.relatedTarget as Node)) {
          setHl((cur) => ({ ...cur, on: false }));
        }
      }}
      className="group/glide relative flex flex-col gap-0.5"
    >
      <span
        aria-hidden="true"
        className="motion-reduce-instant pointer-events-none absolute left-2 rounded-[7px] bg-black/[0.055]"
        style={{
          top: hl.top,
          height: hl.height,
          width: collapsed ? 36 : "calc(100% - 16px)",
          opacity: hl.on ? 1 : 0,
          transition:
            "top 220ms cubic-bezier(0.23,1,0.32,1), height 220ms cubic-bezier(0.23,1,0.32,1), opacity 150ms ease",
        }}
      />
      {children}
    </ul>
  );
}

function SidebarNav({
  groups,
  collapsed,
  filterQuery = "",
  onNavigate,
}: {
  groups: NavGroup[];
  collapsed: boolean;
  filterQuery?: string;
  onNavigate?: () => void;
}) {
  const path = useRouterState({ select: (s) => s.location.pathname });
  const { role } = useOrg();
  const admin = isAdmin(role);
  const q = filterQuery.trim().toLowerCase();

  return (
    <nav className="flex flex-col gap-3.5 pb-4" aria-label="Workspace navigation">
      {groups
        .filter((g) => !g.adminOnly || admin)
        .map((g, i) => {
          const items = q ? g.items.filter((it) => it.label.toLowerCase().includes(q)) : g.items;
          if (items.length === 0) return null;
          return (
            <div key={i}>
              {g.label && (
                <p
                  aria-hidden={collapsed}
                  className={cn(
                    "motion-reduce-instant mb-1 px-4 text-[11px] font-medium text-[#8a8a8a] transition-[opacity,transform]",
                    collapsed ? "pointer-events-none -translate-x-2 opacity-0" : "translate-x-0 opacity-100",
                  )}
                  style={{
                    transitionDuration: "180ms",
                    transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
                  }}
                >
                  {g.label}
                </p>
              )}
              <SidebarGlideGroup collapsed={collapsed}>
                {items.map((it) => {
                  const active = it.to && (path === it.to || (it.to !== "/" && path.startsWith(it.to + "/")));
                  const rowCls = cn(
                    "motion-reduce-instant relative z-[1] mx-2 flex h-8 items-center rounded-[8px] px-2 text-[13.5px] font-medium active:scale-[0.98]",
                    collapsed ? "w-[36px]" : "w-[208px]",
                    active
                      ? "bg-black/[0.055] text-[#0a0a0a] group-hover/glide:bg-transparent"
                      : "text-[#171717]/75 hover:text-[#0a0a0a]",
                    !it.to && "cursor-default opacity-50",
                  );
                  const rowStyle = {
                    transition:
                      "width 180ms cubic-bezier(0.16,1,0.3,1), background-color 180ms cubic-bezier(0.16,1,0.3,1), color 180ms cubic-bezier(0.16,1,0.3,1), transform 180ms cubic-bezier(0.16,1,0.3,1)",
                  };

                  const content = (
                    <>
                      <span className="flex size-5 shrink-0 items-center justify-center text-[#5c5c5c]">
                        <it.icon className="size-4" />
                      </span>
                      <span
                        aria-hidden={collapsed}
                        className={cn(
                          "motion-reduce-instant ml-2 min-w-0 flex-1 truncate transition-[opacity,transform]",
                          collapsed ? "pointer-events-none -translate-x-2 opacity-0" : "translate-x-0 opacity-100",
                        )}
                        style={{
                          transition:
                            "opacity 180ms ease-out, transform 180ms cubic-bezier(0.16,1,0.3,1)",
                        }}
                      >
                        {it.label}
                      </span>
                    </>
                  );

                  const node = it.to ? (
                    <Link
                      to={it.to}
                      data-nav-row
                      onClick={onNavigate}
                      className={rowCls}
                      style={rowStyle}
                    >
                      {content}
                    </Link>
                  ) : (
                    <span data-nav-row className={rowCls} style={rowStyle}>
                      {content}
                    </span>
                  );

                  return (
                    <li key={it.label}>
                      {collapsed ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div>{node}</div>
                          </TooltipTrigger>
                          <TooltipContent side="right">{it.label}</TooltipContent>
                        </Tooltip>
                      ) : (
                        node
                      )}
                    </li>
                  );
                })}
              </SidebarGlideGroup>
            </div>
          );
        })}
    </nav>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [search, setSearch] = useState(false);
  const [navSearchOpen, setNavSearchOpen] = useState(false);
  const [navQuery, setNavQuery] = useState("");
  const navSearchInputRef = useRef<HTMLInputElement>(null);
  const { org, role, memberships, switchOrg, email, userId } = useOrg();
  const { data: me } = useProfile(userId);
  const navigate = useNavigate();
  const qc = useQueryClient();
  const path = useRouterState({ select: (s) => s.location.pathname });

  async function signOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setSearch((v) => !v);
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const groups = useMemo(() => NAV.filter((g) => !g.adminOnly || isAdmin(role)), [role]);

  // Workspace mode: CRM or Voice Agents. Each mode shows its own sidebar sections.
  const voiceGroup = NAV.find((g) => g.label === "AI Voice");
  const pathIsVoice = !!voiceGroup?.items.some((i) => i.to && (path === i.to || path.startsWith(i.to + "/")));
  const pathIsCrm = NAV.filter((g) => g.label === "CRM" || g.label === "Sales").some((g) =>
    g.items.some((i) => i.to && (path === i.to || path.startsWith(i.to + "/"))),
  );
  const [mode, setMode] = useState<"crm" | "voice">(() => {
    try {
      return localStorage.getItem("yulabs-mode") === "voice" ? "voice" : "crm";
    } catch {
      return "crm";
    }
  });
  useEffect(() => {
    if (pathIsVoice) setMode("voice");
    else if (pathIsCrm) setMode("crm");
  }, [pathIsVoice, pathIsCrm]);
  useEffect(() => {
    try {
      localStorage.setItem("yulabs-mode", mode);
    } catch {
      /* ignore */
    }
  }, [mode]);
  const sidebarGroups = useMemo(
    () =>
      groups.filter((g) =>
        mode === "voice" ? g.label !== "CRM" && g.label !== "Sales" : g.label !== "AI Voice",
      ),
    [groups, mode],
  );
  function switchMode(next: "crm" | "voice") {
    setMode(next);
    navigate({ to: next === "voice" ? "/voice-agents" : "/dashboard" });
  }

  const { data: recentCalls = [] } = useQuery({
    queryKey: ["cmdk-recent-calls", org.id],
    enabled: search,
    queryFn: async () => {
      const { data } = await supabase
        .from("calls")
        .select("id, phone, summary, status")
        .eq("organization_id", org.id)
        .order("created_at", { ascending: false })
        .limit(4);
      return data ?? [];
    },
  });

  const allPages = useMemo(() => {
    const seen = new Set<string>();
    return groups
      .flatMap((g) => g.items)
      .filter((item) => {
        if (!item.to || seen.has(item.to)) return false;
        seen.add(item.to);
        return true;
      });
  }, [groups]);

  const currentLabel = useMemo(() => {
    const hit = allPages.find(
      (p) => p.to && (path === p.to || (p.to !== "/" && path.startsWith(p.to + "/"))),
    );
    return hit?.label ?? "Workspace";
  }, [allPages, path]);

  const sidebarFooter = (
    <div
      aria-hidden={collapsed}
      className={cn(
        "motion-reduce-instant w-[224px] border-t border-black/[0.075] p-3 transition-[opacity,transform]",
        collapsed ? "pointer-events-none -translate-x-2 opacity-0" : "translate-x-0 opacity-100",
      )}
      style={{
        transition: "opacity 180ms ease-out, transform 180ms cubic-bezier(0.16,1,0.3,1)",
      }}
    >
      <Link
        to="/team"
        tabIndex={collapsed ? -1 : 0}
        className="block rounded-xl border border-black/[0.08] bg-white p-3 transition hover:border-black/20 active:scale-[0.98]"
      >
        <div className="flex items-center gap-2 text-xs font-medium text-[#0a0a0a]">
          <Send className="size-3.5 text-[#5c5c5c]" />
          Invite team members
        </div>
        <p className="mt-1 text-[11px] leading-snug text-[#5c5c5c]">
          Bring your team in to collaborate and share your workspace.
        </p>
      </Link>
    </div>
  );

  function toggleCollapsed(next?: boolean) {
    const val = next ?? !collapsed;
    setCollapsed(val);
    if (val) {
      setNavSearchOpen(false);
      setNavQuery("");
    }
  }

  return (
    <TooltipProvider delayDuration={150}>
      <div className="min-h-screen bg-[#f7f7f4] text-[#0a0a0a]">
        {/* Fixed 224px tree clipped by 224px <-> 52px aside over 280ms */}
        <aside
          aria-label="Sidebar"
          className="motion-reduce-instant fixed inset-y-0 left-0 z-30 hidden overflow-hidden border-r border-black/[0.075] bg-[#ecece8] lg:flex"
          style={{
            width: collapsed ? 52 : 224,
            transition: "width 280ms cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        >
          <div className="flex h-full w-[224px] shrink-0 flex-col">
            <div className="relative flex h-[50px] shrink-0 items-center justify-between px-3">
              <div
                className={cn(
                  "motion-reduce-instant flex items-center gap-2 transition-opacity duration-180",
                  collapsed ? "pointer-events-none opacity-0" : "opacity-100",
                )}
              >
                <Link to="/dashboard" tabIndex={collapsed ? -1 : 0}>
                  <Logo showText />
                </Link>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    tabIndex={collapsed ? -1 : 0}
                    className="flex max-w-[92px] items-center gap-1 rounded-[8px] border border-black/[0.08] bg-white px-2 py-1 text-[11px] font-medium text-[#0a0a0a] transition hover:bg-black/[0.02] active:scale-[0.99]"
                  >
                    <span className="truncate">{org.name}</span>
                    <ChevronsUpDown className="size-3 shrink-0 text-[#8a8a8a]" />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="start"
                    className="w-60 origin-top-left"
                    style={{ animation: "pop-in 180ms cubic-bezier(0.23,1,0.32,1) both" }}
                  >
                    <DropdownMenuLabel>Workspaces</DropdownMenuLabel>
                    {memberships.map((m) => (
                      <DropdownMenuItem key={m.organization.id} onClick={() => switchOrg(m.organization.id)}>
                        <Building className="size-3.5" />
                        <span className="flex-1 truncate">{m.organization.name}</span>
                        {m.organization.id === org.id && <Check className="size-3.5" />}
                      </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onClick={() => navigate({ to: "/onboarding" })}>
                      <Plus className="size-3.5" /> New organization
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Collapse control fades out; Expand control fades in at exact x=8px rail center */}
              <button
                type="button"
                aria-label="Collapse sidebar"
                aria-hidden={collapsed}
                tabIndex={collapsed ? -1 : 0}
                onClick={() => toggleCollapsed(true)}
                className={cn(
                  "flex size-8 items-center justify-center rounded-[8px] text-[#5c5c5c] transition-opacity duration-180 hover:bg-black/[0.06] hover:text-[#0a0a0a]",
                  collapsed ? "pointer-events-none opacity-0" : "opacity-100",
                )}
              >
                <PanelLeftClose className="size-4" />
              </button>
              <button
                type="button"
                aria-label="Expand sidebar"
                aria-hidden={!collapsed}
                tabIndex={collapsed ? 0 : -1}
                onClick={() => toggleCollapsed(false)}
                className={cn(
                  "absolute left-2 top-2 flex size-9 items-center justify-center rounded-[8px] text-[#5c5c5c] transition-opacity duration-180 hover:bg-black/[0.06] hover:text-[#0a0a0a]",
                  collapsed ? "opacity-100" : "pointer-events-none opacity-0",
                )}
              >
                <PanelLeftOpen className="size-4" />
              </button>
            </div>

            {/* Right-anchored sidebar filter search (grows 28px -> 100% on 180ms curve) */}
            <div
              aria-hidden={collapsed}
              className={cn(
                "motion-reduce-instant relative mx-2 mb-2 h-8 shrink-0 transition-[opacity,transform]",
                collapsed ? "pointer-events-none -translate-x-2 opacity-0" : "translate-x-0 opacity-100",
              )}
              style={{ transition: "opacity 180ms ease-out, transform 180ms cubic-bezier(0.16,1,0.3,1)" }}
            >
              <div
                aria-hidden={navSearchOpen}
                className={cn(
                  "motion-reduce-instant absolute inset-0 flex items-center px-2 text-[11.5px] font-medium text-[#8a8a8a] transition-[opacity,transform]",
                  navSearchOpen ? "pointer-events-none -translate-x-1 opacity-0" : "translate-x-0 opacity-100",
                )}
                style={{
                  transitionDuration: "180ms",
                  transitionTimingFunction: "cubic-bezier(0.16,1,0.3,1)",
                }}
              >
                <span>Navigation</span>
              </div>

              <button
                type="button"
                aria-label="Filter navigation"
                aria-expanded={navSearchOpen}
                tabIndex={collapsed || navSearchOpen ? -1 : 0}
                onClick={() => {
                  setNavSearchOpen(true);
                  window.setTimeout(() => navSearchInputRef.current?.focus(), 0);
                }}
                className={cn(
                  "absolute right-0 top-0 z-[1] flex size-8 items-center justify-center rounded-[8px] text-[#5c5c5c] transition duration-180 hover:bg-black/[0.06] hover:text-[#0a0a0a] active:scale-[0.96]",
                  navSearchOpen ? "pointer-events-none opacity-0" : "opacity-100",
                )}
              >
                <Search className="size-3.5" />
              </button>

              <div
                className={cn(
                  "motion-reduce-instant absolute right-0 top-0 z-[2] flex h-8 items-center overflow-hidden rounded-[8px] bg-white shadow-[0_0_0_1px_rgba(10,10,10,0.08)] transition-[width,opacity]",
                  navSearchOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0",
                )}
                style={{
                  width: navSearchOpen ? "100%" : 28,
                  transitionDuration: "180ms",
                  transitionTimingFunction: "cubic-bezier(0.16,1,0.3,1)",
                }}
              >
                <Search className="ml-2 size-3.5 shrink-0 text-[#8a8a8a]" />
                <input
                  ref={navSearchInputRef}
                  value={navQuery}
                  tabIndex={navSearchOpen && !collapsed ? 0 : -1}
                  onChange={(e) => setNavQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") {
                      setNavSearchOpen(false);
                      setNavQuery("");
                    }
                  }}
                  placeholder="Filter menu…"
                  aria-label="Filter sidebar navigation"
                  className="ml-1.5 min-w-0 flex-1 bg-transparent text-[12.5px] font-medium text-[#0a0a0a] outline-none placeholder:text-[#8a8a8a]"
                />
                <button
                  type="button"
                  aria-label="Close navigation filter"
                  tabIndex={navSearchOpen && !collapsed ? 0 : -1}
                  onClick={() => {
                    setNavSearchOpen(false);
                    setNavQuery("");
                  }}
                  className="flex size-8 shrink-0 items-center justify-center rounded-[8px] text-[#8a8a8a] hover:bg-black/[0.05] hover:text-[#0a0a0a]"
                >
                  <X className="size-3.5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto pt-1">
              <SidebarNav groups={sidebarGroups} collapsed={collapsed} filterQuery={navQuery} />
            </div>
            {sidebarFooter}
          </div>
        </aside>

        {/* Mobile drawer */}
        <Sheet open={mobile} onOpenChange={setMobile}>
          <SheetContent side="left" className="w-72 overflow-y-auto bg-[#ecece8] p-0">
            <SheetTitle className="flex h-[50px] items-center border-b border-black/[0.075] px-4">
              <Logo />
            </SheetTitle>
            <div className="pt-3">
              <SidebarNav groups={sidebarGroups} collapsed={false} onNavigate={() => setMobile(false)} />
            </div>
            {sidebarFooter}
          </SheetContent>
        </Sheet>

        {/* Main area synced to 224px <-> 52px over 280ms */}
        <div
          className={cn(
            "motion-reduce-instant",
            collapsed ? "lg:pl-[52px]" : "lg:pl-[224px]",
          )}
          style={{
            transition: "padding-left 280ms cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        >
          {/* 50px top bar */}
          <header className="sticky top-0 z-20 flex h-[50px] items-center gap-2 border-b border-black/[0.075] bg-[#f7f7f4]/95 px-3 backdrop-blur md:px-5">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobile(true)}
              aria-label="Open menu"
            >
              <Menu className="size-4" />
            </Button>
<div
              role="tablist"
              aria-label="Workspace mode"
              className="flex shrink-0 items-center rounded-[10px] bg-[#ecece8] p-0.5"
            >
              {([
                ["crm", "CRM"],
                ["voice", "Voice Agents"],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={mode === key}
                  onClick={() => switchMode(key)}
                  className={cn(
                    "h-7 whitespace-nowrap rounded-[8px] px-2.5 text-[12.5px] font-medium transition",
                    mode === key ? "bg-white text-[#0a0a0a] shadow-sm" : "text-[#5c5c5c] hover:text-[#0a0a0a]",
                  )}
                >
                  {label}
                </button>
              ))}
            </div>

            <span className="hidden truncate text-[13px] font-medium text-[#0a0a0a] xl:inline">{currentLabel}</span>

            {/* Centered 256px Search trigger */}
            <div className="flex flex-1 justify-center px-2">
              <button
                type="button"
                onClick={() => setSearch(true)}
                className="flex h-8 w-full max-w-[256px] items-center gap-2 rounded-[10px] border border-black/10 bg-[#ecece8] px-2.5 text-[13px] text-[#5c5c5c] transition hover:border-black/20 hover:bg-white"
              >
                <Search className="size-3.5 shrink-0 text-[#8a8a8a]" />
                <span className="truncate">Search everything...</span>
                <kbd className="ml-auto hidden rounded border border-black/10 bg-white px-1.5 font-mono text-[10px] text-[#5c5c5c] sm:inline">
                  ⌘K
                </kbd>
              </button>
            </div>

            <div className="flex items-center gap-1.5">
              <Button variant="outline" size="sm" className="hidden h-8 sm:inline-flex" asChild>
                <Link to="/docs/$slug" params={{ slug: "introduction" }}>
                  <BookOpen className="size-3.5" /> Docs
                </Link>
              </Button>
              <Button variant="outline" size="sm" className="hidden h-8 lg:inline-flex" asChild>
                <Link to="/docs/$slug" params={{ slug: "tutorials" }}>
                  <PlayCircle className="size-3.5" /> Tutorials
                </Link>
              </Button>
              <Button variant="outline" size="sm" className="hidden h-8 md:inline-flex" asChild>
                <Link to="/billing">Upgrade</Link>
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="sm" className="h-8 gap-1">
                    <Plus className="size-3.5" />
                    <span className="hidden sm:inline">New</span>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={() => navigate({ to: "/agent-builder" })}>
                    <Sparkles className="size-3.5" /> Voice Agent
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  {(["/contacts", "/leads", "/companies", "/deals", "/tasks"] as const).map((to) => (
                    <DropdownMenuItem key={to} onClick={() => navigate({ to, search: { new: true } })}>
                      New {to.slice(1, -1).replace("companie", "company")}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <Button variant="ghost" size="icon" className="hidden h-8 w-8 sm:inline-flex" asChild aria-label="Assets">
                <Link to="/call-recordings">
                  <FolderOpen className="size-4 text-[#5c5c5c]" />
                </Link>
              </Button>
              <NotificationBell />
              <DropdownMenu>
                <DropdownMenuTrigger
                  aria-label="Account menu"
                  className="ml-0.5 grid size-8 place-items-center overflow-hidden rounded-full bg-[#0a0a0a] text-xs font-semibold text-white"
                >
                  {me?.avatar_url ? (
                    <img src={me.avatar_url} alt="" className="size-full object-cover" />
                  ) : (
                    initials(me?.full_name, email)
                  )}
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuLabel className="font-normal">
                    <p className="truncate font-semibold">{me?.full_name || email}</p>
                    <p className="truncate text-xs text-[#5c5c5c]">{email}</p>
                    <p className="text-xs text-[#8a8a8a]">{ROLE_LABELS[role]}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => navigate({ to: "/profile" })}>
                    <User className="size-3.5" /> Profile
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate({ to: "/billing" })}>
                    Credits &amp; Billing
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => navigate({ to: "/settings" })}>Settings</DropdownMenuItem>
                  <DropdownMenuItem onClick={signOut} className="text-destructive">
                    <LogOut className="size-3.5" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </header>

          <main className="w-full px-4 py-5 md:px-7">
            <BudgetBanner />
            {children}
            <RecordingAutoFetch />
            <RealtimeSync />
          </main>
        </div>

        {/* Cmd+K Search Palette */}
        <CommandDialog open={search} onOpenChange={setSearch}>
          <CommandInput placeholder="Search actions, voices, calls, pages..." />
          <CommandList className="max-h-[420px] pb-2">
            <CommandEmpty>No matching actions, voices, or pages.</CommandEmpty>
            <CommandGroup heading="Quick actions">
              {[
                {
                  title: "Create a voice agent",
                  sub: "Agent Builder · Script, voice & opening line",
                  icon: Sparkles,
                  to: "/agent-builder",
                },
                {
                  title: "Explore Voice Library",
                  sub: `${VOICES.length} Classic & Flash voices`,
                  icon: AudioLines,
                  to: "/voices",
                },
                {
                  title: "Launch Call Campaign",
                  sub: "Projects, cohorts & outbound dialing",
                  icon: Megaphone,
                  to: "/call-campaigns",
                },
              ].map((action) => (
                <CommandItem
                  key={action.title}
                  onSelect={() => {
                    setSearch(false);
                    navigate({ to: action.to });
                  }}
                  className="group flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#ecece8] text-[#0a0a0a]">
                      <action.icon className="size-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#0a0a0a]">{action.title}</p>
                      <p className="truncate text-xs text-[#5c5c5c]">{action.sub}</p>
                    </div>
                  </div>
                  <span className="hidden items-center gap-1 text-xs text-[#5c5c5c] group-data-[selected=true]:inline-flex">
                    Open
                    <kbd className="grid size-5 place-items-center rounded border border-black/10 bg-white">
                      <CornerDownLeft className="size-3" />
                    </kbd>
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>

            {recentCalls.length > 0 && (
              <CommandGroup heading="Recent">
                {recentCalls.map((call, idx) => (
                  <CommandItem
                    key={call.id}
                    value={`${call.summary ?? ""} ${call.phone}`}
                    onSelect={() => {
                      setSearch(false);
                      navigate({ to: "/call-history" });
                    }}
                    className="group flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={cn(
                          "size-7 shrink-0 rounded-full",
                          idx % 2 === 0 ? "voice-orb-violet" : "voice-orb-orange",
                        )}
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#0a0a0a]">
                          {call.summary || call.phone}
                        </p>
                        <p className="truncate text-xs text-[#5c5c5c]">
                          Call History · {call.status}
                        </p>
                      </div>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}

            <CommandGroup heading="Voices">
              {VOICES.slice(0, 8).map((v, idx) => (
                <CommandItem
                  key={v.id}
                  value={`voice ${v.speaker} ${v.style} ${v.languages.join(" ")}`}
                  onSelect={() => {
                    setSearch(false);
                    navigate({ to: "/voices" });
                  }}
                  className="flex items-center gap-3"
                >
                  <span
                    className={cn(
                      "size-7 shrink-0 rounded-full",
                      idx % 2 === 0 ? "voice-orb-teal" : "voice-orb-blue",
                    )}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#0a0a0a]">
                      {v.speaker} — {v.style}
                    </p>
                    <p className="truncate text-xs text-[#5c5c5c]">Voice Library</p>
                  </div>
                </CommandItem>
              ))}
            </CommandGroup>

            <CommandGroup heading="Pages">
              {allPages.map((p) => (
                <CommandItem
                  key={p.to}
                  onSelect={() => {
                    setSearch(false);
                    navigate({ to: p.to! });
                  }}
                >
                  <p.icon className="size-4 text-[#5c5c5c]" /> {p.label}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </CommandDialog>
        <PixelFireworksHost />
      </div>
    </TooltipProvider>
  );
}
