import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { SecureStorageAdapter } from "./secure-storage";
import { supabase } from "./supabase";

export type OrgRole =
  | "owner"
  | "admin"
  | "sales_manager"
  | "team_lead"
  | "sales_rep"
  | "voice_manager"
  | "support_agent"
  | "analyst"
  | "read_only";

export type Org = {
  id: string;
  name: string;
  slug: string;
  business_type?: string | null;
  country?: string | null;
  plan?: string | null;
  wallet_balance_paise?: number | null;
  sarvam_organization_id?: string | null;
  sarvam_workspace_id?: string | null;
  onboarding_completed?: boolean | null;
};

export type Membership = { role: OrgRole; organization: Org };

export const ROLE_LABELS: Record<OrgRole, string> = {
  owner: "Organization Owner",
  admin: "Organization Admin",
  sales_manager: "Sales Manager",
  team_lead: "Team Lead",
  sales_rep: "Sales Representative",
  voice_manager: "Voice Agent Manager",
  support_agent: "Support Agent",
  analyst: "Analyst",
  read_only: "Read-only User",
};

export const canWrite = (r?: OrgRole) => !!r && r !== "read_only" && r !== "analyst";
export const canDelete = (r?: OrgRole) => r === "owner" || r === "admin" || r === "sales_manager";
export const isAdmin = (r?: OrgRole) => r === "owner" || r === "admin";

export const membershipsQuery = {
  queryKey: ["mobile-memberships"],
  queryFn: async (): Promise<Membership[]> => {
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return [];
    const { data, error } = await supabase
      .from("memberships")
      .select("role, organization:organizations(*)")
      .eq("user_id", u.user.id);
    if (error) throw error;
    return ((data ?? []) as unknown as Membership[]).filter((m) => Boolean(m.organization));
  },
};

export type AppMode = "voice" | "crm";
export const APP_MODE_KEY = "yulabs.app_mode";

type Ctx = {
  org: Org;
  role: OrgRole;
  memberships: Membership[];
  switchOrg: (id: string) => void;
  userId: string;
  email: string;
  appMode: AppMode;
  setAppMode: (next: AppMode) => void;
};

const OrgContext = createContext<Ctx | null>(null);
const ORG_STORAGE_KEY = "yulabs.org";

export function OrgProvider({
  memberships,
  userId,
  email,
  children,
}: {
  memberships: Membership[];
  userId: string;
  email: string;
  children: ReactNode;
}) {
  const [id, setId] = useState<string>(memberships[0].organization.id);
  const [appMode, setAppModeState] = useState<AppMode>("voice");

  useEffect(() => {
    let active = true;
    SecureStorageAdapter.getItem(ORG_STORAGE_KEY).then((saved) => {
      if (active && saved && memberships.some((m) => m.organization.id === saved)) {
        setId(saved);
      }
    });
    SecureStorageAdapter.getItem(APP_MODE_KEY).then((savedMode) => {
      if (active && (savedMode === "voice" || savedMode === "crm")) {
        setAppModeState(savedMode);
      }
    });
    return () => {
      active = false;
    };
  }, [memberships]);

  const current = memberships.find((m) => m.organization.id === id) ?? memberships[0];

  return (
    <OrgContext.Provider
      value={{
        org: current.organization,
        role: current.role,
        memberships,
        userId,
        email,
        appMode,
        setAppMode: (next: AppMode) => {
          void SecureStorageAdapter.setItem(APP_MODE_KEY, next);
          setAppModeState(next);
        },
        switchOrg: (nextId: string) => {
          void SecureStorageAdapter.setItem(ORG_STORAGE_KEY, nextId);
          setId(nextId);
        },
      }}
    >
      {children}
    </OrgContext.Provider>
  );
}

export function useOrg() {
  const ctx = useContext(OrgContext);
  if (!ctx) throw new Error("useOrg must be rendered inside OrgProvider");
  return ctx;
}

export function useAppMode() {
  const { appMode, setAppMode } = useOrg();
  return { appMode, setAppMode };
}

export function useMemberships() {
  return useQuery(membershipsQuery);
}
