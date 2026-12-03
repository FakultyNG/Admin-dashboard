import { apiSlice } from "./apiSlice";
import {
  RevenueContentDetailResponse,
  RevenueFilters,
  RevenueOverviewResponse,
  RevenueSettings,
  RevenueSettingsResponse,
} from "@/types/api/revenue.types";

const authHeaders = () => ({
  "superadmin-auth": `${localStorage.getItem("superadmin_token")}`,
});

const filterQuery = (filters: RevenueFilters) =>
  new URLSearchParams({
    days: String(filters.days),
    provider: filters.provider,
    contentType: filters.contentType,
    status: filters.status,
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
  useGetRevenueContentDetailQuery,
} = revenueApiSlice;

export { filterQuery as revenueFilterQuery };
