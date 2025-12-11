import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, MapPin, Calendar, Plane, Building2, Compass } from "lucide-react";
import heroImage from "@assets/generated_images/tropical_beach_paradise_hero.png";

export function HeroSection() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState<string | null>(null);

  const travelTypes = [
    { id: "flight", label: "Vols", icon: Plane },
    { id: "hotel", label: "Hôtels", icon: Building2 },
    { id: "activity", label: "Activités", icon: Compass },
  ];

  const handleSearch = () => {
    console.log("Recherche:", { query: searchQuery, type: selectedType });
  };

  return (
    <section className="relative min-h-[85vh] w-full overflow-hidden">
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: `url(${heroImage})` }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/70" />

      <div className="relative z-10 flex min-h-[85vh] flex-col items-center justify-center px-4 text-center text-white">
        <h1 className="mb-4 font-serif text-4xl font-bold leading-tight tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
          Ton voyage ne se perd jamais
        </h1>
        <p className="mb-8 max-w-2xl text-lg text-white/90 sm:text-xl">
          Revendez vos billets d'avion, nuits d'hôtel et activités non utilisés. 
          Ou trouvez des offres exceptionnelles jusqu'à -70%.
        </p>

        <div className="w-full max-w-3xl">
          <div className="mb-4 flex flex-wrap justify-center gap-2">
            {travelTypes.map((type) => (
              <Button
                key={type.id}
                variant={selectedType === type.id ? "default" : "outline"}
                className={`gap-2 backdrop-blur-sm ${
                  selectedType === type.id
                    ? ""
                    : "border-white/30 bg-white/10 text-white hover:bg-white/20"
                }`}
                onClick={() => setSelectedType(selectedType === type.id ? null : type.id)}
                data-testid={`button-type-${type.id}`}
              >
                <type.icon className="h-4 w-4" />
                {type.label}
              </Button>
            ))}
          </div>

          <div className="flex flex-col gap-3 rounded-xl bg-white/95 p-4 shadow-2xl backdrop-blur-md dark:bg-card/95 sm:flex-row">
            <div className="relative flex-1">
              <MapPin className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Où voulez-vous aller ?"
                className="h-12 border-0 bg-muted/50 pl-10 text-foreground placeholder:text-muted-foreground"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="input-destination"
              />
            </div>
            <div className="relative flex-1">
              <Calendar className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="text"
                placeholder="Dates de voyage"
                className="h-12 border-0 bg-muted/50 pl-10 text-foreground placeholder:text-muted-foreground"
                data-testid="input-dates"
              />
            </div>
            <Button
              size="lg"
              className="h-12 gap-2 px-8"
              onClick={handleSearch}
              data-testid="button-search-hero"
            >
              <Search className="h-5 w-5" />
              Rechercher
            </Button>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-sm text-white/80">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/20">
              <span className="text-lg font-bold text-primary">20%</span>
            </div>
            <span>Commission transparente</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-green-500/20">
              <span className="text-lg font-bold text-green-400">100%</span>
            </div>
            <span>Paiement sécurisé</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-blue-500/20">
              <span className="text-lg font-bold text-blue-400">24h</span>
            </div>
            <span>Validation rapide</span>
          </div>
        </div>
      </div>
    </section>
  );
}
