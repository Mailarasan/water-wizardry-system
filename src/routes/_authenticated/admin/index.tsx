import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice, formatDate } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import { Users, ShoppingBag, IndianRupee, Package } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/")({
  component: AdminDashboard,
});

function AdminDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin-stats"],
    queryFn: async () => {
      const [{ count: customers }, { data: orders }, { count: products }] = await Promise.all([
        supabase.from("profiles").select("*", { count: "exact", head: true }),
        supabase.from("orders").select("*").order("created_at", { ascending: false }),
        supabase.from("products").select("*", { count: "exact", head: true }),
      ]);
      const revenue = (orders ?? []).filter((o) => o.order_status !== "cancelled").reduce((s, o) => s + Number(o.total_amount), 0);
      return { customers: customers ?? 0, orders: orders ?? [], revenue, products: products ?? 0 };
    },
  });

  if (isLoading || !data) return <div className="h-40 animate-pulse rounded-xl bg-muted" />;

  const cards = [
    { label: "Customers", value: data.customers, icon: Users },
    { label: "Orders", value: data.orders.length, icon: ShoppingBag },
    { label: "Revenue", value: formatPrice(data.revenue), icon: IndianRupee },
    { label: "Products", value: data.products, icon: Package },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Overview of AquaFlow business.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ label, value, icon: I }) => (
          <Card key={label} className="p-5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">{label}</span>
              <I className="h-4 w-4 text-primary" />
            </div>
            <div className="mt-2 text-2xl font-bold">{value}</div>
          </Card>
        ))}
      </div>
      <Card className="p-6">
        <h2 className="font-semibold">Recent orders</h2>
        <div className="mt-4 divide-y">
          {data.orders.slice(0, 8).map((o) => (
            <div key={o.id} className="flex items-center justify-between py-3 text-sm">
              <div>
                <div className="font-medium">#{o.id.slice(0, 8)}</div>
                <div className="text-xs text-muted-foreground">{formatDate(o.created_at)}</div>
              </div>
              <div className="flex items-center gap-4">
                <StatusBadge status={o.order_status} />
                <span className="w-24 text-right font-semibold">{formatPrice(o.total_amount)}</span>
              </div>
            </div>
          ))}
          {data.orders.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No orders yet.</p>}
        </div>
      </Card>
    </div>
  );
}
