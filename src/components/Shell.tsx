import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ContactRound,
  FileSignature,
  Forward,
  Globe2,
  History,
  Info,
  ListChecks,
  LogOut,
  MailSearch,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShieldCheck,
  UserRoundCheck,
  UsersRound,
  X,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { useStore, WORKSPACE_ID, type CustomerTab, type Route } from "../store";
import { MODULE_LABEL } from "../groupsSpaces";
import { Avatar, Button, Field, IconButton, Modal, Textarea, cx } from "./ui";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "./ui/sheet";

export function Shell({ children }: { children: ReactNode }) {
  const {
    agent,
    data,
    navigate,
    route,
    teamTemplates,

    toasts,
    setupComplete,
    onboardingDialog,
    dismissOnboarding,
  } = useStore();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [report, setReport] = useState("");
  const customerId =
    route.name === "customer"
      ? route.id
      : route.name === "assign" || route.name === "template"
        ? route.customerId
        : undefined;
  const customer = data.customers.find((entry) => entry.id === customerId);
  const template =
    route.name === "template"
      ? data.templates.find(
          (entry) => entry.customerId === customerId && entry.id === route.templateId,
        )
      : undefined;
  const header = {
    setup: { title: "Workspace setup", description: "Connect your Google Workspace" },
    users: { title: "User Management", description: data.customers[0]?.domain },
    customer: {
      title:
        route.name === "customer"
          ? (moduleDestinations.find((destination) => destination.id === (route.tab ?? "directory"))
              ?.label ?? "Directory")
          : "Directory",
      description: undefined,
    },
    template: {
      title: template ? "Edit signature template" : "Create signature template",
      description: template && customer ? template.name + " · " + customer.name : customer?.name,
    },
    assign: { title: "Assign signature", description: customer?.name },
    "groups-rules": {
      title: MODULE_LABEL,
      description: data.customers[0]?.domain,
    },
    "department-editor": {
      title:
        route.name === "department-editor" && route.departmentId
          ? "Edit department"
          : "Create department",
      description: data.customers[0]?.domain,
    },
  }[route.name];

  const breadcrumbs: { label: string; route?: Route }[] = [];
  if (route.name === "setup") {
    breadcrumbs.push({ label: "Workspace setup" });
  } else if (route.name === "users") {
    breadcrumbs.push({ label: "User Management" });
  } else if (route.name === "groups-rules" || route.name === "department-editor") {
    const id = route.name === "groups-rules" ? route.entryId : route.departmentId;
    breadcrumbs.push({ label: MODULE_LABEL, route: { name: "groups-rules" } });
    if (id)
      breadcrumbs.push({
        label: teamTemplates.find((d) => d.id === id)?.name ?? "Department",
        route: { name: "groups-rules", entryId: id },
      });
    if (route.name === "department-editor")
      breadcrumbs.push({ label: id ? "Edit department" : "Create department" });
  } else {
    const id = customerId ?? WORKSPACE_ID;
    if (route.name === "customer") {
      const tab = route.tab ?? "directory";
      breadcrumbs.push({
        label:
          moduleDestinations.find((destination) => destination.id === tab)?.label ?? "Directory",
        route: { name: "customer", id, tab },
      });
      if (tab === "email-recall" && route.recallUserId) {
        const user = data.users[id]?.find((entry) => entry.id === route.recallUserId);
        breadcrumbs.push({
          label: user ? `${user.firstName} ${user.lastName}`.trim() || user.email : "User details",
          route: { name: "customer", id, tab, recallUserId: route.recallUserId },
        });
        if (route.recallMessageId) breadcrumbs.push({ label: "Message details" });
      } else if (tab === "history" && route.logId) {
        breadcrumbs.push({ label: "Activity details" });
      }
    } else {
      breadcrumbs.push({ label: "Signatures", route: { name: "customer", id, tab: "signatures" } });
      breadcrumbs.push({ label: header.title });
    }
  }

  const isForm = route.name === "template" || route.name === "assign";

  useEffect(() => {
    if (!mobileOpen) return;
    const desktop = window.matchMedia("(min-width: 64rem)");
    function onResize(event: MediaQueryListEvent) {
      if (event.matches) setMobileOpen(false);
    }
    desktop.addEventListener("change", onResize);
    return () => desktop.removeEventListener("change", onResize);
  }, [mobileOpen]);

  function openCustomers() {
    navigate(
      setupComplete ? { name: "customer", id: WORKSPACE_ID, tab: "directory" } : { name: "setup" },
    );
    setMobileOpen(false);
  }

  function openUsers() {
    navigate({ name: "users" });
    setMobileOpen(false);
  }

  function openModule(tab: CustomerTab) {
    navigate({ name: "customer", id: customerId ?? WORKSPACE_ID, tab });
    setMobileOpen(false);
  }

  function navigateDestination(id: DestinationId) {
    if (id === "users") {
      openUsers();
    } else if (id === "groups-rules") {
      navigate({ name: "groups-rules" });
      setMobileOpen(false);
    } else {
      openModule(id);
    }
  }

  function downloadReport() {
    if (!report.trim()) return;
    const lines = [
      "Brio ACP issue report",
      "Date: " + new Date().toISOString(),
      "Reported by: " + (agent?.email ?? ""),
      "Page: " + header.title,
      ...(customer ? ["Customer: " + customer.domain] : []),
      "",
      report.trim(),
    ];
    const url = URL.createObjectURL(
      new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" }),
    );
    Object.assign(document.createElement("a"), {
      href: url,
      download: "brio-acp-issue.txt",
    }).click();
    setTimeout(() => URL.revokeObjectURL(url), 0);
    setReport("");
    setReportOpen(false);
  }

  const navigation = {
    onCustomers: openCustomers,
    onNavigate: navigateDestination,
    onExpand: () => setCollapsed(false),
    onToggleCollapsed: () => setCollapsed((value) => !value),
    onHelp: () => {
      setMobileOpen(false);
      setReportOpen(true);
    },
    activeDestination: activeDestinationFor(route),
    workspaceAvailable: setupComplete,
  };

  return (
    <div className="flex h-dvh overflow-hidden">
      {setupComplete && (
        <div
          className={cx(
            "hidden shrink-0 transition-[width] duration-220 ease-brio motion-reduce:transition-none lg:block",
            collapsed ? "w-16" : "w-64",
          )}
        >
          <aside
            id="desktop-sidebar"
            className="flex h-full flex-col overflow-hidden border-r border-brio-subtle bg-brio-surface"
          >
            <SidebarNavigation {...navigation} collapsed={collapsed} />
          </aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="z-30 flex min-h-16 shrink-0 border-b border-brio-subtle bg-brio-surface">
          <div className="flex min-w-0 flex-1 items-stretch gap-3 px-5 py-2">
            {setupComplete && (
              <div className="shrink-0 self-center lg:hidden">
                <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
                  <SheetTrigger asChild>
                    <IconButton
                      label="Open navigation"
                      className="ring-1 ring-inset ring-brio-border"
                    >
                      <Menu className="size-4" />
                    </IconButton>
                  </SheetTrigger>
                  <SheetContent aria-describedby={undefined}>
                    <div className="flex min-h-16 shrink-0 items-center justify-between gap-2 border-b border-brio-subtle px-4">
                      <SheetTitle>
                        <button
                          type="button"
                          aria-label="Brio ACP home"
                          onClick={openCustomers}
                          className="flex items-center gap-2 rounded-brio-control font-semibold hover:text-brio-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brio-focus"
                        >
                          <img src="/brio-mark.png" alt="" className="size-8 shrink-0" />
                          Brio ACP
                        </button>
                      </SheetTitle>
                      <SheetClose asChild>
                        <IconButton label="Close navigation">
                          <X className="size-4" />
                        </IconButton>
                      </SheetClose>
                    </div>
                    <SidebarNavigation {...navigation} mobile />
                  </SheetContent>
                </Sheet>
              </div>
            )}
            <div className="flex min-w-0 flex-1 items-center">
              <FindWordmark />
            </div>
            <WorkspaceProfile />
          </div>
        </header>
        <main
          id="main-scroll"
          className="relative min-h-0 min-w-0 flex-1 overflow-y-auto scroll-pb-24"
        >
          <div className="flex min-h-full min-w-0 flex-col">
            <div className="shrink-0 px-5 pt-6">
              <nav aria-label="Breadcrumb" className="min-w-0 overflow-x-auto">
                <ol className="flex min-w-max items-center gap-1.5 text-sm text-brio-muted">
                  {breadcrumbs.map((crumb, index) => {
                    const current = index === breadcrumbs.length - 1;
                    return (
                      <li key={index} className="flex items-center gap-1">
                        {index > 0 && (
                          <ChevronRight className="size-3 shrink-0" aria-hidden="true" />
                        )}
                        {current ? (
                          <span aria-current="page" className="font-medium text-brio-ink">
                            {crumb.label}
                          </span>
                        ) : crumb.route ? (
                          <button
                            type="button"
                            onClick={() => crumb.route && navigate(crumb.route)}
                            className="rounded-sm hover:text-brio-ink hover:underline focus-visible:outline-2 focus-visible:outline-brio-focus"
                          >
                            {crumb.label}
                          </button>
                        ) : (
                          <span className="text-brio-muted">{crumb.label}</span>
                        )}
                      </li>
                    );
                  })}
                </ol>
              </nav>
            </div>
            {(onboardingDialog === "ready-demo" || onboardingDialog === "ready-connected") && (
              <div
                role="status"
                className="mx-5 mt-5 flex items-start gap-3 rounded-brio-panel border border-brio-subtle bg-brio-brand-canvas p-4 text-brio-ink"
              >
                <CheckCircle2 className="mt-0.5 size-5 shrink-0" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">You’re all set!</p>
                  <p className="mt-1 text-sm leading-6 text-brio-muted">
                    {onboardingDialog === "ready-demo"
                      ? "Your demo workspace is ready. Explore the tools and see how much time you can save."
                      : "Your workspace is ready. Everything you need for everyday admin tasks is now in one place."}
                  </p>
                </div>
                <IconButton label="Dismiss welcome message" onClick={dismissOnboarding}>
                  <X className="size-4" aria-hidden />
                </IconButton>
              </div>
            )}
            <div
              className={cx("@container flex min-h-0 min-w-0 flex-1 flex-col", !isForm && "p-5")}
            >
              {children}
            </div>
          </div>
        </main>
      </div>
      <Toasts toasts={toasts} />
      <Modal
        open={onboardingDialog === "setup" && !setupComplete}
        onClose={dismissOnboarding}
        title="Welcome to Brio ACP"
        footer={
          <Button variant="primary" onClick={dismissOnboarding}>
            Start setup
          </Button>
        }
      >
        <p className="text-sm leading-6 text-brio-muted">
          Let’s get your workspace ready. Once setup is complete, your admin tools will be here to
          help you get more done in less time.
        </p>
      </Modal>
      <Modal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Report an issue"
        footer={
          <>
            <Button onClick={() => setReportOpen(false)}>Cancel</Button>
            <Button variant="primary" disabled={!report.trim()} onClick={downloadReport}>
              Download report
            </Button>
          </>
        }
      >
        <p className="mb-4 text-sm text-brio-muted">
          Describe what happened. Download the report and share it through your support channel.
        </p>
        <Field label="Issue details" required>
          <Textarea rows={5} value={report} onChange={(event) => setReport(event.target.value)} />
        </Field>
      </Modal>
    </div>
  );
}

function FindWordmark() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      fill="none"
      viewBox="0 0 975 280"
      className="h-4 w-auto shrink-0 text-brio-ink"
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        d="M836.06 1.01c77.3 0 139.94 62.69 139.94 140C976 218.33 913.35 281 836.06 281H702.61V1.01zm-52.82 80.17v119.44h44.58a59.5 59.5 0 0 0 42.21-17.5 59.7 59.7 0 0 0-42.2-101.94z"
        data-letter="f"
      />
      <path
        fill="currentColor"
        d="M595.45 183.2V1h80.14v279.99H556.68l-73.33-152.93V281H403.2V1h110.33z"
        data-letter="i"
      />
      <path
        fill="currentColor"
        d="M376.19 280.99h-141l61.26-140.29L235.2 1h141v279.99Z"
        data-letter="n"
      />
      <path
        fill="currentColor"
        d="M244.55 81.28H81.14v59.42h101.02v80.17H81.14v60.12H1V1h207.91z"
        data-letter="d"
      />
    </svg>
  );
}

