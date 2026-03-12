import { useQueryClient } from "@tanstack/react-query";
import {
  useListComerciais as useOrvalListComerciais,
  useCreateComercial as useOrvalCreateComercial,
  useDeleteComercial as useOrvalDeleteComercial,
  getListComerciaisQueryKey
} from "@workspace/api-client-react";

export const useComerciais = () => useOrvalListComerciais();

export function useCreateComercial() {
  const queryClient = useQueryClient();
  return useOrvalCreateComercial({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListComerciaisQueryKey() });
      }
    }
  });
}

export function useDeleteComercial() {
  const queryClient = useQueryClient();
  return useOrvalDeleteComercial({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListComerciaisQueryKey() });
      }
    }
  });
}
