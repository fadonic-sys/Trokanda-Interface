import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { format, formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import {
  ArrowLeft,
  ShieldCheck,
  Clock,
  User,
  Loader2,
  RefreshCw,
  CheckCircle,
  XCircle,
  FileText,
  CreditCard,
  Camera,
  Home,
  ExternalLink,
  AlertCircle,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";

interface KycDocument {
  id: string;
  documentType: string;
  fileName: string;
  fileUrl: string;
  uploadedAt: string;
}

interface PendingKycUser {
  id: string;
  name?: string;
  email?: string;
  avatarUrl?: string;
  kycStatus: string;
  kycSubmittedAt?: string;
  documents: KycDocument[];
}

interface PendingKycResponse {
  users: PendingKycUser[];
}

const DOCUMENT_TYPE_LABELS: Record<string, { label: string; icon: typeof CreditCard }> = {
  id_front: { label: "Recto pièce d'identité", icon: CreditCard },
  id_back: { label: "Verso pièce d'identité", icon: CreditCard },
  selfie_with_id: { label: "Selfie avec pièce", icon: Camera },
  proof_of_address: { label: "Justificatif de domicile", icon: Home },
};

export default function AdminKycPage() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [selectedUser, setSelectedUser] = useState<PendingKycUser | null>(null);
  const [selectedDocument, setSelectedDocument] = useState<KycDocument | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [showImageDialog, setShowImageDialog] = useState(false);

  const { data, isLoading, refetch, isRefetching } = useQuery<PendingKycResponse>({
    queryKey: ["/api/admin/kyc/pending"],
    enabled: isAuthenticated,
  });

  const approveMutation = useMutation({
    mutationFn: (userId: string) => apiRequest("POST", `/api/admin/kyc/${userId}/approve`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/kyc/pending"] });
      toast({
        title: "KYC approuvé",
        description: "L'utilisateur a été notifié de la validation de son identité.",
      });
      setSelectedUser(null);
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible d'approuver le KYC.",
        variant: "destructive",
      });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ userId, reason }: { userId: string; reason: string }) =>
      apiRequest("POST", `/api/admin/kyc/${userId}/reject`, { reason }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/kyc/pending"] });
      toast({
        title: "KYC refusé",
        description: "L'utilisateur a été notifié du refus de sa demande.",
      });
      setSelectedUser(null);
      setShowRejectDialog(false);
      setRejectReason("");
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de refuser le KYC.",
        variant: "destructive",
      });
    },
  });

  const handleViewDocument = (doc: KycDocument) => {
    setSelectedDocument(doc);
    setShowImageDialog(true);
  };

  const handleReject = () => {
    if (!selectedUser || !rejectReason.trim()) return;
    rejectMutation.mutate({ userId: selectedUser.id, reason: rejectReason });
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container py-8">
          <div className="flex items-center justify-center min-h-[60vh]">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-4">
            <Link href="/admin">
              <Button variant="ghost" size="icon" data-testid="button-back-admin">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-8 w-8 text-primary" />
              <div>
                <h1 className="text-2xl font-bold">Vérification KYC</h1>
                <p className="text-muted-foreground text-sm">
                  Valider les demandes de vérification d'identité
                </p>
              </div>
            </div>
          </div>
          <Button
            variant="outline"
            onClick={() => refetch()}
            disabled={isRefetching}
            data-testid="button-refresh-kyc"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isRefetching ? "animate-spin" : ""}`} />
            Actualiser
          </Button>
        </div>

        {data?.users.length === 0 ? (
          <Alert>
            <CheckCircle className="h-4 w-4" />
            <AlertTitle>Aucune demande en attente</AlertTitle>
            <AlertDescription>
              Toutes les demandes de vérification ont été traitées.
            </AlertDescription>
          </Alert>
        ) : (
          <div className="space-y-4">
            {data?.users.map((user) => (
              <Card key={user.id} data-testid={`card-kyc-user-${user.id}`}>
                <CardContent className="p-6">
                  <div className="flex flex-col lg:flex-row gap-6">
                    <div className="flex items-start gap-4 flex-1">
                      <Avatar className="h-12 w-12">
                        <AvatarImage src={user.avatarUrl} />
                        <AvatarFallback>
                          <User className="h-6 w-6" />
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-semibold">{user.name || "Utilisateur"}</h3>
                          <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20">
                            <Clock className="w-3 h-3 mr-1" />
                            En attente
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                        {user.kycSubmittedAt && (
                          <p className="text-xs text-muted-foreground mt-1">
                            Soumis {formatDistanceToNow(new Date(user.kycSubmittedAt), { addSuffix: true, locale: fr })}
                          </p>
                        )}

                        <div className="mt-4">
                          <p className="text-sm font-medium mb-2">Documents fournis :</p>
                          <div className="flex flex-wrap gap-2">
                            {user.documents.map((doc) => {
                              const docInfo = DOCUMENT_TYPE_LABELS[doc.documentType] || { label: doc.documentType, icon: FileText };
                              const IconComponent = docInfo.icon;
                              return (
                                <Button
                                  key={doc.id}
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    setSelectedUser(user);
                                    handleViewDocument(doc);
                                  }}
                                  data-testid={`button-view-doc-${doc.id}`}
                                >
                                  <IconComponent className="h-4 w-4 mr-2" />
                                  {docInfo.label}
                                  <ExternalLink className="h-3 w-3 ml-2" />
                                </Button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex lg:flex-col gap-2 lg:min-w-[150px]">
                      <Button
                        className="flex-1 lg:flex-none"
                        onClick={() => {
                          setSelectedUser(user);
                          approveMutation.mutate(user.id);
                        }}
                        disabled={approveMutation.isPending}
                        data-testid={`button-approve-kyc-${user.id}`}
                      >
                        {approveMutation.isPending ? (
                          <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        ) : (
                          <CheckCircle className="h-4 w-4 mr-2" />
                        )}
                        Approuver
                      </Button>
                      <Button
                        variant="outline"
                        className="flex-1 lg:flex-none"
                        onClick={() => {
                          setSelectedUser(user);
                          setShowRejectDialog(true);
                        }}
                        data-testid={`button-reject-kyc-${user.id}`}
                      >
                        <XCircle className="h-4 w-4 mr-2" />
                        Refuser
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        <Dialog open={showRejectDialog} onOpenChange={setShowRejectDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Refuser la vérification KYC</DialogTitle>
              <DialogDescription>
                Indiquez la raison du refus. L'utilisateur sera notifié et pourra soumettre de nouveaux documents.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="reject-reason">Motif du refus</Label>
                <Textarea
                  id="reject-reason"
                  placeholder="Ex: Document illisible, photo non conforme..."
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  rows={3}
                  data-testid="input-reject-reason"
                />
              </div>
            </div>
            <DialogFooter className="flex-wrap gap-2">
              <Button variant="outline" onClick={() => setShowRejectDialog(false)}>
                Annuler
              </Button>
              <Button
                variant="destructive"
                onClick={handleReject}
                disabled={!rejectReason.trim() || rejectMutation.isPending}
                data-testid="button-confirm-reject"
              >
                {rejectMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <XCircle className="h-4 w-4 mr-2" />
                )}
                Confirmer le refus
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog open={showImageDialog} onOpenChange={setShowImageDialog}>
          <DialogContent className="max-w-3xl">
            <DialogHeader>
              <DialogTitle>
                {selectedDocument && DOCUMENT_TYPE_LABELS[selectedDocument.documentType]?.label}
              </DialogTitle>
              <DialogDescription>
                {selectedDocument?.fileName}
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              {selectedDocument && (
                <div className="relative bg-muted rounded-md overflow-hidden">
                  {selectedDocument.fileUrl.endsWith('.pdf') ? (
                    <div className="flex items-center justify-center p-8">
                      <div className="text-center">
                        <FileText className="h-16 w-16 text-muted-foreground mx-auto mb-4" />
                        <p className="text-muted-foreground mb-4">Document PDF</p>
                        <a
                          href={`/objects/${selectedDocument.fileUrl}`}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button variant="outline">
                            <ExternalLink className="h-4 w-4 mr-2" />
                            Ouvrir dans un nouvel onglet
                          </Button>
                        </a>
                      </div>
                    </div>
                  ) : (
                    <img
                      src={`/objects/${selectedDocument.fileUrl}`}
                      alt={selectedDocument.fileName}
                      className="max-h-[60vh] w-full object-contain"
                    />
                  )}
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
