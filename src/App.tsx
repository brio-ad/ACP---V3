import { AddEmployeePage } from "./pages/AddEmployeePage";
import { StoreProvider, useStore } from "./store";
import { Shell } from "./components/Shell";
import { LoginPage } from "./pages/Login";
import { SetupPage } from "./pages/Setup";
import { UserManagementPage } from "./pages/UserManagement";
import { CustomerDetailPage } from "./pages/CustomerDetail";
import { TemplateWizard } from "./pages/flows/TemplateWizard";
import { AssignWizard } from "./pages/flows/AssignWizard";
import { GroupsRulesTab } from "./pages/tabs/GroupsRulesTab";
import { GroupsRuleEditor } from "./pages/GroupsRuleEditor";

function Router() {
  const { route } = useStore();
  switch (route.name) {
    case "setup":
      return <SetupPage />;
    case "add-employee":
      return <AddEmployeePage />;
    case "users":
      return <UserManagementPage />;
    case "groups-rules":
      return <GroupsRulesTab />;
    case "groups-rule":
      return <GroupsRuleEditor key={route.ruleId ?? "new"} ruleId={route.ruleId} />;
    case "customer":
      return (
        <CustomerDetailPage
          key={route.id}
          id={route.id}
          tab={route.tab}
          logId={route.logId}
          recallUserId={route.recallUserId}
          recallMessageId={route.recallMessageId}
        />
      );
    case "template":
      return (
        <TemplateWizard
          key={`${route.customerId}-${route.templateId}`}
          customerId={route.customerId}
          templateId={route.templateId}
        />
      );
    case "assign":
      return (
        <AssignWizard
          key={`${route.customerId}-${route.templateId ?? "new"}`}
          customerId={route.customerId}
          templateId={route.templateId}
        />
      );
  }
}

function Gate() {
  const { agent, setupComplete } = useStore();
  if (!agent) return <LoginPage />;
  if (!setupComplete) {
    return (
      <Shell>
        <SetupPage />
      </Shell>
    );
  }
  return (
    <Shell>
      <Router />
    </Shell>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Gate />
    </StoreProvider>
  );
}
