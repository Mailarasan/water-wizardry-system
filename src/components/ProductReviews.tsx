import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Stars, StarInput } from "@/components/Stars";
import { toast } from "sonner";
import { Trash2 } from "lucide-react";
import { formatDate } from "@/lib/format";

export function ProductReviews({ productId }: { productId: string }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  const { data: reviews } = useQuery({
    queryKey: ["reviews", productId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("reviews")
        .select("id, rating, comment, created_at, user_id")
        .eq("product_id", productId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const myReview = reviews?.find((r) => r.user_id === user?.id);

  useEffect(() => {
    if (myReview) { setRating(myReview.rating); setComment(myReview.comment ?? ""); }
  }, [myReview?.id]);

  const submit = async () => {
    if (!user) return toast.error("Sign in to leave a review");
    setBusy(true);
    const { error } = await supabase
      .from("reviews")
      .upsert({ product_id: productId, user_id: user.id, rating, comment: comment.trim() || null }, { onConflict: "product_id,user_id" });
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success(myReview ? "Review updated" : "Thanks for the review!");
    qc.invalidateQueries({ queryKey: ["reviews", productId] });
    qc.invalidateQueries({ queryKey: ["product-ratings"] });
  };

  const del = async () => {
    if (!myReview) return;
    const { error } = await supabase.from("reviews").delete().eq("id", myReview.id);
    if (error) return toast.error(error.message);
    setRating(5); setComment("");
    qc.invalidateQueries({ queryKey: ["reviews", productId] });
    qc.invalidateQueries({ queryKey: ["product-ratings"] });
  };

  return (
    <div className="space-y-4">
      {user ? (
        <div className="rounded-lg border bg-card p-4">
          <div className="text-sm font-medium">{myReview ? "Your review" : "Leave a review"}</div>
          <div className="mt-2"><StarInput value={rating} onChange={setRating} /></div>
          <Textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="How was the water? (optional)"
            maxLength={500}
            className="mt-3"
          />
          <div className="mt-3 flex gap-2">
            <Button size="sm" onClick={submit} disabled={busy}>{myReview ? "Update" : "Post review"}</Button>
            {myReview && <Button size="sm" variant="ghost" onClick={del}><Trash2 className="h-4 w-4" />Delete</Button>}
          </div>
        </div>
      ) : (
        <p className="text-xs text-muted-foreground">Sign in to leave a review.</p>
      )}

      <div className="space-y-3">
        {reviews?.filter((r) => r.user_id !== user?.id).map((r) => (
          <div key={r.id} className="rounded-lg border p-3">
            <div className="flex items-center justify-between">
              <Stars value={r.rating} />
              <span className="text-xs text-muted-foreground">{formatDate(r.created_at)}</span>
            </div>
            {r.comment && <p className="mt-2 text-sm">{r.comment}</p>}
          </div>
        ))}
        {!reviews?.length && <p className="text-xs text-muted-foreground">No reviews yet — be the first!</p>}
      </div>
    </div>
  );
}

export function useProductRatings() {
  return useQuery({
    queryKey: ["product-ratings"],
    queryFn: async () => {
      const { data, error } = await supabase.from("reviews").select("product_id, rating");
      if (error) throw error;
      const map = new Map<string, { sum: number; count: number }>();
      for (const r of data) {
        const cur = map.get(r.product_id) ?? { sum: 0, count: 0 };
        cur.sum += r.rating; cur.count += 1;
        map.set(r.product_id, cur);
      }
      const out: Record<string, { avg: number; count: number }> = {};
      for (const [k, v] of map) out[k] = { avg: v.sum / v.count, count: v.count };
      return out;
    },
  });
}
