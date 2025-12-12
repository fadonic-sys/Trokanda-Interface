import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { 
  Plane, Building2, Compass, Upload, FileText, 
  ArrowRight, ArrowLeft, Check, Sparkles, Info, AlertCircle, Loader2, ImagePlus, X
} from "lucide-react";

type ListingType = "flight" | "hotel" | "activity" | null;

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

export function CreateListingForm() {
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { isAuthenticated } = useAuth();
  const [step, setStep] = useState(1);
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
  });
  const [isUploadingImage, setIsUploadingImage] = useState(false);

  const createListingMutation = useMutation({
    mutationFn: async (data: FormData) => {
      let imageUrl: string | undefined;
      
      // Upload image if provided
      if (data.image) {
        const imageFormData = new window.FormData();
        imageFormData.append("image", data.image);
        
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
      }
      
      const response = await apiRequest("POST", "/api/listings", {
        type: data.type,
        title: data.title,
        description: data.description || "",
        destination: data.destination,
        travelDate: data.date,
        originalPrice: parseFloat(data.originalPrice),
        sellingPrice: parseFloat(data.sellingPrice),
        imageUrl,
      });
      return response.json();
    },
    onSuccess: (listing) => {
      queryClient.invalidateQueries({ queryKey: ["/api/listings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/my-listings"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard/stats"] });
      toast({
        title: "Annonce publiée",
        description: "Votre annonce est maintenant visible par tous les acheteurs.",
      });
      navigate(`/listing/${listing.id}`);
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

  const canProceed = () => {
    switch (step) {
      case 1:
        return formData.type !== null;
      case 2:
        return formData.title && formData.destination && formData.date;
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
            <CardTitle>Détails de votre annonce</CardTitle>
            <CardDescription>
              Décrivez votre réservation pour attirer les acheteurs
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label htmlFor="title">Titre de l'annonce</Label>
              <Input
                id="title"
                placeholder="Ex: Vol Paris → Tokyo - Classe Affaires"
                value={formData.title}
                onChange={(e) => updateForm({ title: e.target.value })}
                className="mt-2"
                data-testid="input-listing-title"
              />
            </div>

            <div>
              <Label htmlFor="destination">Destination</Label>
              <Input
                id="destination"
                placeholder="Ex: Tokyo, Japon"
                value={formData.destination}
                onChange={(e) => updateForm({ destination: e.target.value })}
                className="mt-2"
                data-testid="input-listing-destination"
              />
            </div>

            <div>
              <Label htmlFor="date">Date(s) de voyage</Label>
              <Input
                id="date"
                placeholder="Ex: 15-22 Mars 2025"
                value={formData.date}
                onChange={(e) => updateForm({ date: e.target.value })}
                className="mt-2"
                data-testid="input-listing-date"
              />
            </div>

            <div>
              <Label htmlFor="description">Description (optionnel)</Label>
              <Textarea
                id="description"
                placeholder="Décrivez les détails de votre réservation..."
                value={formData.description}
                onChange={(e) => updateForm({ description: e.target.value })}
                className="mt-2 min-h-[100px]"
                data-testid="input-listing-description"
              />
            </div>

            <div>
              <Label>Photo de votre offre (optionnel)</Label>
              <p className="mt-1 text-sm text-muted-foreground">
                Ajoutez une photo pour rendre votre annonce plus attractive
              </p>
              <div className="relative mt-2">
                {formData.imagePreview ? (
                  <div className="relative overflow-hidden rounded-lg">
                    <img
                      src={formData.imagePreview}
                      alt="Aperçu"
                      className="h-48 w-full object-cover"
                    />
                    <Button
                      size="icon"
                      variant="secondary"
                      className="absolute right-2 top-2"
                      onClick={() => {
                        updateForm({ image: null, imagePreview: null });
                      }}
                      data-testid="button-remove-image"
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                ) : (
                  <div className="relative flex h-48 cursor-pointer items-center justify-center rounded-lg border-2 border-dashed transition-colors hover:border-primary/50">
                    <div className="text-center">
                      <ImagePlus className="mx-auto h-10 w-10 text-muted-foreground" />
                      <p className="mt-2 text-sm text-muted-foreground">
                        Cliquez ou glissez une image
                      </p>
                      <p className="text-xs text-muted-foreground">JPG, PNG ou WebP (max 5MB)</p>
                    </div>
                    <input
                      type="file"
                      className="absolute inset-0 cursor-pointer opacity-0"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (ev) => {
                            updateForm({ 
                              image: file, 
                              imagePreview: ev.target?.result as string 
                            });
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      data-testid="input-listing-image"
                    />
                  </div>
                )}
              </div>
            </div>

            <div>
              <Label>Justificatif de réservation (optionnel)</Label>
              <div className="relative mt-2 flex items-center justify-center rounded-lg border-2 border-dashed p-8">
                <div className="text-center">
                  {formData.file ? (
                    <div className="flex items-center gap-2">
                      <FileText className="h-8 w-8 text-primary" />
                      <span className="font-medium">{formData.file.name}</span>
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
                          <span>Frais vendeur (5%)</span>
                          <span>-{(parseFloat(formData.sellingPrice) * 0.05).toFixed(2)} €</span>
                        </div>
                        <div className="flex justify-between border-t pt-1 font-medium text-foreground">
                          <span>Vous recevez</span>
                          <span className="text-primary">
                            {(parseFloat(formData.sellingPrice) * 0.95).toFixed(2)} €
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
              <h3 className="mb-2 text-lg font-semibold">{formData.title}</h3>
              <p className="mb-4 text-muted-foreground">{formData.destination} - {formData.date}</p>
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

            <Card className="border-green-500/20 bg-green-500/5">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <Check className="h-5 w-5 shrink-0 text-green-600" />
                  <div className="text-sm">
                    <p className="font-medium text-green-700 dark:text-green-400">
                      Prêt à publier
                    </p>
                    <p className="text-muted-foreground">
                      Votre annonce sera visible immédiatement par tous les acheteurs potentiels.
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
                Publication...
              </>
            ) : (
              <>
                <Check className="mr-2 h-4 w-4" />
                Publier l'annonce
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
