import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  buildSeed,
  customerDirectory,
  DEMO_ADMIN,
  uid,
  type Agent,
  type Assignment,
  type Customer,
  type DirectoryUser,
  type Delegation,
  type ExternalContact,
  type ForwardingPlan,
  type LogEntry,
  type Seed,
  type Template,
  type VacationPlan,
} from "./data";
import { onboardingSetup, onboardingRule, ruleRole, sameName } from "./departmentSetup";
import { clearDemoRecallHistory, migrateDemoRecallHistory } from "./emailRecallDemo";
import {
  seedMembershipRules,
  seedTeamTemplates,
  seedMembershipDefaults,
  type MembershipDefaults,
  type TeamTemplate,
  type MembershipRule,
} from "./groupsSpaces";

export type CustomerTab =
  | "directory"
  | "signatures"
  | "delegates"
  | "forwarding"
  | "vacation"
  | "domains"
  | "history"
  | "email-recall"
  | "add-contact";
export type AccessRole = "super-admin" | "admin";
export interface AccessGrant {
  email: string;
  name: string;
  role: AccessRole;
  userId?: string;
}

export type Route =
  | { name: "setup" }
  | { name: "users" }
  | {
      name: "customer";
      id: string;
      tab?: CustomerTab;
      logId?: string;
      recallUserId?: string;
      recallMessageId?: string;
    }
  | { name: "template"; customerId: string; templateId: string }
  | { name: "assign"; customerId: string; templateId?: string }
  | { name: "groups-rules"; entryId?: string }
  | { name: "department-editor"; departmentId?: string };

interface Toast {
  id: number;
  message: string;
  tone: "success" | "info" | "error";
}

export interface BatchCommit {
  assignments?: Record<string, Assignment>;
  addDelegations?: Delegation[];
  removeDelegationIds?: string[];
}

interface Store {
  agent: Agent | null;
  setupComplete: boolean;
  onboardingDialog: "setup" | "ready-demo" | "ready-connected" | null;
  dismissOnboarding: () => void;
  data: Seed;
  route: Route;
  navigate: (r: Route, options?: { preserveScroll?: boolean }) => void;
  login: (agent: Agent) => void;
  logout: () => void;
  connected: boolean;
  accessGrants: AccessGrant[];
  vacationPlans: VacationPlan[];
  saveVacationPlans: (plans: VacationPlan[]) => void;
  forwardingPlans: ForwardingPlan[];
  saveForwardingPlan: (plan: ForwardingPlan) => void;
  membershipDefaults: MembershipDefaults;
  saveMembershipDefaults: (defaults: MembershipDefaults) => void;
  teamTemplates: TeamTemplate[];
  saveTeamTemplate: (template: TeamTemplate) => void;
  deleteTeamTemplate: (id: string) => void;
  membershipRules: MembershipRule[];
  saveMembershipRule: (rule: MembershipRule) => void;
  deleteMembershipRule: (id: string) => void;
  setMembershipRuleEnabled: (id: string, enabled: boolean) => void;
  createEmployee: (employee: DirectoryUser, log: LogEntry) => void;
  updateEmployee: (employee: DirectoryUser) => void;
  deleteEmployee: (userId: string) => void;
  previewWorkspace: () => void;
  verifyConnection: (file: File) => Promise<string | null>;
  grantAccess: (
    userId: string,
    role: AccessRole,
  ) => "granted" | "duplicate" | "invalid-user" | "forbidden";
  grantAccessBulk: (
    userIds: string[],
    role: AccessRole,
  ) => { granted: number; skipped: number } | "forbidden";
  updateAccessRole: (
    email: string,
    role: AccessRole,
  ) => "updated" | "unchanged" | "missing" | "protected" | "forbidden";
  removeAccess: (email: string) => "removed" | "missing" | "protected" | "forbidden";
  addCustomer: (
    details: Pick<Customer, "name" | "domain" | "serviceAccount" | "contactEmail">,
  ) => Customer | null;
  addExternalContact: (
    contact: Pick<ExternalContact, "customerId" | "name" | "organization" | "email" | "mobile">,
  ) => "added" | "duplicate" | "directory" | "invalid";
  saveTemplate: (t: Template) => void;
  deleteTemplate: (id: string) => void;
  commitBatch: (log: LogEntry, changes: BatchCommit) => void;
  toasts: Toast[];
  toast: (message: string, tone?: Toast["tone"]) => void;
  resetDemo: () => void;
}

export const WORKSPACE_ID = "c_brio";
const KEY = "brio-customer-portal-test-v1";
const Ctx = createContext<Store | null>(null);

