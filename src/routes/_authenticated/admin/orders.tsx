import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice, formatDate } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/admin/orders")({
  component: AdminOrders,
});

const STATUSES = ["pending", "confirmed", "out_for_delivery", "delivered", "cancelled"];

function AdminOrders() {
  const qc = useQueryClient();
  const { data } = useQuery({
    queryKey: ["admin-orders"],
    queryFn: async () => {
      const { data, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const update = async (id: string, status: string) => {
    const { error } = await supabase.from("orders").update({ order_status: status as never, updated_at: new Date().toISOString() }).eq("id", id);
    if (error) return toast.error(error.message);
    toast.success("Status updated");
    qc.invalidateQueries({ queryKey: ["admin-orders"] });
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Orders</h1>
      <div className="space-y-3">
        {data?.map((o) => {
          const addr = o.delivery_address as { city: string; line1: string };
          return (
            <Card key={o.id} className="flex flex-wrap items-center gap-4 p-4">
              <div className="flex-1 min-w-[200px]">
                <div className="font-semibold">#{o.id.slice(0, 8)}</div>
                <div className="text-xs text-muted-foreground">{formatDate(o.created_at)} · {addr?.line1}, {addr?.city}</div>
              </div>
              <div className="font-bold">{formatPrice(o.total_amount)}</div>
              <StatusBadge status={o.order_status} />
              <Select defaultValue={o.order_status} onValueChange={(v) => update(o.id, v)}>
                <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUSES.map((s) => <SelectItem key={s} value={s}>{s.replace(/_/g, " ")}</SelectItem>)}
                </SelectContent>
              </Select>
            </Card>
          );
        })}
        {data?.length === 0 && <Card className="p-8 text-center text-sm text-muted-foreground">No orders yet.</Card>}
      </div>
    </div>
  );
}
