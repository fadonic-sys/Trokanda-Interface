import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandItem, CommandList } from "@/components/ui/command";
import { Checkbox } from "@/components/ui/checkbox";
import { 
  MapPin, 
  Sparkles, 
  Calendar, 
  Wallet,
  Plane,
  Building2,
  Compass,
  ChevronDown,
  Search
} from "lucide-react";

const departureCities = [
  // France
  "Paris, France",
  "Lyon, France",
  "Marseille, France",
  "Bordeaux, France",
  "Toulouse, France",
  "Nice, France",
  "Nantes, France",
  "Strasbourg, France",
  "Lille, France",
  "Montpellier, France",
  "Rennes, France",
  "Grenoble, France",
  "Toulon, France",
  "Clermont-Ferrand, France",
  "Brest, France",
  "Perpignan, France",
  "Mulhouse, France",
  "Metz, France",
  "Nancy, France",
  "Biarritz, France",
  // Europe
  "Bruxelles, Belgique",
  "Liège, Belgique",
  "Anvers, Belgique",
  "Genève, Suisse",
  "Zurich, Suisse",
  "Bâle, Suisse",
  "Luxembourg, Luxembourg",
  "Amsterdam, Pays-Bas",
  "Londres, Royaume-Uni",
  "Manchester, Royaume-Uni",
  "Dublin, Irlande",
  "Madrid, Espagne",
  "Barcelone, Espagne",
  "Rome, Italie",
  "Milan, Italie",
  "Berlin, Allemagne",
  "Munich, Allemagne",
  "Francfort, Allemagne",
  "Lisbonne, Portugal",
  "Porto, Portugal",
  "Vienne, Autriche",
  "Prague, République tchèque",
  "Varsovie, Pologne",
  "Athènes, Grèce",
  // Afrique
  "Casablanca, Maroc",
  "Marrakech, Maroc",
  "Tunis, Tunisie",
  "Alger, Algérie",
  "Dakar, Sénégal",
  "Abidjan, Côte d'Ivoire",
  "Lagos, Nigéria",
  "Le Caire, Égypte",
  "Johannesburg, Afrique du Sud",
  "Nairobi, Kenya",
  "Douala, Cameroun",
  "Kinshasa, RD Congo",
  "Lomé, Togo",
  "Cotonou, Bénin",
  "Bamako, Mali",
  "Ouagadougou, Burkina Faso",
  "Conakry, Guinée",
  "Libreville, Gabon",
  // Amériques
  "Montréal, Canada",
  "Toronto, Canada",
  "Vancouver, Canada",
  "New York, États-Unis",
  "Los Angeles, États-Unis",
  "Miami, États-Unis",
  "Mexico, Mexique",
  "São Paulo, Brésil",
  "Rio de Janeiro, Brésil",
  "Buenos Aires, Argentine",
  // Asie & Océanie
  "Dubaï, Émirats arabes unis",
  "Istanbul, Turquie",
  "Bangkok, Thaïlande",
  "Singapour, Singapour",
  "Tokyo, Japon",
  "Hong Kong, Chine",
  "Sydney, Australie",
  // Océan Indien & Caraïbes
  "Port-Louis, Maurice",
  "Saint-Denis, La Réunion",
  "Fort-de-France, Martinique",
  "Pointe-à-Pitre, Guadeloupe",
  "Cayenne, Guyane",
];

const months = [
  { id: "01", label: "Janvier" },
  { id: "02", label: "Février" },
  { id: "03", label: "Mars" },
  { id: "04", label: "Avril" },
  { id: "05", label: "Mai" },
  { id: "06", label: "Juin" },
  { id: "07", label: "Juillet" },
  { id: "08", label: "Août" },
  { id: "09", label: "Septembre" },
  { id: "10", label: "Octobre" },
  { id: "11", label: "Novembre" },
  { id: "12", label: "Décembre" },
];

