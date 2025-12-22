import { useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { 
  ShieldCheck, 
  Upload, 
  FileCheck, 
  AlertCircle, 
  Clock, 
  CheckCircle2, 
  XCircle,
  Trash2,
  Camera,
  CreditCard,
  Home,
  Loader2
} from "lucide-react";

interface KycDocument {
  id: string;
  documentType: string;
  fileName: string;
  uploadedAt: string;
}

interface KycStatus {
  status: "not_started" | "pending" | "verified" | "rejected";
  submittedAt?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  documents: KycDocument[];
}

const DOCUMENT_TYPES = [
  {
    type: "id_front",
    label: "Recto de la pièce d'identité",
    description: "CNI, passeport ou permis de conduire",
    icon: CreditCard,
    required: true,
  },
  {
    type: "id_back",
    label: "Verso de la pièce d'identité",
    description: "Si applicable (non requis pour le passeport)",
    icon: CreditCard,
    required: false,
  },
  {
    type: "selfie_with_id",
    label: "Selfie avec pièce d'identité",
    description: "Photo de vous tenant votre pièce d'identité visible",
    icon: Camera,
    required: true,
  },
  {
    type: "proof_of_address",
    label: "Justificatif de domicile",
    description: "Facture ou relevé bancaire de moins de 3 mois",
    icon: Home,
    required: false,
  },
];

export default function KycVerificationPage() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading, user } = useAuth();
  const [uploadingType, setUploadingType] = useState<string | null>(null);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  const { data: kycStatus, isLoading } = useQuery<KycStatus>({
    queryKey: ["/api/kyc/status"],
    enabled: isAuthenticated,
  });

  const uploadMutation = useMutation({
    mutationFn: async ({ file, documentType }: { file: File; documentType: string }) => {
      const formData = new FormData();
      formData.append("document", file);
      formData.append("documentType", documentType);

      const response = await fetch("/api/kyc/upload", {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Erreur lors de l'upload");
      }

      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/kyc/status"] });
      toast({
        title: "Document uploadé",
        description: "Votre document a été ajouté avec succès.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive",
      });
    },
    onSettled: () => {
      setUploadingType(null);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (documentId: string) => {
      return await apiRequest("DELETE", `/api/kyc/documents/${documentId}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/kyc/status"] });
      toast({
        title: "Document supprimé",
        description: "Le document a été supprimé.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible de supprimer le document.",
        variant: "destructive",
      });
    },
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      return await apiRequest("POST", "/api/kyc/submit");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/kyc/status"] });
      toast({
        title: "Demande soumise",
        description: "Votre demande de vérification a été envoyée. Nous la traiterons dans les meilleurs délais.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (documentType: string, event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast({
        title: "Fichier trop volumineux",
        description: "Le fichier ne doit pas dépasser 10 Mo.",
        variant: "destructive",
      });
      return;
    }

    setUploadingType(documentType);
    uploadMutation.mutate({ file, documentType });
    
    if (event.target) {
      event.target.value = "";
    }
  };

  const getDocumentByType = (type: string): KycDocument | undefined => {
    return kycStatus?.documents.find((d) => d.documentType === type);
  };

  const getProgress = () => {
    if (!kycStatus) return 0;
    const requiredTypes = DOCUMENT_TYPES.filter((d) => d.required);
    const uploadedRequired = requiredTypes.filter((d) => 
      kycStatus.documents.some((doc) => doc.documentType === d.type)
    );
    return Math.round((uploadedRequired.length / requiredTypes.length) * 100);
  };

  const canSubmit = () => {
    if (!kycStatus) return false;
    if (kycStatus.status === "pending" || kycStatus.status === "verified") return false;
    const requiredTypes = DOCUMENT_TYPES.filter((d) => d.required);
    return requiredTypes.every((d) => 
      kycStatus.documents.some((doc) => doc.documentType === d.type)
    );
  };

  if (authLoading || isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header />
        <main className="flex-1 container py-8">
          <Skeleton className="h-10 w-64 mb-6" />
          <Skeleton className="h-64 w-full" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col bg-background">
        <Header />
        <main className="flex-1 container py-8">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Connexion requise</AlertTitle>
            <AlertDescription>
              Vous devez être connecté pour accéder à cette page.
            </AlertDescription>
          </Alert>
        </main>
        <Footer />
      </div>
    );
  }

  const renderStatusBadge = () => {
    switch (kycStatus?.status) {
      case "verified":
        return (
          <Badge className="bg-green-500/10 text-green-600 border-green-500/20">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Vérifié
          </Badge>
        );
      case "pending":
        return (
          <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20">
            <Clock className="w-3 h-3 mr-1" />
            En cours de vérification
          </Badge>
        );
      case "rejected":
        return (
          <Badge className="bg-red-500/10 text-red-600 border-red-500/20">
            <XCircle className="w-3 h-3 mr-1" />
            Refusé
          </Badge>
        );
      default:
        return (
          <Badge variant="outline">
            <AlertCircle className="w-3 h-3 mr-1" />
            Non vérifié
          </Badge>
        );
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      <main className="flex-1 container py-8 max-w-3xl">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-8 w-8 text-primary" />
            <div>
              <h1 className="text-2xl font-bold">Vérification d'identité</h1>
              <p className="text-muted-foreground text-sm">
                Sécurisez votre compte et gagnez la confiance des autres utilisateurs
              </p>
            </div>
          </div>
          {renderStatusBadge()}
        </div>

        {kycStatus?.status === "verified" && (
          <Alert className="mb-6 border-green-500/20 bg-green-500/5">
            <CheckCircle2 className="h-4 w-4 text-green-600" />
            <AlertTitle className="text-green-600">Identité vérifiée</AlertTitle>
            <AlertDescription>
              Votre identité a été vérifiée le {new Date(kycStatus.verifiedAt!).toLocaleDateString("fr-FR")}. 
              Vous bénéficiez désormais du badge "Identité vérifiée" sur vos annonces et votre profil.
            </AlertDescription>
          </Alert>
        )}

        {kycStatus?.status === "pending" && (
          <Alert className="mb-6 border-amber-500/20 bg-amber-500/5">
            <Clock className="h-4 w-4 text-amber-600" />
            <AlertTitle className="text-amber-600">Vérification en cours</AlertTitle>
            <AlertDescription>
              Votre demande est en cours de traitement. Nous vous notifierons dès que la vérification sera terminée.
              Délai habituel : 24 à 48 heures.
            </AlertDescription>
          </Alert>
        )}

        {kycStatus?.status === "rejected" && (
          <Alert className="mb-6 border-red-500/20 bg-red-500/5">
            <XCircle className="h-4 w-4 text-red-600" />
            <AlertTitle className="text-red-600">Vérification refusée</AlertTitle>
            <AlertDescription>
              <p className="mb-2">{kycStatus.rejectionReason}</p>
              <p>Vous pouvez soumettre de nouveaux documents pour une nouvelle demande.</p>
            </AlertDescription>
          </Alert>
        )}

        {kycStatus?.status !== "verified" && kycStatus?.status !== "pending" && (
          <Card className="mb-6">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Progression</CardTitle>
              <CardDescription>
                Uploadez les documents requis pour soumettre votre demande
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Progress value={getProgress()} className="h-2" />
              <p className="text-sm text-muted-foreground mt-2">
                {getProgress()}% complété
              </p>
            </CardContent>
          </Card>
        )}

        <div className="space-y-4">
          {DOCUMENT_TYPES.map((docType) => {
            const uploadedDoc = getDocumentByType(docType.type);
            const isUploading = uploadingType === docType.type;
            const IconComponent = docType.icon;

            return (
              <Card key={docType.type} data-testid={`card-kyc-document-${docType.type}`}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    <div className="p-2 rounded-md bg-muted">
                      <IconComponent className="h-5 w-5 text-muted-foreground" />
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-medium">{docType.label}</h3>
                        {docType.required && (
                          <Badge variant="outline" className="text-xs">Requis</Badge>
                        )}
                        {uploadedDoc && (
                          <Badge className="bg-green-500/10 text-green-600 border-green-500/20 text-xs">
                            <FileCheck className="w-3 h-3 mr-1" />
                            Uploadé
                          </Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {docType.description}
                      </p>
                      
                      {uploadedDoc && (
                        <p className="text-xs text-muted-foreground mt-2">
                          {uploadedDoc.fileName} - {new Date(uploadedDoc.uploadedAt).toLocaleDateString("fr-FR")}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {uploadedDoc && kycStatus?.status !== "pending" && kycStatus?.status !== "verified" && (
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => deleteMutation.mutate(uploadedDoc.id)}
                          disabled={deleteMutation.isPending}
                          data-testid={`button-delete-${docType.type}`}
                        >
                          <Trash2 className="h-4 w-4 text-muted-foreground" />
                        </Button>
                      )}
                      
                      {kycStatus?.status !== "pending" && kycStatus?.status !== "verified" && (
                        <>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/jpg,application/pdf"
                            className="hidden"
                            ref={(el) => { fileInputRefs.current[docType.type] = el; }}
                            onChange={(e) => handleFileSelect(docType.type, e)}
                            data-testid={`input-file-${docType.type}`}
                          />
                          <Button
                            variant={uploadedDoc ? "outline" : "default"}
                            size="sm"
                            onClick={() => fileInputRefs.current[docType.type]?.click()}
                            disabled={isUploading}
                            data-testid={`button-upload-${docType.type}`}
                          >
                            {isUploading ? (
                              <>
                                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                                Upload...
                              </>
                            ) : (
                              <>
                                <Upload className="h-4 w-4 mr-2" />
                                {uploadedDoc ? "Remplacer" : "Uploader"}
                              </>
                            )}
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {kycStatus?.status !== "verified" && kycStatus?.status !== "pending" && (
          <div className="mt-8 flex justify-end">
            <Button
              size="lg"
              onClick={() => submitMutation.mutate()}
              disabled={!canSubmit() || submitMutation.isPending}
              data-testid="button-submit-kyc"
            >
              {submitMutation.isPending ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Envoi en cours...
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4 mr-2" />
                  Soumettre ma demande de vérification
                </>
              )}
            </Button>
          </div>
        )}

        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="text-lg">Pourquoi vérifier mon identité ?</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <p className="font-medium">Badge de confiance</p>
                <p className="text-sm text-muted-foreground">
                  Affichez le badge "Identité vérifiée" sur vos annonces et votre profil
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <p className="font-medium">Plus de confiance</p>
                <p className="text-sm text-muted-foreground">
                  Les acheteurs sont plus enclins à acheter auprès de vendeurs vérifiés
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-primary mt-0.5" />
              <div>
                <p className="font-medium">Sécurité renforcée</p>
                <p className="text-sm text-muted-foreground">
                  Protégez votre compte et participez à la sécurisation de la plateforme
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </main>

      <Footer />
    </div>
  );
}
