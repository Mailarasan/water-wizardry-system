import { createFileRoute, Outlet, Link, useRouterState } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { LayoutDashboard, Package, ShoppingBag, Users, Tag } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin")({
  component: AdminLayout,
});

const NAV: { to: string; label: string; icon: typeof LayoutDashboard; exact?: boolean }[] = [
  { to: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/admin/products", label: "Products", icon: Package },
  { to: "/admin/orders", label: "Orders", icon: ShoppingBag },
  { to: "/admin/promo-codes", label: "Promo codes", icon: Tag },
  { to: "/admin/users", label: "Users", icon: Users },
];

function AdminLayout() {
  const { isAdmin, loading } = useAuth();
  const path = useRouterState({ select: (s) => s.location.pathname });

  if (loading) return <p className="text-sm text-muted-foreground">Loading…</p>;
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-md rounded-xl border bg-card p-8 text-center">
        <h2 className="text-lg font-semibold">Admins only</h2>
        <p className="mt-1 text-sm text-muted-foreground">You don't have access to the admin dashboard.</p>
      </div>
    );
  }
  return (
    <div className="grid gap-6 lg:grid-cols-[220px_1fr]">
      <aside className="h-fit rounded-xl border bg-card p-3">
        <nav className="space-y-1">
          {NAV.map(({ to, label, icon: I, exact }) => {
            const active = exact ? path === to : path.startsWith(to);
            return (
              <Link key={to} to={to} className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${active ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground"}`}>
                <I className="h-4 w-4" /> {label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <div><Outlet /></div>
    </div>
  );
}
