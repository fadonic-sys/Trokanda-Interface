import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Plane, Building2, Compass, MessageCircle, ChevronRight } from "lucide-react";

type TransactionStatus = "pending" | "validated" | "completed" | "dispute" | "cancelled" | "refunded" | "escrowed" | "transfer_declared" | "receipt_confirmed" | "disputed";
type ListingType = "flight" | "hotel" | "activity";

interface Transaction {
  id: string;
  type: ListingType;
  title: string;
  status: TransactionStatus;
  price: number;
  date: string;
  isSeller: boolean;
  listingId?: string;
  otherParty: {
    id?: string;
    name: string;
    avatar?: string;
  };
}

interface TransactionCardProps {
  transaction: Transaction;
  onViewDetails?: (id: string) => void;
  onMessage?: (id: string) => void;
}

const statusConfig: Record<TransactionStatus, { label: string; color: string }> = {
  pending: { label: "En attente", color: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
  escrowed: { label: "Paiement reçu", color: "bg-sky-500/10 text-sky-600 dark:text-sky-400" },
  transfer_declared: { label: "Transfert déclaré", color: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400" },
  receipt_confirmed: { label: "Réception confirmée", color: "bg-teal-500/10 text-teal-600 dark:text-teal-400" },
  validated: { label: "Validé", color: "bg-blue-500/10 text-blue-600 dark:text-blue-400" },
  completed: { label: "Terminé", color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  dispute: { label: "Litige", color: "bg-red-500/10 text-red-600 dark:text-red-400" },
  disputed: { label: "En litige", color: "bg-red-500/10 text-red-600 dark:text-red-400" },
  cancelled: { label: "Annulé", color: "bg-slate-500/10 text-slate-600 dark:text-slate-400" },
  refunded: { label: "Remboursé", color: "bg-orange-500/10 text-orange-600 dark:text-orange-400" },
};

const typeConfig = {
  flight: { icon: Plane, label: "Vol" },
  hotel: { icon: Building2, label: "Hôtel" },
  activity: { icon: Compass, label: "Activité" },
};

export function TransactionCard({ transaction, onViewDetails, onMessage }: TransactionCardProps) {
  const status = statusConfig[transaction.status];
  const typeInfo = typeConfig[transaction.type];
  const TypeIcon = typeInfo.icon;

  return (
    <Card className="overflow-hidden transition-all hover:shadow-md">
      <CardContent className="p-4">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-muted">
            <TypeIcon className="h-6 w-6 text-muted-foreground" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge variant="secondary" className={status.color}>
                {status.label}
              </Badge>
              <Badge variant="outline" className="text-xs">
                {transaction.isSeller ? "Vente" : "Achat"}
              </Badge>
            </div>

            <h3 className="mb-1 truncate font-semibold">{transaction.title}</h3>
            <p className="text-sm text-muted-foreground">{transaction.date}</p>

            <div className="mt-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={transaction.otherParty.avatar} />
                  <AvatarFallback>{transaction.otherParty.name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div className="text-sm">
                  <span className="text-muted-foreground">
                    {transaction.isSeller ? "Acheteur:" : "Vendeur:"}
                  </span>{" "}
                  <span className="font-medium">{transaction.otherParty.name}</span>
                </div>
              </div>

              <p className="text-lg font-bold text-primary">
                {transaction.isSeller ? "+" : "-"}{transaction.price.toLocaleString("fr-FR")} €
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 flex gap-2 border-t pt-4">
          <Button
            variant="outline"
            size="sm"
            className="flex-1 gap-1"
            onClick={() => onMessage?.(transaction.id)}
            data-testid={`button-message-${transaction.id}`}
          >
            <MessageCircle className="h-4 w-4" />
            Message
          </Button>
          <Button
            size="sm"
            className="flex-1 gap-1"
            onClick={() => onViewDetails?.(transaction.id)}
            data-testid={`button-details-${transaction.id}`}
          >
            Détails
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
