import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { Layout } from "@/components/layout";

import Dashboard from "@/pages/dashboard";
import Messages from "@/pages/messages";
import Attendance from "@/pages/attendance";
import Tasks from "@/pages/tasks";
import Incidents from "@/pages/incidents";
import Schedule from "@/pages/schedule";
import Staff from "@/pages/staff";
import Orders from "@/pages/orders";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: false,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/messages" component={Messages} />
        <Route path="/attendance" component={Attendance} />
        <Route path="/tasks" component={Tasks} />
        <Route path="/incidents" component={Incidents} />
        <Route path="/schedule" component={Schedule} />
        <Route path="/staff" component={Staff} />
        <Route path="/orders" component={Orders} />
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
