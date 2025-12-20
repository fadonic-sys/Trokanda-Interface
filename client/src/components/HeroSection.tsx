import { useState, useEffect } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, MapPin, Calendar, Plane, Building2, Compass, Shield, Zap, BadgePercent } from "lucide-react";
import { useTheme } from "@/components/ThemeProvider";
import { themeImages } from "@/lib/themeImages";

export function HeroSection() {
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const { theme } = useTheme();
  const isDark = theme === "dark";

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

  const handleSearch = () => {
    const params = new URLSearchParams();
    if (searchQuery) params.set("destination", searchQuery);
    if (selectedType) params.set("type", selectedType);
    const queryString = params.toString();
    navigate(`/search${queryString ? `?${queryString}` : ""}`);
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
        <div className="animate-fade-in">
          <h1 className="mb-3 sm:mb-6 font-serif text-2xl font-bold leading-tight tracking-tight text-balance sm:text-display-lg md:text-display-xl">
            {isDark ? (
              <>
                Ta réservation mérite mieux que la poubelle.
                <br />
                <span className="text-accent">Ne le gâche pas, Trok-le !</span>
              </>
            ) : (
              <>
                Parce que payer pour rien, c'est du gâchis.
                <br />
                <span className="text-accent">Libère ta réservation !</span>
              </>
            )}
          </h1>
          <p className="mx-auto mb-6 sm:mb-10 max-w-2xl text-sm sm:text-body-lg text-white/90 px-2">
            Revendez vos billets d'avion, nuits d'hôtel et activités non utilisés. 
            Ou trouvez des offres exceptionnelles jusqu'à -70%.
          </p>
        </div>

        <div className="w-full max-w-3xl animate-slide-up px-1">
          <div className="mb-3 sm:mb-4 flex flex-wrap justify-center gap-1.5 sm:gap-2">
            {travelTypes.map((type) => (
              <Button
                key={type.id}
                size="sm"
                variant={selectedType === type.id ? "default" : "outline"}
                className={`gap-1.5 sm:gap-2 backdrop-blur-sm transition-all duration-200 text-xs sm:text-sm ${
                  selectedType === type.id
                    ? ""
                    : "border-white/30 bg-white/10 text-white"
                }`}
                onClick={() => setSelectedType(selectedType === type.id ? null : type.id)}
                data-testid={`button-type-${type.id}`}
              >
                <type.icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                {type.label}
              </Button>
            ))}
          </div>

          <div className="glass flex flex-col gap-2 sm:gap-3 rounded-lg sm:rounded-xl p-3 sm:p-4 shadow-2xl sm:flex-row">
            <div className="relative flex-1">
              <MapPin className="absolute left-3 top-1/2 h-4 w-4 sm:h-5 sm:w-5 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Où voulez-vous aller ?"
                className="input-premium h-10 sm:h-12 pl-9 sm:pl-10 text-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="input-destination"
              />
            </div>
            <div className="relative flex-1">
              <Calendar className="absolute left-3 top-1/2 h-4 w-4 sm:h-5 sm:w-5 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Dates de voyage"
                className="input-premium h-10 sm:h-12 pl-9 sm:pl-10 text-sm"
                data-testid="input-dates"
              />
            </div>
            <Button
              className="h-10 sm:h-12 gap-2 px-6 sm:px-8"
              onClick={handleSearch}
              data-testid="button-search-hero"
            >
              <Search className="h-4 w-4 sm:h-5 sm:w-5" />
              <span className="sm:inline">Rechercher</span>
            </Button>
          </div>
        </div>

        <div className="mt-6 sm:mt-10 grid grid-cols-3 gap-3 sm:flex sm:flex-wrap sm:items-center sm:justify-center sm:gap-8 text-[10px] sm:text-body-sm text-white/90">
          <div className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3">
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-primary/25 backdrop-blur-sm">
              <BadgePercent className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />
            </div>
            <span className="font-medium text-center leading-tight">Commission transparente</span>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3">
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-emerald-500/25 backdrop-blur-sm">
              <Shield className="h-4 w-4 sm:h-5 sm:w-5 text-emerald-400" />
            </div>
            <span className="font-medium text-center leading-tight">Paiement sécurisé</span>
          </div>
          <div className="flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3">
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-sky-500/25 backdrop-blur-sm">
              <Zap className="h-4 w-4 sm:h-5 sm:w-5 text-sky-400" />
            </div>
            <span className="font-medium text-center leading-tight">Validation rapide</span>
          </div>
        </div>
      </div>
    </section>
  );
}