const modulePages: CustomerTab[] = [
  "directory",
  "signatures",
  "delegates",
  "forwarding",
  "vacation",
  "domains",
  "email-recall",
  "add-contact",
  "history",
];
const modulePaths: Record<CustomerTab, string> = {
  directory: "directory",
  signatures: "signatures",
  delegates: "delegates",
  forwarding: "forwarding",
  vacation: "vacation",
  domains: "domains",
  "email-recall": "email-recall",
  "add-contact": "shared-contacts",
  history: "history",
};

export function routeUrl(route: Route): string {
  if (route.name === "setup") return "#/setup";
  if (route.name === "users") return "#/users";
  if (route.name === "groups-rules")
    return route.entryId
      ? "#/groups-and-spaces/departments/" + encodeURIComponent(route.entryId) + "/details"
      : "#/groups-and-spaces/rules";
  if (route.name === "department-editor")
    return (
      "#/groups-and-spaces/departments/" +
      (route.departmentId ? encodeURIComponent(route.departmentId) + "/edit" : "new")
    );
  if (route.name === "template")
    return `#/signatures/template/${encodeURIComponent(route.templateId)}`;
  if (route.name === "assign")
    return `#/signatures/assign${route.templateId ? `/${encodeURIComponent(route.templateId)}` : ""}`;
  const params = new URLSearchParams();
  if (route.logId) params.set("log", route.logId);
  if (route.recallUserId) params.set("user", route.recallUserId);
  if (route.recallMessageId) params.set("message", route.recallMessageId);
  const query = params.toString();
  return `#/${modulePaths[route.tab ?? "directory"]}${query ? `?${query}` : ""}`;
}

function routeFromUrl(): Route {
  const [path, query = ""] = window.location.hash.slice(1).split("?");
  const rawParts = path.split("/").filter(Boolean);
  const legacy = rawParts[0] === "workspace";
  const parts = legacy ? rawParts.slice(1) : rawParts;
  const decode = (value: string) => {
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  };
  if (parts[0] === "groups-and-spaces") {
    if (parts[1] === "departments" || parts[1] === "templates") {
      if (parts[2] === "new") return { name: "department-editor" };
      if (parts[2] && parts[3] === "edit")
        return { name: "department-editor", departmentId: decode(parts[2]) };
      if (parts[2]) return { name: "groups-rules", entryId: decode(parts[2]) };
    }
    return { name: "groups-rules" };
  }
  if (parts[0] === "users") return { name: "users" };
  if (parts[0] === "setup") return { name: "setup" };
  if (parts[0] === "overview" || (legacy && !parts.length))
    return { name: "customer", id: WORKSPACE_ID, tab: "directory" };
  if (
    (parts[0] === "template" || (parts[0] === "signatures" && parts[1] === "template")) &&
    parts[legacy ? 1 : 2]
  )
    return {
      name: "template",
      customerId: WORKSPACE_ID,
      templateId: decode(parts[legacy ? 1 : 2]),
    };
  if (parts[0] === "assign" || (parts[0] === "signatures" && parts[1] === "assign"))
    return {
      name: "assign",
      customerId: WORKSPACE_ID,
      templateId: parts[legacy ? 1 : 2] ? decode(parts[legacy ? 1 : 2]) : undefined,
    };
  const tab = legacy
    ? modulePages.includes(parts[0] as CustomerTab)
      ? (parts[0] as CustomerTab)
      : "directory"
    : (Object.entries(modulePaths).find(([, slug]) => slug === parts[0])?.[0] as
        | CustomerTab
        | undefined);
  if (!tab) return { name: "setup" };
  const params = new URLSearchParams(query);
  return {
    name: "customer",
    id: WORKSPACE_ID,
    tab,
    logId: params.get("log") || undefined,
    recallUserId: params.get("user") || undefined,
    recallMessageId: params.get("message") || undefined,
  };
}

function scopeSeed(seed: Seed): Seed {
  const workspaceDomain = seed.customers
    .find((item) => item.id === WORKSPACE_ID)
    ?.domain.toLowerCase();
  return {
    customers: seed.customers.filter((item) => item.id === WORKSPACE_ID),
    users: { [WORKSPACE_ID]: seed.users[WORKSPACE_ID] ?? [] },
    templates: seed.templates.filter((item) => item.customerId === WORKSPACE_ID),
    logs: seed.logs.filter((item) => item.customerId === WORKSPACE_ID),
    assignments: { [WORKSPACE_ID]: seed.assignments[WORKSPACE_ID] ?? {} },
    delegations: seed.delegations.filter((item) => item.customerId === WORKSPACE_ID),
    externalContacts: (Array.isArray(seed.externalContacts) ? seed.externalContacts : []).filter(
      (item) =>
        item &&
        item.customerId === WORKSPACE_ID &&
        typeof item.name === "string" &&
        typeof item.email === "string" &&
        typeof item.mobile === "string" &&
        typeof item.organization === "string" &&
        (!workspaceDomain ||
          (item.email.toLowerCase().split("@")[1] !== workspaceDomain &&
            !item.email.toLowerCase().split("@")[1]?.endsWith(`.${workspaceDomain}`))) &&
        !seed.users[WORKSPACE_ID]?.some(
          (user) => user.email.toLowerCase() === item.email.toLowerCase(),
        ),
    ),
  };
}

