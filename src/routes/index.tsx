import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Droplet, Truck, ShieldCheck, Plus, ChevronDown, ChevronUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatPrice } from "@/lib/format";
import { useCart } from "@/lib/cart-context";
import { Stars } from "@/components/Stars";
import { ProductReviews, useProductRatings } from "@/components/ProductReviews";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AquaFlow — Pure water, delivered" },
      { name: "description", content: "Order 5L, 10L, and 20L purified water delivered to your door." },
    ],
  }),
  component: Home,
});

function Home() {
  const { add } = useCart();
  const [openReviews, setOpenReviews] = useState<string | null>(null);
  const { data: products, isLoading } = useQuery({
    queryKey: ["products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").eq("active", true).order("size_liters", { ascending: false });
      if (error) throw error;
      return data;
    },
  });
  const { data: ratings } = useProductRatings();

  return (
    <div className="min-h-screen bg-background">
      <Topbar />
      <section className="relative overflow-hidden border-b">
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-accent/40 via-background to-background" />
        <div className="mx-auto max-w-7xl px-4 py-20 md:py-28">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs font-medium text-muted-foreground">
              <Droplet className="h-3.5 w-3.5 text-primary" /> Same-day delivery in your city
            </span>
            <h1 className="mt-6 text-5xl font-bold tracking-tight md:text-6xl">
              Pure water,<br/><span className="text-primary">delivered fresh.</span>
            </h1>
            <p className="mt-5 text-lg text-muted-foreground">
              Order 5L bottles, 10L and 20L cans of purified water. Track every delivery from order to doorstep.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" asChild><a href="#products">Order water</a></Button>
              <Button size="lg" variant="outline" asChild><Link to="/signup">Create account</Link></Button>
            </div>
            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                { icon: Truck, t: "Same-day delivery", d: "Across the city" },
                { icon: ShieldCheck, t: "BIS purified", d: "Every batch tested" },
                { icon: Droplet, t: "Sealed cans", d: "Tamper-proof caps" },
              ].map(({ icon: I, t, d }) => (
                <div key={t} className="flex items-start gap-3 rounded-xl border bg-card/60 p-4">
                  <I className="h-5 w-5 text-primary" />
                  <div>
                    <div className="text-sm font-semibold">{t}</div>
                    <div className="text-xs text-muted-foreground">{d}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="products" className="mx-auto max-w-7xl px-4 py-16">
        <div className="mb-8 flex items-end justify-between">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Choose your water</h2>
            <p className="mt-1 text-muted-foreground">Pick a size, place your order, sit back.</p>
          </div>
        </div>
        {isLoading ? (
          <div className="grid gap-6 md:grid-cols-3">
            {[1,2,3].map(i => <div key={i} className="h-72 rounded-xl bg-muted animate-pulse" />)}
          </div>
        ) : (
          <div className="grid gap-6 md:grid-cols-3">
            {products?.map((p) => {
              const r = ratings?.[p.id];
              const isOpen = openReviews === p.id;
              return (
                <Card key={p.id} className="group overflow-hidden p-0">
                  <div className="relative aspect-[4/3] bg-gradient-to-br from-accent/60 to-background">
                    <div className="absolute inset-0 grid place-items-center">
                      <div className="relative">
                        <Droplet className="h-32 w-32 text-primary/30" strokeWidth={1.2} />
                        <span className="absolute inset-0 grid place-items-center text-xl font-bold text-primary">
                          {p.size_liters}L
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold">{p.name}</h3>
                        <div className="mt-1 flex items-center gap-2">
                          <Stars value={r?.avg ?? 0} />
                          <span className="text-xs text-muted-foreground">
                            {r?.count ? `${r.avg.toFixed(1)} (${r.count})` : "No reviews"}
                          </span>
                        </div>
                        <p className="mt-1 text-sm text-muted-foreground line-clamp-2">{p.description}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold">{formatPrice(p.price)}</div>
                        <div className="text-[11px] text-muted-foreground">{p.stock > 0 ? `${p.stock} in stock` : "Out of stock"}</div>
                      </div>
                    </div>
                    <Button
                      className="mt-4 w-full"
                      disabled={p.stock <= 0}
                      onClick={() => { add({ id: p.id, name: p.name, price: Number(p.price) }); toast.success(`${p.name} added to cart`); }}
                    >
                      <Plus className="h-4 w-4" /> Add to cart
                    </Button>
                    <button
                      type="button"
                      onClick={() => setOpenReviews(isOpen ? null : p.id)}
                      className="mt-3 flex w-full items-center justify-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary"
                    >
                      {isOpen ? <>Hide reviews <ChevronUp className="h-3 w-3" /></> : <>Reviews {r?.count ? `(${r.count})` : ""} <ChevronDown className="h-3 w-3" /></>}
                    </button>
                    {isOpen && (
                      <div className="mt-4 border-t pt-4">
                        <ProductReviews productId={p.id} />
                      </div>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <footer className="border-t">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-8 text-sm text-muted-foreground md:flex-row">
          <div>© {new Date().getFullYear()} AquaFlow. All rights reserved.</div>
          <div>Pure water, delivered.</div>
        </div>
      </footer>
    </div>
  );
}