type DestinationId = CustomerTab | "users" | "groups-rules";

interface Destination {
  searchTerms?: string;
  id: DestinationId;
  label: string;
  icon: LucideIcon;
}

const moduleDestinations: Destination[] = [
  { id: "directory", label: "Directory", icon: UsersRound },
  { id: "users", label: "User Management", icon: ShieldCheck },
  {
    id: "groups-rules",
    label: MODULE_LABEL,
    icon: ListChecks,
    searchTerms:
      "department memberships group & space rules groups & spaces groups and spaces group settings membership rules space rules group rules",
  },
  { id: "signatures", label: "Signatures", icon: FileSignature },
  { id: "delegates", label: "Delegates", icon: UserRoundCheck },
  { id: "forwarding", label: "Forwarding", icon: Forward },
  { id: "vacation", label: "Vacation", icon: CalendarDays },
  { id: "domains", label: "Domains", icon: Globe2 },
  { id: "email-recall", label: "Email Recall", icon: MailSearch },
  { id: "add-contact", label: "Shared Contacts", icon: ContactRound },
  { id: "history", label: "History", icon: History },
];

function activeDestinationFor(route: Route): DestinationId | undefined {
  switch (route.name) {
    case "customer":
      return route.tab ?? "directory";
    case "users":
      return "users";
    case "template":
    case "assign":
      return "signatures";
    case "groups-rules":
    case "department-editor":
      return "groups-rules";
    default:
      return undefined;
  }
}

