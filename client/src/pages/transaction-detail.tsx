import { useParams, Link } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { 
  ArrowLeft, 
  CheckCircle2, 
  Clock, 
  AlertTriangle, 
  XCircle,
  Upload,
  Download,
  FileText,
  User,
  CreditCard,
  Package,
  Shield,
  Plane,
  Hotel,
  Compass,
  MessageSquare
} from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { useState, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

type TransactionDetail = {
  id: string;
  listingId: string;
  buyerId: string;
  sellerId: string;
  amount: string;
  buyerFee: string;
  sellerFee: string;
  platformFee: string;
  status: string;
  transferDocumentUrl: string | null;
  validatedAt: string | null;
  fundsReleasedAt: string | null;
  createdAt: string;
  completedAt: string | null;
  listing: {
    id: string;
    title: string;
    type: string;
    destination: string;
    travelDate: string;
    imageUrl: string | null;
  };
  buyer: { id: string; name: string; email: string; avatarUrl: string | null };
  seller: { id: string; name: string; email: string; avatarUrl: string | null };
  dispute: { id: string; reason: string; description: string; status: string; createdAt: string } | null;
  isSeller: boolean;
};

const statusConfig: Record<string, { label: string; color: string; icon: any }> = {
  pending: { label: "En attente de paiement", color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-400", icon: Clock },
  escrowed: { label: "Paiement reçu - En attente du vendeur", color: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400", icon: Shield },
  transfer_declared: { label: "Transfert déclaré - En attente de confirmation", color: "bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-400", icon: Package },
  receipt_confirmed: { label: "Réception confirmée - Finalisation", color: "bg-cyan-100 text-cyan-800 dark:bg-cyan-900/30 dark:text-cyan-400", icon: CheckCircle2 },
  validated: { label: "Validé - En attente de confirmation", color: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-400", icon: CheckCircle2 },
  completed: { label: "Terminé", color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-400", icon: CheckCircle2 },
  disputed: { label: "Litige en cours", color: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-400", icon: AlertTriangle },
  cancelled: { label: "Annulé", color: "bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-400", icon: XCircle },
  refunded: { label: "Remboursé", color: "bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-400", icon: CreditCard },
};

const typeIcons = {
  flight: Plane,
  hotel: Hotel,
  activity: Compass,
};

const disputeReasons = [
  { value: "document_not_received", label: "Document non reçu" },
  { value: "invalid_document", label: "Document invalide ou illisible" },
  { value: "wrong_information", label: "Informations incorrectes" },
  { value: "fraud", label: "Suspicion de fraude" },
  { value: "other", label: "Autre" },
];

export default function TransactionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();
  const { user } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDisputeDialogOpen, setIsDisputeDialogOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState("");
  const [disputeDescription, setDisputeDescription] = useState("");

  const { data: transaction, isLoading, error } = useQuery<TransactionDetail>({
    queryKey: ["/api/transactions", id],
    enabled: !!id,
  });

  const declareTransferMutation = useMutation({
    mutationFn: (notes: string | undefined = undefined) => apiRequest("POST", `/api/transactions/${id}/declare-transfer`, { notes }),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      toast({ 
        title: "Transfert déclaré", 
        description: data.nextAction || "L'acheteur peut maintenant confirmer la réception." 
      });
    },
    onError: (error: any) => {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
    },
  });

  const confirmReceiptMutation = useMutation({
    mutationFn: (data: { rating?: string; comment?: string }) => 
      apiRequest("POST", `/api/transactions/${id}/confirm-receipt`, data),
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions", id] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions"] });
      toast({ 
        title: "Réception confirmée", 
        description: data.fundsReleased 
          ? "Les fonds ont été versés au vendeur." 
          : "La transaction est terminée."
      });
    },
    onError: (error: any) => {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("document", file);
      const res = await fetch(`/api/transactions/${id}/upload-document`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Upload failed");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions", id] });
      toast({ title: "Document envoyé", description: "Le document a été téléchargé avec succès." });
    },
    onError: () => {
      toast({ title: "Erreur", description: "Échec de l'envoi du document", variant: "destructive" });
    },
  });

  const disputeMutation = useMutation({
    mutationFn: (data: { reason: string; description: string }) => 
      apiRequest("POST", `/api/transactions/${id}/dispute`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/transactions", id] });
      setIsDisputeDialogOpen(false);
      toast({ title: "Litige ouvert", description: "Notre équipe va examiner votre demande." });
    },
    onError: (error: any) => {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
    },
  });

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      uploadMutation.mutate(file);
    }
  };

  const handleCreateDispute = () => {
    if (!disputeReason) {
      toast({ title: "Erreur", description: "Veuillez sélectionner une raison", variant: "destructive" });
      return;
    }
    disputeMutation.mutate({ reason: disputeReason, description: disputeDescription });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Chargement...</div>
      </div>
    );
  }

  if (error || !transaction) {
    return (
      <div className="min-h-screen bg-background p-6">
        <Card className="max-w-2xl mx-auto">
          <CardContent className="pt-6 text-center">
            <AlertTriangle className="h-12 w-12 text-destructive mx-auto mb-4" />
            <h2 className="text-xl font-semibold mb-2">Transaction introuvable</h2>
            <p className="text-muted-foreground mb-4">Cette transaction n'existe pas ou vous n'avez pas l'autorisation de la consulter.</p>
            <Link href="/dashboard">
              <Button>Retour au tableau de bord</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const status = statusConfig[transaction.status] || statusConfig.pending;
  const StatusIcon = status.icon;
  const TypeIcon = typeIcons[transaction.listing?.type as keyof typeof typeIcons] || Package;

  const sellerReceives = parseFloat(transaction.amount) - parseFloat(transaction.sellerFee) - parseFloat(transaction.platformFee);
  const buyerPaid = parseFloat(transaction.amount) + parseFloat(transaction.buyerFee);

  const isPaymentComplete = ["escrowed", "transfer_declared", "receipt_confirmed", "validated", "completed"].includes(transaction.status);
  const isTransferDeclared = ["transfer_declared", "receipt_confirmed", "validated", "completed"].includes(transaction.status);
  const isReceiptConfirmed = ["receipt_confirmed", "completed"].includes(transaction.status);
  
  const workflowSteps = [
    { id: 1, label: "Paiement", completed: isPaymentComplete },
    { id: 2, label: "Déclaration transfert", completed: isTransferDeclared },
    { id: 3, label: "Confirmation réception", completed: isReceiptConfirmed },
    { id: 4, label: "Fonds libérés", completed: transaction.status === "completed" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-4xl mx-auto p-4 md:p-6 space-y-6">
        <div className="flex items-center gap-4">
          <Link href="/dashboard">
            <Button variant="ghost" size="icon" data-testid="button-back">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">Détails de la transaction</h1>
            <p className="text-sm text-muted-foreground">ID: {transaction.id.slice(0, 8)}...</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Badge className={status.color}>
            <StatusIcon className="h-3 w-3 mr-1" />
            {status.label}
          </Badge>
          <span className="text-sm text-muted-foreground">
            {format(new Date(transaction.createdAt), "d MMMM yyyy 'à' HH:mm", { locale: fr })}
          </span>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Progression de la transaction</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              {workflowSteps.map((step, index) => (
                <div key={step.id} className="flex items-center flex-1">
                  <div className="flex flex-col items-center">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                      step.completed 
                        ? "bg-primary text-primary-foreground" 
                        : "bg-muted text-muted-foreground"
                    }`}>
                      {step.completed ? <CheckCircle2 className="h-4 w-4" /> : step.id}
                    </div>
                    <span className="text-xs mt-1 text-center">{step.label}</span>
                  </div>
                  {index < workflowSteps.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-2 ${
                      workflowSteps[index + 1]?.completed ? "bg-primary" : "bg-muted"
                    }`} />
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <TypeIcon className="h-5 w-5 text-primary" />
                Annonce
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="font-semibold">{transaction.listing?.title}</p>
                <p className="text-sm text-muted-foreground">{transaction.listing?.destination}</p>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span>{transaction.listing?.travelDate}</span>
              </div>
              <Link href={`/listing/${transaction.listingId}`}>
                <Button variant="outline" size="sm" className="w-full" data-testid="button-view-listing">
                  Voir l'annonce
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <CreditCard className="h-5 w-5 text-primary" />
                Récapitulatif financier
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Prix de vente</span>
                <span>{parseFloat(transaction.amount).toFixed(2)} EUR</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Frais acheteur (5%)</span>
                <span>{parseFloat(transaction.buyerFee).toFixed(2)} EUR</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Frais vendeur (5%)</span>
                <span>{parseFloat(transaction.sellerFee).toFixed(2)} EUR</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Commission plateforme (20%)</span>
                <span>{parseFloat(transaction.platformFee).toFixed(2)} EUR</span>
              </div>
              <Separator />
              <div className="flex justify-between font-semibold">
                <span>{transaction.isSeller ? "Vous recevez" : "Vous avez payé"}</span>
                <span className="text-primary">
                  {transaction.isSeller ? sellerReceives.toFixed(2) : buyerPaid.toFixed(2)} EUR
                </span>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <User className="h-5 w-5 text-primary" />
                {transaction.isSeller ? "Acheteur" : "Vendeur"}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <User className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <p className="font-medium">
                    {transaction.isSeller ? transaction.buyer?.name : transaction.seller?.name}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {transaction.isSeller ? transaction.buyer?.email : transaction.seller?.email}
                  </p>
                </div>
              </div>
              <Link href={`/dashboard?tab=messages&userId=${transaction.isSeller ? transaction.buyerId : transaction.sellerId}`}>
                <Button variant="outline" size="sm" className="w-full mt-4" data-testid="button-message">
                  <MessageSquare className="h-4 w-4 mr-2" />
                  Envoyer un message
                </Button>
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <FileText className="h-5 w-5 text-primary" />
                Documents
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {transaction.transferDocumentUrl ? (
                <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                  <div className="flex items-center gap-2">
                    <FileText className="h-5 w-5 text-primary" />
                    <span className="text-sm">Document de transfert</span>
                  </div>
                  <a href={transaction.transferDocumentUrl} download>
                    <Button variant="outline" size="sm" data-testid="button-download-document">
                      <Download className="h-4 w-4 mr-1" />
                      Télécharger
                    </Button>
                  </a>
                </div>
              ) : (
                <div className="text-center py-4 text-muted-foreground">
                  <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Aucun document pour le moment</p>
                </div>
              )}

              {transaction.isSeller && (transaction.status === "pending" || transaction.status === "escrowed") && (
                <>
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileSelect}
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="hidden"
                    data-testid="input-document-upload"
                  />
                  <Button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploadMutation.isPending}
                    className="w-full"
                    data-testid="button-upload-document"
                  >
                    <Upload className="h-4 w-4 mr-2" />
                    {uploadMutation.isPending ? "Envoi en cours..." : "Envoyer le document"}
                  </Button>
                  <p className="text-xs text-muted-foreground text-center">
                    PDF, JPG ou PNG - Max 10 Mo
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </div>

        {transaction.status === "disputed" && transaction.dispute && (
          <Card className="border-destructive">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg text-destructive">
                <AlertTriangle className="h-5 w-5" />
                Litige en cours
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label className="text-muted-foreground">Raison</Label>
                <p className="font-medium">
                  {disputeReasons.find(r => r.value === transaction.dispute?.reason)?.label || transaction.dispute.reason}
                </p>
              </div>
              {transaction.dispute.description && (
                <div>
                  <Label className="text-muted-foreground">Description</Label>
                  <p>{transaction.dispute.description}</p>
                </div>
              )}
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                Ouvert le {format(new Date(transaction.dispute.createdAt), "d MMMM yyyy", { locale: fr })}
              </div>
              <div className="bg-muted p-3 rounded-lg">
                <p className="text-sm">
                  Notre équipe examine votre litige. Nous vous contacterons sous 48h avec une résolution.
                </p>
              </div>
            </CardContent>
          </Card>
        )}

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <Shield className="h-5 w-5 text-primary" />
              Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Seller action: Declare transfer when payment is escrowed */}
            {transaction.isSeller && (transaction.status === "escrowed" || transaction.status === "pending") && (
              <div className="space-y-3">
                <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
                  <h4 className="font-medium text-primary mb-1">Action requise</h4>
                  <p className="text-sm text-muted-foreground">
                    Le paiement a été reçu et est en séquestre. Veuillez transférer la réservation à l'acheteur puis déclarer le transfert.
                  </p>
                </div>
                <Button
                  onClick={() => declareTransferMutation.mutate(undefined)}
                  disabled={declareTransferMutation.isPending}
                  className="w-full"
                  data-testid="button-declare-transfer"
                >
                  <Package className="h-4 w-4 mr-2" />
                  {declareTransferMutation.isPending ? "Déclaration..." : "Déclarer le transfert effectué"}
                </Button>
              </div>
            )}

            {/* Legacy: Seller validate for old pending transactions */}
            {transaction.isSeller && transaction.status === "validated" && (
              <div className="text-center py-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <CheckCircle2 className="h-8 w-8 text-blue-500 mx-auto mb-2" />
                <p className="font-medium text-blue-700 dark:text-blue-400">En attente de confirmation</p>
                <p className="text-sm text-muted-foreground">
                  L'acheteur doit confirmer la réception de la réservation.
                </p>
              </div>
            )}

            {/* Seller waiting for buyer confirmation after transfer declared */}
            {transaction.isSeller && transaction.status === "transfer_declared" && (
              <div className="text-center py-4 bg-teal-50 dark:bg-teal-900/20 rounded-lg">
                <Package className="h-8 w-8 text-teal-500 mx-auto mb-2" />
                <p className="font-medium text-teal-700 dark:text-teal-400">Transfert déclaré</p>
                <p className="text-sm text-muted-foreground">
                  En attente de confirmation de réception par l'acheteur. Les fonds seront libérés automatiquement.
                </p>
              </div>
            )}

            {/* Buyer action: Confirm receipt when transfer is declared */}
            {!transaction.isSeller && (transaction.status === "transfer_declared" || transaction.status === "validated") && (
              <div className="space-y-3">
                <div className="bg-primary/5 border border-primary/20 rounded-lg p-4">
                  <h4 className="font-medium text-primary mb-1">Action requise</h4>
                  <p className="text-sm text-muted-foreground">
                    Le vendeur a déclaré avoir effectué le transfert. Vérifiez que vous avez bien reçu la réservation puis confirmez.
                  </p>
                </div>
                <Button
                  onClick={() => confirmReceiptMutation.mutate({})}
                  disabled={confirmReceiptMutation.isPending}
                  className="w-full"
                  data-testid="button-confirm-receipt"
                >
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  {confirmReceiptMutation.isPending ? "Confirmation..." : "Confirmer la réception"}
                </Button>
              </div>
            )}

            {/* Buyer waiting state when payment is escrowed */}
            {!transaction.isSeller && transaction.status === "escrowed" && (
              <div className="text-center py-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
                <Shield className="h-8 w-8 text-blue-500 mx-auto mb-2" />
                <p className="font-medium text-blue-700 dark:text-blue-400">Paiement sécurisé</p>
                <p className="text-sm text-muted-foreground">
                  Votre paiement est en séquestre. Le vendeur va transférer la réservation.
                </p>
              </div>
            )}

            {transaction.status === "completed" && (
              <div className="text-center py-4">
                <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-2" />
                <p className="font-medium text-green-700 dark:text-green-400">Transaction terminée</p>
                <p className="text-sm text-muted-foreground">
                  {transaction.isSeller 
                    ? "Les fonds ont été versés sur votre compte." 
                    : "Merci pour votre achat !"}
                </p>
              </div>
            )}

            {transaction.status !== "completed" && transaction.status !== "refunded" && transaction.status !== "disputed" && (
              <Dialog open={isDisputeDialogOpen} onOpenChange={setIsDisputeDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="w-full" data-testid="button-open-dispute">
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    Signaler un problème
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Ouvrir un litige</DialogTitle>
                    <DialogDescription>
                      Décrivez le problème rencontré. Notre équipe examinera votre demande.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Raison du litige</Label>
                      <Select value={disputeReason} onValueChange={setDisputeReason}>
                        <SelectTrigger data-testid="select-dispute-reason">
                          <SelectValue placeholder="Sélectionnez une raison" />
                        </SelectTrigger>
                        <SelectContent>
                          {disputeReasons.map(reason => (
                            <SelectItem key={reason.value} value={reason.value}>
                              {reason.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Description (optionnel)</Label>
                      <Textarea
                        value={disputeDescription}
                        onChange={(e) => setDisputeDescription(e.target.value)}
                        placeholder="Donnez plus de détails sur le problème..."
                        rows={4}
                        data-testid="input-dispute-description"
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setIsDisputeDialogOpen(false)}>
                      Annuler
                    </Button>
                    <Button 
                      onClick={handleCreateDispute} 
                      disabled={disputeMutation.isPending}
                      variant="destructive"
                      data-testid="button-submit-dispute"
                    >
                      {disputeMutation.isPending ? "Envoi..." : "Soumettre le litige"}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
