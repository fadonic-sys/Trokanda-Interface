import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plane, Building2, Compass, MapPin, Calendar, ArrowRight, Heart } from "lucide-react";
import { useState } from "react";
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
  flight: { icon: Plane, label: "Vol", className: "type-flight" },
  hotel: { icon: Building2, label: "Hôtel", className: "type-hotel" },
  activity: { icon: Compass, label: "Activité", className: "type-activity" },
};

export function ListingCard({ listing, onViewDetails }: ListingCardProps) {
  const [isFavorite, setIsFavorite] = useState(false);
  const config = typeConfig[listing.type];
  const TypeIcon = config.icon;
  const discount = Math.round((1 - listing.sellingPrice / listing.originalPrice) * 100);
  const imageUrl = listing.imageUrl || defaultImages[listing.type];

  return (
    <Card className="card-hover group overflow-hidden border-card-border bg-card">
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={imageUrl}
          alt={listing.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        
        <div className="absolute left-3 top-3 flex flex-wrap gap-2">
          <Badge variant="secondary" className={`${config.className} border-0 font-medium`}>
            <TypeIcon className="mr-1.5 h-3 w-3" />
            {config.label}
          </Badge>
          {discount > 0 && (
            <Badge className="badge-discount border-0">
              -{discount}%
            </Badge>
          )}
        </div>

        <Button
          size="icon"
          variant="ghost"
          className={`absolute right-3 top-3 rounded-full bg-background/80 dark:bg-background/60 backdrop-blur-sm transition-colors min-h-[44px] min-w-[44px] sm:min-h-9 sm:min-w-9 border border-border/50 ${
            isFavorite ? "text-red-500" : "text-foreground"
          }`}
          onClick={(e) => {
            e.stopPropagation();
            setIsFavorite(!isFavorite);
          }}
          data-testid={`button-favorite-${listing.id}`}
        >
          <Heart className={`h-5 w-5 ${isFavorite ? "fill-current" : ""}`} />
        </Button>

        <div className="absolute bottom-3 left-3 right-3">
          <div className="flex items-center gap-2 text-white drop-shadow-md">
            <MapPin className="h-4 w-4" />
            <span className="text-sm font-medium">{listing.destination}</span>
          </div>
        </div>
      </div>

      <CardContent className="p-4">
        <h3 className="mb-2 line-clamp-2 font-serif font-semibold leading-tight text-card-foreground">
          {listing.title}
        </h3>
        
        <div className="flex items-center gap-2 text-body-sm text-muted-foreground">
          <Calendar className="h-4 w-4" />
          <span>{listing.date}</span>
        </div>
      </CardContent>

      <CardFooter className="flex items-center justify-between gap-4 border-t border-card-border p-4">
        <div>
          <p className="text-caption text-muted-foreground line-through">
            {listing.originalPrice.toLocaleString("fr-FR")} €
          </p>
          <p className="font-serif text-xl font-bold text-primary">
            {listing.sellingPrice.toLocaleString("fr-FR")} €
          </p>
        </div>
        <Button
          className="gap-1.5 min-h-[44px] sm:min-h-9"
          onClick={() => onViewDetails?.(listing.id)}
          data-testid={`button-view-${listing.id}`}
        >
          Voir
          <ArrowRight className="h-4 w-4" />
        </Button>
      </CardFooter>
    </Card>
  );
}
