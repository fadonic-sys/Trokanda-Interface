import { useState, useEffect, useMemo } from "react";
import { useLocation } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Search, MapPin, Calendar as CalendarIcon, Plane, Building2, Compass, Shield, Zap, BadgePercent, X, ShoppingBag, Tag, Sparkles } from "lucide-react";
import { Link } from "wouter";
import { useTheme } from "@/components/ThemeProvider";
import { themeImages } from "@/lib/themeImages";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import type { DateRange } from "react-day-picker";
import { FlexibleSearchForm } from "./FlexibleSearchForm";

type SearchMode = "precise" | "flexible";

const popularDestinations = [
  // France
  "Paris, France",
  "Lyon, France",
  "Marseille, France",
  "Nice, France",
  "Bordeaux, France",
  "Toulouse, France",
  "Strasbourg, France",
  "Nantes, France",
  "Montpellier, France",
  "Lille, France",
  "Auvergne-Rhône-Alpes, France",
  "Côte d'Azur, France",
  "Provence, France",
  // Europe
  "Londres, Royaume-Uni",
  "Manchester, Royaume-Uni",
  "Édimbourg, Royaume-Uni",
  "Barcelone, Espagne",
  "Madrid, Espagne",
  "Séville, Espagne",
  "Valence, Espagne",
  "Majorque, Espagne",
  "Ibiza, Espagne",
  "Rome, Italie",
  "Milan, Italie",
  "Venise, Italie",
  "Florence, Italie",
  "Naples, Italie",
  "Sicile, Italie",
  "Amsterdam, Pays-Bas",
  "Rotterdam, Pays-Bas",
  "Berlin, Allemagne",
  "Munich, Allemagne",
  "Francfort, Allemagne",
  "Hambourg, Allemagne",
  "Lisbonne, Portugal",
  "Porto, Portugal",
  "Algarve, Portugal",
  "Athènes, Grèce",
  "Santorin, Grèce",
  "Mykonos, Grèce",
  "Crète, Grèce",
  "Prague, République tchèque",
  "Vienne, Autriche",
  "Salzbourg, Autriche",
  "Budapest, Hongrie",
  "Varsovie, Pologne",
  "Cracovie, Pologne",
  "Copenhague, Danemark",
  "Stockholm, Suède",
  "Oslo, Norvège",
  "Helsinki, Finlande",
  "Dublin, Irlande",
  "Bruxelles, Belgique",
  "Zurich, Suisse",
  "Genève, Suisse",
  "Monaco",
  "Istanbul, Turquie",
  "Antalya, Turquie",
  "Reykjavik, Islande",
  // Afrique
  "Marrakech, Maroc",
  "Casablanca, Maroc",
  "Fès, Maroc",
  "Agadir, Maroc",
  "Tunis, Tunisie",
  "Djerba, Tunisie",
  "Le Caire, Égypte",
  "Hurghada, Égypte",
  "Sharm el-Sheikh, Égypte",
  "Louxor, Égypte",
  "Dakar, Sénégal",
  "Saint-Louis, Sénégal",
  "Cotonou, Bénin",
  "Abidjan, Côte d'Ivoire",
  "Accra, Ghana",
  "Lagos, Nigeria",
  "Nairobi, Kenya",
  "Mombasa, Kenya",
  "Zanzibar, Tanzanie",
  "Cape Town, Afrique du Sud",
  "Johannesburg, Afrique du Sud",
  "Le Cap, Afrique du Sud",
  "Maurice, Île Maurice",
  "La Réunion",
  "Madagascar",
  "Seychelles",
  "Cameroun",
  "Gabon",
  "Congo",
  "Algérie",
  "Alger, Algérie",
  // Amérique du Nord
  "New York, États-Unis",
  "Los Angeles, États-Unis",
  "Miami, États-Unis",
  "Las Vegas, États-Unis",
  "San Francisco, États-Unis",
  "Chicago, États-Unis",
  "Washington, États-Unis",
  "Boston, États-Unis",
  "Orlando, États-Unis",
  "Hawaï, États-Unis",
  "Montréal, Canada",
  "Toronto, Canada",
  "Vancouver, Canada",
  "Québec, Canada",
  "Mexico, Mexique",
  "Cancún, Mexique",
  "Playa del Carmen, Mexique",
  // Caraïbes
  "La Havane, Cuba",
  "Punta Cana, République dominicaine",
  "Jamaïque",
  "Martinique",
  "Guadeloupe",
  "Saint-Martin",
  "Bahamas",
  "Porto Rico",
  "Aruba",
  "Curaçao",
  // Amérique du Sud
  "Rio de Janeiro, Brésil",
  "São Paulo, Brésil",
  "Buenos Aires, Argentine",
  "Lima, Pérou",
  "Bogota, Colombie",
  "Cartagena, Colombie",
  "Santiago, Chili",
  // Asie
  "Tokyo, Japon",
  "Kyoto, Japon",
  "Osaka, Japon",
  "Bangkok, Thaïlande",
  "Phuket, Thaïlande",
  "Koh Samui, Thaïlande",
  "Chiang Mai, Thaïlande",
  "Bali, Indonésie",
  "Jakarta, Indonésie",
  "Singapour",
  "Kuala Lumpur, Malaisie",
  "Langkawi, Malaisie",
  "Hong Kong",
  "Macao",
  "Taipei, Taïwan",
  "Séoul, Corée du Sud",
  "Hanoï, Vietnam",
  "Ho Chi Minh-Ville, Vietnam",
  "Phnom Penh, Cambodge",
  "Siem Reap, Cambodge",
  "Manille, Philippines",
  "Cebu, Philippines",
  "Boracay, Philippines",
  "Delhi, Inde",
  "Mumbai, Inde",
  "Goa, Inde",
  "Jaipur, Inde",
  "Pékin, Chine",
  "Shanghai, Chine",
  "Maldives",
  "Sri Lanka",
  "Népal",
  // Moyen-Orient
  "Dubaï, Émirats arabes unis",
  "Abu Dhabi, Émirats arabes unis",
  "Doha, Qatar",
  "Oman",
  "Jordanie",
  "Israël",
  "Tel Aviv, Israël",
  "Jérusalem, Israël",
  // Océanie
  "Sydney, Australie",
  "Melbourne, Australie",
  "Brisbane, Australie",
  "Perth, Australie",
  "Auckland, Nouvelle-Zélande",
  "Queenstown, Nouvelle-Zélande",
  "Fidji",
  "Tahiti, Polynésie française",
  "Bora Bora, Polynésie française",
  "Nouvelle-Calédonie",
];

