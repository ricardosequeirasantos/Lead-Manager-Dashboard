import { useQueryClient } from "@tanstack/react-query";
import {
  useListLeads as useOrvalListLeads,
  useCreateLead as useOrvalCreateLead,
  useUpdateLead as useOrvalUpdateLead,
  useDeleteLead as useOrvalDeleteLead,
  useGetLead as useOrvalGetLead,
  useGetDashboardStats as useOrvalGetDashboardStats,
  useArquivarLead as useOrvalArquivarLead,
  useGetDashboardConversao as useOrvalGetDashboardConversao,
  getListLeadsQueryKey,
  getGetDashboardStatsQueryKey,
  getGetLeadQueryKey,
  getGetDashboardConversaoQueryKey,
} from "@workspace/api-client-react";
import type { ListLeadsParams } from "@workspace/api-client-react/src/generated/api.schemas";

export const useLeads = (params?: ListLeadsParams) => useOrvalListLeads(params);
export const useLead = (id: number | null) => useOrvalGetLead(id!, { query: { enabled: !!id } });
export const useDashboardStats = () => useOrvalGetDashboardStats();
export const useDashboardConversao = () => useOrvalGetDashboardConversao();

export function useCreateLead() {
  const queryClient = useQueryClient();
  return useOrvalCreateLead({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListLeadsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardConversaoQueryKey() });
      },
    }
  });
}

export function useUpdateLead() {
  const queryClient = useQueryClient();
  return useOrvalUpdateLead({
    mutation: {
      onSuccess: (_, variables) => {
        queryClient.invalidateQueries({ queryKey: getListLeadsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetLeadQueryKey(variables.id) });
        queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardConversaoQueryKey() });
      },
    }
  });
}

export function useArquivarLead() {
  const queryClient = useQueryClient();
  return useOrvalArquivarLead({
    mutation: {
      onSuccess: (_, variables) => {
        queryClient.invalidateQueries({ queryKey: getListLeadsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetLeadQueryKey(variables.id) });
        queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardConversaoQueryKey() });
      },
    }
  });
}

export function useDeleteLead() {
  const queryClient = useQueryClient();
  return useOrvalDeleteLead({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListLeadsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardConversaoQueryKey() });
      },
    }
  });
}
