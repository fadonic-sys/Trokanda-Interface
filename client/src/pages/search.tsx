import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useSearch } from "wouter";
import { format } from "date-fns";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SearchFilters } from "@/components/SearchFilters";
import { ListingCard } from "@/components/ListingCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, SlidersHorizontal } from "lucide-react";
import type { Listing as DBListing } from "@shared/schema";

export default function SearchPage() {
  const searchParams = useSearch();
  const [, navigate] = useLocation();
  
  const params = new URLSearchParams(searchParams);
  const initialType = params.get("type") || "";
  const initialDestination = params.get("destination") || "";
  const initialDateFrom = params.get("dateFrom");
  const initialDateTo = params.get("dateTo");
  
  const parseDate = (dateStr: string | null): Date | undefined => {
    if (!dateStr) return undefined;
    const parsed = new Date(dateStr);
    return isNaN(parsed.getTime()) ? undefined : parsed;
  };
  
  const [searchQuery, setSearchQuery] = useState(initialDestination);
  const [sortBy, setSortBy] = useState("recent");
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [typeFilter, setTypeFilter] = useState<string | null>(initialType || null);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 50000]);
  const [dateFrom, setDateFrom] = useState<Date | undefined>(() => parseDate(initialDateFrom));
  const [dateTo, setDateTo] = useState<Date | undefined>(() => parseDate(initialDateTo));

  const buildQueryString = () => {
    const queryParams = new URLSearchParams();
    if (typeFilter) queryParams.set("type", typeFilter);
    if (searchQuery) queryParams.set("destination", searchQuery);
    if (priceRange[0] > 0) queryParams.set("minPrice", priceRange[0].toString());
    if (priceRange[1] < 50000) queryParams.set("maxPrice", priceRange[1].toString());
    if (dateFrom) queryParams.set("dateFrom", format(dateFrom, "yyyy-MM-dd"));
    if (dateTo) queryParams.set("dateTo", format(dateTo, "yyyy-MM-dd"));
    return queryParams.toString();
  };

  const { data: listings = [], isLoading } = useQuery<DBListing[]>({
    queryKey: ["/api/listings", typeFilter, searchQuery, priceRange[0], priceRange[1], dateFrom ? format(dateFrom, "yyyy-MM-dd") : null, dateTo ? format(dateTo, "yyyy-MM-dd") : null],
    queryFn: async () => {
      const queryString = buildQueryString();
      const response = await fetch(`/api/listings?${queryString}`);
      if (!response.ok) throw new Error("Failed to fetch listings");
      return response.json();
    },
  });

  const sortedListings = [...listings].sort((a, b) => {
    switch (sortBy) {
      case "price-asc":
        return parseFloat(a.sellingPrice) - parseFloat(b.sellingPrice);
      case "price-desc":
        return parseFloat(b.sellingPrice) - parseFloat(a.sellingPrice);
      case "discount":
        const discountA = (parseFloat(a.originalPrice) - parseFloat(a.sellingPrice)) / parseFloat(a.originalPrice);
        const discountB = (parseFloat(b.originalPrice) - parseFloat(b.sellingPrice)) / parseFloat(b.originalPrice);
        return discountB - discountA;
      default:
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
  });

  const handleSearch = () => {
    const queryString = buildQueryString();
    navigate(`/search${queryString ? `?${queryString}` : ""}`);
  };

  const handleFilterChange = (filters: { type?: string | null; priceRange?: [number, number]; dateFrom?: Date | undefined; dateTo?: Date | undefined }) => {
    if (filters.type !== undefined) setTypeFilter(filters.type);
    if (filters.priceRange) setPriceRange(filters.priceRange);
    if (filters.dateFrom !== undefined) setDateFrom(filters.dateFrom);
    if (filters.dateTo !== undefined) setDateTo(filters.dateTo);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 bg-background">
        <div className="border-b border-border/50 bg-card py-8 md:py-10">
          <div className="container mx-auto max-w-7xl px-4">
            <div className="mb-6 text-center md:text-left">
              <h1 className="text-display-md text-foreground mb-2">
                Trouvez l'opportunité qui vous ressemble
              </h1>
              <p className="text-muted-foreground text-base max-w-2xl">
                Explorez, échangez et réservez les meilleures offres de voyage
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Rechercher une destination, un vol, un hôtel..."
                  className="h-12 pl-11 bg-background border-border/60"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                  data-testid="input-search"
                />
              </div>
              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="h-12 w-full sm:w-[180px] bg-background border-border/60" data-testid="select-sort">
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
                  <Button variant="outline" className="h-12 gap-2 lg:hidden border-border/60" data-testid="button-mobile-filters">
                    <SlidersHorizontal className="h-5 w-5" />
                    Filtres
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-[300px] p-0">
                  <SearchFilters 
                    isMobile 
                    onClose={() => setIsFiltersOpen(false)}
                    selectedType={typeFilter}
                    priceRange={priceRange}
                    dateFrom={dateFrom}
                    dateTo={dateTo}
                    onFilterChange={handleFilterChange}
                  />
                </SheetContent>
              </Sheet>
            </div>
          </div>
        </div>

        <div className="container mx-auto max-w-7xl px-4 py-6 md:py-8">
          <div className="flex gap-6 lg:gap-8">
            <aside className="hidden w-[260px] shrink-0 lg:block">
              <div className="sticky top-4">
                <SearchFilters 
                  selectedType={typeFilter}
                  priceRange={priceRange}
                  dateFrom={dateFrom}
                  dateTo={dateTo}
                  onFilterChange={handleFilterChange}
                />
              </div>
            </aside>

            <div className="flex-1">
              <div className="mb-5 flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                  <span className="font-semibold text-foreground">{sortedListings.length}</span> offres trouvées
                </p>
              </div>

              {isLoading ? (
                <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <div key={i} className="space-y-3">
                      <Skeleton className="h-48 w-full rounded-md" />
                      <Skeleton className="h-4 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                    </div>
                  ))}
                </div>
              ) : sortedListings.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                  <Search className="mb-4 h-12 w-12 text-muted-foreground/50" />
                  <h3 className="mb-2 text-lg font-medium">Aucune offre trouvée</h3>
                  <p className="text-muted-foreground">
                    Essayez de modifier vos critères de recherche
                  </p>
                </div>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {sortedListings.map((listing) => (
                    <ListingCard
                      key={listing.id}
                      listing={{
                        id: listing.id,
                        type: listing.type,
                        title: listing.title,
                        destination: listing.destination,
                        imageUrl: listing.imageUrl || undefined,
                        originalPrice: parseFloat(listing.originalPrice),
                        sellingPrice: parseFloat(listing.sellingPrice),
                        date: listing.travelDate,
                      }}
                      onViewDetails={(id) => navigate(`/listing/${id}`)}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
