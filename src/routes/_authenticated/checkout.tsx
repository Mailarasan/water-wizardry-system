import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart-context";
import { formatPrice } from "@/lib/format";
import { toast } from "sonner";
import { Banknote, CreditCard, Tag, X, Loader2 } from "lucide-react";
import { validatePromo, type AppliedPromo } from "@/lib/promo";

export const Route = createFileRoute("/_authenticated/checkout")({
  component: Checkout,
});

type PayMethod = "cod" | "online";

function Checkout() {
  const { user } = useAuth();
  const { items, total: subtotal, clear } = useCart();
  const nav = useNavigate();
  const [addressId, setAddressId] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [payMethod, setPayMethod] = useState<PayMethod>("cod");
  const [busy, setBusy] = useState(false);

  const [codeInput, setCodeInput] = useState("");
  const [checking, setChecking] = useState(false);
  const [promo, setPromo] = useState<AppliedPromo | null>(null);

  const discount = promo?.discount_amount ?? 0;
  const total = Math.max(0, subtotal - discount);

  const applyCode = async () => {
    setChecking(true);
    const { promo: p, error } = await validatePromo(codeInput, subtotal);
    setChecking(false);
    if (error || !p) return toast.error(error ?? "Invalid code");
    setPromo(p);
    toast.success(`Code ${p.code} applied — you save ${formatPrice(p.discount_amount)}`);
  };

  const removeCode = () => { setPromo(null); setCodeInput(""); };

  const { data: addresses, isLoading } = useQuery({
    queryKey: ["addresses", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("addresses").select("*").order("is_default", { ascending: false });
      if (error) throw error;
      if (data && data.length && !addressId) setAddressId(data.find((a) => a.is_default)?.id ?? data[0].id);
      return data;
    },
    enabled: !!user,
  });

  const placeOrder = async () => {
    if (!addressId) return toast.error("Choose a delivery address");
    if (items.length === 0) return toast.error("Cart is empty");
    setBusy(true);
    const addr = addresses!.find((a) => a.id === addressId)!;
    const payment_status = payMethod === "online" ? "paid" : "pending";
    const { data: order, error } = await supabase.from("orders").insert({
      user_id: user!.id,
      total_amount: total,
      discount_amount: discount,
      promo_code: promo?.code ?? null,
      delivery_address: addr,
      notes: notes || null,
      payment_status: payment_status as never,
    }).select().single();
    if (error || !order) { setBusy(false); return toast.error(error?.message ?? "Failed"); }
    const { error: itemsErr } = await supabase.from("order_items").insert(
      items.map((i) => ({ order_id: order.id, product_id: i.id, product_name: i.name, unit_price: i.price, quantity: i.quantity }))
    );
    if (promo) {
      // Best-effort increment; permissions allow update for authenticated users (see RLS).
      await supabase.rpc as never;
      await supabase.from("promo_codes").update({ used_count: (await supabase.from("promo_codes").select("used_count").eq("id", promo.id).single()).data?.used_count + 1 || 1 } as never).eq("id", promo.id);
    }
    setBusy(false);
    if (itemsErr) return toast.error(itemsErr.message);
    clear();
    toast.success(payMethod === "online" ? "Payment received — order confirmed!" : "Order placed — pay on delivery");
    nav({ to: "/orders/$id", params: { id: order.id }, search: { placed: 1 } });
  };

  if (items.length === 0) {
    return <Card className="p-8 text-center"><p>Your cart is empty.</p><Button asChild className="mt-4"><Link to="/">Shop water</Link></Button></Card>;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Checkout</h1>
        <Card className="p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Delivery address</h2>
            <Button variant="outline" size="sm" asChild><Link to="/addresses">Manage</Link></Button>
          </div>
          {isLoading ? <p className="mt-4 text-sm text-muted-foreground">Loading…</p> :
            !addresses?.length ? (
              <div className="mt-4 rounded-lg border border-dashed p-4 text-sm">
                No addresses yet. <Link to="/addresses" className="text-primary underline">Add one</Link>.
              </div>
            ) : (
              <div className="mt-4 space-y-2">
                {addresses.map((a) => (
                  <label key={a.id} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 ${addressId === a.id ? "border-primary bg-accent/40" : ""}`}>
                    <input type="radio" name="addr" checked={addressId === a.id} onChange={() => setAddressId(a.id)} className="mt-1" />
                    <div className="text-sm">
                      <div className="font-medium">{a.label}</div>
                      <div className="text-muted-foreground">{a.line1}{a.line2 ? `, ${a.line2}` : ""}, {a.city} {a.postal_code}</div>
                    </div>
                  </label>
                ))}
              </div>
            )}
        </Card>

        <Card className="p-6">
          <h2 className="font-semibold">Payment method</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 ${payMethod === "cod" ? "border-primary bg-accent/40" : ""}`}>
              <input type="radio" name="pay" checked={payMethod === "cod"} onChange={() => setPayMethod("cod")} className="mt-1" />
              <div>
                <div className="flex items-center gap-2 font-medium"><Banknote className="h-4 w-4" /> Cash on delivery</div>
                <div className="text-xs text-muted-foreground">Pay when your water arrives. Marked unpaid until delivery.</div>
              </div>
            </label>
            <label className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 ${payMethod === "online" ? "border-primary bg-accent/40" : ""}`}>
              <input type="radio" name="pay" checked={payMethod === "online"} onChange={() => setPayMethod("online")} className="mt-1" />
              <div>
                <div className="flex items-center gap-2 font-medium"><CreditCard className="h-4 w-4" /> Pay online (demo)</div>
                <div className="text-xs text-muted-foreground">Instant confirmation. Order marked paid.</div>
              </div>
            </label>
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="font-semibold">Delivery notes (optional)</h2>
          <Textarea className="mt-3" placeholder="Gate code, landmark, etc." value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={500} />
        </Card>
      </div>
      <Card className="h-fit p-6">
        <h2 className="font-semibold">Summary</h2>
        <div className="mt-4 space-y-2 text-sm">
          {items.map((i) => (
            <div key={i.id} className="flex justify-between">
              <span className="text-muted-foreground">{i.name} × {i.quantity}</span>
              <span>{formatPrice(i.price * i.quantity)}</span>
            </div>
          ))}
        </div>

        <div className="mt-4 border-t pt-4">
          <div className="flex items-center gap-2 text-sm font-medium"><Tag className="h-4 w-4 text-primary" /> Promo code</div>
          {promo ? (
            <div className="mt-2 flex items-center justify-between rounded-lg border border-primary/30 bg-accent/40 p-2 text-sm">
              <div>
                <div className="font-semibold">{promo.code}</div>
                <div className="text-xs text-muted-foreground">−{formatPrice(promo.discount_amount)}</div>
              </div>
              <Button size="icon" variant="ghost" onClick={removeCode}><X className="h-4 w-4" /></Button>
            </div>
          ) : (
            <div className="mt-2 flex gap-2">
              <Input
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="WELCOME10"
                onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyCode(); } }}
              />
              <Button type="button" variant="outline" onClick={applyCode} disabled={checking || !codeInput.trim()}>
                {checking ? <Loader2 className="h-4 w-4 animate-spin" /> : "Apply"}
              </Button>
            </div>
          )}
        </div>

        <div className="mt-4 space-y-1 border-t pt-4 text-sm">
          <div className="flex justify-between text-muted-foreground"><span>Subtotal</span><span>{formatPrice(subtotal)}</span></div>
          {discount > 0 && <div className="flex justify-between text-primary"><span>Discount</span><span>−{formatPrice(discount)}</span></div>}
          <div className="flex justify-between pt-2 font-bold text-base"><span>Total</span><span>{formatPrice(total)}</span></div>
        </div>
        <div className="mt-2 text-xs text-muted-foreground">
          {payMethod === "online" ? "Charged now (demo)" : "Pay on delivery"}
        </div>
        <Button className="mt-6 w-full" size="lg" disabled={busy} onClick={placeOrder}>
          {busy ? "Placing…" : payMethod === "online" ? `Pay ${formatPrice(total)} & confirm` : "Place order"}
        </Button>
      </Card>
    </div>
  );
}
