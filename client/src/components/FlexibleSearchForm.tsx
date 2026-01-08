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
  "Paris, France",
  "Lyon, France",
  "Marseille, France",
  "Bordeaux, France",
  "Toulouse, France",
  "Nice, France",
  "Nantes, France",
  "Strasbourg, France",
  "Lille, France",
  "Bruxelles, Belgique",
  "Genève, Suisse",
  "Montréal, Canada",
  "Abidjan, Côte d'Ivoire",
  "Dakar, Sénégal",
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
  { label: "France", countries: ["France"] },
  { label: "Europe", countries: ["Espagne", "Portugal", "Italie", "Grèce", "Allemagne", "Royaume-Uni"] },
  { label: "Afrique", countries: ["Maroc", "Sénégal", "Côte d'Ivoire", "Tunisie", "Égypte"] },
  { label: "International", countries: ["États-Unis", "Canada", "Thaïlande", "Japon", "Brésil"] },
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
            <label className="flex items-center gap-2 text-sm font-medium text-white/90">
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
            <label className="flex items-center gap-2 text-sm font-medium text-white/90">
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
                      ? "border-primary bg-primary/20 text-white"
                      : "border-white/20 bg-white/5 text-white/80 hover:bg-white/10"
                  }`}
                  data-testid={`button-period-${period.id}`}
                >
                  <span className="font-medium">{period.label}</span>
                </button>
              ))}
            </div>

            {selectedPeriod && (
              <p className="text-xs text-white/70 pl-1">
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
                      ? "border-accent bg-accent/20 text-white"
                      : "border-white/20 bg-white/5 text-white/80 hover:bg-white/10"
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
                        ? "border-primary bg-primary/20 text-white"
                        : "border-white/20 bg-white/5 text-white/80 hover:bg-white/10"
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
            <label className="flex items-center gap-2 text-sm font-medium text-white/90">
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
                <span className="text-xs text-white/60">0 €</span>
                <span className="text-lg font-bold text-white">{budgetMax} €</span>
                <span className="text-xs text-white/60">3 000 €</span>
              </div>
            </div>
            <div className="flex items-center gap-2 pt-1">
              <Checkbox
                id="best-only"
                checked={showBestOnly}
                onCheckedChange={(checked) => setShowBestOnly(checked === true)}
                className="border-white/40 data-[state=checked]:bg-primary data-[state=checked]:border-primary"
                data-testid="checkbox-best-only"
              />
              <label htmlFor="best-only" className="text-xs text-white/80 cursor-pointer">
                Afficher uniquement les meilleures opportunités
              </label>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowFilters(!showFilters)}
          className="flex items-center gap-2 text-xs text-white/70 hover:text-white/90 transition-colors"
          data-testid="button-toggle-filters"
        >
          <ChevronDown className={`h-3 w-3 transition-transform ${showFilters ? "rotate-180" : ""}`} />
          Affiner les résultats
        </button>

        {showFilters && (
          <div className="space-y-4 pt-2 border-t border-white/10">
            <div className="space-y-2">
              <span className="text-xs font-medium text-white/80">Type d'offre</span>
              <div className="flex flex-wrap gap-2">
                {travelTypes.map((type) => (
                  <Badge
                    key={type.id}
                    variant={selectedTypes.includes(type.id) ? "default" : "outline"}
                    className={`cursor-pointer gap-1.5 ${
                      selectedTypes.includes(type.id)
                        ? ""
                        : "border-white/30 bg-white/5 text-white/80"
                    }`}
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
              <span className="text-xs font-medium text-white/80">Pays</span>
              <div className="space-y-3">
                {countryGroups.map((group) => (
                  <div key={group.label} className="space-y-1.5">
                    <span className="text-[10px] uppercase tracking-wider text-white/50">{group.label}</span>
                    <div className="flex flex-wrap gap-1.5">
                      {group.countries.map((country) => (
                        <Badge
                          key={country}
                          variant={selectedCountries.includes(country) ? "default" : "outline"}
                          className={`cursor-pointer text-xs ${
                            selectedCountries.includes(country)
                              ? ""
                              : "border-white/20 bg-white/5 text-white/70"
                          }`}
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
          <p className="text-center text-xs text-white/60 mt-2">
            Aucune date fixe requise
          </p>
        </div>
      </div>
    </div>
  );
}
