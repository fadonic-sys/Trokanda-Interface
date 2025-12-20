import { useState, useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation, useSearch } from "wouter";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MessageThread } from "@/components/MessageThread";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { 
  MessageCircle, 
  AlertCircle, 
  Plane, 
  Building2, 
  Compass,
  ArrowLeft,
  Search,
  Check
} from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/hooks/useAuth";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import type { Listing, Message, User } from "@shared/schema";
import { Input } from "@/components/ui/input";

interface ConversationWithDetails {
  user?: User;
  listing?: Listing;
  lastMessage: Message;
  unreadCount?: number;
}

const typeIcons = {
  flight: Plane,
  hotel: Building2,
  activity: Compass,
};

export default function MessageriePage() {
  const [, navigate] = useLocation();
  const searchString = useSearch();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const [selectedConversation, setSelectedConversation] = useState<{ 
    userId: string; 
    listingId?: string;
  } | null>(null);
  const [searchTerm, setSearchTerm] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(searchString);
    const conversationUserId = params.get("userId");
    const listingId = params.get("listingId");
    
    if (conversationUserId) {
      setSelectedConversation({ 
        userId: conversationUserId, 
        listingId: listingId || undefined 
      });
    }
  }, [searchString]);

  const { data: conversationsData, isLoading: conversationsLoading } = useQuery<{
    conversations: ConversationWithDetails[];
  }>({
    queryKey: ["/api/conversations/enhanced"],
    enabled: isAuthenticated,
    refetchInterval: 10000,
  });

  const conversations = conversationsData?.conversations || [];

  const filteredConversations = conversations.filter((conv) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    const userName = conv.user?.name?.toLowerCase() || "";
    const listingTitle = conv.listing?.title?.toLowerCase() || "";
    const destination = conv.listing?.destination?.toLowerCase() || "";
    return userName.includes(term) || listingTitle.includes(term) || destination.includes(term);
  });

  const handleSelectConversation = (conv: ConversationWithDetails) => {
    const userId = conv.user?.id;
    const listingId = conv.listing?.id;
    if (userId) {
      setSelectedConversation({ userId, listingId });
      const params = new URLSearchParams();
      params.set("userId", userId);
      if (listingId) params.set("listingId", listingId);
      navigate(`/messagerie?${params.toString()}`);
    }
  };

  const handleBackToList = () => {
    setSelectedConversation(null);
    navigate("/messagerie");
  };

  if (authLoading) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1 bg-muted/30 py-8">
          <div className="container mx-auto max-w-7xl px-4">
            <Skeleton className="mb-8 h-10 w-48" />
            <div className="grid gap-4 md:grid-cols-3">
              <Skeleton className="h-[600px] rounded-lg" />
              <Skeleton className="h-[600px] rounded-lg md:col-span-2" />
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
              Veuillez vous connecter pour accéder à vos messages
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

  const totalUnread = conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 bg-muted/30 py-6 md:py-8">
        <div className="container mx-auto max-w-7xl px-4">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Link href="/dashboard">
                <Button variant="ghost" size="sm" data-testid="link-back-dashboard">
                  <ArrowLeft className="mr-2 h-4 w-4" />
                  Tableau de bord
                </Button>
              </Link>
              <div className="flex items-center gap-2">
                <h1 className="font-serif text-2xl font-bold md:text-3xl">Messagerie</h1>
                {totalUnread > 0 && (
                  <Badge variant="destructive" className="h-6 px-2">
                    {totalUnread} non lu{totalUnread > 1 ? "s" : ""}
                  </Badge>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/profile">
                <Button variant="ghost" size="sm" data-testid="link-to-profile">
                  Profil
                </Button>
              </Link>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className={`flex flex-col ${selectedConversation ? "hidden lg:flex" : "flex"}`}>
              <div className="border-b p-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Rechercher une conversation..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-9"
                    data-testid="input-search-conversations"
                  />
                </div>
              </div>
              
              <ScrollArea className="flex-1">
                {conversationsLoading ? (
                  <div className="space-y-2 p-4">
                    {[1, 2, 3, 4, 5].map((i) => (
                      <div key={i} className="flex items-center gap-3 p-3">
                        <Skeleton className="h-12 w-12 rounded-full" />
                        <div className="flex-1 space-y-2">
                          <Skeleton className="h-4 w-32" />
                          <Skeleton className="h-3 w-48" />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : filteredConversations.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 text-center">
                    <MessageCircle className="mb-4 h-12 w-12 text-muted-foreground/50" />
                    <p className="text-muted-foreground">
                      {searchTerm ? "Aucune conversation trouvée" : "Aucune conversation"}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground/70">
                      {searchTerm 
                        ? "Essayez un autre terme de recherche" 
                        : "Commencez une conversation depuis une annonce"
                      }
                    </p>
                  </div>
                ) : (
                  <div className="divide-y">
                    {filteredConversations.map((conv, index) => {
                      const isSelected = selectedConversation?.userId === conv.user?.id && 
                        selectedConversation?.listingId === conv.listing?.id;
                      const TypeIcon = conv.listing?.type 
                        ? typeIcons[conv.listing.type as keyof typeof typeIcons] 
                        : MessageCircle;
                      const hasUnread = (conv.unreadCount || 0) > 0;
                      const isFromMe = conv.lastMessage?.senderId === user?.id;
                      
                      return (
                        <button
                          key={`${conv.user?.id}-${conv.listing?.id || index}`}
                          onClick={() => handleSelectConversation(conv)}
                          className={`w-full p-4 text-left transition-colors hover-elevate ${
                            isSelected ? "bg-muted" : hasUnread ? "bg-primary/5" : ""
                          }`}
                          data-testid={`conversation-item-${conv.user?.id}`}
                        >
                          <div className="flex items-start gap-3">
                            <div className="relative">
                              <Avatar className="h-12 w-12">
                                <AvatarImage src={conv.user?.avatarUrl || undefined} />
                                <AvatarFallback className="bg-primary/10 text-primary">
                                  {conv.user?.name?.charAt(0) || "U"}
                                </AvatarFallback>
                              </Avatar>
                              {hasUnread && (
                                <div className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-destructive text-xs text-destructive-foreground">
                                  {conv.unreadCount}
                                </div>
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <p className={`font-medium truncate ${hasUnread ? "text-foreground" : ""}`}>
                                  {conv.user?.name || "Utilisateur"}
                                </p>
                                <span className="text-xs text-muted-foreground whitespace-nowrap">
                                  {conv.lastMessage?.createdAt && formatDistanceToNow(
                                    new Date(conv.lastMessage.createdAt),
                                    { addSuffix: false, locale: fr }
                                  )}
                                </span>
                              </div>
                              
                              {conv.listing && (
                                <div className="mt-0.5 flex items-center gap-1.5">
                                  <TypeIcon className="h-3 w-3 text-primary" />
                                  <span className="text-xs text-muted-foreground truncate">
                                    {conv.listing.title}
                                  </span>
                                </div>
                              )}
                              
                              <div className="mt-1 flex items-center gap-1">
                                {isFromMe && (
                                  <Check className="h-3 w-3 text-muted-foreground shrink-0" />
                                )}
                                <p className={`text-sm truncate ${
                                  hasUnread ? "font-medium text-foreground" : "text-muted-foreground"
                                }`}>
                                  {conv.lastMessage?.content || "Nouvelle conversation"}
                                </p>
                              </div>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </ScrollArea>
            </Card>

            <Card className={`flex flex-col lg:col-span-2 ${!selectedConversation ? "hidden lg:flex" : "flex"}`}>
              {selectedConversation ? (
                <>
                  <div className="border-b p-2 lg:hidden">
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      onClick={handleBackToList}
                      data-testid="button-back-conversations"
                    >
                      <ArrowLeft className="mr-2 h-4 w-4" />
                      Retour
                    </Button>
                  </div>
                  <MessageThread 
                    userId={selectedConversation.userId} 
                    listingId={selectedConversation.listingId} 
                  />
                </>
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
                  <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-full bg-primary/10">
                    <MessageCircle className="h-10 w-10 text-primary" />
                  </div>
                  <h2 className="text-xl font-semibold">Vos messages</h2>
                  <p className="mt-2 max-w-sm text-muted-foreground">
                    Sélectionnez une conversation dans la liste pour commencer à discuter
                  </p>
                </div>
              )}
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