type StoredState = {
  agent: Agent | null;
  data: Seed | null;
  accessGrants?: AccessGrant[];
  vacationPlans?: VacationPlan[];
  forwardingPlans?: ForwardingPlan[];
  membershipDefaults?: MembershipDefaults;
  teamTemplates?: TeamTemplate[];
  membershipRules?: MembershipRule[];
  departmentMembershipsMigrated?: boolean;
  onboardingRulesMigrated?: boolean;
  departmentDefaultsRestored?: boolean;
  completedSetupFor?: string | null;
};

function upgradeLegacyDemo(saved: StoredState): StoredState {
  if (saved.data?.customers.find((item) => item.id === WORKSPACE_ID)?.domain !== "brio.co.in")
    return saved;

  const fresh = scopeSeed(buildSeed(DEMO_ADMIN.email));
  const currentUsers = saved.data.users[WORKSPACE_ID] ?? [];
  const replacements: [string, string][] = [
    ["admin@brio.co.in", DEMO_ADMIN.email],
    ["it@brio.co.in", fresh.customers[0].contactEmail],
  ];
  const users = currentUsers.map((user) => {
    const index = /^brio\.co\.in:(\d+)$/.exec(user.id);
    const updated = index ? fresh.users[WORKSPACE_ID][Number(index[1]) - 1] : undefined;
    const next = updated
      ? { ...updated, id: user.id }
      : user.email.toLowerCase() === "admin@brio.co.in"
        ? {
            ...user,
            firstName: "Taylor",
            lastName: "Brooks",
            email: DEMO_ADMIN.email,
          }
        : user;
    if (next !== user) {
      replacements.push([
        `${user.firstName} ${user.lastName}`,
        `${next.firstName} ${next.lastName}`,
      ]);
      replacements.push([user.email, next.email]);
    }
    return next;
  });
  const replace = (value: string) =>
    replacements.reduce((text, [before, after]) => text.split(before).join(after), value);
  const byId = new Map(users.map((user) => [user.id, user]));
  migrateDemoRecallHistory(replacements);
  return {
    ...saved,
    agent:
      saved.agent?.email.toLowerCase() === "admin@brio.co.in"
        ? { ...saved.agent, ...DEMO_ADMIN }
        : saved.agent,
    completedSetupFor:
      saved.completedSetupFor?.toLowerCase() === "admin@brio.co.in"
        ? DEMO_ADMIN.email
        : saved.completedSetupFor,
    accessGrants: saved.accessGrants?.map((grant) => {
      const user = grant.userId ? byId.get(grant.userId) : undefined;
      return {
        ...grant,
        email: user?.email ?? replace(grant.email),
        name: user ? `${user.firstName} ${user.lastName}` : replace(grant.name),
      };
    }),
    data: {
      ...saved.data,
      customers: saved.data.customers.map((customer) =>
        customer.id === WORKSPACE_ID
          ? {
              ...customer,
              domain: fresh.customers[0].domain,
              contactName: fresh.customers[0].contactName,
              contactEmail: fresh.customers[0].contactEmail,
              address: fresh.customers[0].address,
            }
          : customer,
      ),
      users: { ...saved.data.users, [WORKSPACE_ID]: users },
      templates: saved.data.templates.map((template) => ({
        ...template,
        notify: template.notify.map(replace),
      })),
      logs: saved.data.logs.map((log) => ({
        ...log,
        name: replace(log.name),
        detail: replace(log.detail),
        triggeredBy: replace(log.triggeredBy),
        results: log.results.map((result) => ({
          ...result,
          name: replace(result.name),
          email: replace(result.email),
          message: replace(result.message),
        })),
        notification: log.notification
          ? { ...log.notification, recipients: log.notification.recipients.map(replace) }
          : undefined,
      })),
    },
  };
}

