import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Send, Paperclip, MoreVertical } from "lucide-react";

interface Message {
  id: string;
  content: string;
  timestamp: string;
  isOwn: boolean;
  sender: {
    name: string;
    avatar?: string;
  };
}

interface MessageThreadProps {
  listingTitle?: string;
  otherUser?: {
    name: string;
    avatar?: string;
  };
}

// todo: remove mock functionality
const mockMessages: Message[] = [
  {
    id: "1",
    content: "Bonjour ! Je suis intéressé par votre vol pour Bali. Est-il toujours disponible ?",
    timestamp: "14:30",
    isOwn: false,
    sender: { name: "Thomas L." },
  },
  {
    id: "2",
    content: "Bonjour Thomas ! Oui, le vol est toujours disponible. Les dates sont bien le 15-22 Mars.",
    timestamp: "14:35",
    isOwn: true,
    sender: { name: "Vous" },
  },
  {
    id: "3",
    content: "Super ! Le transfert des billets se fait comment exactement ?",
    timestamp: "14:38",
    isOwn: false,
    sender: { name: "Thomas L." },
  },
  {
    id: "4",
    content: "Une fois le paiement validé, je fais le transfert de nom sur la compagnie et vous recevez la nouvelle confirmation directement. TROKANDA garde les fonds en sécurité jusqu'à ce que tout soit confirmé.",
    timestamp: "14:42",
    isOwn: true,
    sender: { name: "Vous" },
  },
  {
    id: "5",
    content: "Parfait, ça me rassure ! Je vais procéder au paiement maintenant.",
    timestamp: "14:45",
    isOwn: false,
    sender: { name: "Thomas L." },
  },
];

export function MessageThread({ 
  listingTitle = "Vol Paris → Bali",
  otherUser = { name: "Thomas L." }
}: MessageThreadProps) {
  const [messages, setMessages] = useState<Message[]>(mockMessages);
  const [newMessage, setNewMessage] = useState("");

  const sendMessage = () => {
    if (!newMessage.trim()) return;
    
    const message: Message = {
      id: Date.now().toString(),
      content: newMessage,
      timestamp: new Date().toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" }),
      isOwn: true,
      sender: { name: "Vous" },
    };
    
    setMessages([...messages, message]);
    setNewMessage("");
    console.log("Message envoyé:", message);
  };

  return (
    <Card className="flex h-[500px] flex-col">
      <CardHeader className="flex flex-row items-center justify-between gap-4 border-b pb-4">
        <div className="flex items-center gap-3">
          <Avatar>
            <AvatarImage src={otherUser.avatar} />
            <AvatarFallback>{otherUser.name.charAt(0)}</AvatarFallback>
          </Avatar>
          <div>
            <CardTitle className="text-base">{otherUser.name}</CardTitle>
            <p className="text-sm text-muted-foreground">{listingTitle}</p>
          </div>
        </div>
        <Button variant="ghost" size="icon">
          <MoreVertical className="h-5 w-5" />
        </Button>
      </CardHeader>

      <ScrollArea className="flex-1 p-4">
        <div className="space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.isOwn ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-2 ${
                  message.isOwn
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted"
                }`}
              >
                <p className="text-sm">{message.content}</p>
                <p
                  className={`mt-1 text-right text-xs ${
                    message.isOwn ? "text-primary-foreground/70" : "text-muted-foreground"
                  }`}
                >
                  {message.timestamp}
                </p>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>

      <CardContent className="border-t p-4">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="icon" data-testid="button-attach">
            <Paperclip className="h-5 w-5" />
          </Button>
          <Input
            placeholder="Écrire un message..."
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && sendMessage()}
            className="flex-1"
            data-testid="input-message"
          />
          <Button size="icon" onClick={sendMessage} data-testid="button-send">
            <Send className="h-5 w-5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
