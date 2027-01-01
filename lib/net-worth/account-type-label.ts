import type { Account, AssetKind } from "@/types/net-worth";

const TYPE_LABEL: Record<AssetKind, string> = {
  cash: "Cash",
  investment: "Investments",
  property: "Property",
};

/**
 * What kind of account this is, in words: "Cash", "Investments", "Property"
 * or "Liability". Shared by the check-in sheet's rows and the per-account
 * chart's labels (#263). An asset with no kind reads as cash.
 */
export function accountTypeLabel(account: Pick<Account, "class" | "kind">): string {
  return account.class === "liability" ? "Liability" : TYPE_LABEL[account.kind ?? "cash"];
}