const countryGroups = [
  { label: "France & DOM-TOM", countries: ["France", "Martinique", "Guadeloupe", "La Réunion", "Guyane", "Mayotte", "Nouvelle-Calédonie", "Polynésie française"] },
  { label: "Europe de l'Ouest", countries: ["Espagne", "Portugal", "Italie", "Royaume-Uni", "Irlande", "Belgique", "Pays-Bas", "Luxembourg", "Suisse", "Autriche", "Monaco"] },
  { label: "Europe du Nord", countries: ["Allemagne", "Danemark", "Suède", "Norvège", "Finlande", "Islande"] },
  { label: "Europe de l'Est", countries: ["Pologne", "République tchèque", "Hongrie", "Roumanie", "Bulgarie", "Croatie", "Slovénie", "Serbie"] },
  { label: "Europe du Sud", countries: ["Grèce", "Chypre", "Malte", "Turquie"] },
  { label: "Afrique du Nord", countries: ["Maroc", "Tunisie", "Algérie", "Égypte", "Libye"] },
  { label: "Afrique de l'Ouest", countries: ["Sénégal", "Côte d'Ivoire", "Mali", "Burkina Faso", "Bénin", "Togo", "Ghana", "Nigéria", "Guinée", "Mauritanie", "Niger", "Cap-Vert"] },
  { label: "Afrique Centrale", countries: ["Cameroun", "Gabon", "Congo", "RD Congo", "Tchad", "Centrafrique", "Guinée équatoriale"] },
  { label: "Afrique de l'Est", countries: ["Kenya", "Tanzanie", "Ouganda", "Rwanda", "Éthiopie", "Madagascar", "Maurice", "Seychelles", "Comores", "Djibouti"] },
  { label: "Afrique du Sud", countries: ["Afrique du Sud", "Namibie", "Botswana", "Zimbabwe", "Mozambique", "Angola"] },
  { label: "Amérique du Nord", countries: ["États-Unis", "Canada", "Mexique"] },
  { label: "Caraïbes", countries: ["Cuba", "République dominicaine", "Haïti", "Jamaïque", "Bahamas", "Porto Rico", "Barbade", "Sainte-Lucie"] },
  { label: "Amérique du Sud", countries: ["Brésil", "Argentine", "Chili", "Pérou", "Colombie", "Venezuela", "Équateur", "Uruguay", "Paraguay", "Bolivie"] },
  { label: "Moyen-Orient", countries: ["Émirats arabes unis", "Arabie saoudite", "Qatar", "Oman", "Koweït", "Bahreïn", "Jordanie", "Liban", "Israël"] },
  { label: "Asie du Sud", countries: ["Inde", "Sri Lanka", "Népal", "Bangladesh", "Pakistan", "Maldives"] },
  { label: "Asie du Sud-Est", countries: ["Thaïlande", "Vietnam", "Indonésie", "Malaisie", "Singapour", "Philippines", "Cambodge", "Laos", "Myanmar"] },
  { label: "Asie de l'Est", countries: ["Japon", "Chine", "Corée du Sud", "Taïwan", "Hong Kong", "Mongolie"] },
  { label: "Océanie", countries: ["Australie", "Nouvelle-Zélande", "Fidji", "Vanuatu", "Papouasie-Nouvelle-Guinée"] },
];

type PeriodType = "weekend" | "week" | "month" | null;

interface FlexibleSearchFormProps {
  className?: string;
  onSearch?: () => void;
}

