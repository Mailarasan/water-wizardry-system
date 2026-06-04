import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice, formatDate, statusLabel } from "@/lib/format";
import { StatusBadge } from "@/components/StatusBadge";
import { PaymentBadge } from "@/components/PaymentBadge";
import { ArrowLeft, Check, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/orders/$id")({
  validateSearch: z.object({ placed: z.coerce.number().optional() }),
  component: OrderDetail,
});

const STEPS = ["pending", "confirmed", "out_for_delivery", "delivered"] as const;

function OrderDetail() {
  const { id } = Route.useParams();
  const { placed } = Route.useSearch();
  const qc = useQueryClient();
  const [cancelling, setCancelling] = useState(false);
  const { data, isLoading } = useQuery({
    queryKey: ["order", id],
    queryFn: async () => {
      const [{ data: order }, { data: items }] = await Promise.all([
        supabase.from("orders").select("*").eq("id", id).single(),
        supabase.from("order_items").select("*").eq("order_id", id),
      ]);
      return { order, items: items ?? [] };
    },
  });

  if (isLoading) return <div className="h-40 animate-pulse rounded-xl bg-muted" />;
  if (!data?.order) return <p>Order not found.</p>;

  const { order, items } = data;
  const cancelled = order.order_status === "cancelled";
  const currentIdx = cancelled ? -1 : STEPS.indexOf(order.order_status as typeof STEPS[number]);
  const addr = order.delivery_address as { label: string; line1: string; line2?: string; city: string; postal_code: string };
  const paid = order.payment_status === "paid";
  const canCancel = order.order_status === "pending" || order.order_status === "confirmed";

  const cancelOrder = async () => {
    setCancelling(true);
    const { error } = await supabase
      .from("orders")
      .update({ order_status: "cancelled", updated_at: new Date().toISOString() })
      .eq("id", order.id);
    setCancelling(false);
    if (error) return toast.error(error.message);
    toast.success("Order cancelled");
    qc.invalidateQueries({ queryKey: ["order", id] });
    qc.invalidateQueries({ queryKey: ["my-orders"] });
  };

  return (
    <div className="space-y-6">
      <Button variant="ghost" asChild className="-ml-2"><Link to="/orders"><ArrowLeft className="h-4 w-4" /> Back to orders</Link></Button>

      {placed ? (
        <Card className="flex items-start gap-3 border-success/40 bg-success/10 p-5">
          <CheckCircle2 className="mt-0.5 h-6 w-6 text-success" />
          <div>
            <div className="font-semibold text-success">Order confirmed</div>
            <p className="text-sm text-muted-foreground">
              {paid
                ? `Payment of ${formatPrice(order.total_amount)} received. We'll start preparing your delivery shortly.`
                : `Total ${formatPrice(order.total_amount)} will be collected on delivery (cash on delivery).`}
            </p>
          </div>
        </Card>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Order #{order.id.slice(0, 8)}</h1>
          <p className="text-sm text-muted-foreground">Placed {formatDate(order.created_at)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PaymentBadge status={order.payment_status} />
          <StatusBadge status={order.order_status} />
          {canCancel && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" disabled={cancelling}>
                  <XCircle className="h-4 w-4" /> Cancel order
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Cancel this order?</AlertDialogTitle>
                  <AlertDialogDescription>
                    You can only cancel while the order is still pending or confirmed. This can't be undone.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep order</AlertDialogCancel>
                  <AlertDialogAction onClick={cancelOrder}>Yes, cancel</AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
        </div>
      </div>

      <Card className="p-6">
        <h2 className="font-semibold">Tracking</h2>
        {cancelled ? (
          <p className="mt-4 text-sm text-destructive">This order was cancelled.</p>
        ) : (
          <ol className="mt-6 grid gap-3 md:grid-cols-4">
            {STEPS.map((s, i) => {
              const done = i <= currentIdx;
              return (
                <li key={s} className={`rounded-lg border p-3 ${done ? "border-primary bg-accent/40" : ""}`}>
                  <div className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold ${done ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                    {done ? <Check className="h-4 w-4" /> : i + 1}
                  </div>
                  <div className="mt-2 text-sm font-medium">{statusLabel(s)}</div>
                </li>
              );
            })}
          </ol>
        )}
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card className="p-6">
          <h2 className="font-semibold">Items</h2>
          <div className="mt-4 space-y-2 text-sm">
            {items.map((it) => (
              <div key={it.id} className="flex justify-between">
                <span>{it.product_name} × {it.quantity}</span>
                <span>{formatPrice(Number(it.unit_price) * it.quantity)}</span>
              </div>
            ))}
            <div className="mt-3 flex justify-between border-t pt-3 font-bold">
              <span>Total</span><span>{formatPrice(order.total_amount)}</span>
            </div>
            <div className="flex items-center justify-between pt-2 text-xs text-muted-foreground">
              <span>Payment</span>
              <PaymentBadge status={order.payment_status} />
            </div>
          </div>
        </Card>
        <Card className="p-6">
          <h2 className="font-semibold">Delivery to</h2>
          <div className="mt-3 text-sm">
            <div className="font-medium">{addr.label}</div>
            <div className="text-muted-foreground">{addr.line1}{addr.line2 ? `, ${addr.line2}` : ""}</div>
            <div className="text-muted-foreground">{addr.city} {addr.postal_code}</div>
          </div>
          {order.notes && <p className="mt-4 text-sm text-muted-foreground">Note: {order.notes}</p>}
        </Card>
      </div>
    </div>
  );
}
