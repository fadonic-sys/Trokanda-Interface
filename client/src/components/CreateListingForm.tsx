import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { 
  Plane, Building2, Compass, Upload, FileText, 
  ArrowRight, ArrowLeft, Check, Sparkles, Info, AlertCircle, Loader2, ImagePlus, X, CalendarIcon, MapPin, Users, Clock, ChevronsUpDown
} from "lucide-react";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { LocationAutocomplete } from "@/components/LocationAutocomplete";
import { RatingPopup } from "@/components/RatingPopup";

type ListingType = "flight" | "hotel" | "activity" | null;

interface FlightDetails {
  departureCity: string;
  arrivalCity: string;
  departureDate: Date | undefined;
  returnDate: Date | undefined;
  airline: string;
  flightClass: string;
  passengers: string;
}

interface HotelDetails {
  hotelName: string;
  location: string;
  checkInDate: Date | undefined;
  checkOutDate: Date | undefined;
  roomType: string;
  guests: string;
  isFullCoverage: boolean;
  touristTaxNotIncluded: boolean;
  touristTaxPerPerson: string;
}

interface ActivityDetails {
  activityName: string;
  location: string;
  activityDate: Date | undefined;
  activityTime: string;
  duration: string;
  participants: string;
}

interface ImageFile {
  file: File;
  preview: string;
  id: string;
}

interface FormData {
  type: ListingType;
  title: string;
  description: string;
  destination: string;
  date: string;
  originalPrice: string;
  sellingPrice: string;
  file: File | null;
  image: File | null;
  imagePreview: string | null;
  images: ImageFile[];
  flightDetails: FlightDetails;
  hotelDetails: HotelDetails;
  activityDetails: ActivityDetails;
}

const travelTypes = [
  { 
    id: "flight" as const, 
    label: "Vol", 
    icon: Plane, 
    description: "Billet d'avion",
    color: "bg-blue-500/10 border-blue-500/20 hover:border-blue-500/40"
  },
  { 
    id: "hotel" as const, 
    label: "Hôtel", 
    icon: Building2, 
    description: "Nuit(s) d'hôtel",
    color: "bg-purple-500/10 border-purple-500/20 hover:border-purple-500/40"
  },
  { 
    id: "activity" as const, 
    label: "Activité", 
    icon: Compass, 
    description: "Excursion ou expérience",
    color: "bg-orange-500/10 border-orange-500/20 hover:border-orange-500/40"
  },
];

const flightClasses = [
  { value: "economy", label: "Économique" },
  { value: "premium", label: "Premium Economy" },
  { value: "business", label: "Affaires" },
  { value: "first", label: "Première Classe" },
];

const airlines = [
  "Air France", "Air Canada", "Air China", "Air India", "Air New Zealand",
  "Alaska Airlines", "Alitalia", "All Nippon Airways (ANA)", "American Airlines",
  "Asiana Airlines", "Austrian Airlines", "Avianca", "British Airways",
  "Brussels Airlines", "Cathay Pacific", "China Airlines", "China Eastern",
  "China Southern", "Copa Airlines", "Delta Air Lines", "EgyptAir",
  "El Al Israel Airlines", "Emirates", "Ethiopian Airlines", "Etihad Airways",
  "EVA Air", "Finnair", "Garuda Indonesia", "Gulf Air", "Hainan Airlines",
  "Hawaiian Airlines", "Iberia", "Icelandair", "IndiGo", "Japan Airlines (JAL)",
  "JetBlue Airways", "Kenya Airways", "KLM Royal Dutch Airlines", "Korean Air",
  "LATAM Airlines", "LOT Polish Airlines", "Lufthansa", "Malaysia Airlines",
  "Middle East Airlines", "Norwegian Air", "Oman Air", "Pakistan International Airlines",
  "Philippine Airlines", "Qantas", "Qatar Airways", "Royal Air Maroc",
  "Royal Brunei Airlines", "Royal Jordanian", "Ryanair", "SAS Scandinavian Airlines",
  "Saudia", "Singapore Airlines", "South African Airways", "Southwest Airlines",
  "SpiceJet", "Spirit Airlines", "Sri Lankan Airlines", "Swiss International Air Lines",
  "TAP Air Portugal", "Thai Airways", "Transavia", "TUI Airways", "Turkish Airlines",
  "Ukraine International Airlines", "United Airlines", "Vietnam Airlines",
  "Virgin Atlantic", "Vueling", "WestJet", "Wizz Air", "Xiamen Airlines"
];

const activityDurations = [
  { value: "half-day", label: "Demi-journée" },
  { value: "full-day", label: "Journée complète" },
  { value: "1h", label: "1 heure" },
  { value: "2h", label: "2 heures" },
  { value: "3h", label: "3 heures" },
  { value: "4h", label: "4 heures" },
  { value: "5h", label: "5 heures" },
  { value: "6h", label: "6 heures" },
  { value: "8h", label: "8 heures" },
  { value: "other", label: "Autre" },
];

const roomTypes = [
  { value: "single", label: "Chambre Simple" },
  { value: "double", label: "Chambre Double" },
  { value: "twin", label: "Chambre Twin" },
  { value: "suite", label: "Suite" },
  { value: "apartment", label: "Appartement" },
];