export function FlexibleSearchForm({ className = "", onSearch }: FlexibleSearchFormProps) {
  const [, navigate] = useLocation();
  const [departureCity, setDepartureCity] = useState("");
  const [departureOpen, setDepartureOpen] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodType>(null);
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [budgetMax, setBudgetMax] = useState(1500);
  const [showBestOnly, setShowBestOnly] = useState(false);
  const [selectedTypes, setSelectedTypes] = useState<string[]>([]);
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [showFilters, setShowFilters] = useState(false);

  const filteredDepartures = useMemo(() => {
    if (!departureCity.trim()) return departureCities.slice(0, 10);
    const query = departureCity.toLowerCase();
    return departureCities.filter((city) => city.toLowerCase().includes(query));
  }, [departureCity]);

  const handleSearch = () => {
    const params = new URLSearchParams();
    params.set("mode", "flexible");
    if (departureCity) params.set("departure", departureCity);
    if (selectedPeriod) params.set("period", selectedPeriod);
    if (selectedPeriod === "month" && selectedMonth) params.set("month", selectedMonth);
    params.set("budget", budgetMax.toString());
    if (showBestOnly) params.set("bestOnly", "true");
    if (selectedTypes.length > 0) params.set("types", selectedTypes.join(","));
    if (selectedCountries.length > 0) params.set("countries", selectedCountries.join(","));
    
    navigate(`/search/flexible?${params.toString()}`);
    onSearch?.();
  };

  const toggleType = (typeId: string) => {
    setSelectedTypes((prev) =>
      prev.includes(typeId) ? prev.filter((t) => t !== typeId) : [...prev, typeId]
    );
  };

  const toggleCountry = (country: string) => {
    setSelectedCountries((prev) =>
      prev.includes(country) ? prev.filter((c) => c !== country) : [...prev, country]
    );
  };

  const travelTypes = [
    { id: "flight", label: "Vols", icon: Plane },
    { id: "hotel", label: "Hôtels", icon: Building2 },
    { id: "activity", label: "Activités", icon: Compass },
  ];

  const periodOptions = [
    { id: "weekend", label: "Week-end", description: "Parfait pour une escapade rapide" },
    { id: "week", label: "Semaine", description: "Idéal pour une vraie coupure" },
    { id: "month", label: "Mois", description: "Choisissez le mois idéal" },
  ];

  return (
    <div className={`w-full ${className}`}>
      <div className="glass rounded-lg sm:rounded-xl p-4 sm:p-6 shadow-2xl space-y-5">
        <div className="space-y-4">
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <MapPin className="h-4 w-4" />
              D'où partez-vous ?
            </label>
            <Popover open={departureOpen} onOpenChange={setDepartureOpen}>
              <PopoverTrigger asChild>
                <div className="relative cursor-pointer">
                  <input
                    type="text"
                    placeholder="Paris, Lyon, Bruxelles..."
                    className="w-full h-11 pl-4 pr-10 text-sm rounded-md border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
                    value={departureCity}
                    onChange={(e) => {
                      setDepartureCity(e.target.value);
                      if (!departureOpen) setDepartureOpen(true);
                    }}
                    onFocus={() => setDepartureOpen(true)}
                    data-testid="input-departure-city"
                  />
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                </div>
              </PopoverTrigger>
              <PopoverContent className="w-[280px] p-0" align="start" onOpenAutoFocus={(e) => e.preventDefault()}>
                <Command>
                  <CommandList>
                    <CommandEmpty>Aucune ville trouvée</CommandEmpty>
                    <CommandGroup heading="Villes de départ">
                      {filteredDepartures.map((city) => (
                        <CommandItem
                          key={city}
                          value={city}
                          onSelect={() => {
                            setDepartureCity(city);
                            setDepartureOpen(false);
                          }}
                          className="cursor-pointer"
                          data-testid={`departure-option-${city.replace(/[^a-zA-Z0-9]/g, "-")}`}
                        >
                          <MapPin className="mr-2 h-4 w-4 text-muted-foreground" />
                          {city}
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          </div>

          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Calendar className="h-4 w-4" />
              Quand pourriez-vous partir ?
            </label>
            <div className="grid grid-cols-3 gap-2">
              {periodOptions.map((period) => (
                <button
                  key={period.id}
                  type="button"
                  onClick={() => {
                    setSelectedPeriod(selectedPeriod === period.id ? null : period.id as PeriodType);
                    if (period.id !== "month") setSelectedMonth(null);
                  }}
                  className={`relative flex flex-col items-center justify-center gap-1 p-3 rounded-md border transition-all text-sm ${
                    selectedPeriod === period.id
                      ? "border-primary bg-primary/15 text-primary font-semibold"
                      : "border-border bg-muted/50 text-foreground hover:bg-muted"
                  }`}
                  data-testid={`button-period-${period.id}`}
                >
                  <span className="font-medium">{period.label}</span>
                </button>
              ))}
            </div>

            {selectedPeriod && (
              <p className="text-xs text-muted-foreground pl-1">
                {periodOptions.find((p) => p.id === selectedPeriod)?.description}
              </p>
            )}

            {selectedPeriod === "month" && (
              <div className="grid grid-cols-4 gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedMonth("best")}
                  className={`col-span-4 flex items-center justify-center gap-2 p-2.5 rounded-md border transition-all text-sm ${
                    selectedMonth === "best"
                      ? "border-accent bg-accent/15 text-accent-foreground font-semibold"
                      : "border-border bg-muted/50 text-foreground hover:bg-muted"
                  }`}
                  data-testid="button-best-month"
                >
                  <Sparkles className="h-4 w-4" />
                  Le mois le plus intéressant
                </button>
                {months.map((month) => (
                  <button
                    key={month.id}
                    type="button"
                    onClick={() => setSelectedMonth(month.id)}
                    className={`p-2 rounded-md border transition-all text-xs ${
                      selectedMonth === month.id
                        ? "border-primary bg-primary/15 text-primary font-semibold"
                        : "border-border bg-muted/50 text-foreground hover:bg-muted"
                    }`}
                    data-testid={`button-month-${month.id}`}
                  >
                    {month.label.slice(0, 3)}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3">
            <label className="flex items-center gap-2 text-sm font-medium text-foreground">
              <Wallet className="h-4 w-4" />
              Quel est votre budget maximum ?
            </label>
            <div className="px-1">
              <Slider
                value={[budgetMax]}
                onValueChange={(value) => setBudgetMax(value[0])}
                max={3000}
                min={0}
                step={50}
                className="w-full"
                data-testid="slider-budget"
              />
              <div className="flex justify-between items-center mt-2">
                <span className="text-xs text-muted-foreground">0 €</span>
                <span className="text-lg font-bold text-foreground">{budgetMax} €</span>
                <span className="text-xs text-muted-foreground">3 000 €</span>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="best-only"
                checked={showBestOnly}
                onCheckedChange={(checked) => setShowBestOnly(checked === true)}
                data-testid="checkbox-best-only"
              />
              <label htmlFor="best-only" className="text-xs text-muted-foreground cursor-pointer">
                Afficher uniquement les meilleures opportunités
              </label>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors"
          data-testid="button-toggle-filters"
        >
          <ChevronDown className={`h-3 w-3 transition-transform ${showFilters ? "rotate-180" : ""}`} />
          Affiner les résultats
        </button>

        {showFilters && (
          <div className="space-y-4 pt-2 border-t border-border">
            <div className="space-y-2">
              <span className="text-xs font-medium text-foreground">Type d'offre</span>
              <div className="flex flex-wrap gap-2">
                {travelTypes.map((type) => (
                  <Badge
                    key={type.id}
                    variant={selectedTypes.includes(type.id) ? "default" : "outline"}
                    className="cursor-pointer gap-1.5"
                    onClick={() => toggleType(type.id)}
                    data-testid={`badge-type-${type.id}`}
                  >
                    <type.icon className="h-3 w-3" />
                    {type.label}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-medium text-foreground">Pays</span>
              <div className="space-y-3">
                {countryGroups.map((group) => (
                  <div key={group.label} className="space-y-1.5">
                    <span className="text-[10px] uppercase tracking-wider text-muted-foreground">{group.label}</span>
                    <div className="flex flex-wrap gap-1.5">
                      {group.countries.map((country) => (
                        <Badge
                          key={country}
                          variant={selectedCountries.includes(country) ? "default" : "outline"}
                          className="cursor-pointer text-xs"
                          onClick={() => toggleCountry(country)}
                          data-testid={`badge-country-${country.replace(/[^a-zA-Z0-9]/g, "-")}`}
                        >
                          {country}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="pt-2">
          <Button
            onClick={handleSearch}
            className="w-full h-12 gap-2 text-base font-semibold"
            disabled={!departureCity}
            data-testid="button-flexible-search"
          >
            <Search className="h-5 w-5" />
            Trouver des opportunités
          </Button>
          <p className="text-center text-xs text-muted-foreground mt-2">
            Aucune date fixe requise
          </p>
        </div>
      </div>
    </div>
  );
}
