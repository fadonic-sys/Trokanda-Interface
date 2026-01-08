import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plane, Building2, Compass, MapPin, Calendar, ArrowRight, Heart } from "lucide-react";
import { useState, memo } from "react";
import defaultHotelImage from "@assets/stock_images/luxury_hotel_room_in_174d1b80.jpg";
import defaultFlightImage from "@assets/stock_images/airplane_flying_in_b_5740bde0.jpg";
import defaultActivityImage from "@assets/stock_images/adventure_travel_act_cd6a2bf5.jpg";

export type ListingType = "flight" | "hotel" | "activity";
export type ListingStatus = "active" | "pending" | "sold" | "expired" | "cancelled" | "archived";

export interface Listing {
  id: string;
  type: ListingType;
  title: string;
  destination: string;
  imageUrl?: string;
  originalPrice: number;
  sellingPrice: number;
  date: string;
  seller?: {
    name: string;
    avatar?: string;
  };
  status?: ListingStatus;
}

interface ListingCardProps {
  listing: Listing;
  onViewDetails?: (id: string) => void;
}

const defaultImages: Record<ListingType, string> = {
  flight: defaultFlightImage,
  hotel: defaultHotelImage,
  activity: defaultActivityImage,
};

const typeConfig = {
  flight: { icon: Plane, label: "Vol", className: "bg-sky-500/15 text-sky-400 border-sky-500/30" },
  hotel: { icon: Building2, label: "Hôtel", className: "bg-violet-500/15 text-violet-400 border-violet-500/30" },
  activity: { icon: Compass, label: "Activité", className: "bg-amber-500/15 text-amber-400 border-amber-500/30" },
};

export const ListingCard = memo(function ListingCard({ listing, onViewDetails }: ListingCardProps) {
  const [isFavorite, setIsFavorite] = useState(false);
  const config = typeConfig[listing.type];
  const TypeIcon = config.icon;
  const discount = Math.round((1 - listing.sellingPrice / listing.originalPrice) * 100);
  const imageUrl = listing.imageUrl || defaultImages[listing.type];

  return (
    <Card className="card-hover group overflow-hidden border-card-border bg-card">
      <div className="relative aspect-[16/10] overflow-hidden bg-muted">
        <img
          src={imageUrl}
          alt={listing.title}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        
        <div className="absolute left-3 top-3 flex flex-wrap items-center gap-2">
          <Badge className="bg-primary/90 text-primary-foreground font-medium border-0 shadow-sm backdrop-blur-sm">
            <TypeIcon className="mr-1.5 h-3 w-3" />
            {config.label}
          </Badge>
          {discount > 0 && (
            <Badge className="bg-emerald-500 text-white font-semibold border-0 shadow-sm">
              -{discount}%
            </Badge>
          )}
        </div>

        <Button
          size="icon"
          variant="ghost"
          className={`absolute right-3 top-3 rounded-full bg-black/40 backdrop-blur-sm transition-colors border-0 min-h-[40px] min-w-[40px] sm:min-h-9 sm:min-w-9 ${
            isFavorite ? "text-red-400" : "text-white/80 hover:text-white"
          }`}
          onClick={(e) => {
            e.stopPropagation();
            setIsFavorite(!isFavorite);
          }}
          data-testid={`button-favorite-${listing.id}`}
        >
          <Heart className={`h-4 w-4 ${isFavorite ? "fill-current" : ""}`} />
        </Button>
      </div>

      <div className="p-4 space-y-3">
        <h3 className="text-base font-semibold leading-snug text-card-foreground line-clamp-2">
          {listing.title}
        </h3>
        
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{listing.destination}</span>
        </div>
        
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Calendar className="h-3.5 w-3.5 shrink-0" />
          <span>{listing.date}</span>
        </div>

        <div className="flex items-end justify-between gap-3 pt-3 border-t border-border/50">
          <div className="space-y-0.5">
            <p className="text-xs text-muted-foreground line-through">
              {listing.originalPrice.toLocaleString("fr-FR")} €
            </p>
            <p className="price-display price-display-lg text-primary">
              {listing.sellingPrice.toLocaleString("fr-FR")} €
            </p>
          </div>
          <Button
            className="gap-2"
            onClick={() => onViewDetails?.(listing.id)}
            data-testid={`button-view-${listing.id}`}
          >
            Voir l'offre
            <ArrowRight className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
});
