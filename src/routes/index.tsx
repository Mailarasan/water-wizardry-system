import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Droplet, Truck, ShieldCheck, Plus, ChevronDown, ChevronUp, Sparkles, Clock, Award } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Topbar } from "@/components/Topbar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatPrice } from "@/lib/format";
import { useCart } from "@/lib/cart-context";
import { Stars } from "@/components/Stars";
import { ProductReviews, useProductRatings } from "@/components/ProductReviews";
import { productImage, accentFor } from "@/lib/product-images";
import { LazyImage } from "@/components/LazyImage";
import { PrefetchOnViewport } from "@/components/PrefetchOnViewport";
import { prefetchImage } from "@/lib/prefetch-images";
import heroSplash from "@/assets/hero-splash.jpg";
import { toast } from "sonner";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "AquaFlow — Pure water, delivered fresh" },
      { name: "description", content: "Order 5L, 10L, 20L, 25L, 30L, 35L, 40L, 45L and 50L purified water cans delivered to your door — same day." },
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

      {/* HERO */}
      <section className="relative overflow-hidden border-b">
        {/* Animated gradient blobs */}
        <div className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -top-24 -left-24 h-96 w-96 rounded-full bg-gradient-to-br from-cyan-400 to-blue-500 opacity-30 blur-3xl" />
          <div className="absolute top-20 right-0 h-80 w-80 rounded-full bg-gradient-to-br from-fuchsia-400 to-pink-500 opacity-30 blur-3xl" />
          <div className="absolute -bottom-24 left-1/3 h-96 w-96 rounded-full bg-gradient-to-br from-emerald-400 to-teal-400 opacity-25 blur-3xl" />
        </div>

        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 md:grid-cols-2 md:items-center md:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border bg-card/80 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-primary" /> Same-day delivery across your city
            </span>
            <h1 className="mt-6 text-5xl font-bold tracking-tight md:text-7xl">
              Pure water,
              <br />
              <span className="bg-gradient-to-r from-cyan-500 via-blue-600 to-fuchsia-500 bg-clip-text text-transparent">
                delivered fresh.
              </span>
            </h1>
            <p className="mt-5 text-lg text-muted-foreground md:text-xl">
              Choose from 9 sizes — 5L to 50L. Crystal clear, BIS-certified, tamper-sealed. Order in seconds, sip in minutes.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button size="lg" className="bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-lg shadow-blue-500/30 hover:opacity-90" asChild>
                <a href="#products">Order water now</a>
              </Button>
              <Button size="lg" variant="outline" asChild>
                <Link to="/signup">Create account</Link>
              </Button>
            </div>
            <div className="mt-10 grid grid-cols-3 gap-3">
              {[
                { icon: Clock, t: "Same-day", d: "Delivery" },
                { icon: ShieldCheck, t: "BIS", d: "Certified" },
                { icon: Award, t: "5★", d: "Rated" },
              ].map(({ icon: I, t, d }) => (
                <div key={t} className="rounded-xl border bg-card/70 p-3 text-center backdrop-blur">
                  <I className="mx-auto h-5 w-5 text-primary" />
                  <div className="mt-1 text-sm font-bold">{t}</div>
                  <div className="text-[11px] text-muted-foreground">{d}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="absolute -inset-4 -z-10 rounded-3xl bg-gradient-to-br from-cyan-400/40 via-fuchsia-400/30 to-amber-300/30 blur-2xl" />
            <LazyImage
              src={heroSplash}
              alt="Colorful splash of water with bottles in various sizes"
              width={1536}
              height={1024}
              sizes="(max-width: 768px) 100vw, 50vw"
              priority
              className="aspect-[3/2] w-full rounded-3xl border bg-card shadow-2xl"
              imgClassName="rounded-3xl"
            />
          </div>
        </div>
      </section>

      {/* PRODUCTS */}
      <section id="products" className="relative mx-auto max-w-7xl px-4 py-16 md:py-24">
        <div className="mb-10 flex flex-col items-start justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="inline-block rounded-full bg-gradient-to-r from-cyan-500 to-fuchsia-500 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-white">
              Our range
            </span>
            <h2 className="mt-3 text-4xl font-bold tracking-tight md:text-5xl">Pick your size</h2>
            <p className="mt-2 text-muted-foreground">From a 5L bottle for the desk to a 50L jug for the office — we've got you.</p>
          </div>
          <div className="rounded-xl border bg-gradient-to-r from-amber-100 to-pink-100 px-4 py-3 text-sm font-semibold text-amber-900 dark:from-amber-950 dark:to-pink-950 dark:text-amber-100">
            🎉 Free delivery on orders above ₹500
          </div>
        </div>

        {isLoading ? (
          <div className="grid gap-6 md:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-96 rounded-2xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {products?.map((p) => {
              const r = ratings?.[p.id];
              const isOpen = openReviews === p.id;
              const imgSrc = productImage(p.size_liters);
              return (
                <PrefetchOnViewport key={p.id} srcs={[imgSrc]} rootMargin="400px">
                  <Card
                    className="group relative overflow-hidden border-0 p-0 shadow-md transition-all hover:-translate-y-1 hover:shadow-2xl"
                    onMouseEnter={() => prefetchImage(imgSrc)}
                  >
                    <div className={`relative aspect-square overflow-hidden bg-gradient-to-br ${accentFor(p.size_liters)}`}>
                      <LazyImage
                        src={imgSrc}
                        alt={`${p.size_liters}L purified water can`}
                        width={1024}
                        height={1024}
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="aspect-square"
                        imgClassName="transition-transform duration-500 group-hover:scale-105"
                        skeletonClassName="bg-gradient-to-br from-primary/10 to-accent/10"
                      />
                      <div className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-primary shadow">
                        {p.size_liters}L
                      </div>
                      {p.stock <= 0 && (
                        <div className="absolute right-3 top-3 rounded-full bg-destructive px-3 py-1 text-xs font-bold text-destructive-foreground">
                          Sold out
                        </div>
                      )}
                    </div>
                    <div className="bg-card p-5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="truncate font-semibold">{p.name}</h3>
                          <div className="mt-1 flex items-center gap-2">
                            <Stars value={r?.avg ?? 0} />
                            <span className="text-xs text-muted-foreground">
                              {r?.count ? `${r.avg.toFixed(1)} (${r.count})` : "New"}
                            </span>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="bg-gradient-to-r from-cyan-600 to-blue-700 bg-clip-text text-xl font-bold text-transparent">
                            {formatPrice(p.price)}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {p.stock > 0 ? `${p.stock} in stock` : "Out of stock"}
                          </div>
                        </div>
                      </div>
                      {p.description && (
                        <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{p.description}</p>
                      )}
                      <Button
                        className="mt-4 w-full bg-gradient-to-r from-cyan-500 to-blue-600 text-white shadow-md shadow-blue-500/20 hover:opacity-90"
                        disabled={p.stock <= 0}
                        onClick={() => {
                          add({ id: p.id, name: p.name, price: Number(p.price) });
                          toast.success(`${p.name} added to cart`);
                        }}
                      >
                        <Plus className="h-4 w-4" /> Add to cart
                      </Button>
                      <button
                        type="button"
                        onClick={() => setOpenReviews(isOpen ? null : p.id)}
                        className="mt-3 flex w-full items-center justify-center gap-1 text-xs font-medium text-muted-foreground hover:text-primary"
                      >
                        {isOpen ? (
                          <>Hide reviews <ChevronUp className="h-3 w-3" /></>
                        ) : (
                          <>Reviews {r?.count ? `(${r.count})` : ""} <ChevronDown className="h-3 w-3" /></>
                        )}
                      </button>
                      {isOpen && (
                        <div className="mt-4 border-t pt-4">
                          <ProductReviews productId={p.id} />
                        </div>
                      )}
                    </div>
                  </Card>
                </PrefetchOnViewport>
              );
            })}
          </div>
        )}
      </section>

      {/* WHY US */}
      <section className="relative overflow-hidden border-t bg-gradient-to-br from-cyan-50 via-white to-fuchsia-50 dark:from-slate-900 dark:via-background dark:to-slate-900">
        <div className="mx-auto max-w-7xl px-4 py-16 md:py-20">
          <h2 className="text-center text-3xl font-bold md:text-4xl">Why thousands order from AquaFlow</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              { icon: Truck, t: "Same-day delivery", d: "Order before 6 PM and it's at your doorstep today.", color: "from-cyan-500 to-blue-600" },
              { icon: ShieldCheck, t: "BIS-purified water", d: "Every batch lab-tested. Tamper-proof seals on every can.", color: "from-emerald-500 to-teal-600" },
              { icon: Droplet, t: "9 sizes available", d: "From single-bottle 5L to office-ready 50L jugs.", color: "from-fuchsia-500 to-pink-600" },
            ].map(({ icon: I, t, d, color }) => (
              <div key={t} className="rounded-2xl border bg-card p-6 shadow-sm">
                <div className={`inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${color} text-white shadow-lg`}>
                  <I className="h-6 w-6" />
                </div>
                <div className="mt-4 text-lg font-semibold">{t}</div>
                <p className="mt-1 text-sm text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="mx-auto max-w-7xl px-4 py-16">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-cyan-500 via-blue-600 to-fuchsia-600 p-10 text-white shadow-2xl md:p-16">
          <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-20 -left-20 h-72 w-72 rounded-full bg-white/10 blur-3xl" />
          <h2 className="relative text-3xl font-bold md:text-5xl">Thirsty? We're 5 minutes away.</h2>
          <p className="relative mt-3 max-w-xl text-white/90">Place your first order in under a minute and we'll knock on your door same day.</p>
          <Button size="lg" className="relative mt-6 bg-white text-blue-700 hover:bg-white/90" asChild>
            <a href="#products">Order now</a>
          </Button>
        </div>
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
