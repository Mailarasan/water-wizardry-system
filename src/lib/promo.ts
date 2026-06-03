import { supabase } from "@/integrations/supabase/client";

export type AppliedPromo = {
  id: string;
  code: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  discount_amount: number;
};

export async function validatePromo(rawCode: string, subtotal: number): Promise<{ promo?: AppliedPromo; error?: string }> {
  const code = rawCode.trim().toUpperCase();
  if (!code) return { error: "Enter a code" };
  const { data, error } = await supabase
    .from("promo_codes")
    .select("*")
    .ilike("code", code)
    .eq("active", true)
    .maybeSingle();
  if (error) return { error: error.message };
  if (!data) return { error: "Invalid or expired code" };
  if (data.expires_at && new Date(data.expires_at) < new Date()) return { error: "This code has expired" };
  if (data.max_uses != null && data.used_count >= data.max_uses) return { error: "This code has reached its usage limit" };
  if (subtotal < Number(data.min_order)) return { error: `Minimum order of ${data.min_order} required` };

  const value = Number(data.discount_value);
  const discount_amount = data.discount_type === "percent"
    ? Math.min(subtotal, +(subtotal * value / 100).toFixed(2))
    : Math.min(subtotal, value);

  return {
    promo: {
      id: data.id,
      code: data.code,
      discount_type: data.discount_type as "percent" | "fixed",
      discount_value: value,
      discount_amount,
    },
  };
}