export function CreateListingForm() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const [step, setStep] = useState(1);
  const [showRatingPopup, setShowRatingPopup] = useState(false);
  const [createdListingId, setCreatedListingId] = useState<string | null>(null);
  const [airlineOpen, setAirlineOpen] = useState(false);
  const [airlineSearch, setAirlineSearch] = useState("");
  const [customDuration, setCustomDuration] = useState("");
  const [formData, setFormData] = useState<FormData>({
    type: null,
    title: "",
    description: "",
    destination: "",
    date: "",
    originalPrice: "",
    sellingPrice: "",
    file: null,
    image: null,
    imagePreview: null,
    images: [],
    flightDetails: {
      departureCity: "",
      arrivalCity: "",
      departureDate: undefined,
      returnDate: undefined,
      airline: "",
      flightClass: "economy",
      passengers: "1",
    },
    hotelDetails: {
      hotelName: "",
      location: "",
      checkInDate: undefined,
      checkOutDate: undefined,
      roomType: "double",
      guests: "2",
      isFullCoverage: false,
      touristTaxNotIncluded: false,
      touristTaxPerPerson: "",
    },
    activityDetails: {
      activityName: "",
      location: "",
      activityDate: undefined,
      activityTime: "",
      duration: "",
      participants: "1",
    },
  });

  const buildTravelDate = () => {
    if (formData.type === "flight") {
      const { departureDate, returnDate } = formData.flightDetails;
      if (departureDate) {
        const depStr = format(departureDate, "d MMM yyyy", { locale: fr });
        if (returnDate) {
          return `${depStr} - ${format(returnDate, "d MMM yyyy", { locale: fr })}`;
        }
        return depStr;
      }
    } else if (formData.type === "hotel") {
      const { checkInDate, checkOutDate } = formData.hotelDetails;
      if (checkInDate && checkOutDate) {
        return `${format(checkInDate, "d MMM", { locale: fr })} - ${format(checkOutDate, "d MMM yyyy", { locale: fr })}`;
      }
    } else if (formData.type === "activity") {
      const { activityDate, activityTime } = formData.activityDetails;
      if (activityDate) {
        const dateStr = format(activityDate, "d MMM yyyy", { locale: fr });
        return activityTime ? `${dateStr} à ${activityTime}` : dateStr;
      }
    }
    return formData.date;
  };

  const buildDestination = () => {
    if (formData.type === "flight") {
      const { arrivalCity } = formData.flightDetails;
      return arrivalCity || formData.destination;
    } else if (formData.type === "hotel") {
      return formData.hotelDetails.location || formData.destination;
    } else if (formData.type === "activity") {
      return formData.activityDetails.location || formData.destination;
    }
    return formData.destination;
  };

  const buildTitle = () => {
    if (formData.type === "flight") {
      const { departureCity, arrivalCity, airline } = formData.flightDetails;
      if (departureCity && arrivalCity) {
        return airline ? `${airline} - ${departureCity} → ${arrivalCity}` : `Vol ${departureCity} → ${arrivalCity}`;
      }
    } else if (formData.type === "hotel") {
      const { hotelName, location } = formData.hotelDetails;
      if (hotelName) {
        return location ? `${hotelName} - ${location}` : hotelName;
      }
    } else if (formData.type === "activity") {
      const { activityName, location } = formData.activityDetails;
      if (activityName) {
        return location ? `${activityName} - ${location}` : activityName;
      }
    }
    return formData.title;
  };

  const createListingMutation = useMutation({
    mutationFn: async (data: FormData) => {
      // Require document file
      if (!data.file) {
        throw new Error("Un justificatif de réservation est obligatoire");
      }
      
      // Require at least one image
      if (data.images.length === 0) {
        throw new Error("Au moins une photo est obligatoire");
      }
      
      // Upload the first image as the main image
      let imageUrl: string | undefined;
      const firstImage = data.images[0];
      
      const imageFormData = new window.FormData();
      imageFormData.append("image", firstImage.file);
      
      const uploadResponse = await fetch("/api/upload/image", {
        method: "POST",
        body: imageFormData,
        credentials: "include",
      });
      
      if (!uploadResponse.ok) {
        throw new Error("Échec de l'upload de l'image");
      }
      
      const uploadResult = await uploadResponse.json();
      imageUrl = uploadResult.imageUrl;
      
      const response = await apiRequest("POST", "/api/listings", {
        type: data.type,
        title: buildTitle() || data.title,
        description: data.description || "",
        destination: buildDestination(),
        travelDate: buildTravelDate(),
        originalPrice: parseFloat(data.originalPrice),
        sellingPrice: parseFloat(data.sellingPrice),
        imageUrl,
      });
      const listing = await response.json();
      
      // Upload the proof document
      const docFormData = new window.FormData();
      docFormData.append("document", data.file);
      docFormData.append("document_type", "reservation_confirmation");
      docFormData.append("description", "Justificatif de réservation");
      
      const docResponse = await fetch(`/api/listings/${listing.id}/documents`, {
        method: "POST",
        body: docFormData,
        credentials: "include",
      });
      
      if (!docResponse.ok) {
        throw new Error("Échec de l'upload du justificatif");
      }
      
      return listing;
    },
    onSuccess: (listing) => {
      queryClient.invalidateQueries({ queryKey: ["/api/listings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/my-listings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Annonce soumise pour validation",
        description: "Notre équipe va examiner votre justificatif. Vous serez notifié dès que votre annonce sera approuvée.",
      });
      setCreatedListingId(listing.id);
      setShowRatingPopup(true);
    },
    onError: (error: Error) => {
      toast({
        title: "Erreur",
        description: error.message || "Une erreur s'est produite lors de la création de l'annonce.",
        variant: "destructive",
      });
    },
  });

  const totalSteps = 4;
  const progress = (step / totalSteps) * 100;

  const updateForm = (updates: Partial<FormData>) => {
    setFormData({ ...formData, ...updates });
  };

  const updateFlightDetails = (updates: Partial<FlightDetails>) => {
    setFormData({ ...formData, flightDetails: { ...formData.flightDetails, ...updates } });
  };

  const updateHotelDetails = (updates: Partial<HotelDetails>) => {
    setFormData({ ...formData, hotelDetails: { ...formData.hotelDetails, ...updates } });
  };

  const updateActivityDetails = (updates: Partial<ActivityDetails>) => {
    setFormData({ ...formData, activityDetails: { ...formData.activityDetails, ...updates } });
  };

  const canProceed = () => {
    switch (step) {
      case 1:
        return formData.type !== null;
      case 2:
        // Require document file and at least one image for all listing types
        const hasFile = !!formData.file;
        const hasImages = formData.images.length > 0;
        if (formData.type === "flight") {
          const { departureCity, arrivalCity, departureDate } = formData.flightDetails;
          return departureCity && arrivalCity && departureDate && hasFile && hasImages;
        } else if (formData.type === "hotel") {
          const { hotelName, location, checkInDate, checkOutDate } = formData.hotelDetails;
          return hotelName && location && checkInDate && checkOutDate && hasFile && hasImages;
        } else if (formData.type === "activity") {
          const { activityName, location, activityDate, activityTime } = formData.activityDetails;
          return activityName && location && activityDate && activityTime && hasFile && hasImages;
        }
        return formData.title && formData.destination && formData.date && hasFile && hasImages;
      case 3:
        return formData.originalPrice && formData.sellingPrice && 
               parseFloat(formData.sellingPrice) > 0;
      default:
        return true;
    }
  };

  const handleSubmit = () => {
    if (!isAuthenticated) {
      toast({
        title: "Connexion requise",
        description: "Veuillez vous connecter pour publier une annonce.",
        variant: "destructive",
      });
      return;
    }
    createListingMutation.mutate(formData);
  };

  const suggestPrice = () => {
    if (formData.originalPrice) {
      const original = parseFloat(formData.originalPrice);
      const suggested = Math.round(original * 0.65);
      updateForm({ sellingPrice: suggested.toString() });
    }
  };

  const calculateDiscount = () => {
    if (formData.originalPrice && formData.sellingPrice) {
      const original = parseFloat(formData.originalPrice);
      const selling = parseFloat(formData.sellingPrice);
      return Math.round((1 - selling / original) * 100);
    }
    return 0;
  };

  if (!isAuthenticated) {
    return (
      <Card className="mx-auto max-w-lg">
        <CardContent className="p-8 text-center">
          <AlertCircle className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
          <h2 className="mb-2 text-xl font-semibold">Connexion requise</h2>
          <p className="mb-6 text-muted-foreground">
            Connectez-vous pour publier une annonce et commencer à vendre vos voyages.
          </p>
          <a href="/api/login">
            <Button>Se connecter</Button>
          </a>
        </CardContent>
      </Card>
    );
  }

  const renderFlightForm = () => (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="departureCity">Ville de départ</Label>
          <div className="mt-2">
            <LocationAutocomplete
              id="departureCity"
              placeholder="Ex: Paris"
              value={formData.flightDetails.departureCity}
              onChange={(value) => updateFlightDetails({ departureCity: value })}
              data-testid="input-departure-city"
            />
          </div>
        </div>
        <div>
          <Label htmlFor="arrivalCity">Ville d'arrivée</Label>
          <div className="mt-2">
            <LocationAutocomplete
              id="arrivalCity"
              placeholder="Ex: Tokyo"
              value={formData.flightDetails.arrivalCity}
              onChange={(value) => updateFlightDetails({ arrivalCity: value })}
              data-testid="input-arrival-city"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label>Date de départ</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "mt-2 w-full justify-start text-left font-normal",
                  !formData.flightDetails.departureDate && "text-muted-foreground"
                )}
                data-testid="button-departure-date"
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {formData.flightDetails.departureDate
                  ? format(formData.flightDetails.departureDate, "PPP", { locale: fr })
                  : "Sélectionner une date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={formData.flightDetails.departureDate}
                onSelect={(date) => updateFlightDetails({ departureDate: date })}
                disabled={(date) => date < new Date()}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
        <div>
          <Label>Date de retour (optionnel)</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "mt-2 w-full justify-start text-left font-normal",
                  !formData.flightDetails.returnDate && "text-muted-foreground"
                )}
                data-testid="button-return-date"
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {formData.flightDetails.returnDate
                  ? format(formData.flightDetails.returnDate, "PPP", { locale: fr })
                  : "Aller simple"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={formData.flightDetails.returnDate}
                onSelect={(date) => updateFlightDetails({ returnDate: date })}
                disabled={(date) => 
                  date < new Date() || 
                  (formData.flightDetails.departureDate ? date < formData.flightDetails.departureDate : false)
                }
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label>Compagnie aérienne</Label>
          <Popover open={airlineOpen} onOpenChange={setAirlineOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                role="combobox"
                aria-expanded={airlineOpen}
                className="mt-2 w-full justify-between font-normal"
                data-testid="select-airline"
              >
                {formData.flightDetails.airline || "Sélectionner une compagnie"}
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[300px] p-0" onOpenAutoFocus={(e) => e.preventDefault()}>
              <Command>
                <CommandInput 
                  placeholder="Rechercher une compagnie..." 
                  value={airlineSearch}
                  onValueChange={setAirlineSearch}
                />
                <CommandList>
                  <CommandEmpty>Aucune compagnie trouvée</CommandEmpty>
                  <CommandGroup>
                    {airlines
                      .filter(a => a.toLowerCase().includes(airlineSearch.toLowerCase()))
                      .map((airline) => (
                        <CommandItem
                          key={airline}
                          value={airline}
                          onSelect={() => {
                            updateFlightDetails({ airline });
                            setAirlineOpen(false);
                            setAirlineSearch("");
                          }}
                          className="cursor-pointer"
                        >
                          <Check
                            className={cn(
                              "mr-2 h-4 w-4",
                              formData.flightDetails.airline === airline ? "opacity-100" : "opacity-0"
                            )}
                          />
                          {airline}
                        </CommandItem>
                      ))}
                  </CommandGroup>
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        </div>
        <div>
          <Label>Classe</Label>
          <Select 
            value={formData.flightDetails.flightClass} 
            onValueChange={(value) => updateFlightDetails({ flightClass: value })}
          >
            <SelectTrigger className="mt-2" data-testid="select-flight-class">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {flightClasses.map((c) => (
                <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="passengers">Nombre de passagers</Label>
        <div className="relative mt-2">
          <Users className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="passengers"
            type="number"
            min="1"
            value={formData.flightDetails.passengers}
            onChange={(e) => updateFlightDetails({ passengers: e.target.value })}
            className="pl-10"
            data-testid="input-passengers"
          />
        </div>
      </div>
    </div>
  );

  const renderHotelForm = () => (
    <div className="space-y-6">
      <div>
        <Label htmlFor="hotelName">Nom de l'hébergement</Label>
        <Input
          id="hotelName"
          placeholder="Ex: Hôtel Le Marais, Airbnb Centre-Ville..."
          value={formData.hotelDetails.hotelName}
          onChange={(e) => updateHotelDetails({ hotelName: e.target.value })}
          className="mt-2"
          data-testid="input-hotel-name"
        />
      </div>

      <div>
        <Label htmlFor="hotelLocation">Localisation</Label>
        <div className="mt-2">
          <LocationAutocomplete
            id="hotelLocation"
            placeholder="Ex: Paris, France"
            value={formData.hotelDetails.location}
            onChange={(value) => updateHotelDetails({ location: value })}
            data-testid="input-hotel-location"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label>Date d'arrivée (Check-in)</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "mt-2 w-full justify-start text-left font-normal",
                  !formData.hotelDetails.checkInDate && "text-muted-foreground"
                )}
                data-testid="button-checkin-date"
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {formData.hotelDetails.checkInDate
                  ? format(formData.hotelDetails.checkInDate, "PPP", { locale: fr })
                  : "Sélectionner"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={formData.hotelDetails.checkInDate}
                onSelect={(date) => updateHotelDetails({ checkInDate: date })}
                disabled={(date) => date < new Date()}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
        <div>
          <Label>Date de départ (Check-out)</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "mt-2 w-full justify-start text-left font-normal",
                  !formData.hotelDetails.checkOutDate && "text-muted-foreground"
                )}
                data-testid="button-checkout-date"
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {formData.hotelDetails.checkOutDate
                  ? format(formData.hotelDetails.checkOutDate, "PPP", { locale: fr })
                  : "Sélectionner"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={formData.hotelDetails.checkOutDate}
                onSelect={(date) => updateHotelDetails({ checkOutDate: date })}
                disabled={(date) => 
                  date < new Date() || 
                  (formData.hotelDetails.checkInDate ? date <= formData.hotelDetails.checkInDate : false)
                }
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
      </div>

      {formData.hotelDetails.checkInDate && formData.hotelDetails.checkOutDate && (
        <div className="rounded-lg bg-muted/50 p-3 text-center">
          <span className="text-sm text-muted-foreground">Durée du séjour: </span>
          <span className="font-medium">
            {Math.ceil((formData.hotelDetails.checkOutDate.getTime() - formData.hotelDetails.checkInDate.getTime()) / (1000 * 60 * 60 * 24))} nuit(s)
          </span>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label>Type de chambre</Label>
          <Select 
            value={formData.hotelDetails.roomType} 
            onValueChange={(value) => updateHotelDetails({ roomType: value })}
          >
            <SelectTrigger className="mt-2" data-testid="select-room-type">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {roomTypes.map((r) => (
                <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <Label htmlFor="guests">Nombre de voyageurs</Label>
          <div className="relative mt-2">
            <Users className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="guests"
              type="number"
              min="1"
              value={formData.hotelDetails.guests}
              onChange={(e) => updateHotelDetails({ guests: e.target.value })}
              className="pl-10"
              data-testid="input-guests"
            />
          </div>
        </div>
      </div>

      <div className="space-y-4 rounded-lg border border-border bg-muted/30 p-4">
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 text-muted-foreground" />
          <span className="text-sm font-medium">Options de prise en charge</span>
        </div>
        
        <div className="flex items-start gap-3">
          <Checkbox
            id="isFullCoverage"
            checked={formData.hotelDetails.isFullCoverage}
            onCheckedChange={(checked) => {
              updateHotelDetails({ 
                isFullCoverage: checked === true,
                touristTaxNotIncluded: false,
                touristTaxPerPerson: ""
              });
            }}
            data-testid="checkbox-full-coverage"
          />
          <div className="grid gap-1.5 leading-none">
            <label
              htmlFor="isFullCoverage"
              className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
            >
              Prise en charge totale (PEC)
            </label>
            <p className="text-xs text-muted-foreground">
              Tous les frais sont inclus (petit-dejeuner, taxe de sejour, etc.)
            </p>
          </div>
        </div>

        {formData.hotelDetails.isFullCoverage && (
          <div className="rounded-md bg-primary/10 p-3 text-xs text-primary flex items-start gap-2">
            <Check className="h-4 w-4 shrink-0 mt-0.5" />
            <span>Tous les frais sont inclus avec la prise en charge totale.</span>
          </div>
        )}

        {!formData.hotelDetails.isFullCoverage && (
          <div className="space-y-4 border-t border-border pt-4">
            <div className="flex items-start gap-3">
              <Checkbox
                id="touristTaxNotIncluded"
                checked={formData.hotelDetails.touristTaxNotIncluded}
                onCheckedChange={(checked) => {
                  updateHotelDetails({ 
                    touristTaxNotIncluded: checked === true,
                    touristTaxPerPerson: checked === true ? formData.hotelDetails.touristTaxPerPerson : ""
                  });
                }}
                data-testid="checkbox-tourist-tax-not-included"
              />
              <div className="grid gap-1.5 leading-none">
                <label
                  htmlFor="touristTaxNotIncluded"
                  className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                >
                  Taxe de sejour NON incluse
                </label>
                <p className="text-xs text-muted-foreground">
                  Cochez si la taxe de sejour n'est pas incluse. L'acheteur devra la payer sur place.
                </p>
              </div>
            </div>

            {formData.hotelDetails.touristTaxNotIncluded && (() => {
              const guests = parseInt(formData.hotelDetails.guests) || 0;
              const taxPerPerson = parseFloat(formData.hotelDetails.touristTaxPerPerson) || 0;
              const nights = formData.hotelDetails.checkInDate && formData.hotelDetails.checkOutDate
                ? Math.ceil((formData.hotelDetails.checkOutDate.getTime() - formData.hotelDetails.checkInDate.getTime()) / (1000 * 60 * 60 * 24))
                : 0;
              const totalTax = taxPerPerson * guests * nights;

              return (
                <div className="ml-6 space-y-3 rounded-md bg-amber-500/10 p-3">
                  <div>
                    <Label htmlFor="touristTaxPerPerson" className="text-sm">
                      Montant de la taxe de sejour par personne / par nuit
                    </Label>
                    <div className="relative mt-1.5">
                      <Input
                        id="touristTaxPerPerson"
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="Ex: 2.50"
                        value={formData.hotelDetails.touristTaxPerPerson}
                        onChange={(e) => updateHotelDetails({ touristTaxPerPerson: e.target.value })}
                        className="pr-8"
                        data-testid="input-tourist-tax-per-person"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                        EUR
                      </span>
                    </div>
                  </div>
                  
                  {taxPerPerson > 0 && guests > 0 && nights > 0 && (
                    <div className="space-y-1 text-sm border-t border-amber-500/20 pt-2">
                      <div className="flex items-center justify-between text-muted-foreground">
                        <span>Calcul :</span>
                        <span>{taxPerPerson.toFixed(2)} EUR x {guests} pers. x {nights} nuit{nights > 1 ? "s" : ""}</span>
                      </div>
                      <div className="flex items-center justify-between font-medium">
                        <span>Total taxe de sejour :</span>
                        <span>{totalTax.toFixed(2)} EUR</span>
                      </div>
                    </div>
                  )}

                  {(!formData.hotelDetails.checkInDate || !formData.hotelDetails.checkOutDate) && (
                    <p className="text-xs text-amber-600 dark:text-amber-400">
                      Veuillez selectionner les dates d'arrivee et de depart pour calculer le total.
                    </p>
                  )}
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );

  const renderActivityForm = () => (
    <div className="space-y-6">
      <div>
        <Label htmlFor="activityName">Nom de l'activité</Label>
        <Input
          id="activityName"
          placeholder="Ex: Visite guidée du Louvre, Safari..."
          value={formData.activityDetails.activityName}
          onChange={(e) => updateActivityDetails({ activityName: e.target.value })}
          className="mt-2"
          data-testid="input-activity-name"
        />
      </div>

      <div>
        <Label htmlFor="activityLocation">Lieu</Label>
        <div className="mt-2">
          <LocationAutocomplete
            id="activityLocation"
            placeholder="Ex: Paris, France"
            value={formData.activityDetails.location}
            onChange={(value) => updateActivityDetails({ location: value })}
            data-testid="input-activity-location"
          />
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <Label>Date de l'activité</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  "mt-2 w-full justify-start text-left font-normal",
                  !formData.activityDetails.activityDate && "text-muted-foreground"
                )}
                data-testid="button-activity-date"
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                {formData.activityDetails.activityDate
                  ? format(formData.activityDetails.activityDate, "PPP", { locale: fr })
                  : "Sélectionner une date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={formData.activityDetails.activityDate}
                onSelect={(date) => updateActivityDetails({ activityDate: date })}
                disabled={(date) => date < new Date()}
                initialFocus
              />
            </PopoverContent>
          </Popover>
        </div>
        <div>
          <Label htmlFor="activityTime" className="flex items-center gap-2">
            Heure de l'activité
            <Badge variant="destructive" className="text-xs">Obligatoire</Badge>
          </Label>
          <div className="relative mt-2">
            <Clock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="activityTime"
              type="time"
              value={formData.activityDetails.activityTime}
              onChange={(e) => updateActivityDetails({ activityTime: e.target.value })}
              className="pl-10"
              data-testid="input-activity-time"
            />
          </div>
          {!formData.activityDetails.activityTime && (
            <p className="mt-1 text-sm text-amber-600 dark:text-amber-400 flex items-center gap-1">
              <AlertCircle className="h-4 w-4" />
              L'heure est obligatoire pour les activités
            </p>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label>Durée</Label>
          <Select 
            value={activityDurations.some(d => d.value === formData.activityDetails.duration) ? formData.activityDetails.duration : (customDuration ? "other" : formData.activityDetails.duration)} 
            onValueChange={(value) => {
              if (value === "other") {
                setCustomDuration("");
                updateActivityDetails({ duration: "other" });
              } else {
                setCustomDuration("");
                updateActivityDetails({ duration: value });
              }
            }}
          >
            <SelectTrigger className="mt-2" data-testid="select-duration">
              <SelectValue placeholder="Sélectionner une durée" />
            </SelectTrigger>
            <SelectContent>
              {activityDurations.map((d) => (
                <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          {(formData.activityDetails.duration === "other" || (customDuration && !activityDurations.some(d => d.value === formData.activityDetails.duration))) && (
            <div className="mt-2">
              <Input
                placeholder="Ex: 2h30, 5 heures, etc."
                value={customDuration || (formData.activityDetails.duration !== "other" ? formData.activityDetails.duration : "")}
                onChange={(e) => {
                  setCustomDuration(e.target.value);
                  updateActivityDetails({ duration: e.target.value || "other" });
                }}
                data-testid="input-custom-duration"
              />
              <p className="mt-1 text-xs text-muted-foreground">
                Précisez la durée totale de l'activité
              </p>
            </div>
          )}
        </div>
        <div>
          <Label htmlFor="participants">Nombre de participants</Label>
          <div className="relative mt-2">
            <Users className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="participants"
              type="number"
              min="1"
              value={formData.activityDetails.participants}
              onChange={(e) => updateActivityDetails({ participants: e.target.value })}
              className="pl-10"
              data-testid="input-participants"
            />
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-8">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Étape {step} sur {totalSteps}</span>
          <span className="font-medium">{Math.round(progress)}%</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Que souhaitez-vous vendre ?</CardTitle>
            <CardDescription>
              Sélectionnez le type de réservation que vous voulez revendre
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-3">
              {travelTypes.map((type) => (
                <button
                  key={type.id}
                  onClick={() => updateForm({ type: type.id })}
                  className={`flex flex-col items-center gap-3 rounded-xl border-2 p-6 text-center transition-all ${type.color} ${
                    formData.type === type.id
                      ? "border-primary ring-2 ring-primary ring-offset-2"
                      : ""
                  }`}
                  data-testid={`button-select-type-${type.id}`}
                >
                  <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-background shadow-sm">
                    <type.icon className="h-7 w-7" />
                  </div>
                  <div>
                    <h3 className="font-semibold">{type.label}</h3>
                    <p className="text-sm text-muted-foreground">{type.description}</p>
                  </div>
                  {formData.type === type.id && (
                    <Badge className="bg-primary">
                      <Check className="mr-1 h-3 w-3" />
                      Sélectionné
                    </Badge>
                  )}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {step === 2 && (
        <Card>
          <CardHeader>
            <CardTitle>
              {formData.type === "flight" && "Détails de votre vol"}
              {formData.type === "hotel" && "Détails de votre hébergement"}
              {formData.type === "activity" && "Détails de votre activité"}
            </CardTitle>
            <CardDescription>
              Renseignez les informations de votre réservation
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {formData.type === "flight" && renderFlightForm()}
            {formData.type === "hotel" && renderHotelForm()}
            {formData.type === "activity" && renderActivityForm()}

            <div>
              <Label htmlFor="description">Description complémentaire (optionnel)</Label>
              <Textarea
                id="description"
                placeholder="Ajoutez des détails sur votre réservation..."
                value={formData.description}
                onChange={(e) => updateForm({ description: e.target.value })}
                className="mt-2 min-h-[80px]"
                data-testid="input-listing-description"
              />
            </div>

            <div>
              <Label className="flex items-center gap-2">
                Photos de votre offre
                <Badge variant="destructive" className="text-xs">Obligatoire</Badge>
              </Label>
              <p className="mt-1 text-sm text-muted-foreground">
                Ajoutez jusqu'à 5 photos pour rendre votre annonce plus attractive (la première sera l'image principale)
              </p>
              
              {formData.images.length > 0 && (
                <div className="mt-3 grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {formData.images.map((img, index) => (
                    <div key={img.id} className="relative overflow-hidden rounded-lg aspect-[4/3]">
                      <img
                        src={img.preview}
                        alt={`Photo ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                      {index === 0 && (
                        <Badge className="absolute left-2 top-2 text-xs">Principale</Badge>
                      )}
                      <Button
                        size="icon"
                        variant="secondary"
                        className="absolute right-2 top-2 h-7 w-7"
                        onClick={() => {
                          updateForm({ 
                            images: formData.images.filter(i => i.id !== img.id)
                          });
                        }}
                        data-testid={`button-remove-image-${index}`}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              
              {formData.images.length < 5 && (
                <div className="relative mt-3 flex h-32 cursor-pointer items-center justify-center rounded-lg border-2 border-dashed transition-colors hover:border-primary/50">
                  <div className="text-center">
                    <ImagePlus className="mx-auto h-8 w-8 text-muted-foreground" />
                    <p className="mt-1 text-sm text-muted-foreground">
                      {formData.images.length === 0 ? "Ajouter des photos" : "Ajouter une autre photo"}
                    </p>
                    <p className="text-xs text-muted-foreground">JPG, PNG ou WebP (max 5MB)</p>
                  </div>
                  <input
                    type="file"
                    className="absolute inset-0 cursor-pointer opacity-0"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={(e) => {
                      const files = Array.from(e.target.files || []);
                      const remainingSlots = 5 - formData.images.length;
                      const filesToAdd = files.slice(0, remainingSlots);
                      
                      filesToAdd.forEach(file => {
                        const reader = new FileReader();
                        reader.onload = (ev) => {
                          const newImage: ImageFile = {
                            file,
                            preview: ev.target?.result as string,
                            id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
                          };
                          setFormData(prev => ({
                            ...prev,
                            images: [...prev.images, newImage]
                          }));
                        };
                        reader.readAsDataURL(file);
                      });
                      e.target.value = "";
                    }}
                    data-testid="input-listing-images"
                  />
                </div>
              )}
              
              {formData.images.length === 0 && (
                <p className="mt-2 text-sm text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <AlertCircle className="h-4 w-4" />
                  Au moins une photo est obligatoire pour publier votre annonce
                </p>
              )}
              
              {formData.images.length > 0 && (
                <p className="mt-2 text-sm text-muted-foreground">
                  {formData.images.length}/5 photo{formData.images.length > 1 ? "s" : ""} ajoutée{formData.images.length > 1 ? "s" : ""}
                </p>
              )}
            </div>

            <div>
              <Label className="flex items-center gap-2">
                Justificatif de réservation
                <Badge variant="destructive" className="text-xs">Obligatoire</Badge>
              </Label>
              <p className="mt-1 text-sm text-muted-foreground">
                Uploadez une preuve de votre réservation (confirmation de paiement, billet, etc.) pour validation par notre équipe.
              </p>
              <div className={cn(
                "relative mt-2 flex items-center justify-center rounded-lg border-2 border-dashed p-8 transition-colors",
                formData.file ? "border-primary/50 bg-primary/5" : "hover:border-primary/30"
              )}>
                <div className="text-center">
                  {formData.file ? (
                    <div className="flex flex-col items-center gap-2">
                      <FileText className="h-8 w-8 text-primary" />
                      <span className="font-medium">{formData.file.name}</span>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          updateForm({ file: null });
                        }}
                        data-testid="button-remove-file"
                      >
                        <X className="h-4 w-4 mr-1" />
                        Supprimer
                      </Button>
                    </div>
                  ) : (
                    <>
                      <Upload className="mx-auto h-10 w-10 text-muted-foreground" />
                      <p className="mt-2 text-sm text-muted-foreground">
                        Glissez votre fichier ici ou cliquez pour parcourir
                      </p>
                      <p className="text-xs text-muted-foreground">PDF, PNG ou JPG (max 10MB)</p>
                    </>
                  )}
                </div>
                <input
                  type="file"
                  className="absolute inset-0 cursor-pointer opacity-0"
                  accept=".pdf,.png,.jpg,.jpeg"
                  onChange={(e) => updateForm({ file: e.target.files?.[0] || null })}
                  data-testid="input-listing-file"
                />
              </div>
              {!formData.file && (
                <p className="mt-2 text-sm text-amber-600 dark:text-amber-400 flex items-center gap-1">
                  <AlertCircle className="h-4 w-4" />
                  Ce document est nécessaire pour la validation de votre annonce
                </p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle>Fixez votre prix</CardTitle>
            <CardDescription>
              Définissez le prix de vente de votre réservation
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label htmlFor="originalPrice">Prix d'achat original</Label>
              <div className="relative mt-2">
                <Input
                  id="originalPrice"
                  type="number"
                  placeholder="0"
                  value={formData.originalPrice}
                  onChange={(e) => updateForm({ originalPrice: e.target.value })}
                  className="pr-8"
                  data-testid="input-original-price"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">€</span>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="sellingPrice">Prix de vente souhaité</Label>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={suggestPrice}
                  className="gap-1 text-primary"
                  disabled={!formData.originalPrice}
                  data-testid="button-suggest-price"
                >
                  <Sparkles className="h-4 w-4" />
                  Suggestion IA
                </Button>
              </div>
              <div className="relative mt-2">
                <Input
                  id="sellingPrice"
                  type="number"
                  placeholder="0"
                  value={formData.sellingPrice}
                  onChange={(e) => updateForm({ sellingPrice: e.target.value })}
                  className="pr-8"
                  data-testid="input-selling-price"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">€</span>
              </div>
              {formData.originalPrice && formData.sellingPrice && 
               parseFloat(formData.sellingPrice) > parseFloat(formData.originalPrice) && (
                <p className="mt-2 text-sm text-muted-foreground">
                  Prix supérieur au prix d'origine (cas exceptionnel accepté)
                </p>
              )}
            </div>

            {formData.sellingPrice && parseFloat(formData.sellingPrice) > 0 && (
              <Card className="border-primary/20 bg-primary/5">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <Info className="h-5 w-5 shrink-0 text-primary" />
                    <div className="space-y-2 text-sm">
                      <p className="font-medium">Récapitulatif des frais</p>
                      <div className="space-y-1 text-muted-foreground">
                        <div className="flex justify-between">
                          <span>Prix de vente</span>
                          <span>{parseFloat(formData.sellingPrice).toLocaleString("fr-FR")} €</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Commission plateforme (20%)</span>
                          <span>-{(parseFloat(formData.sellingPrice) * 0.20).toFixed(2)} €</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Frais vendeur (5%)</span>
                          <span>-{(parseFloat(formData.sellingPrice) * 0.05).toFixed(2)} €</span>
                        </div>
                        <div className="flex justify-between border-t pt-1 font-medium text-foreground">
                          <span>Vous recevez</span>
                          <span className="text-primary">
                            {(parseFloat(formData.sellingPrice) * 0.75).toFixed(2)} €
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </CardContent>
        </Card>
      )}

      {step === 4 && (
        <Card>
          <CardHeader>
            <CardTitle>Vérifiez votre annonce</CardTitle>
            <CardDescription>
              Assurez-vous que toutes les informations sont correctes avant de publier
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {formData.imagePreview && (
              <div className="overflow-hidden rounded-lg">
                <img
                  src={formData.imagePreview}
                  alt="Aperçu de l'annonce"
                  className="h-48 w-full object-cover"
                />
              </div>
            )}
            <div className="rounded-lg bg-muted/50 p-4">
              <div className="mb-4 flex items-center gap-3 flex-wrap">
                {formData.type && (
                  <Badge variant="secondary" className="text-sm">
                    {travelTypes.find((t) => t.id === formData.type)?.label}
                  </Badge>
                )}
                {calculateDiscount() > 0 && (
                  <Badge className="bg-green-500 text-white">
                    -{calculateDiscount()}%
                  </Badge>
                )}
                {formData.image && (
                  <Badge variant="outline" className="text-sm">
                    <ImagePlus className="mr-1 h-3 w-3" />
                    Photo ajoutée
                  </Badge>
                )}
              </div>
              <h3 className="mb-2 text-lg font-semibold">{buildTitle() || formData.title}</h3>
              <p className="mb-4 text-muted-foreground">{buildDestination()} - {buildTravelDate()}</p>
              {formData.description && (
                <p className="mb-4 text-sm">{formData.description}</p>
              )}
              <div className="flex items-baseline gap-2">
                <span className="text-sm text-muted-foreground line-through">
                  {parseFloat(formData.originalPrice).toLocaleString("fr-FR")} €
                </span>
                <span className="text-2xl font-bold text-primary">
                  {parseFloat(formData.sellingPrice).toLocaleString("fr-FR")} €
                </span>
              </div>
            </div>

            {formData.file && (
              <Card className="border-primary/20 bg-primary/5">
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    <FileText className="h-5 w-5 shrink-0 text-primary" />
                    <div className="text-sm">
                      <p className="font-medium">
                        Justificatif: {formData.file.name}
                      </p>
                      <p className="text-muted-foreground">
                        Ce document sera examiné par notre équipe avant publication.
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}

            <Card className="border-amber-500/20 bg-amber-500/5">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Clock className="h-5 w-5 shrink-0 text-amber-600" />
                  <div className="text-sm">
                    <p className="font-medium text-amber-700 dark:text-amber-400">
                      En attente de validation
                    </p>
                    <p className="text-muted-foreground">
                      Après soumission, votre annonce sera examinée par notre équipe. 
                      Vous recevrez une notification dès qu'elle sera approuvée et visible par les acheteurs.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </CardContent>
        </Card>
      )}

      <div className="mt-6 flex justify-between">
        {step > 1 ? (
          <Button 
            variant="outline" 
            onClick={() => setStep(step - 1)} 
            disabled={createListingMutation.isPending}
            data-testid="button-prev-step"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Précédent
          </Button>
        ) : (
          <div />
        )}
        
        {step < totalSteps ? (
          <Button
            onClick={() => setStep(step + 1)}
            disabled={!canProceed()}
            data-testid="button-next-step"
          >
            Suivant
            <ArrowRight className="ml-2 h-4 w-4" />
          </Button>
        ) : (
          <Button 
            onClick={handleSubmit} 
            disabled={createListingMutation.isPending}
            data-testid="button-publish"
          >
            {createListingMutation.isPending ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Envoi en cours...
              </>
            ) : (
              <>
                <Check className="mr-2 h-4 w-4" />
                Soumettre pour validation
              </>
            )}
          </Button>
        )}
      </div>

      <RatingPopup
        open={showRatingPopup}
        onOpenChange={setShowRatingPopup}
        type="listing_published"
        targetId={createdListingId || undefined}
        targetType="listing"
        onComplete={() => {
          if (createdListingId) {
            navigate(`/listing/${createdListingId}`);
          }
        }}
      />
    </div>
  );
}
