import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useSearch } from "wouter";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { DashboardStats } from "@/components/DashboardStats";
import { TransactionCard } from "@/components/TransactionCard";
import { ListingCard } from "@/components/ListingCard";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { 
  Plus, Plane, History, User as UserIcon, Heart, AlertCircle, Shield, Scale, 
  ShoppingBag, Clock, Archive, CheckCircle, ArrowDownRight, ArrowUpRight
} from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import type { Listing, Transaction, User } from "@shared/schema";
import flightImage from "@assets/generated_images/airplane_window_sunset_view.png";
import hotelImage from "@assets/generated_images/luxury_hotel_room_ocean.png";
import activityImage from "@assets/generated_images/adventure_kayaking_crystal_water.png";

const defaultImages = {
  flight: flightImage,
  hotel: hotelImage,
  activity: activityImage,
};

interface TransactionWithDetails extends Transaction {
  listing?: Listing;
  otherUser?: User;
  isSeller: boolean;
}

export default function DashboardPage() {
  const [, navigate] = useLocation();
  const searchString = useSearch();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState("active");

  useEffect(() => {
    const params = new URLSearchParams(searchString);
    const tab = params.get("tab");
    
    const validTabs = ["active", "sales", "purchases", "pending", "archived", "favorites"];
    if (tab && validTabs.includes(tab)) {
      setActiveTab(tab);
    }
  }, [searchString]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    navigate(`/dashboard?tab=${tab}`);
  };

  const { data: myListings = [], isLoading: listingsLoading } = useQuery<Listing[]>({
    queryKey: ["/api/my-listings"],
    enabled: isAuthenticated,
  });

  const { data: transactions = [], isLoading: transactionsLoading } = useQuery<TransactionWithDetails[]>({
    queryKey: ["/api/transactions"],
    enabled: isAuthenticated,
  });

  const { data: favorites = [], isLoading: favoritesLoading } = useQuery<Listing[]>({
    queryKey: ["/api/favorites"],
    enabled: isAuthenticated,
  });

  const { data: adminStatus } = useQuery<{ isAdmin: boolean }>({
    queryKey: ["/api/admin/check"],
    enabled: isAuthenticated,
  });

  // Filter listings by status
  const activeListings = myListings.filter(l => l.status === "active" || l.status === "pending");
  const archivedListings = myListings.filter(l => l.status === "archived" || l.status === "sold");

  // Filter transactions
  const salesTransactions = transactions.filter(t => t.isSeller && t.status === "completed");
  const purchasesTransactions = transactions.filter(t => !t.isSeller && t.status === "completed");
  
  // Pending transactions split by buyer/seller
  const pendingAsBuyer = transactions.filter(t => !t.isSeller && !["completed", "cancelled", "refunded"].includes(t.status));
  const pendingAsSeller = transactions.filter(t => t.isSeller && !["completed", "cancelled", "refunded"].includes(t.status));

  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1 bg-muted/30 py-8">
          <div className="container mx-auto max-w-7xl px-4">
            <Skeleton className="mb-8 h-10 w-48" />
            <div className="grid gap-4 md:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-24 rounded-lg" />
              ))}
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1 bg-muted/30">
          <div className="container mx-auto max-w-7xl px-4 py-16 text-center">
            <AlertCircle className="mx-auto mb-4 h-12 w-12 text-muted-foreground" />
            <h1 className="mb-2 text-2xl font-bold">Connexion requise</h1>
            <p className="mb-6 text-muted-foreground">
              Veuillez vous connecter pour accéder à votre tableau de bord
            </p>
            <a href="/api/login">
              <Button data-testid="button-login">Se connecter</Button>
            </a>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 bg-muted/30 py-8">
        <div className="container mx-auto max-w-7xl px-4">
          <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="font-serif text-3xl font-bold">Tableau de bord</h1>
              <p className="text-muted-foreground">
                Bienvenue{user?.name ? `, ${user.name}` : ""} ! Gérez vos voyages et transactions
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Link href="/profile">
                <Button variant="outline" className="gap-2" data-testid="button-profile">
                  <UserIcon className="h-5 w-5" />
                  Mon profil
                </Button>
              </Link>
              <Link href="/sell">
                <Button className="gap-2" data-testid="button-new-listing">
                  <Plus className="h-5 w-5" />
                  Nouvelle annonce
                </Button>
              </Link>
            </div>
          </div>

          <DashboardStats />

          <Tabs value={activeTab} onValueChange={handleTabChange} className="mt-8">
            <TabsList className="w-full justify-start overflow-x-auto flex-wrap h-auto gap-1 p-1">
              <TabsTrigger value="active" className="gap-2" data-testid="tab-active">
                <Plane className="h-4 w-4" />
                <span className="hidden sm:inline">Annonces actives</span>
                <span className="sm:hidden">Actives</span>
                {activeListings.length > 0 && (
                  <Badge variant="secondary" className="ml-1 h-5 px-1.5">
                    {activeListings.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="sales" className="gap-2" data-testid="tab-sales">
                <ArrowUpRight className="h-4 w-4" />
                <span className="hidden sm:inline">Ventes totales</span>
                <span className="sm:hidden">Ventes</span>
                {salesTransactions.length > 0 && (
                  <Badge variant="secondary" className="ml-1 h-5 px-1.5">
                    {salesTransactions.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="purchases" className="gap-2" data-testid="tab-purchases">
                <ShoppingBag className="h-4 w-4" />
                <span className="hidden sm:inline">Achats effectués</span>
                <span className="sm:hidden">Achats</span>
                {purchasesTransactions.length > 0 && (
                  <Badge variant="secondary" className="ml-1 h-5 px-1.5">
                    {purchasesTransactions.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="pending" className="gap-2" data-testid="tab-pending">
                <Clock className="h-4 w-4" />
                <span className="hidden sm:inline">En attente</span>
                <span className="sm:hidden">Attente</span>
                {(pendingAsBuyer.length + pendingAsSeller.length) > 0 && (
                  <Badge variant="destructive" className="ml-1 h-5 px-1.5">
                    {pendingAsBuyer.length + pendingAsSeller.length}
                  </Badge>
                )}
              </TabsTrigger>
              <TabsTrigger value="archived" className="gap-2" data-testid="tab-archived">
                <Archive className="h-4 w-4" />
                <span className="hidden sm:inline">Archives</span>
                <span className="sm:hidden">Archives</span>
              </TabsTrigger>
              <TabsTrigger value="favorites" className="gap-2" data-testid="tab-favorites">
                <Heart className="h-4 w-4" />
                <span className="hidden sm:inline">Favoris</span>
                <span className="sm:hidden">Favoris</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="active" className="mt-6">
              {listingsLoading ? (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-72 rounded-lg" />
                  ))}
                </div>
              ) : activeListings.length === 0 ? (
                <Card className="p-8 text-center">
                  <Plane className="mx-auto mb-4 h-12 w-12 text-muted-foreground/50" />
                  <h3 className="mb-2 font-semibold">Aucune annonce active</h3>
                  <p className="mb-4 text-sm text-muted-foreground">
                    Créez votre première annonce pour commencer à vendre
                  </p>
                  <Link href="/sell">
                    <Button className="gap-2">
                      <Plus className="h-4 w-4" />
                      Nouvelle annonce
                    </Button>
                  </Link>
                </Card>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {activeListings.map((listing) => (
                    <ListingCard
                      key={listing.id}
                      listing={{
                        id: listing.id,
                        type: listing.type,
                        title: listing.title,
                        destination: listing.destination,
                        imageUrl: listing.imageUrl || defaultImages[listing.type as keyof typeof defaultImages],
                        originalPrice: parseFloat(listing.originalPrice),
                        sellingPrice: parseFloat(listing.sellingPrice),
                        date: listing.travelDate,
                        status: listing.status,
                      }}
                      onViewDetails={(id) => navigate(`/listing/${id}`)}
                    />
                  ))}
                  <Card className="flex min-h-[300px] items-center justify-center border-dashed hover-elevate">
                    <Link href="/sell">
                      <CardContent className="flex flex-col items-center gap-4 text-center">
                        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                          <Plus className="h-8 w-8 text-primary" />
                        </div>
                        <div>
                          <h3 className="font-semibold">Ajouter une annonce</h3>
                          <p className="text-sm text-muted-foreground">
                            Vendez votre prochain voyage
                          </p>
                        </div>
                      </CardContent>
                    </Link>
                  </Card>
                </div>
              )}
            </TabsContent>

            <TabsContent value="sales" className="mt-6">
              {transactionsLoading ? (
                <div className="grid gap-4 lg:grid-cols-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-32 rounded-lg" />
                  ))}
                </div>
              ) : salesTransactions.length === 0 ? (
                <Card className="p-8 text-center">
                  <CheckCircle className="mx-auto mb-4 h-12 w-12 text-muted-foreground/50" />
                  <h3 className="mb-2 font-semibold">Aucune vente complétée</h3>
                  <p className="text-sm text-muted-foreground">
                    Vos ventes complétées apparaîtront ici
                  </p>
                </Card>
              ) : (
                <div className="grid gap-4 lg:grid-cols-2">
                  {salesTransactions.map((transaction) => (
                    <TransactionCard
                      key={transaction.id}
                      transaction={{
                        id: transaction.id,
                        type: transaction.listing?.type || "flight",
                        title: transaction.listing?.title || "Transaction",
                        status: transaction.status,
                        price: parseFloat(transaction.amount),
                        date: transaction.listing?.travelDate || "",
                        isSeller: true,
                        listingId: transaction.listingId,
                        otherParty: { 
                          id: transaction.otherUser?.id,
                          name: transaction.otherUser?.name || "Acheteur" 
                        },
                      }}
                      onViewDetails={(id) => navigate(`/transaction/${id}`)}
                      onMessage={() => {
                        if (transaction.otherUser?.id) {
                          const params = new URLSearchParams();
                          params.set("userId", transaction.otherUser.id);
                          if (transaction.listingId) params.set("listingId", transaction.listingId);
                          navigate(`/messagerie?${params.toString()}`);
                        }
                      }}
                    />
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="purchases" className="mt-6">
              {transactionsLoading ? (
                <div className="grid gap-4 lg:grid-cols-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-32 rounded-lg" />
                  ))}
                </div>
              ) : purchasesTransactions.length === 0 ? (
                <Card className="p-8 text-center">
                  <ShoppingBag className="mx-auto mb-4 h-12 w-12 text-muted-foreground/50" />
                  <h3 className="mb-2 font-semibold">Aucun achat effectué</h3>
                  <p className="mb-4 text-sm text-muted-foreground">
                    Vos achats complétés apparaîtront ici
                  </p>
                  <Link href="/search">
                    <Button variant="outline">Explorer les offres</Button>
                  </Link>
                </Card>
              ) : (
                <div className="grid gap-4 lg:grid-cols-2">
                  {purchasesTransactions.map((transaction) => (
                    <TransactionCard
                      key={transaction.id}
                      transaction={{
                        id: transaction.id,
                        type: transaction.listing?.type || "flight",
                        title: transaction.listing?.title || "Transaction",
                        status: transaction.status,
                        price: parseFloat(transaction.amount),
                        date: transaction.listing?.travelDate || "",
                        isSeller: false,
                        listingId: transaction.listingId,
                        otherParty: { 
                          id: transaction.otherUser?.id,
                          name: transaction.otherUser?.name || "Vendeur" 
                        },
                      }}
                      onViewDetails={(id) => navigate(`/transaction/${id}`)}
                      onMessage={() => {
                        if (transaction.otherUser?.id) {
                          const params = new URLSearchParams();
                          params.set("userId", transaction.otherUser.id);
                          if (transaction.listingId) params.set("listingId", transaction.listingId);
                          navigate(`/messagerie?${params.toString()}`);
                        }
                      }}
                    />
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="pending" className="mt-6">
              {transactionsLoading ? (
                <div className="grid gap-4">
                  {[1, 2].map((i) => (
                    <Skeleton key={i} className="h-32 rounded-lg" />
                  ))}
                </div>
              ) : (pendingAsBuyer.length + pendingAsSeller.length) === 0 ? (
                <Card className="p-8 text-center">
                  <Clock className="mx-auto mb-4 h-12 w-12 text-muted-foreground/50" />
                  <h3 className="mb-2 font-semibold">Aucune transaction en attente</h3>
                  <p className="text-sm text-muted-foreground">
                    Vos transactions en cours apparaîtront ici
                  </p>
                </Card>
              ) : (
                <div className="space-y-8">
                  {pendingAsBuyer.length > 0 && (
                    <div>
                      <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
                        <ArrowDownRight className="h-5 w-5 text-primary" />
                        Mes achats en attente
                        <Badge variant="secondary">{pendingAsBuyer.length}</Badge>
                      </h2>
                      <div className="grid gap-4 lg:grid-cols-2">
                        {pendingAsBuyer.map((transaction) => (
                          <TransactionCard
                            key={transaction.id}
                            transaction={{
                              id: transaction.id,
                              type: transaction.listing?.type || "flight",
                              title: transaction.listing?.title || "Transaction",
                              status: transaction.status,
                              price: parseFloat(transaction.amount),
                              date: transaction.listing?.travelDate || "",
                              isSeller: false,
                              listingId: transaction.listingId,
                              otherParty: { 
                                id: transaction.otherUser?.id,
                                name: transaction.otherUser?.name || "Vendeur" 
                              },
                            }}
                            onViewDetails={(id) => navigate(`/transaction/${id}`)}
                            onMessage={() => {
                              if (transaction.otherUser?.id) {
                                const params = new URLSearchParams();
                                params.set("userId", transaction.otherUser.id);
                                if (transaction.listingId) params.set("listingId", transaction.listingId);
                                navigate(`/messagerie?${params.toString()}`);
                              }
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  )}

                  {pendingAsSeller.length > 0 && (
                    <div>
                      <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
                        <ArrowUpRight className="h-5 w-5 text-green-600" />
                        Mes ventes en attente
                        <Badge variant="secondary">{pendingAsSeller.length}</Badge>
                      </h2>
                      <div className="grid gap-4 lg:grid-cols-2">
                        {pendingAsSeller.map((transaction) => (
                          <TransactionCard
                            key={transaction.id}
                            transaction={{
                              id: transaction.id,
                              type: transaction.listing?.type || "flight",
                              title: transaction.listing?.title || "Transaction",
                              status: transaction.status,
                              price: parseFloat(transaction.amount),
                              date: transaction.listing?.travelDate || "",
                              isSeller: true,
                              listingId: transaction.listingId,
                              otherParty: { 
                                id: transaction.otherUser?.id,
                                name: transaction.otherUser?.name || "Acheteur" 
                              },
                            }}
                            onViewDetails={(id) => navigate(`/transaction/${id}`)}
                            onMessage={() => {
                              if (transaction.otherUser?.id) {
                                const params = new URLSearchParams();
                                params.set("userId", transaction.otherUser.id);
                                if (transaction.listingId) params.set("listingId", transaction.listingId);
                                navigate(`/messagerie?${params.toString()}`);
                              }
                            }}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent value="archived" className="mt-6">
              {listingsLoading ? (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-72 rounded-lg" />
                  ))}
                </div>
              ) : archivedListings.length === 0 ? (
                <Card className="p-8 text-center">
                  <Archive className="mx-auto mb-4 h-12 w-12 text-muted-foreground/50" />
                  <h3 className="mb-2 font-semibold">Aucune archive</h3>
                  <p className="text-sm text-muted-foreground">
                    Vos annonces vendues ou archivées apparaîtront ici
                  </p>
                </Card>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {archivedListings.map((listing) => (
                    <div key={listing.id} className="relative">
                      <ListingCard
                        listing={{
                          id: listing.id,
                          type: listing.type,
                          title: listing.title,
                          destination: listing.destination,
                          imageUrl: listing.imageUrl || defaultImages[listing.type as keyof typeof defaultImages],
                          originalPrice: parseFloat(listing.originalPrice),
                          sellingPrice: parseFloat(listing.sellingPrice),
                          date: listing.travelDate,
                          status: listing.status,
                        }}
                        onViewDetails={(id) => navigate(`/listing/${id}`)}
                      />
                      <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-background/60 backdrop-blur-sm">
                        <Badge variant="secondary" className="gap-1">
                          {listing.status === "sold" ? (
                            <>
                              <CheckCircle className="h-3 w-3" />
                              Vendu
                            </>
                          ) : (
                            <>
                              <Archive className="h-3 w-3" />
                              Archivé
                            </>
                          )}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="favorites" className="mt-6">
              {favoritesLoading ? (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-72 rounded-lg" />
                  ))}
                </div>
              ) : favorites.length === 0 ? (
                <Card className="p-8 text-center">
                  <Heart className="mx-auto mb-4 h-12 w-12 text-muted-foreground/50" />
                  <h3 className="mb-2 font-semibold">Aucun favori</h3>
                  <p className="mb-4 text-sm text-muted-foreground">
                    Sauvegardez vos annonces préférées ici
                  </p>
                  <Link href="/search">
                    <Button variant="outline">Explorer les offres</Button>
                  </Link>
                </Card>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {favorites.map((listing) => (
                    <ListingCard
                      key={listing.id}
                      listing={{
                        id: listing.id,
                        type: listing.type,
                        title: listing.title,
                        destination: listing.destination,
                        imageUrl: listing.imageUrl || defaultImages[listing.type as keyof typeof defaultImages],
                        originalPrice: parseFloat(listing.originalPrice),
                        sellingPrice: parseFloat(listing.sellingPrice),
                        date: listing.travelDate,
                      }}
                      onViewDetails={(id) => navigate(`/listing/${id}`)}
                    />
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>

          {adminStatus?.isAdmin && (
            <Card className="mt-6 border-primary/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5 text-primary" />
                  Administration
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-sm text-muted-foreground">
                  Accès aux outils d'administration de la plateforme.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Link href="/admin">
                    <Button className="gap-2" data-testid="button-admin-panel">
                      <Shield className="h-4 w-4" />
                      Panneau Admin
                    </Button>
                  </Link>
                  <Link href="/admin/disputes">
                    <Button variant="outline" className="gap-2" data-testid="button-admin-disputes">
                      <Scale className="h-4 w-4" />
                      Gestion des litiges
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
