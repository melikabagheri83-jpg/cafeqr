import { ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Coffee, LayoutDashboard, UtensilsCrossed, Settings, LogOut, Grid } from "lucide-react";
import { removeToken } from "@/lib/auth";

interface AdminLayoutProps {
  children: ReactNode;
}

export function AdminLayout({ children }: AdminLayoutProps) {
  const [location, setLocation] = useLocation();

  const handleLogout = () => {
    removeToken();
    setLocation("/admin/login");
  };

  const navItems = [
    { href: "/admin", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/orders", label: "Orders", icon: Coffee },
    { href: "/admin/menu", label: "Menu", icon: UtensilsCrossed },
    { href: "/admin/tables", label: "Tables", icon: Grid },
  ];

  return (
    <div className="min-h-screen bg-muted/30 flex">
      <aside className="w-64 bg-card border-r border-border flex flex-col hidden md:flex">
        <div className="p-6 border-b border-border">
          <Link href="/admin" className="flex items-center gap-2 text-primary font-serif font-bold text-2xl">
            <Coffee className="w-6 h-6" />
            CaféQR
          </Link>
        </div>
        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-md transition-colors ${
                location === item.href
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              <item.icon className="w-5 h-5" />
              <span className="font-medium">{item.label}</span>
            </Link>
          ))}
        </nav>
        <div className="p-4 border-t border-border">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 px-4 py-3 w-full text-left text-muted-foreground hover:bg-destructive/10 hover:text-destructive rounded-md transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Sign Out</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col h-screen overflow-y-auto">
        <header className="md:hidden bg-card border-b border-border p-4 flex justify-between items-center sticky top-0 z-10">
          <Link href="/admin" className="flex items-center gap-2 text-primary font-serif font-bold text-xl">
            <Coffee className="w-5 h-5" />
            CaféQR
          </Link>
          {/* Mobile menu could go here */}
        </header>
        <div className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full">
          {children}
        </div>
      </main>
    </div>
  );
}
