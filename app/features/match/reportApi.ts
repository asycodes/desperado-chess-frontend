import { api } from "~/lib/api";
import type { ReportView } from "~/types/report";

export const reportApi = api.injectEndpoints({
  endpoints: (build) => ({
    getMatchReport: build.query<ReportView, string>({
      query: (roomCode) => `/matches/${roomCode}/report`,
    }),
  }),
});

export const { useGetMatchReportQuery } = reportApi;
