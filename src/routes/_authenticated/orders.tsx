import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice, formatDate } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import { PaymentBadge } from "@/components/PaymentBadge";
import { Package } from "lucide-react";

export const Route = createFileRoute("/_authenticated/orders")({
  component: Orders,
});

function Orders() {
  const { data, isLoading } = useQuery({
    queryKey: ["my-orders"],
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  return (
    <div>
      <h1 className="text-2xl font-bold">My orders</h1>
      <p className="mt-1 text-muted-foreground">Track and re-order with one tap.</p>
      <div className="mt-6 space-y-3">
        {isLoading ? <div className="h-24 animate-pulse rounded-xl bg-muted" /> :
          !data?.length ? (
            <Card className="p-10 text-center">
              <Package className="mx-auto h-10 w-10 text-muted-foreground" />
              <p className="mt-3 text-sm text-muted-foreground">You haven't ordered yet.</p>
              <Button asChild className="mt-4"><Link to="/">Browse water</Link></Button>
            </Card>
          ) : data.map((o) => (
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
