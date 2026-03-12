import { useQueryClient } from "@tanstack/react-query";
import { 
  useListLeads as useOrvalListLeads,
  useCreateLead as useOrvalCreateLead,
  useUpdateLead as useOrvalUpdateLead,
  useDeleteLead as useOrvalDeleteLead,
  useGetLead as useOrvalGetLead,
  useGetDashboardStats as useOrvalGetDashboardStats,
  getListLeadsQueryKey,
  getGetDashboardStatsQueryKey,
  getGetLeadQueryKey
} from "@workspace/api-client-react";
import type { ListLeadsParams } from "@workspace/api-client-react/src/generated/api.schemas";

// Re-exporting query hooks directly as they handle their own caching
export const useLeads = (params?: ListLeadsParams) => useOrvalListLeads(params);
export const useLead = (id: number | null) => useOrvalGetLead(id!, { query: { enabled: !!id } });
export const useDashboardStats = () => useOrvalGetDashboardStats();

// Wrapping mutation hooks to ensure comprehensive cache invalidation
export function useCreateLead() {
  const queryClient = useQueryClient();
  return useOrvalCreateLead({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListLeadsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardStatsQueryKey() });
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
      },
    }
  });
}
