import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useSearch, Link } from "wouter";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ListingCard } from "@/components/ListingCard";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Sparkles, 
  TrendingDown, 
  Clock, 
  MapPin, 
  Calendar,
  ArrowLeft,
  Plane,
  Building2,
  Compass,
  Star,
  Search,
  Sliders,
  Globe
} from "lucide-react";
import type { Listing as DBListing } from "@shared/schema";

const noResultsMessages = [
  "Oups ! On n'a rien trouvé pour vos dates flexibles. Essayons d'autres options ?",
  "Il semble que rien ne corresponde pour l'instant. Voulez-vous élargir votre recherche ?",
  "Aucun séjour n'est disponible pour ces critères... mais nous pouvons trouver d'autres merveilles pour vous !",
  "Pas de chance cette fois ! Essayons avec d'autres dates ou destinations ?",
  "Aucun séjour ne correspond pour l'instant... mais votre aventure idéale vous attend ailleurs !",
  "Rien trouvé... et si on laissait la magie vous surprendre en explorant d'autres dates ?",
  "Votre séjour parfait n'apparaît pas encore... peut-être que d'autres options vont vous séduire !",
  "Aucune correspondance pour ces dates flexibles. Essayez d'autres dates ou lieux.",
  "Pas de résultats... mais votre aventure parfaite vous attend ailleurs !",
  "Aucune correspondance pour le moment. Pourquoi ne pas élargir votre recherche ?",
  "Rien trouvé... peut-être que d'autres dates vous surprendront !",
  "Votre séjour idéal n'est pas encore disponible... explorons d'autres possibilités !",
  "On n'a rien trouvé pour ces dates... mais il y a plein d'autres destinations à découvrir !",
  "Résultat vide... et si on ajustait vos dates pour plus d'options ?",
  "Aucun séjour ne correspond à votre recherche. Laissez-nous vous montrer d'autres merveilles !",
  "Rien pour ces dates... mais la prochaine aventure pourrait être à portée de clic !",
  "Pas de correspondance pour le moment... mais votre voyage idéal est encore à découvrir !",
  "Votre recherche est trop stricte... essayons de la rendre plus flexible ?",
  "Aucun séjour disponible. Mais nous avons plein d'autres idées pour vous !",
  "Rien trouvé pour vos critères actuels... mais vous pourriez aimer ces alternatives !",
];

interface FlexibleResult extends DBListing {
  relevanceScore: number;
  badges: string[];
}

