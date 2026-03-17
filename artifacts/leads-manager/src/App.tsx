import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { useEffect } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/contexts/auth-context";
import NotFound from "@/pages/not-found";

import Dashboard from "@/pages/dashboard";
import LeadsList from "@/pages/leads/index";
import LeadForm from "@/pages/leads/form";
import ComerciaisList from "@/pages/comerciais/index";
import ArquivadasPage from "@/pages/arquivadas";
import LoginPage from "@/pages/login";
import UtilizadoresPage from "@/pages/utilizadores";
import AnaliticaPage from "@/pages/analitica";
import ConsultaPage from "@/pages/consulta";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function ProtectedRoutes() {
  const { user, loading, isAdmin } = useAuth();
  const [location, navigate] = useLocation();

  useEffect(() => {
    if (loading) return;
    if (!user && location !== "/login" && !location.startsWith("/consulta")) navigate("/login");
    if (user && location === "/login") navigate("/");
  }, [user, loading, location]);

  if (location.startsWith("/consulta")) {
    return (
      <Switch>
        <Route path="/consulta/:token" component={ConsultaPage} />
      </Switch>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-muted-foreground text-sm">A carregar...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <Switch>
        <Route path="/login" component={LoginPage} />
        <Route component={LoginPage} />
      </Switch>
    );
  }

  return (
    <Switch>
      <Route path="/login" component={Dashboard} />
      <Route path="/" component={Dashboard} />
      <Route path="/leads" component={LeadsList} />
      {isAdmin && <Route path="/leads/nova" component={LeadForm} />}
      <Route path="/leads/:id" component={LeadForm} />
      <Route path="/comerciais" component={ComerciaisList} />
      <Route path="/arquivadas" component={ArquivadasPage} />
      <Route path="/analitica" component={AnaliticaPage} />
      {isAdmin && <Route path="/utilizadores" component={UtilizadoresPage} />}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <ProtectedRoutes />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
