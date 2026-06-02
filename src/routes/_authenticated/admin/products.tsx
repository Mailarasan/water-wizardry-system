import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { formatPrice } from "@/lib/format";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/products")({
  component: AdminProducts,
});

const empty = { name: "", description: "", price: 0, stock: 0, size_liters: 0 };

function AdminProducts() {
  const qc = useQueryClient();
  const [form, setForm] = useState(empty);
  const [open, setOpen] = useState(false);

  const { data } = useQuery({
    queryKey: ["admin-products"],
    queryFn: async () => {
      const { data, error } = await supabase.from("products").select("*").order("size_liters", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("products").insert(form);
    if (error) return toast.error(error.message);
    toast.success("Product added");
    setForm(empty); setOpen(false);
    qc.invalidateQueries({ queryKey: ["admin-products"] });
    qc.invalidateQueries({ queryKey: ["products"] });
  };

  const updateStock = async (id: string, stock: number) => {
    await supabase.from("products").update({ stock }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-products"] });
  };
  const toggleActive = async (id: string, active: boolean) => {
    await supabase.from("products").update({ active: !active }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-products"] });
  };
  const del = async (id: string) => {
    await supabase.from("products").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-products"] });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Products</h1>
        <Button onClick={() => setOpen((o) => !o)}><Plus className="h-4 w-4" />New product</Button>
      </div>
      {open && (
        <Card className="p-6">
          <form onSubmit={add} className="grid gap-4 md:grid-cols-2">
            <div><Label>Name</Label><Input className="mt-1.5" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div><Label>Size (L)</Label><Input className="mt-1.5" type="number" step="0.1" value={form.size_liters} onChange={(e) => setForm({ ...form, size_liters: Number(e.target.value) })} /></div>
            <div><Label>Price</Label><Input className="mt-1.5" type="number" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} required /></div>
            <div><Label>Stock</Label><Input className="mt-1.5" type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: Number(e.target.value) })} /></div>
            <div className="md:col-span-2"><Label>Description</Label><Textarea className="mt-1.5" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div className="md:col-span-2"><Button type="submit">Save</Button></div>
          </form>
        </Card>
      )}
      <div className="space-y-3">
        {data?.map((p) => (
          <Card key={p.id} className="flex flex-wrap items-center gap-4 p-4">
            <div className="grid h-12 w-12 place-items-center rounded-lg bg-accent text-sm font-bold text-primary">{p.size_liters}L</div>
            <div className="flex-1 min-w-[180px]">
              <div className="font-semibold">{p.name}</div>
              <div className="text-xs text-muted-foreground">{formatPrice(p.price)}</div>
            </div>
            <div className="flex items-center gap-2">
              <Label className="text-xs text-muted-foreground">Stock</Label>
              <Input type="number" defaultValue={p.stock} className="w-20" onBlur={(e) => updateStock(p.id, Number(e.target.value))} />
            </div>
            <Button variant="outline" size="sm" onClick={() => toggleActive(p.id, p.active)}>{p.active ? "Deactivate" : "Activate"}</Button>
            <Button variant="ghost" size="icon" onClick={() => del(p.id)}><Trash2 className="h-4 w-4" /></Button>
          </Card>
        ))}
      </div>
    </div>
  );
}