export default function FlexibleSearchPage() {
  const searchParams = useSearch();
  const [, navigate] = useLocation();
  
  const randomMessage = useMemo(() => {
    return noResultsMessages[Math.floor(Math.random() * noResultsMessages.length)];
  }, []);

  const params = new URLSearchParams(searchParams);
  const departure = params.get("departure") || "";
  const period = params.get("period") || "";
  const selectedMonth = params.get("month") || "";
  const budget = parseInt(params.get("budget") || "1500");
  const bestOnly = params.get("bestOnly") === "true";
  const types = params.get("types")?.split(",").filter(Boolean) || [];
  const countries = params.get("countries")?.split(",").filter(Boolean) || [];

  const { data: results = [], isLoading } = useQuery<FlexibleResult[]>({
    queryKey: ["/api/listings/flexible", departure, period, selectedMonth, budget, bestOnly, types.join(","), countries.join(",")],
    queryFn: async () => {
      const queryParams = new URLSearchParams();
      if (departure) queryParams.set("departure", departure);
      if (period) queryParams.set("period", period);
      if (selectedMonth) queryParams.set("month", selectedMonth);
      queryParams.set("budget", budget.toString());
      if (bestOnly) queryParams.set("bestOnly", "true");
      if (types.length > 0) queryParams.set("types", types.join(","));
      if (countries.length > 0) queryParams.set("countries", countries.join(","));

      const response = await fetch(`/api/listings/flexible?${queryParams.toString()}`);
      if (!response.ok) throw new Error("Failed to fetch flexible listings");
      return response.json();
    },
    staleTime: 0,
    gcTime: 0,
  });

  const periodLabel = useMemo(() => {
    switch (period) {
      case "weekend": return "un week-end";
      case "week": return "une semaine";
      case "month": return selectedMonth === "best" ? "le meilleur mois" : `en ${getMonthName(selectedMonth)}`;
      default: return "votre flexibilité";
    }
  }, [period, selectedMonth]);

  function getMonthName(monthId: string): string {
    const months: Record<string, string> = {
      "01": "janvier", "02": "février", "03": "mars", "04": "avril",
      "05": "mai", "06": "juin", "07": "juillet", "08": "août",
      "09": "septembre", "10": "octobre", "11": "novembre", "12": "décembre"
    };
    return months[monthId] || "";
  }

  function getTypeIcon(type: string) {
    switch (type) {
      case "flight": return Plane;
      case "hotel": return Building2;
      case "activity": return Compass;
      default: return Star;
    }
  }

  function getBadgeVariant(badge: string) {
    if (badge.includes("week-end") || badge.includes("escapade")) return "default";
    if (badge.includes("économi") || badge.includes("réduction")) return "secondary";
    if (badge.includes("proche") || badge.includes("distance")) return "outline";
    return "outline";
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 bg-background">
        <div className="border-b border-border/50 bg-gradient-to-r from-primary/5 to-accent/5 py-8 md:py-12">
          <div className="container mx-auto max-w-7xl px-4">
            <Link href="/">
              <Button variant="ghost" size="sm" className="mb-4 gap-2" data-testid="button-back-home">
                <ArrowLeft className="h-4 w-4" />
                Retour à l'accueil
              </Button>
            </Link>

            <div className="flex items-start gap-3 mb-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                <Sparkles className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-display-md text-foreground mb-1">
                  Des opportunités pour {periodLabel}
                </h1>
                <p className="text-muted-foreground text-base">
                  Sélectionnées selon votre lieu de départ, votre budget et la période
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2 mt-4">
              {departure && (
                <Badge variant="secondary" className="gap-1.5">
                  <MapPin className="h-3 w-3" />
                  Départ : {departure}
                </Badge>
              )}
              {period && (
                <Badge variant="secondary" className="gap-1.5">
                  <Calendar className="h-3 w-3" />
                  {period === "weekend" ? "Week-end" : period === "week" ? "Semaine" : "Mois"}
                </Badge>
              )}
              <Badge variant="secondary" className="gap-1.5">
                Budget max : {budget} €
              </Badge>
              {types.map((type) => {
                const Icon = getTypeIcon(type);
                return (
                  <Badge key={type} variant="outline" className="gap-1.5">
                    <Icon className="h-3 w-3" />
                    {type === "flight" ? "Vols" : type === "hotel" ? "Hôtels" : "Activités"}
                  </Badge>
                );
              })}
            </div>
          </div>
        </div>

        <div className="container mx-auto max-w-7xl px-4 py-6 md:py-8">
          {!isLoading && results.length > 0 && (
            <Card className="mb-6 border-primary/20 bg-primary/5">
              <CardContent className="flex items-center gap-4 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/20">
                  <TrendingDown className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium text-foreground">
                    Vous êtes flexible, vous économisez plus
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Ces offres ne seraient pas visibles avec des dates fixes. Profitez-en !
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="mb-5 flex items-center justify-between">
            <p className="text-sm text-muted-foreground">
              <span className="font-semibold text-foreground">{results.length}</span> opportunités trouvées
            </p>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" />
              Triées par pertinence
            </div>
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
          ) : results.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-center max-w-lg mx-auto">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-muted mb-6">
                <Search className="h-8 w-8 text-muted-foreground" />
              </div>
              <p className="text-lg text-foreground mb-6 leading-relaxed">
                {randomMessage}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
                <Link href="/search">
                  <Button variant="default" className="gap-2 w-full sm:w-auto" data-testid="button-see-all-options">
                    <Globe className="h-4 w-4" />
                    Voir toutes les options disponibles
                  </Button>
                </Link>
                <Link href="/">
                  <Button variant="outline" className="gap-2 w-full sm:w-auto" data-testid="button-adjust-dates">
                    <Sliders className="h-4 w-4" />
                    Ajuster mes dates
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {results.map((listing) => (
                <div key={listing.id} className="relative">
                  {listing.badges && listing.badges.length > 0 && (
                    <div className="absolute top-2 left-2 z-10 flex flex-wrap gap-1">
                      {listing.badges.slice(0, 2).map((badge, idx) => (
                        <Badge
                          key={idx}
                          variant={getBadgeVariant(badge)}
                          className="text-[10px] px-2 py-0.5 bg-background/90 backdrop-blur-sm"
                        >
                          {badge}
                        </Badge>
                      ))}
                    </div>
                  )}
                  <ListingCard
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
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
