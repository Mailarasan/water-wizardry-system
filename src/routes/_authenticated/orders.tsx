import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice, formatDate } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import { PaymentBadge } from "@/components/PaymentBadge";
import { Package, Filter } from "lucide-react";

export const Route = createFileRoute("/_authenticated/orders")({
  component: Orders,
});

type PaymentFilter = "all" | "paid" | "unpaid";

function Orders() {
  const [filter, setFilter] = useState<PaymentFilter>("all");

  const { data, isLoading } = useQuery({
    queryKey: ["my-orders"],
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const filtered = data?.filter((o) => {
    if (filter === "paid") return o.payment_status === "paid";
    if (filter === "unpaid") return o.payment_status === "pending";
    return true;
  });

  const filterOptions: { label: string; value: PaymentFilter }[] = [
    { label: "All", value: "all" },
    { label: "Paid", value: "paid" },
    { label: "Unpaid", value: "unpaid" },
  ];

  return (
    <div>
      <h1 className="text-2xl font-bold">My orders</h1>
      <p className="mt-1 text-muted-foreground">Track and re-order with one tap.</p>

      <div className="mt-4 flex items-center gap-2">
        <Filter className="h-4 w-4 text-muted-foreground" />
        <div className="flex rounded-lg bg-muted p-1">
          {filterOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setFilter(opt.value)}
              className={`rounded-md px-3 py-1 text-sm font-medium transition-colors ${
                filter === opt.value
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 space-y-3">
        {isLoading ? <div className="h-24 animate-pulse rounded-xl bg-muted" /> :
          !filtered?.length ? (
            <Card className="p-10 text-center">
              <Package className="mx-auto h-10 w-10 text-muted-foreground" />
              <p className="mt-3 text-sm text-muted-foreground">
                {filter !== "all" ? `No ${filter} orders found.` : "You haven't ordered yet."}
              </p>
              <Button asChild className="mt-4"><Link to="/">Browse water</Link></Button>
            </Card>
          ) : filtered.map((o) => (
            <Link key={o.id} to="/orders/$id" params={{ id: o.id }}>
              <Card className="flex items-center justify-between p-4 transition-colors hover:bg-accent/40">
                <div>
                  <div className="font-semibold">Order #{o.id.slice(0, 8)}</div>
                  <div className="text-xs text-muted-foreground">{formatDate(o.created_at)}</div>
                </div>
                <div className="flex items-center gap-3">
                  <PaymentBadge status={o.payment_status} />
                  <StatusBadge status={o.order_status} />
                  <div className="text-right font-bold">{formatPrice(o.total_amount)}</div>
                </div>
              </Card>
            </Link>
          ))
        }
      </div>
    </div>
  );
}
