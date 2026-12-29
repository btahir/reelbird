// Reelbird Pro, sold by ShipTiffin's Cash Register (services.payments in tiffin.config.ts): no Stripe
// code or key here. A subscription belongs to a Reelbird account ("account:<id>"), and the box says
// whether it is open. Nothing about it is copied into our database.
import { access, checkout, manage, type Grant } from "@shiptiffin/sdk/payments";
import { config, type Plan } from "./config";
import { sql } from "./db";

const holder = (userId: string) => ({ account: userId });

/** What this account has, and whether its last payment failed (Pro stays on while the card is tried again). */
export async function subscription(userId: string): Promise<{ plan: Plan; grant: Grant | null }> {
  const grant = (await access(holder(userId))).find((g) => g.name === "pro") ?? null;
  if (grant) return { plan: "pro", grant };
  // Development servers only: /dev/plan switches plans by hand.
  if (config.dev) {
    const [u] = await sql<{ plan: Plan }[]>`select plan from users where id = ${userId}`;
    return { plan: u?.plan ?? "free", grant };
  }
  return { plan: "free", grant };
}

/** The payment page for this account. Somebody who has Pro comes back to their account, or to the billing page. */
export async function upgradeURL(request: Request, user: { id: string; email: string }) {
  return (await checkout(request, "pro", { for: holder(user.id), email: user.email, back: "/account" })).url;
}

/** Where to change the card, see invoices or cancel. */
export async function portalURL(request: Request, user: { id: string }) {
  return (await manage(request, { for: holder(user.id), back: "/account" })).url;
}
