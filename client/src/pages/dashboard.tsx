import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { DashboardStats } from "@/components/DashboardStats";
import { TransactionCard } from "@/components/TransactionCard";
import { ListingCard, type Listing } from "@/components/ListingCard";
import { MessageThread } from "@/components/MessageThread";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Plus, Plane, MessageCircle, History, Settings } from "lucide-react";
import { Link } from "wouter";
import flightImage from "@assets/generated_images/airplane_window_sunset_view.png";
import hotelImage from "@assets/generated_images/luxury_hotel_room_ocean.png";

// todo: remove mock functionality
const mockActiveListings: Listing[] = [
  {
    id: "1",
    type: "flight",
    title: "Vol Paris CDG → Bali Denpasar - Classe Affaires",
    destination: "Bali, Indonésie",
    imageUrl: flightImage,
    originalPrice: 2400,
    sellingPrice: 1450,
    date: "15-22 Mars 2025",
    seller: { name: "Vous" },
  },
  {
    id: "2",
    type: "hotel",
    title: "Suite Vue Mer - Four Seasons Resort",
    destination: "Maldives",
    imageUrl: hotelImage,
    originalPrice: 890,
    sellingPrice: 520,
    date: "20-25 Avril 2025",
    seller: { name: "Vous" },
  },
];

const mockTransactions = [
  {
    id: "1",
    type: "flight" as const,
    title: "Vol Paris → Tokyo",
    status: "completed" as const,
    price: 890,
    date: "2-10 Fév 2025",
    isSeller: true,
    otherParty: { name: "Sophie M." },
  },
  {
    id: "2",
    type: "hotel" as const,
    title: "Hôtel W Barcelona",
    status: "validated" as const,
    price: 450,
    date: "15-18 Jan 2025",
    isSeller: false,
    otherParty: { name: "Thomas L." },
  },
  {
    id: "3",
    type: "activity" as const,
    title: "Plongée Phuket",
    status: "pending" as const,
    price: 120,
    date: "5 Mars 2025",
    isSeller: true,
    otherParty: { name: "Lucas P." },
  },
];

export default function DashboardPage() {
  const [isMessageOpen, setIsMessageOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<string | null>(null);

  const handleMessage = (id: string) => {
    setSelectedTransaction(id);
    setIsMessageOpen(true);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 bg-muted/30 py-8">
        <div className="container mx-auto max-w-7xl px-4">
          <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="font-serif text-3xl font-bold">Tableau de bord</h1>
              <p className="text-muted-foreground">Bienvenue, gérez vos voyages et transactions</p>
            </div>
            <Link href="/sell">
              <Button className="gap-2" data-testid="button-new-listing">
                <Plus className="h-5 w-5" />
                Nouvelle annonce
              </Button>
            </Link>
          </div>

          <DashboardStats />

          <Tabs defaultValue="listings" className="mt-8">
            <TabsList className="w-full justify-start">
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
              <TabsTrigger value="settings" className="gap-2" data-testid="tab-settings">
                <Settings className="h-4 w-4" />
                Paramètres
              </TabsTrigger>
            </TabsList>

            <TabsContent value="listings" className="mt-6">
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {mockActiveListings.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    onViewDetails={(id) => console.log("Modifier:", id)}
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
            </TabsContent>

            <TabsContent value="transactions" className="mt-6">
              <div className="grid gap-4 lg:grid-cols-2">
                {mockTransactions.map((transaction) => (
                  <TransactionCard
                    key={transaction.id}
                    transaction={transaction}
                    onViewDetails={(id) => console.log("Détails:", id)}
                    onMessage={handleMessage}
                  />
                ))}
              </div>
            </TabsContent>

            <TabsContent value="messages" className="mt-6">
              <div className="grid gap-6 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Conversations récentes</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {mockTransactions.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => handleMessage(t.id)}
                        className="flex w-full items-center gap-4 rounded-lg p-3 text-left transition-colors hover:bg-muted"
                        data-testid={`button-conversation-${t.id}`}
                      >
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-sm font-medium">
                          {t.otherParty.name.charAt(0)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{t.otherParty.name}</p>
                          <p className="truncate text-sm text-muted-foreground">{t.title}</p>
                        </div>
                        <MessageCircle className="h-5 w-5 text-muted-foreground" />
                      </button>
                    ))}
                  </CardContent>
                </Card>

                <MessageThread />
              </div>
            </TabsContent>

            <TabsContent value="settings" className="mt-6">
              <Card>
                <CardHeader>
                  <CardTitle>Paramètres du compte</CardTitle>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Nom complet</label>
                      <p className="rounded-lg bg-muted p-3">Jean Dupont</p>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Email</label>
                      <p className="rounded-lg bg-muted p-3">jean.dupont@email.com</p>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Téléphone</label>
                      <p className="rounded-lg bg-muted p-3">+33 6 12 34 56 78</p>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-medium">Pays</label>
                      <p className="rounded-lg bg-muted p-3">France</p>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <Button data-testid="button-edit-profile">Modifier le profil</Button>
                    <Button variant="outline" data-testid="button-change-password">
                      Changer le mot de passe
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
      <Footer />

      <Dialog open={isMessageOpen} onOpenChange={setIsMessageOpen}>
        <DialogContent className="max-w-lg p-0">
          <DialogHeader className="sr-only">
            <DialogTitle>Conversation</DialogTitle>
          </DialogHeader>
          <MessageThread />
        </DialogContent>
      </Dialog>
    </div>
  );
}
