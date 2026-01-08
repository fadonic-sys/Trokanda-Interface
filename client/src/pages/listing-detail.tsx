import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { 
  Plane, Building2, Compass, MapPin, Calendar, Shield, MessageCircle, 
  Heart, Share2, ChevronLeft, Check, CreditCard, AlertCircle, FileText, Star
} from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Listing, User } from "@shared/schema";
import flightImage from "@assets/generated_images/airplane_window_sunset_view.png";
import hotelImage from "@assets/generated_images/luxury_hotel_room_ocean.png";
import activityImage from "@assets/generated_images/adventure_kayaking_crystal_water.png";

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

const defaultImages = {
  flight: flightImage,
  hotel: hotelImage,
  activity: activityImage,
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

interface ListingDocument {
  id: string;
  listingId: string;
  documentType: string;
  filename: string;
  originalName: string;
  status: string;
  uploadedAt: string;
}

interface DocumentsResponse {
  documents: ListingDocument[];
}

interface SellerReview {
  id: string;
  rating: string;
  comment: string | null;
  reply: string | null;
  replyAt: string | null;
  createdAt: string;
  reviewerName: string;
  reviewerAvatar: string | null;
}

interface SellerReviewsResponse {
  reviews: SellerReview[];
  total: number;
  stats: {
    averageRating: number;
    totalReviews: number;
    distribution: Record<string, number>;
  };
}

export default function ListingDetailPage() {
  const [, params] = useRoute("/listing/:id");
  const [, navigate] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const [isFavorite, setIsFavorite] = useState(false);

  const listingId = params?.id;

  const { data: listing, isLoading } = useQuery<ListingWithSeller>({
    queryKey: ["/api/listings", listingId],
    queryFn: async () => {
      const response = await fetch(`/api/listings/${listingId}`);
      if (!response.ok) throw new Error("Failed to fetch listing");
      return response.json();
    },
    enabled: !!listingId,
  });

  const { data: fees } = useQuery<FeesResponse>({
    queryKey: ["/api/listings", listingId, "fees"],
    queryFn: async () => {
      const response = await fetch(`/api/listings/${listingId}/fees`);
      if (!response.ok) throw new Error("Failed to fetch fees");
      return response.json();
    },
    enabled: !!listingId,
  });

  const { data: favoriteStatus } = useQuery<{ isFavorite: boolean }>({
    queryKey: ["/api/favorites", listingId, "check"],
    queryFn: async () => {
      const response = await fetch(`/api/favorites/${listingId}/check`);
      if (!response.ok) return { isFavorite: false };
      return response.json();
    },
    enabled: !!listingId && isAuthenticated,
  });

  const { data: documentsData } = useQuery<DocumentsResponse>({
    queryKey: ["/api/listings", listingId, "documents"],
    queryFn: async () => {
      const response = await fetch(`/api/listings/${listingId}/documents`, {
        credentials: "include",
      });
      if (!response.ok) return { documents: [] };
      return response.json();
    },
    enabled: !!listingId && isAuthenticated,
  });

  const sellerId = listing?.sellerId;
  const { data: sellerReviewsData } = useQuery<SellerReviewsResponse>({
    queryKey: ["/api/sellers", sellerId, "reviews"],
    queryFn: async () => {
      const response = await fetch(`/api/sellers/${sellerId}/reviews?limit=5`);
      if (!response.ok) return { reviews: [], total: 0, stats: { averageRating: 0, totalReviews: 0, distribution: {} } };
      return response.json();
    },
    enabled: !!sellerId,
  });

  const toggleFavoriteMutation = useMutation({
    mutationFn: async () => {
      if (isFavorite) {
        await apiRequest("DELETE", `/api/favorites/${listingId}`);
      } else {
        await apiRequest("POST", `/api/favorites/${listingId}`);
      }
    },
    onSuccess: () => {
      setIsFavorite(!isFavorite);
      queryClient.invalidateQueries({ queryKey: ["/api/favorites"] });
    },
  });

  // Sync favorite status from API
  if (favoriteStatus && favoriteStatus.isFavorite !== isFavorite) {
    setIsFavorite(favoriteStatus.isFavorite);
  }

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1 bg-muted/30">
          <div className="container mx-auto max-w-7xl px-4 py-8">
            <Skeleton className="mb-4 h-10 w-48" />
            <div className="grid gap-8 lg:grid-cols-3">
              <div className="lg:col-span-2">
                <Skeleton className="mb-6 aspect-video w-full rounded-xl" />
                <Skeleton className="mb-2 h-8 w-3/4" />
                <Skeleton className="mb-6 h-4 w-1/2" />
                <Skeleton className="h-48 w-full rounded-lg" />
              </div>
              <div>
                <Skeleton className="mb-6 h-64 rounded-lg" />
                <Skeleton className="h-40 rounded-lg" />
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1 bg-muted/30">
          <div className="container mx-auto max-w-7xl px-4 py-16 text-center">
            <AlertCircle className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <h1 className="mb-2 text-2xl font-bold">Annonce non trouvée</h1>
            <p className="mb-6 text-muted-foreground">
              Cette annonce n'existe plus ou a été supprimée.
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

  const sellingPrice = parseFloat(listing.sellingPrice);
  const originalPrice = parseFloat(listing.originalPrice);
  const discount = Math.round((1 - sellingPrice / originalPrice) * 100);
  const buyerFee = fees?.buyerFee ?? sellingPrice * 0.05;
  const totalPrice = fees?.totalBuyerAmount ?? sellingPrice + buyerFee;

  const TypeIcon = typeIcons[listing.type as keyof typeof typeIcons] || Plane;
  const typeLabel = typeLabels[listing.type as keyof typeof typeLabels] || "Voyage";
  const imageUrl = listing.imageUrl || defaultImages[listing.type as keyof typeof defaultImages] || flightImage;

  const isOwnListing = user?.id === listing.sellerId;

  const handleBuy = () => {
    if (!isAuthenticated) {
      toast({
        title: "Connexion requise",
        description: "Veuillez vous connecter pour effectuer un achat",
      });
      const returnUrl = encodeURIComponent(`/listing/${listing.id}`);
      window.location.href = `/api/login?returnTo=${returnUrl}`;
      return;
    }
    navigate(`/checkout/${listing.id}`);
  };

  const handleContactSeller = () => {
    if (!isAuthenticated) {
      toast({
        title: "Connexion requise",
        description: "Veuillez vous connecter pour contacter le vendeur",
      });
      const returnUrl = encodeURIComponent(`/listing/${listing.id}`);
      window.location.href = `/api/login?returnTo=${returnUrl}`;
      return;
    }
    navigate(`/messagerie?userId=${listing.sellerId}&listingId=${listing.id}`);
  };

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

          {isOwnListing && listing.moderationStatus === "pending_review" && (
            <Card className="mb-6 border-amber-500/30 bg-amber-500/5">
              <CardContent className="flex items-start gap-3 p-4">
                <AlertCircle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" />
                <div>
                  <p className="font-medium text-amber-700 dark:text-amber-400">
                    En attente de validation
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Votre annonce est en cours d'examen par notre équipe. Elle sera visible par les acheteurs une fois approuvée.
                  </p>
                </div>
              </CardContent>
            </Card>
          )}

          {isOwnListing && listing.moderationStatus === "rejected" && (
            <Card className="mb-6 border-destructive/30 bg-destructive/5">
              <CardContent className="flex items-start gap-3 p-4">
                <AlertCircle className="h-5 w-5 shrink-0 text-destructive mt-0.5" />
                <div>
                  <p className="font-medium text-destructive">
                    Annonce rejetée
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {listing.rejectionReason || "Votre annonce n'a pas été approuvée. Veuillez vérifier les documents fournis et resoumettre."}
                  </p>
                  <Button size="sm" variant="outline" className="mt-2" asChild>
                    <Link href={`/listing/${listing.id}/edit`}>
                      Modifier et resoumettre
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          <div className="grid gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <div className="relative mb-6 overflow-hidden rounded-xl bg-muted">
                <img
                  src={imageUrl}
                  alt={listing.title}
                  loading="eager"
                  decoding="async"
                  className="aspect-video w-full object-cover"
                />
                <div className="absolute left-4 top-4 flex gap-2">
                  <Badge className="bg-primary">
                    <TypeIcon className="mr-1 h-3 w-3" />
                    {typeLabel}
                  </Badge>
                  {discount > 0 && (
                    <Badge className="bg-green-500 text-white">
                      -{discount}%
                    </Badge>
                  )}
                </div>
                <div className="absolute right-4 top-4 flex gap-2">
                  <Button
                    size="icon"
                    variant="secondary"
                    className="bg-background/90 backdrop-blur-sm border border-border"
                    onClick={() => isAuthenticated && toggleFavoriteMutation.mutate()}
                    data-testid="button-favorite"
                  >
                    <Heart className={`h-5 w-5 ${isFavorite ? "fill-red-500 text-red-500" : ""}`} />
                  </Button>
                  <Button
                    size="icon"
                    variant="secondary"
                    className="bg-background/90 backdrop-blur-sm border border-border"
                    onClick={() => navigator.share?.({ title: listing.title, url: window.location.href })}
                    data-testid="button-share"
                  >
                    <Share2 className="h-5 w-5" />
                  </Button>
                </div>
              </div>

              <div className="mb-6">
                <h1 className="mb-2 font-serif text-2xl font-bold sm:text-3xl" data-testid="text-listing-title">
                  {listing.title}
                </h1>
                <div className="flex flex-wrap items-center gap-4 text-muted-foreground">
                  <div className="flex items-center gap-1">
                    <MapPin className="h-4 w-4" />
                    {listing.destination}
                  </div>
                  <div className="flex items-center gap-1">
                    <Calendar className="h-4 w-4" />
                    {listing.travelDate}
                  </div>
                </div>
              </div>

              {listing.description && (
                <Card className="mb-6">
                  <CardHeader>
                    <CardTitle className="text-lg">Description</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">{listing.description}</p>
                  </CardContent>
                </Card>
              )}

              {listing.details && (
                <Card className="mb-6">
                  <CardHeader>
                    <CardTitle className="text-lg">Détails</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="whitespace-pre-wrap text-muted-foreground">{listing.details}</p>
                  </CardContent>
                </Card>
              )}

              {documentsData && documentsData.documents.length > 0 && (
                <Card className="mb-6">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <FileText className="h-5 w-5" />
                      Documents justificatifs
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {documentsData.documents.map((doc) => (
                        <div
                          key={doc.id}
                          className="flex items-center justify-between gap-3 rounded-lg border p-3"
                          data-testid={`document-${doc.id}`}
                        >
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10">
                              <FileText className="h-5 w-5 text-primary" />
                            </div>
                            <div>
                              <p className="font-medium">{doc.originalName}</p>
                              <p className="text-sm text-muted-foreground">
                                {doc.documentType === "reservation_confirmation" && "Confirmation de réservation"}
                                {doc.documentType === "booking_details" && "Détails de la réservation"}
                                {doc.documentType === "identity_proof" && "Pièce d'identité"}
                                {doc.documentType === "other" && "Autre document"}
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={doc.status === "verified" ? "default" : "secondary"}>
                              {doc.status === "verified" && "Vérifié"}
                              {doc.status === "pending" && "En attente"}
                              {doc.status === "rejected" && "Rejeté"}
                            </Badge>
                            <a
                              href={`/api/documents/${doc.id}/download`}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              <Button variant="outline" size="sm" data-testid={`download-document-${doc.id}`}>
                                Télécharger
                              </Button>
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            <div className="lg:sticky lg:top-24 lg:self-start">
              <Card className="mb-6">
                <CardContent className="p-6">
                  <div className="mb-4 flex items-baseline gap-2">
                    <span className="text-sm text-muted-foreground line-through">
                      {originalPrice.toLocaleString("fr-FR")} €
                    </span>
                    <span className="text-3xl font-bold text-primary" data-testid="text-selling-price">
                      {sellingPrice.toLocaleString("fr-FR")} €
                    </span>
                  </div>

                  {discount > 0 && (
                    <div className="mb-4 rounded-lg bg-green-500/10 p-3 text-sm text-green-600 dark:text-green-400">
                      <Check className="mb-1 inline h-4 w-4" /> Économisez{" "}
                      <span className="font-bold">
                        {(originalPrice - sellingPrice).toLocaleString("fr-FR")} €
                      </span>
                    </div>
                  )}

                  <div className="mb-6 space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Prix de vente</span>
                      <span>{sellingPrice.toLocaleString("fr-FR")} €</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Frais de service (5%)</span>
                      <span>{buyerFee.toFixed(2)} €</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between text-base font-semibold">
                      <span>Total</span>
                      <span className="text-primary" data-testid="text-total-price">{totalPrice.toFixed(2)} €</span>
                    </div>
                  </div>

                  {isOwnListing ? (
                    <div className="mb-4 rounded-lg bg-muted p-3 text-center text-sm text-muted-foreground">
                      C'est votre annonce
                    </div>
                  ) : listing.status !== "active" ? (
                    <div className="mb-4 rounded-lg bg-orange-500/10 p-3 text-center text-sm text-orange-600">
                      Cette annonce n'est plus disponible
                    </div>
                  ) : (
                    <>
                      <Button
                        className="mb-4 w-full gap-2"
                        size="lg"
                        onClick={handleBuy}
                        data-testid="button-buy"
                      >
                        <CreditCard className="h-5 w-5" />
                        Acheter maintenant
                      </Button>

                      <Button 
                        variant="outline" 
                        className="w-full gap-2" 
                        onClick={handleContactSeller}
                        data-testid="button-contact-seller"
                      >
                        <MessageCircle className="h-5 w-5" />
                        Contacter le vendeur
                      </Button>
                    </>
                  )}

                  <div className="mt-6 flex items-center gap-2 text-sm text-muted-foreground">
                    <Shield className="h-4 w-4 text-primary" />
                    Paiement sécurisé par Stripe
                  </div>
                </CardContent>
              </Card>

              {listing.seller && (
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-14 w-14">
                        <AvatarImage src={listing.seller.avatarUrl || undefined} />
                        <AvatarFallback>
                          {listing.seller.name?.charAt(0) || "U"}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold" data-testid="text-seller-name">
                            {listing.seller.name || "Vendeur"}
                          </p>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          Membre depuis {new Date(listing.seller.createdAt || Date.now()).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}
                        </p>
                        {sellerReviewsData && sellerReviewsData.stats.totalReviews > 0 && (
                          <div className="mt-1 flex items-center gap-1">
                            <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                            <span className="text-sm font-medium">
                              {sellerReviewsData.stats.averageRating.toFixed(1)}
                            </span>
                            <span className="text-sm text-muted-foreground">
                              ({sellerReviewsData.stats.totalReviews} avis)
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {sellerReviewsData && sellerReviewsData.reviews.length > 0 && (
                <Card>
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-base">
                      <Star className="h-5 w-5 text-amber-400" />
                      Avis sur le vendeur
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {sellerReviewsData.reviews.map((review) => (
                      <div key={review.id} className="border-b pb-4 last:border-0 last:pb-0" data-testid={`review-${review.id}`}>
                        <div className="mb-2 flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Avatar className="h-8 w-8">
                              <AvatarImage src={review.reviewerAvatar || undefined} />
                              <AvatarFallback className="text-xs">
                                {review.reviewerName?.charAt(0) || "U"}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="text-sm font-medium">{review.reviewerName}</p>
                              <p className="text-xs text-muted-foreground">
                                {new Date(review.createdAt).toLocaleDateString("fr-FR")}
                              </p>
                            </div>
                          </div>
                          <div className="flex gap-0.5">
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                className={`h-3.5 w-3.5 ${
                                  star <= parseInt(review.rating)
                                    ? "fill-amber-400 text-amber-400"
                                    : "fill-muted text-muted-foreground/30"
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        {review.comment && (
                          <p className="text-sm text-muted-foreground">{review.comment}</p>
                        )}
                        {review.reply && (
                          <div className="mt-2 rounded-md bg-muted/50 p-2">
                            <p className="text-xs font-medium text-muted-foreground">Réponse du vendeur :</p>
                            <p className="text-sm">{review.reply}</p>
                          </div>
                        )}
                      </div>
                    ))}
                    {sellerReviewsData.total > 5 && (
                      <Button variant="ghost" size="sm" className="w-full">
                        Voir tous les avis ({sellerReviewsData.total})
                      </Button>
                    )}
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
