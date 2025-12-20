import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";

type ActivityType = "listing_view" | "listing_favorite" | "listing_search" | "listing_purchase" | "listing_create";

interface TrackActivityParams {
  activityType: ActivityType;
  listingId?: string;
  listingType?: string;
  destination?: string;
  searchQuery?: string;
  metadata?: Record<string, any>;
}

export function useActivityTracking() {
  const { isAuthenticated } = useAuth();

  const trackMutation = useMutation({
    mutationFn: async (params: TrackActivityParams) => {
      if (!isAuthenticated) return;
      return apiRequest("POST", "/api/analytics/track", params);
    },
  });

  const trackActivity = (params: TrackActivityParams) => {
    if (isAuthenticated) {
      trackMutation.mutate(params);
    }
  };

  return { trackActivity };
}
