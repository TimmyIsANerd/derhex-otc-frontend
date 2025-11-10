import { useQuery } from '@tanstack/react-query';
import { getLinkStatus } from '../services/bot';

export const useLinkStatus = () => {
  const {
    data,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['linkStatus'],
    queryFn: async () => {
        try {
            const data = await getLinkStatus();
            return data;
        } catch (error) {
            console.error("Error fetching link status:", error);
            // Return a default unlinked status in case of error (e.g., 401 Unauthorized)
            return { isLinked: false }; 
        }
    },
    refetchOnWindowFocus: true, // Refetch when the user returns to the tab
    staleTime: 5 * 60 * 1000, // 5 minutes
  });

  return {
    isLinked: data?.isLinked,
    isLoadingStatus: isLoading,
    isErrorStatus: isError,
    refetchStatus: refetch,
  };
};
