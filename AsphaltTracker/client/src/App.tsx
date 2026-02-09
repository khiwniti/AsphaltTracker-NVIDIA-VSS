import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import Dashboard from "@/pages/dashboard";
import CCTVMonitor from "@/pages/cctv-monitor";
import Contractors from "@/pages/contractors";
import Vendors from "@/pages/vendors";
import SecurityZones from "@/pages/security-zones";
import Analytics from "@/pages/analytics";
import Alerts from "@/pages/alerts";
import VideoAnalytics from "@/pages/video-analytics";
import LiveMonitoring from "@/pages/live-monitoring";
import AIAnalytics from "@/pages/ai-analytics";
import SafetyMonitoring from "@/pages/safety-monitoring";
import WorkOrders from "@/pages/work-orders";
import Sidebar from "@/components/layout/sidebar";

function Router() {
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 overflow-auto">
        <Switch>
          <Route path="/" component={Dashboard} />
          <Route path="/cctv-monitor" component={CCTVMonitor} />
          <Route path="/contractors" component={Contractors} />
          <Route path="/vendors" component={Vendors} />
          <Route path="/security-zones" component={SecurityZones} />
          <Route path="/analytics" component={Analytics} />
          <Route path="/alerts" component={Alerts} />
          <Route path="/video-analytics" component={VideoAnalytics} />
          <Route path="/ai-analytics" component={AIAnalytics} />
          <Route path="/live-monitoring" component={LiveMonitoring} />
          <Route path="/safety-monitoring" component={SafetyMonitoring} />
          <Route path="/work-orders" component={WorkOrders} />
          <Route component={NotFound} />
        </Switch>
      </main>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <div className="dark">
          <Toaster />
          <Router />
        </div>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
