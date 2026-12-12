import { apiCall } from "./auth.api";
import { IGeneric } from "@/types/api/auth.types";

export type OwnerReportKind = "video" | "live";
export type OwnerReportFrequency = "daily" | "weekly" | "monthly";

export type OwnerReportSettings = {
  licensorEmail: string;
  ownerReportEnabled: boolean;
  ownerReportFrequency: OwnerReportFrequency;
  ownerReportTimezone: string;
};

export const updateOwnerReportSettings = (
  kind: OwnerReportKind,
  id: string,
  data: OwnerReportSettings,
) =>
  apiCall<IGeneric>((baseApi) =>
    baseApi.put(
      `/superadmin/content-owner-reports/${kind}/${id}/settings`,
      data,
    ),
  );

export const getOwnerReport = (kind: OwnerReportKind, id: string) =>
  apiCall<IGeneric>((baseApi) =>
    baseApi.get(`/superadmin/content-owner-reports/${kind}/${id}`),
  );

export const sendOwnerReport = (kind: OwnerReportKind, id: string) =>
  apiCall<IGeneric>((baseApi) =>
    baseApi.post(`/superadmin/content-owner-reports/${kind}/${id}/send`),
  );

export const regenerateOwnerReportLink = (kind: OwnerReportKind, id: string) =>
  apiCall<IGeneric>((baseApi) =>
    baseApi.post(
      `/superadmin/content-owner-reports/${kind}/${id}/regenerate-link`,
    ),
  );
