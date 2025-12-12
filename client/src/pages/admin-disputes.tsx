import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { format, formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  ArrowLeft, 
  Search,
  MessageCircle,
  Send,
  DollarSign,
  User,
  ChevronDown,
  RefreshCw,
  Scale,
  XCircle,
  Loader2,
  Info,
  Ban,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
  open: { label: "Ouvert", color: "bg-red-500/10 text-red-600 dark:text-red-400", icon: AlertTriangle },
  investigating: { label: "En investigation", color: "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400", icon: Search },
  awaiting_info: { label: "Attente info", color: "bg-blue-500/10 text-blue-600 dark:text-blue-400", icon: Clock },
  resolved_buyer: { label: "Résolu (Acheteur)", color: "bg-green-500/10 text-green-600 dark:text-green-400", icon: CheckCircle },
  resolved_seller: { label: "Résolu (Vendeur)", color: "bg-green-500/10 text-green-600 dark:text-green-400", icon: CheckCircle },
  resolved_partial: { label: "Résolu (Partiel)", color: "bg-green-500/10 text-green-600 dark:text-green-400", icon: CheckCircle },
  closed: { label: "Fermé", color: "bg-muted text-muted-foreground", icon: XCircle },
};

const refundTypeLabels: Record<string, string> = {
  full: "Remboursement total",
  partial: "Remboursement partiel",
  seller_fee: "Frais vendeur seulement",
  none: "Aucun remboursement",
};

interface DisputeStats {
  period: string;
  overview: {
    total_disputes: number;
    open_disputes: number;
    investigating: number;
    resolved: number;
    resolved_buyer: number;
    resolved_seller: number;
    resolved_partial: number;
    avg_resolution_hours: number | null;
    dispute_rate_pct: number;
    total_refunded: string;
  };
  byReason: Array<{ reason: string; count: number; percentage: number }>;
  timeline: Array<{ date: string; disputesOpened: number; disputesResolved: number }>;
}

const reasonLabels: Record<string, string> = {
  transfert_non_effectue: "Transfert non effectué",
  reservation_invalide: "Réservation invalide",
  annonce_trompeuse: "Annonce trompeuse",
  non_conformite: "Non-conformité",
  fraude: "Fraude suspectée",
  autre: "Autre",
  unknown: "Non spécifié",
};

const getUrgencyBadge = (hoursOpen: number) => {
  if (hoursOpen > 72) return { label: "Critique", color: "bg-red-500 text-white" };
  if (hoursOpen > 48) return { label: "Urgent", color: "bg-orange-500 text-white" };
  if (hoursOpen > 24) return { label: "Prioritaire", color: "bg-yellow-500 text-black" };
  return null;
};

interface EnrichedDispute {
  id: string;
  transactionId: string;
  initiatorId: string;
  reason: string;
  description: string | null;
  status: string;
  resolution: string | null;
  resolvedBy: string | null;
  refundType: string | null;
  refundAmount: string | null;
  stripeRefundId: string | null;
  adminNotes: string | null;
  createdAt: string;
  resolvedAt: string | null;
  hoursOpen: number;
  transaction: { id: string; amount: string; status: string } | null;
  buyer: { id: string; name: string; email: string } | null;
  seller: { id: string; name: string; email: string } | null;
  listing: { id: string; title: string; destination: string } | null;
}

interface DisputeDetail {
  dispute: EnrichedDispute & { initiatorName?: string; resolvedByName?: string };
  transaction: any;
  buyer: any;
  seller: any;
  listing: any;
  messages: Array<{
    id: string;
    senderId: string;
    message: string;
    isAdminMessage: boolean;
    createdAt: string;
    senderName: string;
    senderEmail?: string;
  }>;
  transactionHistory: any[];
}

