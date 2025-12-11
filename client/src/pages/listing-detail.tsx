import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { 
  Plane, MapPin, Calendar, Clock, Shield, MessageCircle, 
  Heart, Share2, ChevronLeft, Check, Info, CreditCard 
} from "lucide-react";
import { Link } from "wouter";
import flightImage from "@assets/generated_images/airplane_window_sunset_view.png";

// todo: remove mock functionality
const mockListing = {
  id: "1",
  type: "flight" as const,
  title: "Vol Paris CDG → Bali Denpasar - Classe Affaires",
  destination: "Bali, Indonésie",
  imageUrl: flightImage,
  originalPrice: 2400,
  sellingPrice: 1450,
  date: "15-22 Mars 2025",
  description: "Billet classe affaires pour Bali avec Singapore Airlines. Vol avec escale à Singapour. Bagages inclus (2x23kg). Modifiable gratuitement jusqu'à 48h avant le départ. Repas gastronomique inclus.",
  seller: { 
    name: "Marie D.",
    memberSince: "Janvier 2024",
    rating: 4.8,
    salesCount: 12,
  },
  details: {
    airline: "Singapore Airlines",
    flightNumber: "SQ333",
    departure: "Paris CDG, Terminal 2E",
    arrival: "Denpasar, Terminal International",
    departureTime: "14:30",
    arrivalTime: "08:45 (+1)",
    class: "Affaires",
    baggage: "2 x 23kg + 1 cabine",
  },
};

