import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Plane, Building2, Compass, MapPin, Calendar, ArrowRight, Heart } from "lucide-react";
import { useState } from "react";

export type ListingType = "flight" | "hotel" | "activity";
export type ListingStatus = "active" | "pending" | "sold" | "expired" | "cancelled";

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

const typeConfig = {
  flight: { icon: Plane, label: "Vol", color: "bg-blue-500/10 text-blue-600 dark:text-blue-400" },
  hotel: { icon: Building2, label: "Hôtel", color: "bg-purple-500/10 text-purple-600 dark:text-purple-400" },
  activity: { icon: Compass, label: "Activité", color: "bg-orange-500/10 text-orange-600 dark:text-orange-400" },
};

export function ListingCard({ listing, onViewDetails }: ListingCardProps) {
  const [isFavorite, setIsFavorite] = useState(false);
  const config = typeConfig[listing.type];
  const TypeIcon = config.icon;
  const discount = Math.round((1 - listing.sellingPrice / listing.originalPrice) * 100);

  return (
    <Card className="group overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
      <div className="relative aspect-video overflow-hidden">
        <img
          src={listing.imageUrl}
          alt={listing.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        
        <div className="absolute left-3 top-3 flex gap-2">
          <Badge variant="secondary" className={`${config.color} border-0`}>
            <TypeIcon className="mr-1 h-3 w-3" />
            {config.label}
          </Badge>
          {discount > 0 && (
            <Badge className="bg-green-500 text-white hover:bg-green-600">
              -{discount}%
            </Badge>
          )}
        </div>

        <Button
          size="icon"
          variant="ghost"
          className={`absolute right-3 top-3 h-9 w-9 rounded-full bg-white/20 backdrop-blur-sm hover:bg-white/40 ${
            isFavorite ? "text-red-500" : "text-white"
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
          <div className="flex items-center gap-2 text-white">
            <MapPin className="h-4 w-4" />
            <span className="text-sm font-medium">{listing.destination}</span>
          </div>
        </div>
      </div>

      <CardContent className="p-4">
        <h3 className="mb-2 line-clamp-2 font-semibold leading-tight">{listing.title}</h3>
        
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Calendar className="h-4 w-4" />
          <span>{listing.date}</span>
        </div>
      </CardContent>

      <CardFooter className="flex items-center justify-between gap-4 border-t p-4">
        <div>
          <p className="text-xs text-muted-foreground line-through">
            {listing.originalPrice.toLocaleString("fr-FR")} €
          </p>
          <p className="text-xl font-bold text-primary">
            {listing.sellingPrice.toLocaleString("fr-FR")} €
          </p>
        </div>
        <Button
          className="gap-1"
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
