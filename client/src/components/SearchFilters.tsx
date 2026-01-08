import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CalendarIcon, X, Plane, Building2, Compass, SlidersHorizontal, Euro } from "lucide-react";
import { format, addMonths } from "date-fns";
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

const budgetPresets = [
  { label: "< 100€", range: [0, 100] as [number, number] },
  { label: "< 300€", range: [0, 300] as [number, number] },
  { label: "< 500€", range: [0, 500] as [number, number] },
  { label: "< 1000€", range: [0, 1000] as [number, number] },
  { label: "< 2000€", range: [0, 2000] as [number, number] },
];

const datePresets = [
  { label: "Ce mois-ci", getValue: () => ({ from: new Date(), to: addMonths(new Date(), 0) }) },
  { label: "3 prochains mois", getValue: () => ({ from: new Date(), to: addMonths(new Date(), 3) }) },
  { label: "6 prochains mois", getValue: () => ({ from: new Date(), to: addMonths(new Date(), 6) }) },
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
  const [minBudgetInput, setMinBudgetInput] = useState<string>(initialPriceRange[0].toString());
  const [maxBudgetInput, setMaxBudgetInput] = useState<string>(initialPriceRange[1].toString());
  const [dateFrom, setDateFrom] = useState<Date | undefined>(initialDateFrom);
  const [dateTo, setDateTo] = useState<Date | undefined>(initialDateTo);

  useEffect(() => {
    if (selectedType !== undefined) setLocalType(selectedType);
  }, [selectedType]);

  useEffect(() => {
    if (initialPriceRange) {
      setLocalPriceRange(initialPriceRange);
      setMinBudgetInput(initialPriceRange[0].toString());
      setMaxBudgetInput(initialPriceRange[1].toString());
    }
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

  const handleSliderChange = (value: number[]) => {
    const range = value as [number, number];
    setLocalPriceRange(range);
    setMinBudgetInput(range[0].toString());
    setMaxBudgetInput(range[1].toString());
    onFilterChange?.({ priceRange: range });
  };

  const handleMinBudgetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setMinBudgetInput(value);
    const numValue = parseInt(value) || 0;
    if (numValue >= 0 && numValue <= localPriceRange[1]) {
      const newRange: [number, number] = [numValue, localPriceRange[1]];
      setLocalPriceRange(newRange);
      onFilterChange?.({ priceRange: newRange });
    }
  };

  const handleMaxBudgetChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setMaxBudgetInput(value);
    const numValue = parseInt(value) || 0;
    if (numValue >= localPriceRange[0] && numValue <= 10000) {
      const newRange: [number, number] = [localPriceRange[0], numValue];
      setLocalPriceRange(newRange);
      onFilterChange?.({ priceRange: newRange });
    }
  };

  const handleBudgetPreset = (range: [number, number]) => {
    setLocalPriceRange(range);
    setMinBudgetInput(range[0].toString());
    setMaxBudgetInput(range[1].toString());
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

  const handleDatePreset = (preset: { from: Date; to: Date }) => {
    setDateFrom(preset.from);
    setDateTo(preset.to);
    onFilterChange?.({ dateFrom: preset.from, dateTo: preset.to });
  };

  const clearFilters = () => {
    setLocalType(null);
    setLocalPriceRange([0, 5000]);
    setMinBudgetInput("0");
    setMaxBudgetInput("5000");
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
      <CardContent className="space-y-6">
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
            Budget
          </Label>
          
          <div className="flex items-center gap-2 mb-3">
            <div className="relative flex-1">
              <Input
                type="number"
                value={minBudgetInput}
                onChange={handleMinBudgetChange}
                className="pr-6 text-sm"
                placeholder="Min"
                min={0}
                max={10000}
                data-testid="input-budget-min"
              />
              <Euro className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            </div>
            <span className="text-muted-foreground text-sm">-</span>
            <div className="relative flex-1">
              <Input
                type="number"
                value={maxBudgetInput}
                onChange={handleMaxBudgetChange}
                className="pr-6 text-sm"
                placeholder="Max"
                min={0}
                max={10000}
                data-testid="input-budget-max"
              />
              <Euro className="absolute right-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
            </div>
          </div>

          <Slider
            value={localPriceRange}
            onValueChange={handleSliderChange}
            max={5000}
            min={0}
            step={50}
            className="mb-3"
            data-testid="slider-price-range"
          />

          <div className="flex flex-wrap gap-1.5">
            {budgetPresets.map((preset) => (
              <Button
                key={preset.label}
                variant="outline"
                size="sm"
                className={`text-xs px-2 py-1 h-7 ${
                  localPriceRange[0] === preset.range[0] && localPriceRange[1] === preset.range[1]
                    ? "bg-primary/10 border-primary text-primary"
                    : "border-border/60"
                }`}
                onClick={() => handleBudgetPreset(preset.range)}
                data-testid={`button-preset-${preset.range[1]}`}
              >
                {preset.label}
              </Button>
            ))}
          </div>
        </div>

        <div>
          <Label className="mb-2.5 block text-sm font-medium text-foreground">Période de voyage</Label>
          
          <div className="flex flex-wrap gap-1.5 mb-3">
            {datePresets.map((preset) => (
              <Button
                key={preset.label}
                variant="outline"
                size="sm"
                className="text-xs px-2 py-1 h-7 border-border/60"
                onClick={() => handleDatePreset(preset.getValue())}
                data-testid={`button-date-preset-${preset.label}`}
              >
                {preset.label}
              </Button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <span className="text-xs text-muted-foreground mb-1 block">Du</span>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal border-border/60 bg-background text-xs h-9"
                    data-testid="button-date-from"
                  >
                    <CalendarIcon className="mr-1.5 h-3.5 w-3.5 text-primary" />
                    {dateFrom
                      ? format(dateFrom, "dd MMM", { locale: fr })
                      : "Début"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dateFrom}
                    onSelect={handleDateFromChange}
                    locale={fr}
                    disabled={(date) => date < new Date()}
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div>
              <span className="text-xs text-muted-foreground mb-1 block">Au</span>
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="w-full justify-start text-left font-normal border-border/60 bg-background text-xs h-9"
                    data-testid="button-date-to"
                  >
                    <CalendarIcon className="mr-1.5 h-3.5 w-3.5 text-primary" />
                    {dateTo
                      ? format(dateTo, "dd MMM", { locale: fr })
                      : "Fin"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0" align="start">
                  <Calendar
                    mode="single"
                    selected={dateTo}
                    onSelect={handleDateToChange}
                    locale={fr}
                    disabled={(date) => date < (dateFrom || new Date())}
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          {(dateFrom || dateTo) && (
            <Button
              variant="ghost"
              size="sm"
              className="text-xs mt-2 h-7 text-muted-foreground"
              onClick={() => {
                setDateFrom(undefined);
                setDateTo(undefined);
                onFilterChange?.({ dateFrom: undefined, dateTo: undefined });
              }}
              data-testid="button-clear-dates"
            >
              <X className="h-3 w-3 mr-1" />
              Effacer les dates
            </Button>
          )}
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