export default function ListingDetailPage() {
  const [isFavorite, setIsFavorite] = useState(false);
  const [isPurchaseDialogOpen, setIsPurchaseDialogOpen] = useState(false);

  const discount = Math.round((1 - mockListing.sellingPrice / mockListing.originalPrice) * 100);
  const buyerFee = mockListing.sellingPrice * 0.05;
  const totalPrice = mockListing.sellingPrice + buyerFee;

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 bg-muted/30">
        <div className="container mx-auto max-w-7xl px-4 py-8">
          <Link href="/search">
            <Button variant="ghost" className="mb-4 gap-2" data-testid="button-back">
              <ChevronLeft className="h-5 w-5" />
              Retour aux résultats
            </Button>
          </Link>

          <div className="grid gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <div className="relative mb-6 overflow-hidden rounded-xl">
                <img
                  src={mockListing.imageUrl}
                  alt={mockListing.title}
                  className="aspect-video w-full object-cover"
                />
                <div className="absolute left-4 top-4 flex gap-2">
                  <Badge className="bg-primary">
                    <Plane className="mr-1 h-3 w-3" />
                    Vol
                  </Badge>
                  <Badge className="bg-green-500 text-white">
                    -{discount}%
                  </Badge>
                </div>
                <div className="absolute right-4 top-4 flex gap-2">
                  <Button
                    size="icon"
                    variant="secondary"
                    className="bg-white/90 backdrop-blur-sm"
                    onClick={() => setIsFavorite(!isFavorite)}
                    data-testid="button-favorite"
                  >
                    <Heart className={`h-5 w-5 ${isFavorite ? "fill-red-500 text-red-500" : ""}`} />
                  </Button>
                  <Button
                    size="icon"
                    variant="secondary"
                    className="bg-white/90 backdrop-blur-sm"
                    data-testid="button-share"
                  >
                    <Share2 className="h-5 w-5" />
                  </Button>
                </div>
              </div>

              <div className="mb-6">
                <h1 className="mb-2 font-serif text-2xl font-bold sm:text-3xl">
                  {mockListing.title}
                </h1>
                <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {mockListing.destination}
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    {mockListing.date}
                  </div>
                </div>
              </div>

              <Card className="mb-6">
                <CardHeader>
                  <CardTitle className="text-lg">Description</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground">{mockListing.description}</p>
                </CardContent>
              </Card>

              <Card className="mb-6">
                <CardHeader>
                  <CardTitle className="text-lg">Détails du vol</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="flex items-center gap-3">
                      <Plane className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm text-muted-foreground">Compagnie</p>
                        <p className="font-medium">{mockListing.details.airline}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <Clock className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="text-sm text-muted-foreground">Numéro de vol</p>
                        <p className="font-medium">{mockListing.details.flightNumber}</p>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Départ</p>
                      <p className="font-medium">{mockListing.details.departure}</p>
                      <p className="text-sm text-primary">{mockListing.details.departureTime}</p>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Arrivée</p>
                      <p className="font-medium">{mockListing.details.arrival}</p>
                      <p className="text-sm text-primary">{mockListing.details.arrivalTime}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="h-5 w-5" />
                      <div>
                        <p className="text-sm text-muted-foreground">Classe</p>
                        <p className="font-medium">{mockListing.details.class}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="h-5 w-5" />
                      <div>
                        <p className="text-sm text-muted-foreground">Bagages</p>
                        <p className="font-medium">{mockListing.details.baggage}</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="lg:sticky lg:top-24 lg:self-start">
              <Card className="mb-6">
                <CardContent className="p-6">
                  <div className="mb-4 flex items-baseline gap-2">
                    <span className="text-sm text-muted-foreground line-through">
                      {mockListing.originalPrice.toLocaleString("fr-FR")} €
                    </span>
                    <span className="text-3xl font-bold text-primary">
                      {mockListing.sellingPrice.toLocaleString("fr-FR")} €
                    </span>
                  </div>

                  <div className="mb-4 rounded-lg bg-green-500/10 p-3 text-sm text-green-600 dark:text-green-400">
                    <Check className="mb-1 inline h-4 w-4" /> Économisez{" "}
                    <span className="font-bold">
                      {(mockListing.originalPrice - mockListing.sellingPrice).toLocaleString("fr-FR")} €
                    </span>
                  </div>

                  <div className="mb-6 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Prix de vente</span>
                      <span>{mockListing.sellingPrice.toLocaleString("fr-FR")} €</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Frais de service (5%)</span>
                      <span>{buyerFee.toFixed(2)} €</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between text-base font-semibold">
                      <span>Total</span>
                      <span className="text-primary">{totalPrice.toFixed(2)} €</span>
                    </div>
                  </div>

                  <Button
                    className="mb-4 w-full gap-2"
                    size="lg"
                    onClick={() => setIsPurchaseDialogOpen(true)}
                    data-testid="button-buy"
                  >
                    <CreditCard className="h-5 w-5" />
                    Acheter maintenant
                  </Button>

                  <Button variant="outline" className="w-full gap-2" data-testid="button-contact-seller">
                    <MessageCircle className="h-5 w-5" />
                    Contacter le vendeur
                  </Button>

                  <div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
                    <Shield className="h-4 w-4 text-primary" />
                    Paiement sécurisé par Stripe
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center gap-4">
                    <Avatar className="h-14 w-14">
                      <AvatarFallback>{mockListing.seller.name.charAt(0)}</AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-semibold">{mockListing.seller.name}</p>
                      <p className="text-sm text-muted-foreground">
                        Membre depuis {mockListing.seller.memberSince}
                      </p>
                    </div>
                  </div>
                  <Separator className="my-4" />
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Note</span>
                    <span className="font-medium">{mockListing.seller.rating}/5</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Ventes réalisées</span>
                    <span className="font-medium">{mockListing.seller.salesCount}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
      <Footer />

      <Dialog open={isPurchaseDialogOpen} onOpenChange={setIsPurchaseDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmer votre achat</DialogTitle>
            <DialogDescription>
              Vous êtes sur le point d'acheter ce voyage. Le paiement sera sécurisé par Stripe.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="rounded-lg bg-muted p-4">
              <h4 className="mb-2 font-semibold">{mockListing.title}</h4>
              <p className="text-sm text-muted-foreground">{mockListing.date}</p>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Prix</span>
                <span>{mockListing.sellingPrice.toLocaleString("fr-FR")} €</span>
              </div>
              <div className="flex justify-between">
                <span>Frais de service</span>
                <span>{buyerFee.toFixed(2)} €</span>
              </div>
              <Separator />
              <div className="flex justify-between font-semibold">
                <span>Total à payer</span>
                <span className="text-primary">{totalPrice.toFixed(2)} €</span>
              </div>
            </div>
            <div className="flex items-start gap-2 rounded-lg bg-blue-500/10 p-3 text-sm text-blue-600 dark:text-blue-400">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <p>
                Les fonds seront conservés en sécurité jusqu'à la validation du transfert de la réservation.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPurchaseDialogOpen(false)}>
              Annuler
            </Button>
            <Button onClick={() => console.log("Procéder au paiement")} data-testid="button-confirm-purchase">
              Confirmer et payer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