const itemBase =
  "flex h-10 w-full items-center gap-3 rounded-brio-control text-left text-sm font-medium text-brio-ink focus-visible:outline-2 focus-visible:outline-brio-focus disabled:cursor-not-allowed disabled:opacity-50";
const item = cx(itemBase, "px-3 hover:bg-brio-hover");

function SidebarNavigation({
  collapsed = false,
  mobile = false,
  onCustomers,
  onNavigate,
  onExpand,
  onToggleCollapsed,
  onHelp,
  activeDestination,
  workspaceAvailable,
}: {
  collapsed?: boolean;
  mobile?: boolean;
  onCustomers: () => void;
  onNavigate: (id: DestinationId) => void;
  onExpand: () => void;
  onToggleCollapsed: () => void;
  onHelp: () => void;
  activeDestination?: DestinationId;
  workspaceAvailable: boolean;
}) {
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const matches = (label: string) => !term || label.toLowerCase().includes(term);
  const entries = moduleDestinations.filter(
    (entry) => matches(entry.label) || matches(entry.searchTerms ?? ""),
  );
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {!mobile && (
        <div className="flex h-16 shrink-0 items-center border-b border-brio-subtle px-3">
          {!collapsed && (
            <button
              type="button"
              onClick={onCustomers}
              className="flex min-w-0 flex-1 items-center gap-3 rounded-brio-control px-1 text-left font-semibold focus-visible:outline-2 focus-visible:outline-brio-focus"
            >
              <img src="/brio-mark.png" alt="" className="size-8 shrink-0" />
              <span className="truncate">Brio ACP</span>
            </button>
          )}
          <button
            type="button"
            title={collapsed ? "Expand navigation" : "Collapse navigation"}
            aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
            aria-expanded={!collapsed}
            onClick={onToggleCollapsed}
            className="flex size-10 shrink-0 items-center justify-center rounded-brio-control hover:bg-brio-hover focus-visible:outline-2 focus-visible:outline-brio-focus"
          >
            {collapsed ? (
              <PanelLeftOpen className="size-4" />
            ) : (
              <PanelLeftClose className="size-4" />
            )}
          </button>
        </div>
      )}
      <nav
        aria-label="Main navigation"
        className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-3"
      >
        {collapsed ? (
          <button
            type="button"
            className={item}
            title="Search navigation"
            aria-label="Search navigation"
            onClick={onExpand}
          >
            <Search className="size-4 shrink-0" />
          </button>
        ) : (
          <div className="relative mb-2">
            <Search
              className="pointer-events-none absolute top-3 left-3 size-4 text-brio-muted"
              aria-hidden
            />
            <input
              type="search"
              aria-label="Search navigation"
              placeholder="Search navigation"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="h-10 w-full rounded-brio-control border border-brio-border bg-brio-surface pr-3 pl-9 text-sm outline-none placeholder:text-brio-muted focus-visible:outline-2 focus-visible:outline-brio-focus"
            />
          </div>
        )}
        {entries.map((entry) => {
          const active = entry.id === activeDestination;
          return (
            <button
              key={entry.id}
              type="button"
              title={entry.label}
              aria-current={active ? "page" : undefined}
              onClick={() => onNavigate(entry.id)}
              className={cx(item, active && "bg-brio-primary/15 font-semibold")}
              disabled={!workspaceAvailable}
            >
              <entry.icon className="size-4 shrink-0" aria-hidden />
              <span className={collapsed ? "sr-only" : undefined}>{entry.label}</span>
            </button>
          );
        })}
        {!collapsed && !entries.length && (
          <p className="px-3 py-2 text-sm text-brio-muted">No matching destinations.</p>
        )}
      </nav>
      <div className="mt-auto border-t border-brio-subtle p-3">
        <button type="button" title="Help and issue reporting" className={item} onClick={onHelp}>
          <CircleHelp className="size-4 shrink-0" aria-hidden />
          <span className={collapsed ? "sr-only" : undefined}>Help and issue reporting</span>
        </button>
      </div>
    </div>
  );
}