export default function AdminDisputes() {
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedDispute, setSelectedDispute] = useState<string | null>(null);
  const [newMessage, setNewMessage] = useState("");
  const [resolutionModalOpen, setResolutionModalOpen] = useState(false);
  const [resolution, setResolution] = useState<string>("resolved_buyer");
  const [refundType, setRefundType] = useState<string>("full");
  const [customRefundAmount, setCustomRefundAmount] = useState("");
  const [resolutionNotes, setResolutionNotes] = useState("");

  const { data: stats, isLoading: statsLoading } = useQuery<DisputeStats>({
    queryKey: ["/api/admin/disputes/stats"],
  });

  const { data: disputesData, isLoading: disputesLoading, refetch: refetchDisputes } = useQuery<{
    disputes: EnrichedDispute[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }>({
    queryKey: ["/api/admin/disputes", statusFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (statusFilter && statusFilter !== "all") {
        params.append("status", statusFilter);
      }
      const res = await fetch(`/api/admin/disputes?${params.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch disputes");
      return res.json();
    },
  });

  const { data: disputeDetail, isLoading: detailLoading } = useQuery<DisputeDetail>({
    queryKey: ["/api/admin/disputes", selectedDispute],
    enabled: !!selectedDispute,
  });

  const sendMessageMutation = useMutation({
    mutationFn: async (data: { disputeId: string; message: string }) => {
      return apiRequest("POST", `/api/admin/disputes/${data.disputeId}/messages`, { message: data.message });
    },
    onSuccess: () => {
      setNewMessage("");
      queryClient.invalidateQueries({ queryKey: ["/api/admin/disputes", selectedDispute] });
      toast({ title: "Message envoyé" });
    },
    onError: () => {
      toast({ title: "Erreur", description: "Impossible d'envoyer le message", variant: "destructive" });
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async (data: { disputeId: string; status: string; notes?: string }) => {
      return apiRequest("PATCH", `/api/admin/disputes/${data.disputeId}/status`, { status: data.status, notes: data.notes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/disputes"] });
      toast({ title: "Statut mis à jour" });
    },
    onError: () => {
      toast({ title: "Erreur", description: "Impossible de mettre à jour le statut", variant: "destructive" });
    },
  });

  const resolveMutation = useMutation({
    mutationFn: async (data: { disputeId: string; resolution: string; refundType: string; refundAmount?: string; resolutionNotes?: string }) => {
      return apiRequest("POST", `/api/admin/disputes/${data.disputeId}/resolve`, {
        resolution: data.resolution,
        refundType: data.refundType,
        refundAmount: data.refundAmount,
        resolutionNotes: data.resolutionNotes,
      });
    },
    onSuccess: (data: any) => {
      setResolutionModalOpen(false);
      setSelectedDispute(null);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/disputes"] });
      toast({
        title: "Litige résolu",
        description: data.refundAmount ? `Remboursement de ${data.refundAmount}€ effectué` : "Aucun remboursement",
      });
    },
    onError: () => {
      toast({ title: "Erreur", description: "Impossible de résoudre le litige", variant: "destructive" });
    },
  });

  const handleSendMessage = () => {
    if (!selectedDispute || !newMessage.trim()) return;
    sendMessageMutation.mutate({ disputeId: selectedDispute, message: newMessage.trim() });
  };

  const handleResolve = () => {
    if (!selectedDispute) return;
    resolveMutation.mutate({
      disputeId: selectedDispute,
      resolution,
      refundType,
      refundAmount: refundType === "partial" ? customRefundAmount : undefined,
      resolutionNotes,
    });
  };

  const filteredDisputes = disputesData?.disputes.filter((d) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      d.listing?.title.toLowerCase().includes(query) ||
      d.buyer?.name.toLowerCase().includes(query) ||
      d.seller?.name.toLowerCase().includes(query) ||
      d.reason.toLowerCase().includes(query)
    );
  }) || [];

  return (
    <div className="container mx-auto px-4 py-6 max-w-7xl">
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="icon" asChild data-testid="button-back">
          <Link href="/dashboard">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Gestion des Litiges</h1>
          <p className="text-muted-foreground">Administration des litiges et remboursements</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Litiges Ouverts</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-open-disputes">
              {statsLoading ? "-" : stats?.overview.open_disputes || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              + {stats?.overview.investigating || 0} en investigation
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Temps de Résolution</CardTitle>
            <Clock className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-avg-resolution">
              {statsLoading ? "-" : stats?.overview?.avg_resolution_hours !== null && stats?.overview?.avg_resolution_hours !== undefined
                ? `${stats.overview.avg_resolution_hours}h` 
                : "N/A"}
            </div>
            <p className="text-xs text-muted-foreground">
              Temps moyen de résolution
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Résolus</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-resolved">
              {statsLoading ? "-" : stats?.overview.resolved || 0}
            </div>
            <p className="text-xs text-muted-foreground">
              Acheteur: {stats?.overview.resolved_buyer || 0} | Vendeur: {stats?.overview.resolved_seller || 0}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Remboursements</CardTitle>
            <DollarSign className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-refunded">
              {statsLoading ? "-" : `${stats?.overview.total_refunded || "0.00"}€`}
            </div>
            <p className="text-xs text-muted-foreground">
              Taux de litiges: {stats?.overview.dispute_rate_pct || "0"}%
            </p>
          </CardContent>
        </Card>
      </div>

      {stats?.byReason && stats.byReason.length > 0 && (
        <Card className="mb-6">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Répartition par motif</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {stats.byReason.map((item) => (
                <Badge 
                  key={item.reason} 
                  variant="secondary" 
                  className="text-xs"
                >
                  {reasonLabels[item.reason] || item.reason}: {item.count} ({item.percentage}%)
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <CardTitle>Tous les litiges</CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Rechercher..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 w-[200px]"
                  data-testid="input-search-disputes"
                />
              </div>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-[180px]" data-testid="select-status-filter">
                  <SelectValue placeholder="Filtrer par statut" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous les statuts</SelectItem>
                  <SelectItem value="open">Ouverts</SelectItem>
                  <SelectItem value="investigating">En investigation</SelectItem>
                  <SelectItem value="awaiting_info">Attente info</SelectItem>
                  <SelectItem value="resolved_buyer">Résolu (Acheteur)</SelectItem>
                  <SelectItem value="resolved_seller">Résolu (Vendeur)</SelectItem>
                  <SelectItem value="closed">Fermés</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="icon" onClick={() => refetchDisputes()} data-testid="button-refresh">
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {disputesLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : filteredDisputes.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Scale className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Aucun litige trouvé</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredDisputes.map((dispute) => {
                const statusInfo = statusConfig[dispute.status] || statusConfig.open;
                const StatusIcon = statusInfo.icon;
                const urgency = getUrgencyBadge(dispute.hoursOpen);
                const isActiveDispute = ["open", "investigating", "awaiting_info"].includes(dispute.status);
                return (
                  <div
                    key={dispute.id}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg border hover-elevate cursor-pointer"
                    onClick={() => setSelectedDispute(dispute.id)}
                    data-testid={`dispute-row-${dispute.id}`}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Badge className={statusInfo.color}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {statusInfo.label}
                        </Badge>
                        {urgency && isActiveDispute && (
                          <Badge className={urgency.color}>{urgency.label}</Badge>
                        )}
                      </div>
                      <h4 className="font-medium mt-2 truncate">{dispute.listing?.title || "Annonce inconnue"}</h4>
                      <p className="text-sm text-muted-foreground mt-1">
                        {reasonLabels[dispute.reason] || dispute.reason}
                      </p>
                      <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground flex-wrap">
                        <span>Acheteur: {dispute.buyer?.name || "?"}</span>
                        <span>Vendeur: {dispute.seller?.name || "?"}</span>
                        <span>Montant: {dispute.transaction?.amount || "?"}€</span>
                        {isActiveDispute && (
                          <span className="text-muted-foreground/70">
                            Ouvert depuis {Math.round(dispute.hoursOpen)}h
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right text-sm text-muted-foreground shrink-0">
                      <p>{formatDistanceToNow(new Date(dispute.createdAt), { addSuffix: true, locale: fr })}</p>
                      <Button variant="outline" size="sm" className="mt-2">
                        Voir détails
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={!!selectedDispute} onOpenChange={(open) => !open && setSelectedDispute(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Scale className="h-5 w-5" />
              Détails du litige
            </DialogTitle>
            <DialogDescription>
              {disputeDetail?.listing?.title || "Chargement..."}
            </DialogDescription>
          </DialogHeader>

          {detailLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          ) : disputeDetail ? (
            <Tabs defaultValue="info" className="flex-1 flex flex-col overflow-hidden">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="info" data-testid="tab-info">Informations</TabsTrigger>
                <TabsTrigger value="messages" data-testid="tab-messages">
                  Messages ({disputeDetail.messages.length})
                </TabsTrigger>
                <TabsTrigger value="history" data-testid="tab-history">Historique</TabsTrigger>
              </TabsList>

              <TabsContent value="info" className="flex-1 overflow-auto">
                <div className="grid gap-4 md:grid-cols-2">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">Litige</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Statut</span>
                        <Badge className={statusConfig[disputeDetail.dispute.status]?.color}>
                          {statusConfig[disputeDetail.dispute.status]?.label}
                        </Badge>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Raison</span>
                        <span className="font-medium">{disputeDetail.dispute.reason}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Initié par</span>
                        <span>{disputeDetail.dispute.initiatorName}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Date</span>
                        <span>{format(new Date(disputeDetail.dispute.createdAt), "dd/MM/yyyy HH:mm", { locale: fr })}</span>
                      </div>
                      {disputeDetail.dispute.description && (
                        <div className="pt-2">
                          <p className="text-muted-foreground mb-1">Description:</p>
                          <p className="bg-muted p-2 rounded">{disputeDetail.dispute.description}</p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm">Transaction</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Montant total</span>
                        <span className="font-bold">{disputeDetail.transaction?.amount}€</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Frais plateforme</span>
                        <span>{disputeDetail.transaction?.platformFee}€</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Frais vendeur</span>
                        <span>{disputeDetail.transaction?.sellerFee}€</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Statut</span>
                        <Badge variant="outline">{disputeDetail.transaction?.status}</Badge>
                      </div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <User className="h-4 w-4" /> Acheteur
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-1 text-sm">
                      <p className="font-medium">{disputeDetail.buyer?.name}</p>
                      <p className="text-muted-foreground">{disputeDetail.buyer?.email}</p>
                      {disputeDetail.buyer?.phone && (
                        <p className="text-muted-foreground">{disputeDetail.buyer.phone}</p>
                      )}
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <User className="h-4 w-4" /> Vendeur
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-1 text-sm">
                      <p className="font-medium">{disputeDetail.seller?.name}</p>
                      <p className="text-muted-foreground">{disputeDetail.seller?.email}</p>
                      {disputeDetail.seller?.stripeAccountId && (
                        <Badge variant="outline" className="text-xs mt-1">Stripe Connect</Badge>
                      )}
                    </CardContent>
                  </Card>
                </div>

                <div className="flex flex-wrap gap-2 mt-4">
                  {disputeDetail.dispute.status === "open" && (
                    <Button
                      onClick={() => updateStatusMutation.mutate({ disputeId: selectedDispute!, status: "investigating" })}
                      disabled={updateStatusMutation.isPending}
                      data-testid="button-start-investigation"
                    >
                      <Search className="h-4 w-4 mr-2" />
                      Démarrer l'investigation
                    </Button>
                  )}
                  {disputeDetail.dispute.status === "investigating" && (
                    <Button
                      variant="outline"
                      onClick={() => updateStatusMutation.mutate({ disputeId: selectedDispute!, status: "awaiting_info" })}
                      disabled={updateStatusMutation.isPending}
                      data-testid="button-request-info"
                    >
                      <Info className="h-4 w-4 mr-2" />
                      Demander des informations
                    </Button>
                  )}
                  {!["resolved_buyer", "resolved_seller", "resolved_partial", "closed"].includes(disputeDetail.dispute.status) && (
                    <Button
                      onClick={() => setResolutionModalOpen(true)}
                      data-testid="button-open-resolution"
                    >
                      <CheckCircle className="h-4 w-4 mr-2" />
                      Résoudre le litige
                    </Button>
                  )}
                </div>
              </TabsContent>

              <TabsContent value="messages" className="flex-1 flex flex-col overflow-hidden">
                <ScrollArea className="flex-1 pr-4">
                  <div className="space-y-3">
                    {disputeDetail.messages.length === 0 ? (
                      <p className="text-center text-muted-foreground py-8">Aucun message</p>
                    ) : (
                      disputeDetail.messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`p-3 rounded-lg ${
                            msg.isAdminMessage
                              ? "bg-primary/10 border border-primary/20"
                              : "bg-muted"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-medium text-sm flex items-center gap-1">
                              {msg.isAdminMessage && <Badge variant="secondary" className="text-xs">Admin</Badge>}
                              {msg.senderName}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {format(new Date(msg.createdAt), "dd/MM HH:mm", { locale: fr })}
                            </span>
                          </div>
                          <p className="text-sm">{msg.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </ScrollArea>
                <Separator className="my-3" />
                <div className="flex gap-2">
                  <Textarea
                    placeholder="Écrire un message..."
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    className="resize-none"
                    rows={2}
                    data-testid="input-new-message"
                  />
                  <Button
                    onClick={handleSendMessage}
                    disabled={!newMessage.trim() || sendMessageMutation.isPending}
                    className="shrink-0"
                    data-testid="button-send-message"
                  >
                    {sendMessageMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </TabsContent>

              <TabsContent value="history" className="flex-1 overflow-auto">
                <div className="space-y-3">
                  {disputeDetail.transactionHistory.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">Aucun historique</p>
                  ) : (
                    disputeDetail.transactionHistory.map((entry: any, index: number) => (
                      <div key={entry.id || index} className="flex gap-4 p-3 border rounded-lg">
                        <div className="h-2 w-2 rounded-full bg-primary mt-2" />
                        <div className="flex-1">
                          <div className="flex items-center gap-2 text-sm">
                            <Badge variant="outline">{entry.fromStatus}</Badge>
                            <span className="text-muted-foreground">→</span>
                            <Badge variant="outline">{entry.toStatus}</Badge>
                          </div>
                          {entry.notes && (
                            <p className="text-sm text-muted-foreground mt-1">{entry.notes}</p>
                          )}
                          <p className="text-xs text-muted-foreground mt-1">
                            {format(new Date(entry.createdAt), "dd/MM/yyyy HH:mm", { locale: fr })}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </TabsContent>
            </Tabs>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={resolutionModalOpen} onOpenChange={setResolutionModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Résoudre le litige</DialogTitle>
            <DialogDescription>
              Choisissez la résolution et le type de remboursement
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-4">
            <div className="space-y-3">
              <Label>Résolution</Label>
              <RadioGroup value={resolution} onValueChange={setResolution}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="resolved_buyer" id="res-buyer" />
                  <Label htmlFor="res-buyer" className="cursor-pointer">En faveur de l'acheteur</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="resolved_seller" id="res-seller" />
                  <Label htmlFor="res-seller" className="cursor-pointer">En faveur du vendeur</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="resolved_partial" id="res-partial" />
                  <Label htmlFor="res-partial" className="cursor-pointer">Résolution partielle</Label>
                </div>
              </RadioGroup>
            </div>

            <div className="space-y-3">
              <Label>Type de remboursement</Label>
              <RadioGroup value={refundType} onValueChange={setRefundType}>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="full" id="ref-full" />
                  <Label htmlFor="ref-full" className="cursor-pointer">Remboursement total ({disputeDetail?.transaction?.amount}€)</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="partial" id="ref-partial" />
                  <Label htmlFor="ref-partial" className="cursor-pointer">Remboursement partiel</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="seller_fee" id="ref-fee" />
                  <Label htmlFor="ref-fee" className="cursor-pointer">Frais uniquement</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <RadioGroupItem value="none" id="ref-none" />
                  <Label htmlFor="ref-none" className="cursor-pointer">Aucun remboursement</Label>
                </div>
              </RadioGroup>

              {refundType === "partial" && (
                <div className="pl-6 pt-2">
                  <Label htmlFor="custom-amount">Montant personnalisé (€)</Label>
                  <Input
                    id="custom-amount"
                    type="number"
                    value={customRefundAmount}
                    onChange={(e) => setCustomRefundAmount(e.target.value)}
                    placeholder="0.00"
                    className="w-32 mt-1"
                    data-testid="input-custom-refund"
                  />
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notes de résolution</Label>
              <Textarea
                id="notes"
                value={resolutionNotes}
                onChange={(e) => setResolutionNotes(e.target.value)}
                placeholder="Expliquez la décision..."
                rows={3}
                data-testid="input-resolution-notes"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setResolutionModalOpen(false)}>
              Annuler
            </Button>
            <Button
              onClick={handleResolve}
              disabled={resolveMutation.isPending || (refundType === "partial" && !customRefundAmount)}
              data-testid="button-confirm-resolution"
            >
              {resolveMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Confirmer la résolution
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
