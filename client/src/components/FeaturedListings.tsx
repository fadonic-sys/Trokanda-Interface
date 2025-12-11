import { ListingCard, type Listing } from "./ListingCard";
import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { Link } from "wouter";
import flightImage from "@assets/generated_images/airplane_window_sunset_view.png";
import hotelImage from "@assets/generated_images/luxury_hotel_room_ocean.png";
import activityImage from "@assets/generated_images/adventure_kayaking_crystal_water.png";
import beachImage from "@assets/generated_images/tropical_beach_paradise_hero.png";

// todo: remove mock functionality
const mockListings: Listing[] = [
  {
    id: "1",
    type: "flight",
    title: "Vol Paris CDG → Bali Denpasar - Classe Affaires",
    destination: "Bali, Indonésie",
    imageUrl: flightImage,
    originalPrice: 2400,
    sellingPrice: 1450,
    date: "15-22 Mars 2025",
    seller: { name: "Marie D." },
  },
  {
    id: "2",
    type: "hotel",
    title: "Suite Vue Mer - Four Seasons Resort",
    destination: "Maldives",
    imageUrl: hotelImage,
    originalPrice: 890,
    sellingPrice: 520,
    date: "20-25 Avril 2025",
    seller: { name: "Thomas L." },
  },
  {
    id: "3",
    type: "activity",
    title: "Excursion Kayak + Snorkeling Île de Phi Phi",
    destination: "Thaïlande",
    imageUrl: activityImage,
    originalPrice: 180,
    sellingPrice: 95,
    date: "8 Mai 2025",
    seller: { name: "Sophie B." },
  },
  {
    id: "4",
    type: "flight",
    title: "Vol A/R Paris → Cancún - Premium Economy",
    destination: "Mexique",
    imageUrl: beachImage,
    originalPrice: 1650,
    sellingPrice: 980,
    date: "1-10 Juin 2025",
    seller: { name: "Lucas M." },
  },
  {
    id: "5",
    type: "hotel",
    title: "Villa Privée avec Piscine - Santorini",
    destination: "Grèce",
    imageUrl: hotelImage,
    originalPrice: 450,
    sellingPrice: 290,
    date: "12-16 Juillet 2025",
    seller: { name: "Emma R." },
  },
  {
    id: "6",
    type: "activity",
    title: "Safari Photo 3 jours - Masai Mara",
    destination: "Kenya",
    imageUrl: activityImage,
    originalPrice: 850,
    sellingPrice: 580,
    date: "25-28 Août 2025",
    seller: { name: "Pierre K." },
  },
];

export function FeaturedListings() {
  return (
    <section className="py-16 sm:py-24">
      <div className="container mx-auto max-w-7xl px-4">
        <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="mb-2 font-serif text-3xl font-bold sm:text-4xl">
              Offres populaires
            </h2>
            <p className="text-muted-foreground">
              Découvrez les meilleures opportunités du moment
            </p>
          </div>
          <Link href="/search">
            <Button variant="outline" className="gap-2" data-testid="button-see-all">
              Voir toutes les offres
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {mockListings.map((listing) => (
            <ListingCard
              key={listing.id}
              listing={listing}
              onViewDetails={(id) => console.log("Voir détails:", id)}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
