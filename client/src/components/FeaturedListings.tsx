import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { ListingCard } from "./ListingCard";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowRight } from "lucide-react";
import { Link } from "wouter";
import type { Listing as DBListing } from "@shared/schema";
import flightImage from "@assets/generated_images/airplane_window_sunset_view.png";
import hotelImage from "@assets/generated_images/luxury_hotel_room_ocean.png";
import activityImage from "@assets/generated_images/adventure_kayaking_crystal_water.png";

const defaultImages = {
  flight: flightImage,
  hotel: hotelImage,
  activity: activityImage,
};

export function FeaturedListings() {
  const [, navigate] = useLocation();

  const { data: listings = [], isLoading } = useQuery<DBListing[]>({
    queryKey: ["/api/listings", "active"],
    queryFn: async () => {
      const response = await fetch("/api/listings?status=active");
      if (!response.ok) throw new Error("Failed to fetch listings");
      return response.json();
    },
  });

  const featuredListings = listings.slice(0, 6);

  return (
    <section className="section-default">
      <div className="container-page">
        <div className="section-header flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="section-title">
              Offres populaires
            </h2>
            <p className="section-subtitle">
              Découvrez les meilleures opportunités du moment
            </p>
          </div>
          <Link href="/search">
            <Button variant="outline" size="sm" className="gap-2" data-testid="button-see-all">
              Voir toutes les offres
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        {isLoading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="space-y-3">
                <Skeleton className="h-48 w-full rounded-lg" />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            ))}
          </div>
        ) : featuredListings.length === 0 ? (
          <div className="rounded-lg border border-dashed border-border/60 p-10 text-center sm:p-12">
            <p className="mb-4 text-muted-foreground">
              Aucune offre disponible pour le moment
            </p>
            <Link href="/sell">
              <Button>Créer une annonce</Button>
            </Link>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 sm:gap-6">
            {featuredListings.map((listing) => (
              <div key={listing.id}>
                <ListingCard
                  listing={{
                    id: listing.id,
                    type: listing.type,
                    title: listing.title,
                    destination: listing.destination,
                    imageUrl: listing.imageUrl || defaultImages[listing.type as keyof typeof defaultImages],
                    originalPrice: parseFloat(listing.originalPrice),
                    sellingPrice: parseFloat(listing.sellingPrice),
                    date: listing.travelDate,
                  }}
                  onViewDetails={(id) => navigate(`/listing/${id}`)}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
