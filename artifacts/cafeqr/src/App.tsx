import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { initAuth } from "@/lib/auth";
import { useEffect } from "react";

import { AdminLayout } from "@/components/layout/AdminLayout";
import { getToken } from "@/lib/auth";

import AdminLogin from "./pages/admin/login";
import AdminDashboard from "./pages/admin/dashboard";
import AdminOrders from "./pages/admin/orders";
import AdminMenu from "./pages/admin/menu";
import AdminTables from "./pages/admin/tables";
import CustomerMenu from "./pages/customer/menu";

const queryClient = new QueryClient();

initAuth();

function ProtectedRoute({ component: Component, ...rest }: any) {
  const [location, setLocation] = useLocation();
  const token = getToken();

  useEffect(() => {
    if (!token) {
      setLocation("/admin/login");
    }
  }, [token, location, setLocation]);

  if (!token) return null;

  return (
    <AdminLayout>
      <Component {...rest} />
    </AdminLayout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={() => (
        <div className="min-h-screen flex flex-col items-center justify-center p-8 text-center bg-[#FAF8F5]">
          <h1 className="text-4xl font-serif font-bold text-primary mb-4">CaféQR</h1>
          <p className="text-lg text-muted-foreground">Scan a table QR code to view the menu and place your order.</p>
        </div>
      )} />
      
      {/* Customer Routes */}
      <Route path="/menu/:tableId" component={CustomerMenu} />
      
      {/* Admin Routes */}
      <Route path="/admin/login" component={AdminLogin} />
      
      <Route path="/admin">
        <ProtectedRoute component={AdminDashboard} />
      </Route>
      <Route path="/admin/orders">
        <ProtectedRoute component={AdminOrders} />
      </Route>
      <Route path="/admin/menu">
        <ProtectedRoute component={AdminMenu} />
      </Route>
      <Route path="/admin/tables">
        <ProtectedRoute component={AdminTables} />
      </Route>
      
      <Route component={NotFound} />
    </Switch>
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