function WorkspaceProfile() {
  const { agent, logout, accessGrants } = useStore();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const signOutRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", closeOnOutsideClick);
    return () => document.removeEventListener("pointerdown", closeOnOutsideClick);
  }, [open]);

  if (!agent) return null;
  const role = accessGrants.find((grant) => grant.email === agent.email.toLowerCase())?.role;
  return (
    <div
      ref={containerRef}
      className="relative min-w-0 max-w-[48%] shrink-0 self-center"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          setOpen(false);
          triggerRef.current?.focus();
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        aria-label={"Profile for " + agent.name}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls="workspace-profile-menu"
        onClick={() => setOpen((current) => !current)}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown") {
            event.preventDefault();
            setOpen(true);
            requestAnimationFrame(() => signOutRef.current?.focus());
          }
        }}
        className="flex min-h-10 w-full items-center gap-2 rounded-brio-panel bg-brio-surface px-2 text-left text-brio-ink hover:bg-brio-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brio-focus sm:px-3"
      >
        <Avatar name={agent.name} size="sm" tone="neutral" />
        <div className="min-w-0">
          <p className="truncate text-sm leading-6 font-medium" title={agent.name}>
            {agent.name}
          </p>
          <p className="hidden truncate text-xs text-brio-muted sm:block" title={agent.email}>
            {agent.email}
            {role ? ` · ${role === "super-admin" ? "Super Admin" : "Admin"}` : ""}
          </p>
        </div>
        <ChevronDown
          className={cx("size-4 shrink-0 text-brio-ink sm:ml-2", open && "rotate-180")}
          aria-hidden
        />
      </button>
      {open && (
        <div
          id="workspace-profile-menu"
          role="menu"
          aria-label="Account"
          className="absolute top-full right-0 z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-brio-panel border border-brio-subtle bg-brio-surface p-1 shadow-brio-overlay"
        >
          <div className="flex items-center gap-3 px-3 py-2.5">
            <Avatar name={agent.name} size="sm" tone="neutral" />
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-brio-ink">{agent.name}</p>
              <p className="truncate text-xs text-brio-muted" title={agent.email}>
                {agent.email}
              </p>
              {role && (
                <p className="text-xs text-brio-muted">
                  {role === "super-admin" ? "Super Admin" : "Admin"}
                </p>
              )}
            </div>
          </div>
          <div role="separator" className="my-1 border-t border-brio-subtle" />
          <button
            ref={signOutRef}
            type="button"
            role="menuitem"
            onClick={logout}
            className="flex h-9 w-full items-center gap-2 rounded-brio-control px-3 text-left text-sm text-brio-ink hover:bg-brio-hover focus-visible:bg-brio-hover focus-visible:outline-2 focus-visible:outline-brio-focus"
          >
            <LogOut className="size-4" aria-hidden />
            Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export function Toasts({ toasts }: { toasts: { id: number; message: string; tone: string }[] }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 top-20 z-[60] flex flex-col items-end gap-2 sm:right-6 sm:left-auto"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className="animate-toast flex max-w-sm items-start gap-2 rounded-brio-panel border border-brio-subtle bg-brio-surface px-4 py-3 text-sm text-brio-ink shadow-brio-overlay"
        >
          {t.tone === "success" ? (
            <CheckCircle2 className="mt-1 size-4 shrink-0 text-brio-success-ink" />
          ) : t.tone === "error" ? (
            <XCircle className="mt-1 size-4 shrink-0 text-brio-danger-ink" />
          ) : (
            <Info className="mt-1 size-4 shrink-0 text-brio-muted" />
          )}
          {t.message}
        </div>
      ))}
    </div>
  );
}
