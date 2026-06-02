import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Minus, Plus, Trash2, ShoppingCart } from "lucide-react";
import { useCart } from "@/lib/cart-context";
import { formatPrice } from "@/lib/format";

export const Route = createFileRoute("/_authenticated/cart")({
  component: CartPage,
});

function CartPage() {
  const { items, setQty, remove, total } = useCart();
  const nav = useNavigate();

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl">
        <Card className="p-10 text-center">
          <ShoppingCart className="mx-auto h-10 w-10 text-muted-foreground" />
          <h2 className="mt-4 text-xl font-semibold">Your cart is empty</h2>
          <p className="mt-1 text-sm text-muted-foreground">Add some water to get started.</p>
          <Button asChild className="mt-6"><Link to="/">Browse products</Link></Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-3">
        <h1 className="text-2xl font-bold">Your cart</h1>
        {items.map((i) => (
          <Card key={i.id} className="flex items-center gap-4 p-4">
            <div className="grid h-16 w-16 place-items-center rounded-lg bg-accent text-primary font-bold">
              {i.name.split(" ")[0]}
            </div>
            <div className="flex-1">
              <div className="font-semibold">{i.name}</div>
              <div className="text-sm text-muted-foreground">{formatPrice(i.price)} each</div>
            </div>
            <div className="flex items-center gap-1">
              <Button size="icon" variant="outline" onClick={() => setQty(i.id, i.quantity - 1)}><Minus className="h-4 w-4" /></Button>
              <Input value={i.quantity} onChange={(e) => setQty(i.id, parseInt(e.target.value) || 0)} className="w-14 text-center" />
              <Button size="icon" variant="outline" onClick={() => setQty(i.id, i.quantity + 1)}><Plus className="h-4 w-4" /></Button>
            </div>
            <div className="w-24 text-right font-semibold">{formatPrice(i.price * i.quantity)}</div>
            <Button size="icon" variant="ghost" onClick={() => remove(i.id)}><Trash2 className="h-4 w-4" /></Button>
          </Card>
        ))}
      </div>
      <Card className="h-fit p-6">
        <h2 className="text-lg font-semibold">Order summary</h2>
        <div className="mt-4 space-y-2 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatPrice(total)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Delivery</span><span className="text-success">Free</span></div>
        </div>
        <div className="mt-4 flex justify-between border-t pt-4 text-base font-bold">
          <span>Total</span><span>{formatPrice(total)}</span>
        </div>
        <Button className="mt-6 w-full" size="lg" onClick={() => nav({ to: "/checkout" })}>Proceed to checkout</Button>
      </Card>
    </div>
  );
}
