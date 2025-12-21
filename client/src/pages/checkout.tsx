import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { loadStripe } from "@stripe/stripe-js";
import { Elements, PaymentElement, useStripe, useElements } from "@stripe/react-stripe-js";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Plane, Building2, Compass, MapPin, Calendar, Shield, 
  ChevronLeft, Check, Lock, AlertCircle, Loader2
} from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import type { Listing, User } from "@shared/schema";

const typeIcons = {
  flight: Plane,
  hotel: Building2,
  activity: Compass,
};

const typeLabels = {
  flight: "Vol",
  hotel: "Hôtel",
  activity: "Activité",
};

interface ListingWithSeller extends Listing {
  seller?: User;
}

interface FeesResponse {
  sellingPrice: number;
  platformFee: number;
  sellerFee: number;
  buyerFee: number;
  totalBuyerAmount: number;
  sellerReceives: number;
}

interface PaymentIntentResponse {
  clientSecret: string;
  paymentIntentId: string;
  fees: FeesResponse;
}

interface StripeConfig {
  publishableKey: string;
}

function CheckoutForm({ 
  listing, 
  fees, 
  paymentIntentId,
  onSuccess 
}: { 
  listing: ListingWithSeller;
  fees: FeesResponse;
  paymentIntentId: string;
  onSuccess: () => void;
}) {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const confirmPaymentMutation = useMutation({
    mutationFn: async (paymentIntentId: string) => {
      const response = await apiRequest("POST", "/api/checkout/confirm", {
        paymentIntentId,
      });
      return response.json();
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/checkout/success`,
      },
      redirect: "if_required",
    });

    if (error) {
      setErrorMessage(error.message || "Une erreur est survenue lors du paiement");
      setIsProcessing(false);
    } else if (paymentIntent && (paymentIntent.status === "succeeded" || paymentIntent.status === "requires_capture")) {
      // For manual capture (escrow), status will be "requires_capture" after confirmation
      // For automatic capture, status will be "succeeded"
      try {
        await confirmPaymentMutation.mutateAsync(paymentIntentId);
        toast({
          title: "Paiement autorisé",
          description: "Votre achat a été confirmé ! Les fonds seront libérés après validation du transfert.",
        });
        onSuccess();
      } catch (confirmError: any) {
        setErrorMessage(confirmError.message || "Erreur lors de la confirmation. Veuillez contacter le support.");
        setIsProcessing(false);
        toast({
          title: "Erreur de confirmation",
          description: "Le paiement a été autorisé mais la confirmation a échoué. Veuillez contacter le support.",
          variant: "destructive",
        });
      }
    } else {
      setIsProcessing(false);
    }
  };

  const sellingPrice = parseFloat(listing.sellingPrice);
  const originalPrice = parseFloat(listing.originalPrice);
  const discount = Math.round((1 - sellingPrice / originalPrice) * 100);
  const TypeIcon = typeIcons[listing.type as keyof typeof typeIcons] || Plane;
  const typeLabel = typeLabels[listing.type as keyof typeof typeLabels] || "Voyage";

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid gap-8 lg:grid-cols-2">
        <div>
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Lock className="h-5 w-5 text-primary" />
                Paiement sécurisé
              </CardTitle>
            </CardHeader>
            <CardContent>
              <PaymentElement 
                options={{
                  layout: "tabs",
                }}
              />

              {errorMessage && (
                <div className="mt-4 flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>{errorMessage}</p>
                </div>
              )}

              <Button
                type="submit"
                className="mt-6 w-full gap-2"
                size="lg"
                disabled={!stripe || isProcessing}
                data-testid="button-pay"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" />
                    Traitement en cours...
                  </>
                ) : (
                  <>
                    <Lock className="h-5 w-5" />
                    Payer {fees.totalBuyerAmount.toFixed(2)} €
                  </>
                )}
              </Button>

              <div className="mt-4 flex items-center justify-center gap-2 text-sm text-muted-foreground">
                <Shield className="h-4 w-4" />
                Paiement sécurisé par Stripe
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-start gap-2 text-sm text-muted-foreground">
                <Shield className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                <div>
                  <p className="font-medium text-foreground">Protection acheteur</p>
                  <p>Vos fonds sont conservés en sécurité jusqu'à la confirmation de la réception de votre réservation.</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card className="sticky top-24">
            <CardHeader>
              <CardTitle>Récapitulatif</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4">
                <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-lg bg-muted">
                  <Badge className="absolute left-2 top-2 bg-primary text-xs">
                    <TypeIcon className="mr-1 h-3 w-3" />
                    {typeLabel}
                  </Badge>
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold" data-testid="text-checkout-title">{listing.title}</h3>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3 w-3" />
                      {listing.destination}
                    </span>
                    <span className="flex items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {listing.travelDate}
                    </span>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Prix de vente</span>
                  <span>{fees.sellingPrice.toLocaleString("fr-FR")} €</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Frais de service (5%)</span>
                  <span>{fees.buyerFee.toFixed(2)} €</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-green-600">
                    <span>Économie par rapport au prix initial</span>
                    <span>-{(originalPrice - sellingPrice).toLocaleString("fr-FR")} €</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between text-base font-semibold">
                  <span>Total à payer</span>
                  <span className="text-primary" data-testid="text-checkout-total">
                    {fees.totalBuyerAmount.toFixed(2)} €
                  </span>
                </div>
              </div>

              {discount > 0 && (
                <div className="rounded-lg bg-green-500/10 p-3 text-sm text-green-600 dark:text-green-400">
                  <Check className="mb-1 inline h-4 w-4" /> Vous économisez{" "}
                  <span className="font-bold">{discount}%</span> par rapport au prix original
                </div>
              )}

              {listing.seller && (
                <>
                  <Separator />
                  <div className="text-sm">
                    <span className="text-muted-foreground">Vendu par : </span>
                    <span className="font-medium">{listing.seller.name || "Vendeur"}</span>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}

export default function CheckoutPage() {
  const [, params] = useRoute("/checkout/:listingId");
  const [, navigate] = useLocation();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { toast } = useToast();
  
  const listingId = params?.listingId;

  const [stripePromise, setStripePromise] = useState<ReturnType<typeof loadStripe> | null>(null);

  const { data: stripeConfig } = useQuery<StripeConfig>({
    queryKey: ["/api/stripe/config"],
  });

  useEffect(() => {
    if (stripeConfig?.publishableKey) {
      setStripePromise(loadStripe(stripeConfig.publishableKey));
    }
  }, [stripeConfig]);

  const { data: listing, isLoading: listingLoading } = useQuery<ListingWithSeller>({
    queryKey: ["/api/listings", listingId],
    queryFn: async () => {
      const response = await fetch(`/api/listings/${listingId}`);
      if (!response.ok) throw new Error("Failed to fetch listing");
      return response.json();
    },
    enabled: !!listingId,
  });

  const { 
    data: paymentIntent, 
    isLoading: paymentLoading,
    error: paymentError,
  } = useQuery<PaymentIntentResponse>({
    queryKey: ["/api/checkout/create-connect-payment-intent", listingId],
    queryFn: async () => {
      const response = await apiRequest("POST", "/api/checkout/create-connect-payment-intent", {
        listingId,
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Failed to create payment");
      }
      return response.json();
    },
    enabled: !!listingId && isAuthenticated,
    retry: false,
  });

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      toast({
        title: "Connexion requise",
        description: "Veuillez vous connecter pour effectuer un achat",
      });
      window.location.href = "/api/login";
    }
  }, [authLoading, isAuthenticated, toast]);

  const handleSuccess = () => {
    navigate("/checkout/success");
  };

  const isLoading = authLoading || listingLoading || paymentLoading || !stripePromise;

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1 bg-muted/30">
          <div className="container mx-auto max-w-5xl px-4 py-8">
            <Skeleton className="mb-4 h-10 w-48" />
            <div className="grid gap-8 lg:grid-cols-2">
              <div>
                <Skeleton className="mb-6 h-80 rounded-lg" />
                <Skeleton className="h-24 rounded-lg" />
              </div>
              <div>
                <Skeleton className="h-96 rounded-lg" />
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (paymentError) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1 bg-muted/30">
          <div className="container mx-auto max-w-5xl px-4 py-16 text-center">
            <AlertCircle className="mx-auto mb-4 h-12 w-12 text-destructive" />
            <h1 className="mb-2 text-2xl font-bold">Erreur de paiement</h1>
            <p className="mb-6 text-muted-foreground">
              {(paymentError as Error).message || "Impossible de préparer le paiement"}
            </p>
            <Link href={`/listing/${listingId}`}>
              <Button>Retour à l'annonce</Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!listing || !paymentIntent) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1 bg-muted/30">
          <div className="container mx-auto max-w-5xl px-4 py-16 text-center">
            <AlertCircle className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <h1 className="mb-2 text-2xl font-bold">Annonce non trouvée</h1>
            <p className="mb-6 text-muted-foreground">
              Cette annonce n'existe plus ou n'est plus disponible.
            </p>
            <Link href="/search">
              <Button>Retour aux recherches</Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 bg-muted/30">
        <div className="container mx-auto max-w-5xl px-4 py-8">
          <Link href={`/listing/${listingId}`}>
            <Button variant="ghost" className="mb-6 gap-2" data-testid="button-back-to-listing">
              <ChevronLeft className="h-5 w-5" />
              Retour à l'annonce
            </Button>
          </Link>

          <h1 className="mb-8 font-serif text-2xl font-bold sm:text-3xl">
            Finaliser votre achat
          </h1>

          {stripePromise && paymentIntent.clientSecret && (
            <Elements
              stripe={stripePromise}
              options={{
                clientSecret: paymentIntent.clientSecret,
                appearance: {
                  theme: "stripe",
                  variables: {
                    colorPrimary: "#0F766E",
                    borderRadius: "8px",
                  },
                },
              }}
            >
              <CheckoutForm
                listing={listing}
                fees={paymentIntent.fees}
                paymentIntentId={paymentIntent.paymentIntentId}
                onSuccess={handleSuccess}
              />
            </Elements>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
