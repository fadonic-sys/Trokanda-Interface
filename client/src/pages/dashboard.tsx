import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useSearch } from "wouter";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { DashboardStats } from "@/components/DashboardStats";
import { TransactionCard } from "@/components/TransactionCard";
import { ListingCard } from "@/components/ListingCard";
import { MessageThread } from "@/components/MessageThread";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Plus, Plane, MessageCircle, History, Settings, Heart, AlertCircle, CreditCard, Shield, Scale } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { SellerOnboarding } from "@/components/SellerOnboarding";
import type { Listing, Transaction, User, Message } from "@shared/schema";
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

interface ConversationWithDetails {
  user?: User;
  listing?: Listing;
  lastMessage: Message;
}

export default function DashboardPage() {
  const [, navigate] = useLocation();
  const searchString = useSearch();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [selectedConversation, setSelectedConversation] = useState<{ userId: string; listingId?: string } | null>(null);
  const [activeTab, setActiveTab] = useState("listings");

  useEffect(() => {
    const params = new URLSearchParams(searchString);
    const tab = params.get("tab");
    const userId = params.get("userId");
    const listingId = params.get("listingId");
    
    const validTabs = ["listings", "transactions", "messages", "favorites", "settings"];
    if (tab && validTabs.includes(tab)) {
      setActiveTab(tab);
    }
    
    if (tab === "messages" && userId) {
      setSelectedConversation({ 
        userId, 
        listingId: listingId || undefined 
      });
    }
  }, [searchString]);

  const { data: myListings = [], isLoading: listingsLoading } = useQuery<Listing[]>({
    queryKey: ["/api/my-listings"],
    enabled: isAuthenticated,
  });

  const { data: transactions = [], isLoading: transactionsLoading } = useQuery<TransactionWithDetails[]>({
    queryKey: ["/api/transactions"],
    enabled: isAuthenticated,
  });

  const { data: conversations = [], isLoading: conversationsLoading } = useQuery<ConversationWithDetails[]>({
    queryKey: ["/api/conversations"],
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
              <Button>Se connecter</Button>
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
            <Link href="/sell">
              <Button className="gap-2" data-testid="button-new-listing">
                <Plus className="h-5 w-5" />
                Nouvelle annonce
              </Button>
            </Link>
          </div>

          <DashboardStats />

          <Tabs value={activeTab} onValueChange={setActiveTab} className="mt-8">
            <TabsList className="w-full justify-start overflow-x-auto">
              <TabsTrigger value="listings" className="gap-2" data-testid="tab-listings">
                <Plane className="h-4 w-4" />
                Mes annonces
              </TabsTrigger>
              <TabsTrigger value="transactions" className="gap-2" data-testid="tab-transactions">
                <History className="h-4 w-4" />
                Transactions
              </TabsTrigger>
              <TabsTrigger value="messages" className="gap-2" data-testid="tab-messages">
                <MessageCircle className="h-4 w-4" />
                Messages
              </TabsTrigger>
              <TabsTrigger value="favorites" className="gap-2" data-testid="tab-favorites">
                <Heart className="h-4 w-4" />
                Favoris
              </TabsTrigger>
              <TabsTrigger value="settings" className="gap-2" data-testid="tab-settings">
                <Settings className="h-4 w-4" />
                Paramètres
              </TabsTrigger>
            </TabsList>

            <TabsContent value="listings" className="mt-6">
              {listingsLoading ? (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-72 rounded-lg" />
                  ))}
                </div>
              ) : (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {myListings.map((listing) => (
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

            <TabsContent value="transactions" className="mt-6">
              {transactionsLoading ? (
                <div className="grid gap-4 lg:grid-cols-2">
                  {[1, 2, 3].map((i) => (
                    <Skeleton key={i} className="h-32 rounded-lg" />
                  ))}
                </div>
              ) : transactions.length === 0 ? (
                <Card className="p-8 text-center">
                  <History className="mx-auto mb-4 h-12 w-12 text-muted-foreground/50" />
                  <h3 className="mb-2 font-semibold">Aucune transaction</h3>
                  <p className="text-sm text-muted-foreground">
                    Vos transactions apparaîtront ici
                  </p>
                </Card>
              ) : (
                <div className="grid gap-4 lg:grid-cols-2">
                  {transactions.map((transaction) => (
                    <TransactionCard
                      key={transaction.id}
                      transaction={{
                        id: transaction.id,
                        type: transaction.listing?.type || "flight",
                        title: transaction.listing?.title || "Transaction",
                        status: transaction.status,
                        price: parseFloat(transaction.amount),
                        date: transaction.listing?.travelDate || "",
                        isSeller: transaction.isSeller,
                        otherParty: { name: transaction.otherUser?.name || "Utilisateur" },
                      }}
                      onViewDetails={(id) => navigate(`/transaction/${id}`)}
                      onMessage={(id) => {
                        const t = transactions.find((t) => t.id === id);
                        if (t?.otherUser) {
                          setSelectedConversation({ userId: t.otherUser.id, listingId: t.listingId });
                        }
                      }}
                    />
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="messages" className="mt-6">
              <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Conversations</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {conversationsLoading ? (
                      <div className="space-y-2">
                        {[1, 2, 3].map((i) => (
                          <Skeleton key={i} className="h-16 rounded-lg" />
                        ))}
                      </div>
                    ) : conversations.length === 0 ? (
                      <div className="py-8 text-center">
                        <MessageCircle className="mx-auto mb-2 h-8 w-8 text-muted-foreground/50" />
                        <p className="text-sm text-muted-foreground">Aucun message</p>
                      </div>
                    ) : (
                      conversations.map((conv) => (
                        <button
                          key={conv.user?.id}
                          onClick={() => setSelectedConversation({ userId: conv.user!.id, listingId: conv.listing?.id })}
                          className={`flex w-full items-center gap-3 rounded-lg p-3 text-left transition-colors hover-elevate ${
                            selectedConversation?.userId === conv.user?.id ? "bg-accent" : ""
                          }`}
                          data-testid={`conversation-${conv.user?.id}`}
                        >
                          <Avatar>
                            <AvatarImage src={conv.user?.avatarUrl || undefined} />
                            <AvatarFallback>{conv.user?.name?.charAt(0) || "U"}</AvatarFallback>
                          </Avatar>
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-medium">{conv.user?.name || "Utilisateur"}</p>
                            <p className="truncate text-sm text-muted-foreground">
                              {conv.lastMessage.content}
                            </p>
                          </div>
                          {!conv.lastMessage.isRead && conv.lastMessage.receiverId === user?.id && (
                            <div className="h-2 w-2 rounded-full bg-primary" />
                          )}
                        </button>
                      ))
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-0">
                    {selectedConversation ? (
                      <MessageThread
                        userId={selectedConversation.userId}
                        listingId={selectedConversation.listingId}
                      />
                    ) : (
                      <div className="flex h-[400px] items-center justify-center text-muted-foreground">
                        Sélectionnez une conversation
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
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

            <TabsContent value="settings" className="mt-6">
              <div className="space-y-6">
                <div>
                  <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold">
                    <CreditCard className="h-5 w-5" />
                    Paiements vendeur
                  </h2>
                  <SellerOnboarding />
                </div>
                
                <Card>
                  <CardHeader>
                    <CardTitle>Mon compte</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="flex items-center gap-4">
                      <Avatar className="h-16 w-16">
                        <AvatarImage src={user?.avatarUrl || undefined} />
                        <AvatarFallback className="text-lg">{user?.name?.charAt(0) || "U"}</AvatarFallback>
                      </Avatar>
                      <div>
                        <h3 className="font-semibold">{user?.name || "Utilisateur"}</h3>
                        <p className="text-sm text-muted-foreground">{user?.email}</p>
                        <p className="text-xs text-muted-foreground">
                          Membre depuis {user?.createdAt
                            ? new Date(user.createdAt).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })
                            : "récemment"}
                        </p>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground">Téléphone :</span>
                          <span className={user?.phone ? "" : "text-muted-foreground/60"}>{user?.phone || "Non renseigné"}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground">Pays :</span>
                          <span className={user?.country ? "" : "text-muted-foreground/60"}>{user?.country || "Non renseigné"}</span>
                        </div>
                      </div>
                      <Link href="/profile">
                        <Button variant="outline" className="gap-2" data-testid="button-edit-profile">
                          <Settings className="h-4 w-4" />
                          Modifier mon profil complet
                        </Button>
                      </Link>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <a href="/api/logout">
                        <Button variant="outline">Se déconnecter</Button>
                      </a>
                    </div>
                  </CardContent>
                </Card>

                {adminStatus?.isAdmin && (
                  <Card className="border-primary/30">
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
                      <Link href="/admin/disputes">
                        <Button className="gap-2" data-testid="button-admin-disputes">
                          <Scale className="h-4 w-4" />
                          Gestion des litiges
                        </Button>
                      </Link>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </main>
      <Footer />
    </div>
  );
}
