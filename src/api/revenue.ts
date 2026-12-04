import { apiSlice } from "./apiSlice";
import {
  RevenueContentDetailResponse,
  RevenueFilters,
  RevenueOverviewResponse,
  RevenueSettings,
  RevenueSettingsResponse,
} from "@/types/api/revenue.types";
import { IGeneric } from "@/types/api/auth.types";

const authHeaders = () => ({
  "superadmin-auth": `${localStorage.getItem("superadmin_token")}`,
});

const filterQuery = (filters: RevenueFilters) =>
  new URLSearchParams({
    days: String(filters.days),
    provider: filters.provider,
    contentType: filters.contentType,
    status: filters.status,
    environment: filters.environment,
    classification: filters.classification,
  }).toString();

export const revenueApiSlice = apiSlice.injectEndpoints({
  endpoints: (builder) => ({
    getRevenueOverview: builder.query<RevenueOverviewResponse, RevenueFilters>({
      query: (filters) => ({
        url: `superadmin/revenue/overview?${filterQuery(filters)}`,
        method: "GET",
        headers: authHeaders(),
      }),
    }),
    getRevenueSettings: builder.query<RevenueSettingsResponse, void>({
      query: () => ({
        url: "superadmin/revenue/settings",
        method: "GET",
        headers: authHeaders(),
      }),
    }),
    updateRevenueSettings: builder.mutation<
      RevenueSettingsResponse,
      RevenueSettings
    >({
      query: (body) => ({
        url: "superadmin/revenue/settings",
        method: "PUT",
        headers: authHeaders(),
        body,
      }),
    }),
    reconcileRevenuePricing: builder.mutation<
      IGeneric & {
        data: {
          scanned: number;
          confirmed: number;
          regionalEstimates: number;
          unresolved: number;
        };
      },
      void
    >({
      query: () => ({
        url: "superadmin/revenue/reconcile-pricing",
        method: "POST",
        headers: authHeaders(),
      }),
    }),
    getRevenueContentDetail: builder.query<
      RevenueContentDetailResponse,
      { videoId: string; filters: RevenueFilters }
    >({
      query: ({ videoId, filters }) => ({
        url: `superadmin/revenue/content/${videoId}?${filterQuery(filters)}`,
        method: "GET",
        headers: authHeaders(),
      }),
    }),
  }),
});

export const {
  useGetRevenueOverviewQuery,
  useGetRevenueSettingsQuery,
  useUpdateRevenueSettingsMutation,
  useReconcileRevenuePricingMutation,
  useGetRevenueContentDetailQuery,
} = revenueApiSlice;

export { filterQuery as revenueFilterQuery };
