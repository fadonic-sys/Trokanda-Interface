import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, X, Plane, Building2, Compass, SlidersHorizontal } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

interface SearchFiltersProps {
  onFilterChange?: (filters: { type?: string | null; priceRange?: [number, number]; dateFrom?: Date | undefined; dateTo?: Date | undefined }) => void;
  onClose?: () => void;
  isMobile?: boolean;
  selectedType?: string | null;
  priceRange?: [number, number];
  dateFrom?: Date | undefined;
  dateTo?: Date | undefined;
}

const travelTypes = [
  { id: "flight", label: "Vols", icon: Plane },
  { id: "hotel", label: "Hôtels", icon: Building2 },
  { id: "activity", label: "Activités", icon: Compass },
];

export function SearchFilters({ 
  onFilterChange, 
  onClose, 
  isMobile,
  selectedType,
  priceRange: initialPriceRange = [0, 5000],
  dateFrom: initialDateFrom,
  dateTo: initialDateTo,
}: SearchFiltersProps) {
  const [localType, setLocalType] = useState<string | null>(selectedType || null);
  const [localPriceRange, setLocalPriceRange] = useState<[number, number]>(initialPriceRange);
  const [dateFrom, setDateFrom] = useState<Date | undefined>(initialDateFrom);
  const [dateTo, setDateTo] = useState<Date | undefined>(initialDateTo);

  useEffect(() => {
    if (selectedType !== undefined) setLocalType(selectedType);
  }, [selectedType]);

  useEffect(() => {
    if (initialPriceRange) setLocalPriceRange(initialPriceRange);
  }, [initialPriceRange[0], initialPriceRange[1]]);

  useEffect(() => {
    setDateFrom(initialDateFrom);
  }, [initialDateFrom]);

  useEffect(() => {
    setDateTo(initialDateTo);
  }, [initialDateTo]);

  const handleTypeChange = (typeId: string) => {
    const newType = localType === typeId ? null : typeId;
    setLocalType(newType);
    onFilterChange?.({ type: newType });
  };

  const handlePriceChange = (value: number[]) => {
    const range = value as [number, number];
    setLocalPriceRange(range);
    onFilterChange?.({ priceRange: range });
  };

  const handleDateFromChange = (date: Date | undefined) => {
    setDateFrom(date);
    onFilterChange?.({ dateFrom: date });
  };

  const handleDateToChange = (date: Date | undefined) => {
    setDateTo(date);
    onFilterChange?.({ dateTo: date });
  };

  const clearFilters = () => {
    setLocalType(null);
    setLocalPriceRange([0, 5000]);
    setDateFrom(undefined);
    setDateTo(undefined);
    onFilterChange?.({ type: null, priceRange: [0, 5000], dateFrom: undefined, dateTo: undefined });
  };

  return (
    <Card className={`${isMobile ? "border-0 shadow-none" : "bg-card border-border/50"} rounded-lg`}>
      <CardHeader className="flex flex-row items-center justify-between gap-4 pb-4">
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <SlidersHorizontal className="h-4 w-4 text-primary" />
          Filtres
        </CardTitle>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={clearFilters}
            className="text-xs"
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
      <CardContent className="space-y-5">
        <div>
          <Label className="mb-2.5 block text-sm font-medium text-foreground">Type de voyage</Label>
          <div className="flex flex-wrap gap-2">
            {travelTypes.map((type) => (
              <Button
                key={type.id}
                variant={localType === type.id ? "default" : "outline"}
                size="sm"
                className={`gap-2 ${localType === type.id ? "" : "border-border/60"}`}
                onClick={() => handleTypeChange(type.id)}
                data-testid={`button-type-${type.id}`}
              >
                <type.icon className="h-4 w-4" />
                {type.label}
              </Button>
            ))}
          </div>
        </div>

        <div>
          <Label className="mb-2.5 block text-sm font-medium text-foreground">
            Budget: <span className="text-primary font-semibold">{localPriceRange[0]}€ - {localPriceRange[1]}€</span>
          </Label>
          <Slider
            value={localPriceRange}
            onValueChange={handlePriceChange}
            max={5000}
            min={0}
            step={50}
            className="mt-2"
            data-testid="slider-price-range"
          />
        </div>

        <div>
          <Label className="mb-2.5 block text-sm font-medium text-foreground">Date de départ</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className="w-full justify-start text-left font-normal border-border/60 bg-background"
                data-testid="button-date-from"
              >
                <CalendarIcon className="mr-2 h-4 w-4 text-primary" />
                {dateFrom
                  ? format(dateFrom, "PPP", { locale: fr })
                  : "Sélectionner une date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={dateFrom}
                onSelect={handleDateFromChange}
                locale={fr}
              />
            </PopoverContent>
          </Popover>
        </div>

        <div>
          <Label className="mb-2.5 block text-sm font-medium text-foreground">Date de retour</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className="w-full justify-start text-left font-normal border-border/60 bg-background"
                data-testid="button-date-to"
              >
                <CalendarIcon className="mr-2 h-4 w-4 text-primary" />
                {dateTo
                  ? format(dateTo, "PPP", { locale: fr })
                  : "Sélectionner une date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={dateTo}
                onSelect={handleDateToChange}
                locale={fr}
              />
            </PopoverContent>
          </Popover>
        </div>

        {isMobile && (
          <Button className="w-full mt-2" onClick={onClose} data-testid="button-apply-filters">
            Appliquer les filtres
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
