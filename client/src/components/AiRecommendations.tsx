import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Sparkles, Plane, Building2, Compass, MapPin, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Listing } from "@shared/schema";

interface RecommendationsResponse {
  listings: Listing[];
  reasoning: string;
  fromCache: boolean;
  fallback?: boolean;
}

const typeConfig = {
  flight: { label: "Vol", icon: Plane, color: "bg-blue-500/10 text-blue-600 dark:text-blue-400" },
  hotel: { label: "Hôtel", icon: Building2, color: "bg-purple-500/10 text-purple-600 dark:text-purple-400" },
  activity: { label: "Activité", icon: Compass, color: "bg-green-500/10 text-green-600 dark:text-green-400" },
};

export function AiRecommendations() {
  const { data, isLoading, error } = useQuery<RecommendationsResponse>({
    queryKey: ["/api/recommendations"],
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  if (error || (!isLoading && (!data || data.listings.length === 0))) {
    return null;
  }

  return (
    <section className="py-8">
      <div className="flex items-center gap-2 mb-6">
        <Sparkles className="h-5 w-5 text-accent" />
        <h2 className="text-xl font-semibold">Recommandé pour vous</h2>
        {data?.fromCache && (
          <Badge variant="outline" className="text-xs">Personnalisé</Badge>
        )}
      </div>

      {data?.reasoning && (
        <p className="text-sm text-muted-foreground mb-4">{data.reasoning}</p>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {isLoading
          ? Array.from({ length: 3 }).map((_, i) => (
              <Card key={i}>
                <CardContent className="p-4">
                  <Skeleton className="h-32 w-full mb-3 rounded-md" />
                  <Skeleton className="h-4 w-3/4 mb-2" />
                  <Skeleton className="h-4 w-1/2" />
                </CardContent>
              </Card>
            ))
          : data?.listings.map((listing) => {
              const config = typeConfig[listing.type as keyof typeof typeConfig] || typeConfig.activity;
              const TypeIcon = config.icon;
              const discount = Math.round(
                ((parseFloat(listing.originalPrice) - parseFloat(listing.sellingPrice)) /
                  parseFloat(listing.originalPrice)) *
                  100
              );

              return (
                <Link key={listing.id} href={`/listing/${listing.id}`}>
                  <Card className="h-full cursor-pointer hover-elevate transition-all" data-testid={`card-recommendation-${listing.id}`}>
                    <CardContent className="p-4">
                      {listing.imageUrl && (
                        <div className="relative mb-3 rounded-md overflow-hidden bg-muted">
                          <img
                            src={listing.imageUrl}
                            alt={listing.title}
                            loading="lazy"
                            decoding="async"
                            className="w-full h-32 object-cover"
                          />
                          {discount > 0 && (
                            <Badge className="absolute top-2 right-2 bg-accent text-accent-foreground">
                              -{discount}%
                            </Badge>
                          )}
                        </div>
                      )}
                      <div className="flex items-start gap-2 mb-2">
                        <Badge className={config.color}>
                          <TypeIcon className="h-3 w-3 mr-1" />
                          {config.label}
                        </Badge>
                      </div>
                      <h3 className="font-medium line-clamp-2 mb-1">{listing.title}</h3>
                      <div className="flex items-center gap-1 text-sm text-muted-foreground mb-2">
                        <MapPin className="h-3 w-3" />
                        <span className="truncate">{listing.destination}</span>
                      </div>
                      <div className="flex items-baseline gap-2">
                        <span className="text-lg font-bold text-primary">
                          {parseFloat(listing.sellingPrice).toLocaleString("fr-FR")} €
                        </span>
                        {discount > 0 && (
                          <span className="text-sm text-muted-foreground line-through">
                            {parseFloat(listing.originalPrice).toLocaleString("fr-FR")} €
                          </span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
      </div>

      {data && data.listings.length > 0 && (
        <div className="mt-4 text-center">
          <Link href="/search">
            <Button variant="outline" data-testid="button-view-all-recommendations">
              Voir toutes les annonces
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </Link>
        </div>
      )}
    </section>
  );
}
