export const formatPrice = (n: number | string) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(n));

export const formatDate = (s: string) =>
  new Date(s).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });

export const statusLabel = (s: string) =>
  ({ pending: "Pending", confirmed: "Confirmed", out_for_delivery: "Out for Delivery", delivered: "Delivered", cancelled: "Cancelled" }[s] ?? s);

export const paymentLabel = (s: string) =>
  ({ pending: "Unpaid", paid: "Paid", failed: "Failed", refunded: "Refunded" }[s] ?? s);
