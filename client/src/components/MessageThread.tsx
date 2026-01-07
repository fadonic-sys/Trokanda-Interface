import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { Send, Plane, Building2, Compass, CheckCheck, Plus } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Message, User, Listing } from "@shared/schema";
import { Link } from "wouter";

interface MessageThreadProps {
  userId: string;
  listingId?: string;
}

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

export function MessageThread({ userId, listingId }: MessageThreadProps) {
  const { user: currentUser } = useAuth();
  const [newMessage, setNewMessage] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const queryKey = listingId 
    ? ["/api/messages", userId, listingId]
    : ["/api/messages", userId];

  const { data: messages = [], isLoading } = useQuery<Message[]>({
    queryKey,
    queryFn: async () => {
      const url = listingId 
        ? `/api/messages/${userId}?listingId=${listingId}`
        : `/api/messages/${userId}`;
      const response = await fetch(url);
      if (!response.ok) throw new Error("Failed to fetch messages");
      return response.json();
    },
    refetchInterval: 5000,
  });

  const { data: otherUser } = useQuery<User>({
    queryKey: ["/api/users", userId],
    enabled: !!userId,
  });

  const { data: listing } = useQuery<Listing | null>({
    queryKey: ["/api/listings", listingId],
    queryFn: async () => {
      try {
        const response = await fetch(`/api/listings/${listingId}`);
        if (!response.ok) return null;
        return response.json();
      } catch {
        return null;
      }
    },
    enabled: !!listingId,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (content: string) => {
      const response = await apiRequest("POST", "/api/messages", {
        receiverId: userId,
        content,
        listingId,
      });
      return response.json();
    },
    onSuccess: () => {
      setNewMessage("");
      queryClient.invalidateQueries({ queryKey: ["/api/messages", userId] });
      queryClient.invalidateQueries({ queryKey: ["/api/conversations"] });
    },
  });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = () => {
    if (!newMessage.trim()) return;
    sendMessageMutation.mutate(newMessage);
  };

  if (isLoading) {
    return (
      <div className="flex h-[400px] flex-col p-4">
        <div className="mb-4 flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <Skeleton className="h-5 w-32" />
        </div>
        <div className="flex-1 space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className={`flex ${i % 2 === 0 ? "justify-end" : "justify-start"}`}>
              <Skeleton className="h-16 w-48 rounded-2xl" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const TypeIcon = listing ? typeIcons[listing.type as keyof typeof typeIcons] || Plane : null;
  const typeLabel = listing ? typeLabels[listing.type as keyof typeof typeLabels] || "Voyage" : null;

  return (
    <div className="flex h-[500px] flex-col bg-background">
      <div className="border-b p-4 bg-card">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Avatar className="h-12 w-12 border-2 border-border">
              <AvatarImage src={otherUser?.avatarUrl || undefined} />
              <AvatarFallback className="bg-foreground text-background font-semibold text-lg">
                {otherUser?.name?.charAt(0) || "U"}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <p className="font-semibold text-base">{otherUser?.name || "Utilisateur"}</p>
              <p className="text-xs text-muted-foreground">
                {messages.length > 0 ? `${messages.length} messages` : "Nouvelle conversation"}
              </p>
            </div>
          </div>
          <Button variant="outline" size="icon" className="rounded-full h-10 w-10" data-testid="button-add-attachment">
            <Plus className="h-5 w-5" />
          </Button>
        </div>
        
        {listing && (
          <Link href={`/listing/${listing.id}`}>
            <div className="mt-3 flex items-center gap-3 rounded-lg bg-muted/50 p-3 hover-elevate cursor-pointer" data-testid="link-listing-context">
              {TypeIcon && <TypeIcon className="h-5 w-5 text-primary" />}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{listing.title}</p>
                <p className="text-xs text-muted-foreground">{listing.destination}</p>
              </div>
              <Badge variant="secondary" className="shrink-0">
                {parseFloat(listing.sellingPrice).toLocaleString("fr-FR")} €
              </Badge>
            </div>
          </Link>
        )}
      </div>

      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-3">
          {messages.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                <Send className="h-8 w-8 text-primary" />
              </div>
              <p className="text-muted-foreground">Commencez la conversation</p>
              <p className="text-xs text-muted-foreground/70 mt-1">
                {listing ? `Concernant: ${listing.title}` : "Envoyez votre premier message"}
              </p>
            </div>
          ) : (
            messages.map((message, index) => {
              const isOwn = message.senderId === currentUser?.id;
              const messageDate = new Date(message.createdAt);
              const prevMessage = index > 0 ? messages[index - 1] : null;
              const prevDate = prevMessage ? new Date(prevMessage.createdAt) : null;
              const showDateSeparator = !prevDate || 
                messageDate.toDateString() !== prevDate.toDateString();
              
              return (
                <div key={message.id}>
                  {showDateSeparator && (
                    <div className="flex items-center justify-center my-4">
                      <span className="text-xs text-muted-foreground bg-background px-3 py-1 rounded-full border">
                        {messageDate.toLocaleDateString("fr-FR", {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                        })}
                      </span>
                    </div>
                  )}
                  <div className={`flex ${isOwn ? "justify-end" : "justify-start"}`}>
                    <div
                      className={`max-w-[80%] rounded-2xl px-4 py-3 shadow-sm ${
                        isOwn
                          ? "bg-sky-500 text-white rounded-br-sm"
                          : "bg-gray-100 dark:bg-gray-800 text-foreground rounded-bl-sm"
                      }`}
                    >
                      <p className="text-sm leading-relaxed whitespace-pre-wrap break-words">{message.content}</p>
                      <div className={`flex items-center justify-end gap-1.5 mt-1.5 ${
                        isOwn ? "text-white/70" : "text-muted-foreground"
                      }`}>
                        <span className="text-[10px]">
                          {messageDate.toLocaleTimeString("fr-FR", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>
                        {isOwn && (
                          <CheckCheck className="h-3 w-3" />
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>

      <div className="border-t p-4 bg-card">
        <div className="flex items-center gap-3">
          <div className="flex-1 relative">
            <input
              type="text"
              placeholder="Tapez votre message..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleSend()}
              className="w-full h-12 pl-4 pr-4 text-sm rounded-full border border-input bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring"
              data-testid="input-message"
              disabled={sendMessageMutation.isPending}
            />
          </div>
          <Button 
            size="icon" 
            onClick={handleSend} 
            disabled={sendMessageMutation.isPending || !newMessage.trim()}
            className="h-12 w-12 rounded-full bg-sky-500 hover:bg-sky-600 text-white shrink-0"
            data-testid="button-send"
          >
            <Send className="h-5 w-5" />
          </Button>
        </div>
      </div>
    </div>
  );
}
