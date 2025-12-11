import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, X, Plane, Building2, Compass, SlidersHorizontal } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

interface SearchFiltersProps {
  onFiltersChange?: (filters: FilterState) => void;
  onClose?: () => void;
  isMobile?: boolean;
}

interface FilterState {
  types: string[];
  priceRange: [number, number];
  destination: string;
  dateFrom?: Date;
  dateTo?: Date;
}

const travelTypes = [
  { id: "flight", label: "Vols", icon: Plane },
  { id: "hotel", label: "Hôtels", icon: Building2 },
  { id: "activity", label: "Activités", icon: Compass },
];

export function SearchFilters({ onFiltersChange, onClose, isMobile }: SearchFiltersProps) {
  const [filters, setFilters] = useState<FilterState>({
    types: [],
    priceRange: [0, 5000],
    destination: "",
  });

  const updateFilters = (updates: Partial<FilterState>) => {
    const newFilters = { ...filters, ...updates };
    setFilters(newFilters);
    onFiltersChange?.(newFilters);
  };

  const toggleType = (typeId: string) => {
    const newTypes = filters.types.includes(typeId)
      ? filters.types.filter((t) => t !== typeId)
      : [...filters.types, typeId];
    updateFilters({ types: newTypes });
  };

  const clearFilters = () => {
    const clearedFilters: FilterState = {
      types: [],
      priceRange: [0, 5000],
      destination: "",
      dateFrom: undefined,
      dateTo: undefined,
    };
    setFilters(clearedFilters);
    onFiltersChange?.(clearedFilters);
  };

  return (
    <Card className={isMobile ? "border-0 shadow-none" : ""}>
      <CardHeader className="flex flex-row items-center justify-between gap-4 pb-4">
        <CardTitle className="flex items-center gap-2 text-lg">
          <SlidersHorizontal className="h-5 w-5" />
          Filtres
        </CardTitle>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            data-testid="button-clear-filters"
          >
            Réinitialiser
          </Button>
          {isMobile && onClose && (
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="h-5 w-5" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        <div>
          <Label className="mb-3 block text-sm font-medium">Type de voyage</Label>
          <div className="space-y-2">
            {travelTypes.map((type) => (
              <div key={type.id} className="flex items-center gap-3">
                <Checkbox
                  id={type.id}
                  checked={filters.types.includes(type.id)}
                  onCheckedChange={() => toggleType(type.id)}
                  data-testid={`checkbox-type-${type.id}`}
                />
                <label
                  htmlFor={type.id}
                  className="flex cursor-pointer items-center gap-2 text-sm"
                >
                  <type.icon className="h-4 w-4 text-muted-foreground" />
                  {type.label}
                </label>
              </div>
            ))}
          </div>
        </div>

        <div>
          <Label className="mb-3 block text-sm font-medium">Destination</Label>
          <Input
            placeholder="Rechercher une destination..."
            value={filters.destination}
            onChange={(e) => updateFilters({ destination: e.target.value })}
            data-testid="input-filter-destination"
          />
        </div>

        <div>
          <Label className="mb-3 block text-sm font-medium">
            Budget: {filters.priceRange[0]}€ - {filters.priceRange[1]}€
          </Label>
          <Slider
            value={filters.priceRange}
            onValueChange={(value) => updateFilters({ priceRange: value as [number, number] })}
            max={5000}
            min={0}
            step={50}
            className="mt-2"
            data-testid="slider-price-range"
          />
        </div>

        <div>
          <Label className="mb-3 block text-sm font-medium">Date de départ</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className="w-full justify-start text-left font-normal"
                data-testid="button-date-from"
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {filters.dateFrom
                  ? format(filters.dateFrom, "PPP", { locale: fr })
                  : "Sélectionner une date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={filters.dateFrom}
                onSelect={(date) => updateFilters({ dateFrom: date })}
                locale={fr}
              />
            </PopoverContent>
          </Popover>
        </div>

        <div>
          <Label className="mb-3 block text-sm font-medium">Date de retour</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className="w-full justify-start text-left font-normal"
                data-testid="button-date-to"
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {filters.dateTo
                  ? format(filters.dateTo, "PPP", { locale: fr })
                  : "Sélectionner une date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={filters.dateTo}
                onSelect={(date) => updateFilters({ dateTo: date })}
                locale={fr}
              />
            </PopoverContent>
          </Popover>
        </div>

        {isMobile && (
          <Button className="w-full" onClick={onClose} data-testid="button-apply-filters">
            Appliquer les filtres
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
