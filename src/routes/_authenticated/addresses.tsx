import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { forwardGeocode, reverseGeocode, type GeocodeResult } from "@/lib/geocode.functions";
import { toast } from "sonner";
import { MapPin, Trash2, Plus, LocateFixed, Loader2, Search } from "lucide-react";

export const Route = createFileRoute("/_authenticated/addresses")({
  component: Addresses,
});

type FormState = {
  label: string;
  line1: string;
  line2: string;
  city: string;
  postal_code: string;
  latitude: number | null;
  longitude: number | null;
};

const empty: FormState = { label: "Home", line1: "", line2: "", city: "", postal_code: "", latitude: null, longitude: null };

function Addresses() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [form, setForm] = useState<FormState>(empty);
  const [open, setOpen] = useState(false);
  const [locating, setLocating] = useState(false);

  const detectLocation = () => {
    if (!("geolocation" in navigator)) return toast.error("Geolocation not supported in this browser");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((f) => ({ ...f, latitude: +pos.coords.latitude.toFixed(6), longitude: +pos.coords.longitude.toFixed(6) }));
        setLocating(false);
        toast.success("Location pinned");
      },
      (err) => {
        setLocating(false);
        toast.error(err.code === err.PERMISSION_DENIED ? "Location permission denied" : "Could not get your location");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const { data } = useQuery({
    queryKey: ["addresses", user?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from("addresses").select("*").order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from("addresses").insert({ ...form, user_id: user!.id, is_default: !data?.length });
    if (error) return toast.error(error.message);
    toast.success("Address added");
    setForm(empty); setOpen(false);
    qc.invalidateQueries({ queryKey: ["addresses"] });
  };

  const del = async (id: string) => {
    await supabase.from("addresses").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["addresses"] });
  };

  const setDefault = async (id: string) => {
    await supabase.from("addresses").update({ is_default: false }).eq("user_id", user!.id);
    await supabase.from("addresses").update({ is_default: true }).eq("id", id);
    qc.invalidateQueries({ queryKey: ["addresses"] });
  };

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Delivery addresses</h1>
        <Button onClick={() => setOpen((o) => !o)}><Plus className="h-4 w-4" />New address</Button>
      </div>
      {open && (
        <Card className="mt-4 p-6">
          <form onSubmit={add} className="grid gap-4 md:grid-cols-2">
            <div><Label>Label</Label><Input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} className="mt-1.5" required /></div>
            <div><Label>City</Label><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="mt-1.5" required /></div>
            <div className="md:col-span-2"><Label>Address line 1</Label><Input value={form.line1} onChange={(e) => setForm({ ...form, line1: e.target.value })} className="mt-1.5" required /></div>
            <div className="md:col-span-2"><Label>Address line 2</Label><Input value={form.line2} onChange={(e) => setForm({ ...form, line2: e.target.value })} className="mt-1.5" /></div>
            <div><Label>Postal code</Label><Input value={form.postal_code} onChange={(e) => setForm({ ...form, postal_code: e.target.value })} className="mt-1.5" required /></div>
            <div className="md:col-span-2">
              <Label>Location</Label>
              <div className="mt-1.5 flex flex-wrap items-center gap-3">
                <Button type="button" variant="outline" size="sm" onClick={detectLocation} disabled={locating}>
                  {locating ? <Loader2 className="h-4 w-4 animate-spin" /> : <LocateFixed className="h-4 w-4" />}
                  {form.latitude != null ? "Update location" : "Use my current location"}
                </Button>
                {form.latitude != null && form.longitude != null ? (
                  <span className="text-xs text-muted-foreground">
                    Pinned: {form.latitude.toFixed(5)}, {form.longitude.toFixed(5)}
                    <a className="ml-2 text-primary underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${form.latitude},${form.longitude}`}>View on map</a>
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground">Optional — helps the driver find you faster.</span>
                )}
              </div>
            </div>
            <div className="md:col-span-2 flex gap-2"><Button type="submit">Save address</Button><Button type="button" variant="outline" onClick={() => { setForm(empty); setOpen(false); }}>Cancel</Button></div>
          </form>
        </Card>
      )}
      <div className="mt-6 space-y-3">
        {!data?.length ? <Card className="p-8 text-center text-sm text-muted-foreground">No addresses yet.</Card> :
          data.map((a) => (
            <Card key={a.id} className="flex items-start justify-between gap-4 p-5">
              <div className="flex gap-3">
                <MapPin className="h-5 w-5 text-primary" />
                <div>
                  <div className="font-semibold">{a.label} {a.is_default && <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">Default</span>}</div>
                  <div className="text-sm text-muted-foreground">{a.line1}{a.line2 ? `, ${a.line2}` : ""}, {a.city} {a.postal_code}</div>
                  {a.latitude != null && a.longitude != null && (
                    <a className="mt-1 inline-flex items-center gap-1 text-xs text-primary underline" target="_blank" rel="noreferrer" href={`https://www.google.com/maps?q=${a.latitude},${a.longitude}`}>
                      <MapPin className="h-3 w-3" />{Number(a.latitude).toFixed(5)}, {Number(a.longitude).toFixed(5)}
                    </a>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                {!a.is_default && <Button size="sm" variant="outline" onClick={() => setDefault(a.id)}>Set default</Button>}
                <Button size="icon" variant="ghost" onClick={() => del(a.id)}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </Card>
          ))
        }
      </div>
    </div>
  );
}
