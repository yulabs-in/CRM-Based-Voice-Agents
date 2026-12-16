export type CrmSection = "contacts" | "leads" | "pipeline" | "tasks";

export const CRM_SECTIONS: { key: CrmSection; label: string; singular: string }[] = [
  { key: "contacts", label: "Contacts", singular: "contact" },
  { key: "leads", label: "Leads", singular: "lead" },
  { key: "pipeline", label: "Pipeline", singular: "deal" },
  { key: "tasks", label: "Tasks", singular: "task" },
];

export const CRM_TABLE: Record<CrmSection, "contacts" | "leads" | "deals" | "tasks"> = {
  contacts: "contacts",
  leads: "leads",
  pipeline: "deals",
  tasks: "tasks",
};

export const CRM_COLUMNS: Record<CrmSection, string> = {
  contacts: "id, first_name, last_name, phone, email, status, created_at",
  leads: "id, name, phone, email, source, status, created_at",
  pipeline: "id, title, stage, value, created_at",
  tasks: "id, title, status, priority, due_at, created_at",
};

export const LEAD_STATUSES = ["new", "contacted", "qualified"] as const;

export function isCrmSection(v: unknown): v is CrmSection {
  return v === "contacts" || v === "leads" || v === "pipeline" || v === "tasks";
}

export function crmSingular(section: CrmSection) {
  return CRM_SECTIONS.find((s) => s.key === section)!.singular;
}

/** Display name and subtitle for any CRM row. */
export function crmRowLabel(section: CrmSection, row: Record<string, unknown>) {
  if (section === "contacts") {
    const name =
      `${String(row.first_name ?? "")} ${String(row.last_name ?? "")}`.trim() || "Contact";
    return { title: name, sub: String(row.phone ?? row.email ?? "No contact info") };
  }
  if (section === "leads") {
    return {
      title: String(row.name ?? "Lead"),
      sub: `${String(row.phone ?? row.email ?? "No phone")} · ${String(row.source ?? "CRM")}`,
    };
  }
  if (section === "pipeline") return { title: String(row.title ?? "Untitled deal"), sub: "" };
  return { title: String(row.title ?? "Task"), sub: String(row.priority ?? "medium") };
}
