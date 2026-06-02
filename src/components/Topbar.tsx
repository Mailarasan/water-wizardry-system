import { Link, useNavigate } from "@tanstack/react-router";
import { Droplet, ShoppingCart, LogOut, LayoutDashboard, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth-context";
import { useCart } from "@/lib/cart-context";

export function Topbar() {
  const { user, isAdmin, signOut } = useAuth();
  const { count } = useCart();
  const nav = useNavigate();

  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2">
          <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground">
            <Droplet className="h-5 w-5" />
          </div>
          <span className="font-display text-lg font-semibold tracking-tight">AquaFlow</span>
        </Link>
        <nav className="hidden items-center gap-6 text-sm md:flex">
          <Link to="/" className="text-muted-foreground hover:text-foreground">Products</Link>
          {user && <Link to="/orders" className="text-muted-foreground hover:text-foreground">My Orders</Link>}
          {user && <Link to="/addresses" className="text-muted-foreground hover:text-foreground">Addresses</Link>}
          {isAdmin && <Link to="/admin" className="text-muted-foreground hover:text-foreground">Admin</Link>}
        </nav>
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" asChild>
            <Link to="/cart" aria-label="Cart" className="relative">
              <ShoppingCart className="h-5 w-5" />
              {count > 0 && (
                <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
                  {count}
                </span>
              )}
            </Link>
          </Button>
          {user ? (
            <>
              {isAdmin && (
                <Button variant="ghost" size="icon" asChild className="hidden md:inline-flex">
                  <Link to="/admin" aria-label="Admin"><LayoutDashboard className="h-5 w-5" /></Link>
                </Button>
              )}
              <Button variant="ghost" size="icon" asChild>
                <Link to="/profile" aria-label="Profile"><UserIcon className="h-5 w-5" /></Link>
              </Button>
              <Button variant="ghost" size="icon" onClick={async () => { await signOut(); nav({ to: "/" }); }} aria-label="Sign out">
                <LogOut className="h-5 w-5" />
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" asChild><Link to="/login">Sign in</Link></Button>
              <Button asChild><Link to="/signup">Get started</Link></Button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