export function HeroSection() {
  const [, navigate] = useLocation();
  const [searchMode, setSearchMode] = useState<SearchMode>("precise");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [destinationOpen, setDestinationOpen] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [featureDialog, setFeatureDialog] = useState<string | null>(null);
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const featureDetails = {
    commission: {
      title: "Commission transparente",
      description: "Chez TROKANDA, nous croyons en la transparence totale. Notre structure de frais est claire et simple : 20% de commission plateforme + 5% de frais vendeur. Le vendeur reçoit 75% du prix de vente, et l'acheteur paie 5% de frais en plus du prix affiché. Pas de frais cachés, pas de mauvaises surprises. Vous savez exactement ce que vous payez et ce que vous recevez.",
    },
    security: {
      title: "Paiement sécurisé",
      description: "Vos transactions sont 100% sécurisées grâce à notre partenariat avec Stripe, leader mondial des paiements en ligne. Les fonds sont conservés en séquestre jusqu'à la confirmation de réception du voyage. En cas de litige, notre équipe intervient pour vous protéger. Vos données bancaires ne sont jamais stockées sur nos serveurs.",
    },
    speed: {
      title: "Validation rapide",
      description: "Notre équipe vérifie chaque annonce sous 24h pour garantir l'authenticité des documents de voyage. Une fois la transaction effectuée, le transfert des documents est suivi en temps réel. Dès que l'acheteur confirme la réception, le vendeur reçoit son paiement dans son portefeuille TROKANDA. Simple, rapide et efficace.",
    },
  };

  const { data: listings } = useQuery<any[]>({
    queryKey: ["/api/listings"],
  });

  const allDestinations = useMemo(() => {
    const listingDestinations = listings?.map((l) => l.destination) || [];
    const combined = Array.from(new Set([...popularDestinations, ...listingDestinations]));
    return combined.sort((a, b) => a.localeCompare(b, "fr"));
  }, [listings]);

  const filteredDestinations = useMemo(() => {
    if (!searchQuery.trim()) return allDestinations.slice(0, 15);
    const query = searchQuery.toLowerCase();
    return allDestinations
      .filter((dest) => dest.toLowerCase().includes(query))
      .slice(0, 20);
  }, [searchQuery, allDestinations]);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentImageIndex((prev) => (prev + 1) % themeImages.length);
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  const currentImagePair = themeImages[currentImageIndex];
  const heroImage = isDark ? currentImagePair.night : currentImagePair.day;

  const travelTypes = [
    { id: "flight", label: "Vols", icon: Plane },
    { id: "hotel", label: "Hôtels", icon: Building2 },
    { id: "activity", label: "Activités", icon: Compass },
  ];

  const formattedDateRange = useMemo(() => {
    if (!dateRange?.from) return "";
    if (!dateRange.to) return format(dateRange.from, "d MMM yyyy", { locale: fr });
    return `${format(dateRange.from, "d MMM", { locale: fr })} - ${format(dateRange.to, "d MMM yyyy", { locale: fr })}`;
  }, [dateRange]);

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (searchQuery) params.set("destination", searchQuery);
    if (selectedType) params.set("type", selectedType);
    if (dateRange?.from) params.set("dateFrom", format(dateRange.from, "yyyy-MM-dd"));
    if (dateRange?.to) params.set("dateTo", format(dateRange.to, "yyyy-MM-dd"));
    const queryString = params.toString();
    navigate(`/search${queryString ? `?${queryString}` : ""}`);
  };

  const handleSelectDestination = (destination: string) => {
    setSearchQuery(destination);
    setDestinationOpen(false);
  };

  return (
    <section className="relative min-h-[85vh] sm:min-h-[90vh] w-full overflow-hidden">
      {themeImages.map((pair, index) => {
        const img = isDark ? pair.night : pair.day;
        const isActive = index === currentImageIndex;
        return (
          <div
            key={index}
            className={`absolute inset-0 bg-cover bg-center bg-no-repeat transition-opacity duration-1000 ${
              isActive ? "opacity-100" : "opacity-0"
            }`}
            style={{ backgroundImage: `url(${img})` }}
          />
        );
      })}
      <div className="hero-overlay absolute inset-0" />

      <div className="relative z-10 flex min-h-[85vh] sm:min-h-[90vh] flex-col items-center justify-center px-3 sm:px-4 py-8 text-center text-white">
        <div className="animate-fade-in rounded-xl bg-black/25 backdrop-blur-sm px-5 py-5 sm:px-8 sm:py-6 shadow-xl border border-white/10">
          <h1 className="mb-3 sm:mb-4 text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold leading-tight tracking-tight drop-shadow-lg">
            {isDark ? (
              <>
                Ta réservation mérite mieux que la poubelle.
                <br className="hidden sm:block" />
                <span className="text-amber-400 drop-shadow-[0_0_20px_rgba(251,191,36,0.5)]">Ne la gâche pas, Trok-la !</span>
              </>
            ) : (
              <>
                Parce que payer pour rien, c'est du gâchis.
                <br className="hidden sm:block" />
                <span className="text-orange-400 drop-shadow-[0_0_20px_rgba(251,146,60,0.5)]">Libère ta réservation !</span>
              </>
            )}
          </h1>
          <p className="mx-auto max-w-2xl text-sm sm:text-base md:text-lg text-white/90 leading-relaxed">
            Revendez vos billets d'avion, nuits d'hôtel et activités non utilisés ou trouvez des offres exceptionnelles jusqu'à -70%.
          </p>
        </div>

        <div className="w-full max-w-3xl animate-slide-up px-1 mt-8 sm:mt-10">
          <div className="mb-4 flex justify-center">
            <div className="inline-flex rounded-lg bg-black/30 backdrop-blur-sm p-1 border border-white/10">
              <button
                type="button"
                onClick={() => setSearchMode("precise")}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  searchMode === "precise"
                    ? "bg-white/20 text-white shadow-sm"
                    : "text-white/70 hover:text-white hover:bg-white/10"
                }`}
                data-testid="tab-precise-dates"
              >
                <CalendarIcon className="h-4 w-4" />
                Dates précises
              </button>
              <button
                type="button"
                onClick={() => setSearchMode("flexible")}
                className={`flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all ${
                  searchMode === "flexible"
                    ? "bg-primary/80 text-white shadow-sm"
                    : "text-white/70 hover:text-white hover:bg-white/10"
                }`}
                data-testid="tab-flexible"
              >
                <Sparkles className="h-4 w-4" />
                Flexible
              </button>
            </div>
          </div>

          {searchMode === "flexible" && (
            <p className="text-center text-xs text-white/70 mb-4">
              Pas de dates précises ? Laissez-vous inspirer.
            </p>
          )}

          {searchMode === "precise" ? (
            <>
              <div className="mb-5 sm:mb-6 flex flex-wrap justify-center gap-3 sm:gap-4">
                {travelTypes.map((type) => (
                  <Button
                    key={type.id}
                    variant={selectedType === type.id ? "default" : "outline"}
                    className={`gap-2 sm:gap-3 backdrop-blur-sm transition-all duration-200 text-sm sm:text-base px-4 sm:px-5 ${
                      selectedType === type.id
                        ? ""
                        : "border-white/30 bg-white/10 text-white"
                    }`}
                    onClick={() => setSelectedType(selectedType === type.id ? null : type.id)}
                    data-testid={`button-type-${type.id}`}
                  >
                    <type.icon className="h-5 w-5 sm:h-6 sm:w-6" />
                    {type.label}
                  </Button>
                ))}
              </div>

              <div className="glass flex flex-col gap-2 sm:gap-3 rounded-lg sm:rounded-xl p-3 sm:p-4 shadow-2xl sm:flex-row">
                <Popover open={destinationOpen} onOpenChange={setDestinationOpen}>
                  <PopoverTrigger asChild>
                    <div className="relative flex-1 cursor-pointer">
                      <MapPin className="absolute left-3 top-1/2 h-4 w-4 sm:h-5 sm:w-5 -translate-y-1/2 text-muted-foreground z-10" />
                      <input
                        type="text"
                        placeholder="Où voulez-vous aller ?"
                        className="w-full h-10 sm:h-12 pl-9 sm:pl-10 pr-3 text-sm rounded-md border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          if (!destinationOpen) setDestinationOpen(true);
                        }}
                        onFocus={() => setDestinationOpen(true)}
                        data-testid="input-destination"
                      />
                    </div>
                  </PopoverTrigger>
                  <PopoverContent 
                    className="w-[300px] p-0" 
                    align="start"
                    onOpenAutoFocus={(e) => e.preventDefault()}
                  >
                    <Command>
                      <CommandList>
                        <CommandEmpty>Aucune destination trouvée</CommandEmpty>
                        <CommandGroup heading="Destinations populaires">
                          {filteredDestinations.map((destination) => (
                            <CommandItem
                              key={destination}
                              value={destination}
                              onSelect={() => handleSelectDestination(destination)}
                              className="cursor-pointer"
                              data-testid={`destination-option-${destination.replace(/[^a-zA-Z0-9]/g, "-")}`}
                            >
                              <MapPin className="mr-2 h-4 w-4 text-muted-foreground" />
                              {destination}
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      </CommandList>
                    </Command>
                  </PopoverContent>
                </Popover>

                <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="relative flex-1 h-10 sm:h-12 pl-9 sm:pl-10 pr-8 text-sm rounded-md border border-input bg-background text-left cursor-pointer focus:outline-none focus:ring-2 focus:ring-ring"
                      data-testid="input-dates"
                    >
                      <CalendarIcon className="absolute left-3 top-1/2 h-4 w-4 sm:h-5 sm:w-5 -translate-y-1/2 text-muted-foreground" />
                      <span className={formattedDateRange ? "text-foreground" : "text-muted-foreground"}>
                        {formattedDateRange || "Dates de voyage"}
                      </span>
                      {dateRange?.from && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDateRange(undefined);
                          }}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-muted rounded"
                          data-testid="button-clear-dates"
                        >
                          <X className="h-4 w-4 text-muted-foreground" />
                        </button>
                      )}
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      initialFocus
                      mode="range"
                      defaultMonth={dateRange?.from}
                      selected={dateRange}
                      onSelect={(range) => {
                        setDateRange(range);
                        if (range?.from && range?.to) {
                          setCalendarOpen(false);
                        }
                      }}
                      numberOfMonths={2}
                      locale={fr}
                      disabled={(date) => date < new Date()}
                      data-testid="calendar-date-range"
                    />
                  </PopoverContent>
                </Popover>

                <Button
                  className="h-10 sm:h-12 gap-2 px-6 sm:px-8"
                  onClick={handleSearch}
                  data-testid="button-search-hero"
                >
                  <Search className="h-4 w-4 sm:h-5 sm:w-5" />
                  <span className="sm:inline">Rechercher</span>
                </Button>
              </div>
            </>
          ) : (
            <FlexibleSearchForm />
          )}
        </div>

        <div className="mt-6 sm:mt-10 grid grid-cols-3 gap-3 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-8 text-[10px] sm:text-body-sm text-white/90">
          <button
            onClick={() => setFeatureDialog("commission")}
            className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3 cursor-pointer hover-elevate active-elevate-2 rounded-lg p-2 transition-all"
            data-testid="button-feature-commission"
          >
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-primary/25 backdrop-blur-sm">
              <BadgePercent className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            </div>
            <span className="font-medium text-center leading-tight">Commission transparente</span>
          </button>
          <button
            onClick={() => setFeatureDialog("security")}
            className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3 cursor-pointer hover-elevate active-elevate-2 rounded-lg p-2 transition-all"
            data-testid="button-feature-security"
          >
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-emerald-500/25 backdrop-blur-sm">
              <Shield className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-400" />
            </div>
            <span className="font-medium text-center leading-tight">Paiement sécurisé</span>
          </button>
          <button
            onClick={() => setFeatureDialog("speed")}
            className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3 cursor-pointer hover-elevate active-elevate-2 rounded-lg p-2 transition-all"
            data-testid="button-feature-speed"
          >
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-sky-500/25 backdrop-blur-sm">
              <Zap className="h-4 w-4 sm:h-5 sm:w-5 text-sky-400" />
            </div>
            <span className="font-medium text-center leading-tight">Validation rapide</span>
          </button>
        </div>
      </div>

      <Dialog open={featureDialog !== null} onOpenChange={() => setFeatureDialog(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3">
              {featureDialog === "commission" && (
                <>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/20">
                    <BadgePercent className="h-5 w-5 text-primary" />
                  </div>
                  {featureDetails.commission.title}
                </>
              )}
              {featureDialog === "security" && (
                <>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-500/20">
                    <Shield className="h-5 w-5 text-emerald-500" />
                  </div>
                  {featureDetails.security.title}
                </>
              )}
              {featureDialog === "speed" && (
                <>
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-500/20">
                    <Zap className="h-5 w-5 text-sky-500" />
                  </div>
                  {featureDetails.speed.title}
                </>
              )}
            </DialogTitle>
            <DialogDescription className="text-left pt-4 leading-relaxed">
              {featureDialog === "commission" && featureDetails.commission.description}
              {featureDialog === "security" && featureDetails.security.description}
              {featureDialog === "speed" && featureDetails.speed.description}
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </section>
  );
}
