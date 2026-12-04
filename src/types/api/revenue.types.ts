import { IGeneric } from "./auth.types";

export type RevenueProvider = "all" | "apple" | "google";
export type RevenueContentType =
  "all" | "movie" | "series" | "music-video" | "skit";
export type RevenueStatus = "all" | "verified" | "revoked";
export type RevenuePricingEvidence =
  | "store-confirmed"
  | "regional-estimate"
  | "reference";

export interface RevenuePricingEvidenceCounts {
  confirmed: number;
  regionalEstimate: number;
  reference: number;
}

export interface RevenueFilters {
  days: number;
  provider: RevenueProvider;
  contentType: RevenueContentType;
  status: RevenueStatus;
}

export interface RevenueMoneyTotals {
  currency: string;
  grossAmount: number;
  taxAmount: number;
  storeFeeAmount: number;
  distributableAmount: number;
  reeplayAmount: number;
  contentOwnerAmount: number;
  distributorAmount: number;
}

export interface RevenueTitleRow {
  videoId: string;
  title: string;
  contentType: Exclude<RevenueContentType, "all">;
  purchases: number;
  refunds: number;
  uniqueBuyers: number;
  providers: { apple: number; google: number };
  totalsByCurrency: RevenueMoneyTotals[];
  pricingEvidence: RevenuePricingEvidenceCounts;
  hasHistoricalEstimates: boolean;
  hasUnconfirmedPricing: boolean;
}

export interface RevenueOverviewResponse extends IGeneric {
  data: {
    periodDays: number;
    summary: {
      purchases: number;
      refunds: number;
      uniqueBuyers: number;
      purchasedTitles: number;
      totalsByCurrency: RevenueMoneyTotals[];
      confirmedTotalsByCurrency: RevenueMoneyTotals[];
      regionalEstimateTotalsByCurrency: RevenueMoneyTotals[];
      referenceTotalsByCurrency: RevenueMoneyTotals[];
      pricingEvidence: RevenuePricingEvidenceCounts;
    };
    titles: RevenueTitleRow[];
  };
}

export interface RevenueSettings {
  taxPercent: number;
  appleStoreFeePercent: number;
  googleStoreFeePercent: number;
  reeplayPercent: number;
  contentOwnerPercent: number;
  distributorPercent: number;
  effectiveAt?: string;
  updatedAt?: string;
}

export interface RevenueSettingsResponse extends IGeneric {
  data: RevenueSettings;
}

export interface RevenueTransaction {
  id: string;
  videoId: string;
  title: string;
  contentType: string;
  seasonNumber: number | null;
  user: { id: string; name: string; email: string } | null;
  provider: "apple" | "google";
  status: "verified" | "revoked";
  productId: string;
  transactionId: string;
  storeOrderId: string | null;
  environment: string | null;
  storefront: string | null;
  purchasedAt: string;
  currency: string;
  accounting: RevenueMoneyTotals & {
    source: "purchase" | "historical-estimate";
    pricingSource: "store" | "regional-catalog" | "reference";
  };
  pricingEvidence: RevenuePricingEvidence;
  estimated: boolean;
}

export interface RevenueContentDetailResponse extends IGeneric {
  data: {
    content: { videoId: string; title: string; contentType: string };
    seasons: Array<{
      seasonNumber: number | null;
      purchases: number;
      refunds: number;
    }>;
    transactions: RevenueTransaction[];
  };
}
