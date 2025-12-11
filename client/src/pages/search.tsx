import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SearchFilters } from "@/components/SearchFilters";
import { ListingCard, type Listing } from "@/components/ListingCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Search, SlidersHorizontal } from "lucide-react";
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
  {
    id: "7",
    type: "flight",
    title: "Vol Paris → New York JFK - Économie",
    destination: "New York, USA",
    imageUrl: flightImage,
    originalPrice: 680,
    sellingPrice: 420,
    date: "5-12 Sept 2025",
    seller: { name: "Julie F." },
  },
  {
    id: "8",
    type: "hotel",
    title: "Chambre Deluxe - Ritz Paris",
    destination: "Paris, France",
    imageUrl: hotelImage,
    originalPrice: 1200,
    sellingPrice: 780,
    date: "15-17 Oct 2025",
    seller: { name: "Marc V." },
  },
  {
    id: "9",
    type: "activity",
    title: "Plongée sous-marine - Grande Barrière de Corail",
    destination: "Australie",
    imageUrl: activityImage,
    originalPrice: 350,
    sellingPrice: 220,
    date: "10 Nov 2025",
    seller: { name: "Sarah L." },
  },
];

export default function SearchPage() {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("recent");
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 bg-muted/30">
        <div className="border-b bg-background py-6">
          <div className="container mx-auto max-w-7xl px-4">
            <h1 className="mb-4 font-serif text-3xl font-bold">Explorer les offres</h1>
            <div className="flex flex-col gap-4 sm:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Rechercher une destination, un vol, un hôtel..."
                  className="h-12 pl-10"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  data-testid="input-search"
                />
              </div>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="h-12 w-full sm:w-[200px]" data-testid="select-sort">
                  <SelectValue placeholder="Trier par" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="recent">Plus récents</SelectItem>
                  <SelectItem value="price-asc">Prix croissant</SelectItem>
                  <SelectItem value="price-desc">Prix décroissant</SelectItem>
                  <SelectItem value="discount">Meilleures réductions</SelectItem>
                </SelectContent>
              </Select>
              <Sheet open={isFiltersOpen} onOpenChange={setIsFiltersOpen}>
                <SheetTrigger asChild>
                  <Button variant="outline" className="h-12 gap-2 lg:hidden" data-testid="button-mobile-filters">
                    <SlidersHorizontal className="h-5 w-5" />
                    Filtres
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-[300px] p-0">
                  <SearchFilters isMobile onClose={() => setIsFiltersOpen(false)} />
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>

        <div className="container mx-auto max-w-7xl px-4 py-8">
          <div className="flex gap-8">
            <aside className="hidden w-[280px] shrink-0 lg:block">
              <SearchFilters />
            </aside>

            <div className="flex-1">
              <div className="mb-6 flex items-center justify-between">
                <p className="text-muted-foreground">
                  <span className="font-medium text-foreground">{mockListings.length}</span> offres trouvées
                </p>
              </div>

              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {mockListings.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    onViewDetails={(id) => console.log("Voir détails:", id)}
                  />
                ))}
              </div>

              <div className="mt-8 flex justify-center">
                <Button variant="outline" size="lg" data-testid="button-load-more">
                  Charger plus d'offres
                </Button>
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
