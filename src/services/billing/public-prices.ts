import { and, eq } from "drizzle-orm";

import { createDatabase } from "@/db";
import { billingPrices } from "@/db/schema/billing-price";
import type { Plan } from "@/lib/plan";

/**
 * Monthly price per plan for the public landing, read from the synced
 * `billing_price` table (prices live in Stripe, never in code). Returns an
 * empty map when prices are not available so the page still renders.
 */
export async function publicMonthlyPrices(): Promise<
  Partial<Record<Plan, number>>
> {
  try {
    const rows = await createDatabase()
      .select({
        plan: billingPrices.plan,
        unitAmountCents: billingPrices.unitAmountCents,
      })
      .from(billingPrices)
      .where(
        and(
          eq(billingPrices.active, true),
          eq(billingPrices.interval, "month"),
        ),
      );
    const prices: Partial<Record<Plan, number>> = {};
    for (const row of rows) {
      prices[row.plan as Plan] = row.unitAmountCents;
    }
    return prices;
  } catch {
    return {};
  }
}
