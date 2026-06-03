import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Plus, Trash2, Tag } from "lucide-react";

export const Route = createFileRoute("/_authenticated/admin/promo-codes")({
  component: AdminPromoCodes,
});

type Form = {
  code: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  min_order: number;
  max_uses: string;
  expires_at: string;
};

const empty: Form = { code: "", discount_type: "percent", discount_value: 10, min_order: 0, max_uses: "", expires_at: "" };

function AdminPromoCodes() {
  const qc = useQueryClient();
  const [form, setForm] = useState<Form>(empty);
  const [open, setOpen] = useState(false);

  const { data } = useQuery({
    queryKey: ["admin-promo-codes"],
    queryFn: async () => {
      const { data, error } = await supabase.from("promo_codes").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      code: form.code.trim().toUpperCase(),
      discount_type: form.discount_type,
      discount_value: form.discount_value,
      min_order: form.min_order,
      max_uses: form.max_uses ? Number(form.max_uses) : null,
      expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null,
    };
    if (!payload.code) return toast.error("Enter a code");
    const { error } = await supabase.from("promo_codes").insert(payload);
    if (error) return toast.error(error.message);
    toast.success("Promo code created");
    setForm(empty); setOpen(false);
    qc.invalidateQueries({ queryKey: ["admin-promo-codes"] });
  };

  const toggle = async (id: string, active: boolean) => {
    await supabase.from("promo_codes").update({ active: !active }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-promo-codes"] });
  };
  const del = async (id: string) => {
    await supabase.from("promo_codes").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["admin-promo-codes"] });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Promo codes</h1>
        <Button onClick={() => setOpen((o) => !o)}><Plus className="h-4 w-4" />New code</Button>
      </div>
      {open && (
        <Card className="p-6">
          <form onSubmit={add} className="grid gap-4 md:grid-cols-2">
            <div><Label>Code</Label><Input className="mt-1.5 uppercase" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="WELCOME10" required /></div>
            <div>
              <Label>Type</Label>
              <Select value={form.discount_type} onValueChange={(v) => setForm({ ...form, discount_type: v as "percent" | "fixed" })}>
                <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="percent">Percent off (%)</SelectItem>
                  <SelectItem value="fixed">Fixed amount off</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Value</Label><Input className="mt-1.5" type="number" step="0.01" value={form.discount_value} onChange={(e) => setForm({ ...form, discount_value: Number(e.target.value) })} required /></div>
            <div><Label>Min order</Label><Input className="mt-1.5" type="number" step="0.01" value={form.min_order} onChange={(e) => setForm({ ...form, min_order: Number(e.target.value) })} /></div>
            <div><Label>Max uses (blank = unlimited)</Label><Input className="mt-1.5" type="number" value={form.max_uses} onChange={(e) => setForm({ ...form, max_uses: e.target.value })} /></div>
            <div><Label>Expires (optional)</Label><Input className="mt-1.5" type="datetime-local" value={form.expires_at} onChange={(e) => setForm({ ...form, expires_at: e.target.value })} /></div>
            <div className="md:col-span-2"><Button type="submit">Save</Button></div>
          </form>
        </Card>
      )}

      <div className="space-y-3">
        {data?.map((p) => {
          const expired = p.expires_at && new Date(p.expires_at) < new Date();
          const exhausted = p.max_uses != null && p.used_count >= p.max_uses;
          return (
            <Card key={p.id} className="flex flex-wrap items-center gap-4 p-4">
              <div className="grid h-12 w-12 place-items-center rounded-lg bg-accent text-primary"><Tag className="h-5 w-5" /></div>
              <div className="flex-1 min-w-[180px]">
                <div className="flex items-center gap-2 font-semibold">
                  {p.code}
                  {!p.active && <span className="rounded-full bg-muted px-2 py-0.5 text-xs">Inactive</span>}
                  {expired && <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs text-destructive">Expired</span>}
                  {exhausted && <span className="rounded-full bg-destructive/10 px-2 py-0.5 text-xs text-destructive">Used up</span>}
                </div>
                <div className="text-xs text-muted-foreground">
                  {p.discount_type === "percent" ? `${p.discount_value}% off` : `${p.discount_value} off`}
                  {Number(p.min_order) > 0 && ` · min ${p.min_order}`}
                  {` · used ${p.used_count}${p.max_uses != null ? `/${p.max_uses}` : ""}`}
                  {p.expires_at && ` · expires ${new Date(p.expires_at).toLocaleDateString()}`}
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => toggle(p.id, p.active)}>{p.active ? "Deactivate" : "Activate"}</Button>
              <Button variant="ghost" size="icon" onClick={() => del(p.id)}><Trash2 className="h-4 w-4" /></Button>
            </Card>
          );
        })}
        {!data?.length && <Card className="p-8 text-center text-sm text-muted-foreground">No promo codes yet.</Card>}
      </div>
    </div>
  );
}