function load(): StoredState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return upgradeLegacyDemo(JSON.parse(raw));
  } catch {
    /* ignore corrupt storage */
  }
  return { agent: null, data: null };
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const initial = useMemo(load, []);
  const [agent, setAgent] = useState<Agent | null>(initial.agent);
  const [data, setData] = useState<Seed>(() =>
    scopeSeed(initial.data ?? buildSeed(DEMO_ADMIN.email)),
  );
  const [accessGrants, setAccessGrants] = useState<AccessGrant[]>(() =>
    Array.isArray(initial.accessGrants) ? initial.accessGrants : [],
  );
  const [vacationPlans, setVacationPlans] = useState<VacationPlan[]>(() =>
    Array.isArray(initial.vacationPlans) ? initial.vacationPlans : [],
  );
  const [forwardingPlans, setForwardingPlans] = useState<ForwardingPlan[]>(() =>
    Array.isArray(initial.forwardingPlans) ? initial.forwardingPlans : [],
  );
  const [membershipDefaults, saveMembershipDefaults] = useState<MembershipDefaults>(
    () => initial.membershipDefaults ?? seedMembershipDefaults(),
  );
  const [setup] = useState(() =>
    initial.departmentDefaultsRestored && initial.teamTemplates && initial.membershipRules
      ? { departments: initial.teamTemplates, rules: initial.membershipRules }
      : onboardingSetup(
          initial.teamTemplates ?? seedTeamTemplates(),
          initial.membershipRules ?? seedMembershipRules(),
          initial.departmentMembershipsMigrated || initial.onboardingRulesMigrated,
        ),
  );
  const [teamTemplates, setTeamTemplates] = useState(setup.departments);
  const saveTeamTemplate = useCallback((template: TeamTemplate) => {
    setMembershipRules((current) =>
      current.map((rule) =>
        rule.departmentId === template.id
          ? {
              ...rule,
              ...onboardingRule(
                template,
                template.roles?.find((role) => sameName(role, ruleRole(rule))) ?? ruleRole(rule),
                rule.groupIds,
                rule.spaceIds,
                rule.id,
              ),
              enabled: rule.enabled,
            }
          : rule,
      ),
    );
    setTeamTemplates((current) => [template, ...current.filter((item) => item.id !== template.id)]);
  }, []);
  const deleteTeamTemplate = useCallback((id: string) => {
    setTeamTemplates((current) => current.filter((item) => item.id !== id));
    setMembershipRules((current) => current.filter((r) => r.departmentId !== id));
  }, []);
  const [membershipRules, setMembershipRules] = useState(setup.rules);
  const [connected, setConnected] = useState(false);
  const [completedSetupFor, setCompletedSetupFor] = useState<string | null>(
    initial.completedSetupFor ?? null,
  );
  const [onboardingDialog, setOnboardingDialog] = useState<Store["onboardingDialog"]>(null);
  const setupComplete = Boolean(agent && completedSetupFor === agent.email.toLowerCase());
  const [route, setRoute] = useState<Route>(routeFromUrl);
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    localStorage.setItem(
      KEY,
      JSON.stringify({
        agent,
        data: scopeSeed(data),
        accessGrants,
        vacationPlans,
        forwardingPlans,
        membershipDefaults,
        teamTemplates,
        membershipRules,
        departmentMembershipsMigrated: true,
        departmentDefaultsRestored: true,
        completedSetupFor,
      }),
    );
  }, [
    agent,
    data,
    accessGrants,
    vacationPlans,
    forwardingPlans,
    membershipDefaults,
    teamTemplates,
    membershipRules,
    completedSetupFor,
  ]);

  const saveVacationPlans = useCallback((plans: VacationPlan[]) => {
    const userIds = new Set(plans.map((plan) => plan.userId));
    setVacationPlans((current) => [
      ...plans,
      ...current.filter((item) => !userIds.has(item.userId)),
    ]);
  }, []);

  const saveForwardingPlan = useCallback((plan: ForwardingPlan) => {
    setForwardingPlans((current) => [
      plan,
      ...current.filter((item) => item.userId !== plan.userId),
    ]);
  }, []);

  const saveMembershipRule = useCallback<Store["saveMembershipRule"]>((rule) => {
    const next = { ...rule, updatedAt: new Date().toISOString() };
    setMembershipRules((current) =>
      current.some((item) => item.id === rule.id)
        ? current.map((item) => (item.id === rule.id ? next : item))
        : [next, ...current],
    );
  }, []);

  const deleteMembershipRule = useCallback<Store["deleteMembershipRule"]>((id) => {
    setMembershipRules((current) => current.filter((item) => item.id !== id));
  }, []);

  const setMembershipRuleEnabled = useCallback<Store["setMembershipRuleEnabled"]>((id, enabled) => {
    setMembershipRules((current) =>
      current.map((item) =>
        item.id === id ? { ...item, enabled, updatedAt: new Date().toISOString() } : item,
      ),
    );
  }, []);

  const createEmployee = useCallback<Store["createEmployee"]>((employee, log) => {
    if (log.customerId !== WORKSPACE_ID) return;
    setData((current) => {
      const directory = current.users[WORKSPACE_ID] ?? [];
      if (directory.some((user) => user.email.toLowerCase() === employee.email)) return current;
      return {
        ...current,
        users: { ...current.users, [WORKSPACE_ID]: [employee, ...directory] },
        logs: [log, ...current.logs],
      };
    });
  }, []);

  const updateEmployee = useCallback<Store["updateEmployee"]>((employee) => {
    setData((current) => ({
      ...current,
      users: {
        ...current.users,
        [WORKSPACE_ID]: current.users[WORKSPACE_ID].map((user) =>
          user.id === employee.id ? employee : user,
        ),
      },
    }));
    setAccessGrants((current) =>
      current.map((grant) =>
        grant.email === employee.email.toLowerCase()
          ? { ...grant, name: employee.firstName + " " + employee.lastName }
          : grant,
      ),
    );
  }, []);

  const deleteEmployee = useCallback<Store["deleteEmployee"]>(
    (userId) => {
      const employee = data.users[WORKSPACE_ID].find((user) => user.id === userId);
      if (
        !employee ||
        employee.email.toLowerCase() === agent?.email.toLowerCase() ||
        accessGrants.some((grant) => grant.email === employee.email.toLowerCase())
      )
        return;
      setData((current) => {
        const assignments = { ...current.assignments[WORKSPACE_ID] };
        delete assignments[userId];
        return {
          ...current,
          users: {
            ...current.users,
            [WORKSPACE_ID]: current.users[WORKSPACE_ID].filter((user) => user.id !== userId),
          },
          assignments: { ...current.assignments, [WORKSPACE_ID]: assignments },
          delegations: current.delegations.filter(
            (item) => item.ownerId !== userId && item.delegateId !== userId,
          ),
        };
      });
      setVacationPlans((current) => current.filter((plan) => plan.userId !== userId));
      setForwardingPlans((current) =>
        current.filter((plan) => plan.userId !== userId && plan.recipientId !== userId),
      );
    },
    [accessGrants, agent, data.users],
  );

  const toast = useCallback((message: string, tone: Toast["tone"] = "success") => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3600);
  }, []);

  const navigate = useCallback((r: Route, options?: { preserveScroll?: boolean }) => {
    if (r.name !== "setup" && "customerId" in r && r.customerId !== WORKSPACE_ID) return;
    if (r.name === "customer" && r.id !== WORKSPACE_ID) return;
    const url = routeUrl(r);
    if (window.location.hash !== url) window.history.pushState(null, "", url);
    setRoute(r);
    if (!options?.preserveScroll) document.getElementById("main-scroll")?.scrollTo?.({ top: 0 });
  }, []);

  useEffect(() => {
    const restoreRoute = () => {
      setRoute(routeFromUrl());
      document.getElementById("main-scroll")?.scrollTo?.({ top: 0 });
    };
    window.addEventListener("popstate", restoreRoute);
    window.addEventListener("hashchange", restoreRoute);
    return () => {
      window.removeEventListener("popstate", restoreRoute);
      window.removeEventListener("hashchange", restoreRoute);
    };
  }, []);

  const login = useCallback(
    (a: Agent) => {
      setAgent(a);
      if (completedSetupFor === a.email.toLowerCase()) {
        navigate({ name: "customer", id: WORKSPACE_ID, tab: "directory" });
      } else {
        navigate({ name: "setup" });
        setOnboardingDialog("setup");
      }
    },
    [completedSetupFor, navigate],
  );
  const logout = useCallback(() => {
    setAgent(null);
    setConnected(false);
    setOnboardingDialog(null);
    navigate({ name: "setup" });
  }, [navigate]);
  const dismissOnboarding = useCallback(() => setOnboardingDialog(null), []);
  const ensureFirstSuperAdmin = useCallback(() => {
    if (!agent) return;
    const email = agent.email.toLowerCase();
    const ownerId = `owner:${email}`;
    setData((current) => {
      if (current.users[WORKSPACE_ID]?.some((user) => user.email.toLowerCase() === email))
        return current;
      const [firstName, ...rest] = agent.name.split(" ");
      const owner: DirectoryUser = {
        id: ownerId,
        firstName,
        lastName: rest.join(" ") || "Admin",
        email,
        title: "",
        department: "",
        orgUnit: "/",
        phone: "",
        mobile: "",
        location: "",
        status: "active",
      };
      return {
        ...current,
        users: {
          ...current.users,
          [WORKSPACE_ID]: [owner, ...(current.users[WORKSPACE_ID] ?? [])],
        },
      };
    });
    setAccessGrants((current) =>
      current.length
        ? current
        : [{ email, name: agent.name, role: "super-admin", userId: ownerId }],
    );
  }, [agent]);
  const previewWorkspace = useCallback(() => {
    ensureFirstSuperAdmin();
    if (agent) setCompletedSetupFor(agent.email.toLowerCase());
    setOnboardingDialog("ready-demo");
    navigate({ name: "customer", id: WORKSPACE_ID, tab: "directory" });
  }, [agent, ensureFirstSuperAdmin, navigate]);
  const verifyConnection = useCallback(
    async (file: File): Promise<string | null> => {
      try {
        const capabilityResponse = await fetch("/api/workspace/capabilities", {
          credentials: "same-origin",
        });
        if (
          !capabilityResponse.ok ||
          !capabilityResponse.headers.get("content-type")?.includes("application/json")
        ) {
          return "Secure connection verification is not configured in this preview. No credentials were uploaded.";
        }
        const capabilities: unknown = await capabilityResponse.json();
        if (
          !capabilities ||
          typeof capabilities !== "object" ||
          !("credentialUpload" in capabilities) ||
          capabilities.credentialUpload !== true ||
          !("workspaceId" in capabilities) ||
          capabilities.workspaceId !== WORKSPACE_ID
        ) {
          return "Secure connection verification is not available for this Workspace. No credentials were uploaded.";
        }
        const body = new FormData();
        body.set("credentials", file);
        const response = await fetch("/api/workspace/connect", {
          method: "POST",
          body,
          credentials: "same-origin",
        });
        if (!response.ok)
          return "Connection verification is unavailable. No credentials were saved. Ask Brio to enable the secure Workspace integration and try again.";
        const result: unknown = await response.json();
        if (
          !result ||
          typeof result !== "object" ||
          !("verified" in result) ||
          result.verified !== true ||
          !("workspaceId" in result) ||
          result.workspaceId !== WORKSPACE_ID
        ) {
          return "The connection could not be verified for this Workspace. Check the service account permissions and try again.";
        }
        setConnected(true);
        ensureFirstSuperAdmin();
        if (agent) setCompletedSetupFor(agent.email.toLowerCase());
        setOnboardingDialog("ready-connected");
        navigate({ name: "customer", id: WORKSPACE_ID, tab: "directory" });
        return null;
      } catch {
        return "Connection verification is unavailable. No credentials were uploaded. Try again after the secure integration is configured.";
      }
    },
    [agent, ensureFirstSuperAdmin, navigate],
  );

  const addCustomer = useCallback<Store["addCustomer"]>(() => null, []);

  const addExternalContact = useCallback<Store["addExternalContact"]>(
    (contact) => {
      const customer = data.customers.find((item) => item.id === contact.customerId);
      if (!customer || customer.id !== WORKSPACE_ID) return "invalid";
      const name = contact.name.trim();
      const organization = contact.organization.trim();
      const email = contact.email.trim().toLowerCase();
      const mobile = contact.mobile.trim();
      const digits = mobile.replace(/\D/g, "");
      if (
        !name ||
        (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) ||
        !/^[+\d][\d\s()\-]+$/.test(mobile) ||
        digits.length < 7 ||
        digits.length > 15
      )
        return "invalid";
      const domain = email.split("@")[1];
      if (
        (email &&
          (domain === customer.domain.toLowerCase() ||
            domain.endsWith(`.${customer.domain.toLowerCase()}`))) ||
        data.users[WORKSPACE_ID]?.some(
          (user) =>
            (email && user.email.toLowerCase() === email) ||
            [user.mobile, user.phone].some((number) => number.replace(/\D/g, "") === digits),
        )
      )
        return "directory";
      if (
        data.externalContacts.some(
          (item) =>
            item.customerId === customer.id &&
            ((email && item.email.toLowerCase() === email) ||
              item.mobile.replace(/\D/g, "") === digits),
        )
      )
        return "duplicate";
      const created: ExternalContact = {
        id: uid("contact"),
        customerId: customer.id,
        name,
        organization,
        email,
        mobile,
        createdAt: new Date().toISOString(),
      };
      setData((current) => ({
        ...current,
        externalContacts: [created, ...current.externalContacts],
      }));
      return "added";
    },
    [data],
  );

  const grantAccess = useCallback<Store["grantAccess"]>(
    (userId, role) => {
      if (
        !agent ||
        accessGrants.find((grant) => grant.email === agent.email.toLowerCase())?.role !==
          "super-admin"
      )
        return "forbidden";
      const user = data.users[WORKSPACE_ID]?.find(
        (entry) => entry.id === userId && entry.status === "active",
      );
      if (!user || !["admin", "super-admin"].includes(role)) return "invalid-user";
      if (accessGrants.some((grant) => grant.email === user.email.toLowerCase()))
        return "duplicate";
      setAccessGrants((current) => [
        ...current,
        {
          userId: user.id,
          email: user.email.toLowerCase(),
          name: `${user.firstName} ${user.lastName}`,
          role,
        },
      ]);
      return "granted";
    },
    [agent, accessGrants, data.users],
  );

  const grantAccessBulk = useCallback<Store["grantAccessBulk"]>(
    (userIds, role) => {
      if (
        !agent ||
        accessGrants.find((grant) => grant.email === agent.email.toLowerCase())?.role !==
          "super-admin"
      )
        return "forbidden";
      if (!["admin", "super-admin"].includes(role)) return { granted: 0, skipped: userIds.length };
      const ids = new Set(userIds);
      const existing = new Set(accessGrants.map((grant) => grant.email));
      const users = (data.users[WORKSPACE_ID] ?? []).filter(
        (user) =>
          ids.has(user.id) && user.status === "active" && !existing.has(user.email.toLowerCase()),
      );
      if (users.length) {
        setAccessGrants((current) => [
          ...current,
          ...users.map((user) => ({
            userId: user.id,
            email: user.email.toLowerCase(),
            name: `${user.firstName} ${user.lastName}`,
            role,
          })),
        ]);
      }
      return { granted: users.length, skipped: ids.size - users.length };
    },
    [agent, accessGrants, data.users],
  );

  const updateAccessRole = useCallback<Store["updateAccessRole"]>(
    (email, role) => {
      const actorEmail = agent?.email.toLowerCase();
      if (
        !actorEmail ||
        accessGrants.find((grant) => grant.email === actorEmail)?.role !== "super-admin"
      )
        return "forbidden";
      const targetEmail = email.toLowerCase();
      const target = accessGrants.find((grant) => grant.email === targetEmail);
      if (!target) return "missing";
      if (targetEmail === actorEmail || !["admin", "super-admin"].includes(role))
        return "protected";
      if (target.role === role) return "unchanged";
      if (
        target.role === "super-admin" &&
        !accessGrants.some((grant) => grant.email !== targetEmail && grant.role === "super-admin")
      )
        return "protected";
      setAccessGrants((current) =>
        current.map((grant) => (grant.email === targetEmail ? { ...grant, role } : grant)),
      );
      return "updated";
    },
    [agent, accessGrants],
  );

  const removeAccess = useCallback<Store["removeAccess"]>(
    (email) => {
      const actorEmail = agent?.email.toLowerCase();
      if (
        !actorEmail ||
        accessGrants.find((grant) => grant.email === actorEmail)?.role !== "super-admin"
      )
        return "forbidden";
      const targetEmail = email.toLowerCase();
      const target = accessGrants.find((grant) => grant.email === targetEmail);
      if (!target) return "missing";
      if (
        targetEmail === actorEmail ||
        (target.role === "super-admin" &&
          !accessGrants.some(
            (grant) => grant.email !== targetEmail && grant.role === "super-admin",
          ))
      )
        return "protected";
      setAccessGrants((current) => current.filter((grant) => grant.email !== targetEmail));
      return "removed";
    },
    [agent, accessGrants],
  );

  const templateActivity = useCallback(
    (
      t: Template,
      action: "template-created" | "template-updated" | "template-deleted",
    ): LogEntry => ({
      id: uid("log"),
      customerId: t.customerId,
      kind: "signature",
      action,
      name: t.name || "Untitled template",
      detail: "",
      templateId: t.id,
      trigger: "manual",
      triggeredBy: agent?.email ?? "agent",
      startedAt: new Date().toISOString(),
      durationMs: 0,
      results: [],
    }),
    [agent],
  );

  const saveTemplate = useCallback(
    (t: Template) => {
      if (t.customerId !== WORKSPACE_ID) return;
      setData((d) => {
        const editing = d.templates.some((x) => x.id === t.id && x.customerId === t.customerId);
        const entry = templateActivity(t, editing ? "template-updated" : "template-created");
        const next = { ...t, updatedAt: entry.startedAt };
        return {
          ...d,
          templates: editing
            ? d.templates.map((x) => (x.id === t.id && x.customerId === t.customerId ? next : x))
            : [next, ...d.templates],
          logs: [entry, ...d.logs],
        };
      });
    },
    [templateActivity],
  );

  const deleteTemplate = useCallback(
    (id: string) => {
      setData((d) => {
        const t = d.templates.find((x) => x.id === id);
        if (!t || t.customerId !== WORKSPACE_ID) return d;
        return {
          ...d,
          templates: d.templates.filter((x) => x.id !== id),
          logs: [templateActivity(t, "template-deleted"), ...d.logs],
        };
      });
    },
    [templateActivity],
  );

  const commitBatch = useCallback((log: LogEntry, ch: BatchCommit) => {
    if (log.customerId !== WORKSPACE_ID) return;
    setData((d) => {
      const remove = new Set(ch.removeDelegationIds ?? []);
      return {
        ...d,
        logs: [log, ...d.logs],
        assignments: ch.assignments
          ? {
              ...d.assignments,
              [log.customerId]: { ...d.assignments[log.customerId], ...ch.assignments },
            }
          : d.assignments,
        delegations: [
          ...d.delegations.filter((x) => !remove.has(x.id)),
          ...(ch.addDelegations ?? []),
        ],
      };
    });
  }, []);

  const resetDemo = useCallback(() => {
    clearDemoRecallHistory();
    setData(scopeSeed(buildSeed(agent?.email ?? DEMO_ADMIN.email)));
    setAccessGrants([]);
    setVacationPlans([]);
    setForwardingPlans([]);
    saveMembershipDefaults(seedMembershipDefaults());
    const fresh = onboardingSetup(seedTeamTemplates(), seedMembershipRules());
    setTeamTemplates(fresh.departments);
    setMembershipRules(fresh.rules);
    setConnected(false);
    setCompletedSetupFor(null);
    setOnboardingDialog(null);
    navigate({ name: "setup" });
  }, [agent, navigate]);

  const value = useMemo<Store>(
    () => ({
      agent,
      data,
      route: agent && !setupComplete ? { name: "setup" } : route,
      setupComplete,
      onboardingDialog,
      dismissOnboarding,
      navigate,
      login,
      logout,
      connected,
      accessGrants,
      vacationPlans,
      saveVacationPlans,
      forwardingPlans,
      saveForwardingPlan,
      membershipDefaults,
      saveMembershipDefaults,
      teamTemplates,
      saveTeamTemplate,
      deleteTeamTemplate,
      membershipRules,
      saveMembershipRule,
      deleteMembershipRule,
      setMembershipRuleEnabled,
      createEmployee,
      updateEmployee,
      deleteEmployee,
      previewWorkspace,
      verifyConnection,
      grantAccess,
      grantAccessBulk,
      updateAccessRole,
      removeAccess,
      addCustomer,
      addExternalContact,
      saveTemplate,
      deleteTemplate,
      commitBatch,
      toasts,
      toast,
      resetDemo,
    }),
    [
      agent,
      data,
      route,
      setupComplete,
      onboardingDialog,
      dismissOnboarding,
      navigate,
      login,
      logout,
      connected,
      accessGrants,
      vacationPlans,
      saveVacationPlans,
      forwardingPlans,
      saveForwardingPlan,
      membershipDefaults,
      saveMembershipDefaults,
      teamTemplates,
      saveTeamTemplate,
      deleteTeamTemplate,
      membershipRules,
      saveMembershipRule,
      deleteMembershipRule,
      setMembershipRuleEnabled,
      createEmployee,
      updateEmployee,
      deleteEmployee,
      previewWorkspace,
      verifyConnection,
      grantAccess,
      grantAccessBulk,
      updateAccessRole,
      removeAccess,
      addCustomer,
      addExternalContact,
      saveTemplate,
      deleteTemplate,
      commitBatch,
      toasts,
      toast,
      resetDemo,
    ],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error("useStore must be used inside StoreProvider");
  return s;
}

/** Everything scoped to one customer. */
export function useCustomer(id: string) {
  const { data } = useStore();
  const customer = id === WORKSPACE_ID ? data.customers.find((c) => c.id === id) : undefined;
  const stored = data.users[id];
  const users = useMemo(
    () => (customer ? customerDirectory(customer, stored) : []),
    [customer, stored],
  );
  return useMemo(() => {
    return {
      customer,
      users,
      templates: data.templates.filter((t) => t.customerId === id),
      logs: data.logs.filter((l) => l.customerId === id),
      assignments: data.assignments[id] ?? {},
      delegations: data.delegations.filter((x) => x.customerId === id),
      externalContacts: data.externalContacts.filter((x) => x.customerId === id),
    };
  }, [data, id, customer, users]);
}

export type CustomerScope = Omit<ReturnType<typeof useCustomer>, "customer"> & {
  customer: Customer;
};
