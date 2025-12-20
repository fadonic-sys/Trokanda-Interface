import { useParams, useLocation } from "wouter";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { Loader2, ArrowLeft, AlertCircle, FileText, Upload, X, Check, Plane, Hotel, MapPin as ActivityIcon } from "lucide-react";
import { Link } from "wouter";
import type { Listing, ListingDocument } from "@shared/schema";

const typeLabels: Record<string, string> = {
  flight: "Vol",
  hotel: "Hôtel",
  activity: "Activité",
};

const typeIcons: Record<string, any> = {
  flight: Plane,
  hotel: Hotel,
  activity: ActivityIcon,
};

export default function EditListingPage() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const listingId = id;

  const [newDocument, setNewDocument] = useState<File | null>(null);

  const { data: listing, isLoading } = useQuery<Listing & { seller: any }>({
    queryKey: ["/api/listings", listingId],
    enabled: !!listingId,
  });

  const { data: documentsData } = useQuery<{ documents: ListingDocument[] }>({
    queryKey: ["/api/listings", listingId, "documents"],
    enabled: !!listingId,
  });

  const uploadDocumentMutation = useMutation({
    mutationFn: async (file: File) => {
      const formData = new FormData();
      formData.append("document", file);
      formData.append("document_type", "reservation_confirmation");
      formData.append("description", "Justificatif de réservation mis à jour");
      
      const response = await fetch(`/api/listings/${listingId}/documents`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      
      if (!response.ok) {
        throw new Error("Erreur lors de l'upload");
      }
      
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/listings", listingId, "documents"] });
      setNewDocument(null);
      toast({
        title: "Document ajouté",
        description: "Votre nouveau justificatif a été uploadé avec succès.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible d'uploader le document.",
        variant: "destructive",
      });
    },
  });

  const resubmitMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/listings/${listingId}/resubmit`, {
        method: "POST",
        credentials: "include",
      });
      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.message || "Erreur lors de la resoumission");
      }
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/listings", listingId] });
      queryClient.invalidateQueries({ queryKey: ["/api/my-listings"] });
      toast({
        title: "Annonce resoumise",
        description: "Votre annonce a été envoyée pour une nouvelle vérification.",
      });
      navigate("/dashboard");
    },
    onError: (error: any) => {
      toast({
        title: "Erreur",
        description: error.message || "Impossible de resoumettre l'annonce.",
        variant: "destructive",
      });
    },
  });

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!listing) {
    return (
      <div className="container mx-auto max-w-2xl py-8 px-4">
        <Card>
          <CardContent className="py-12 text-center">
            <AlertCircle className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-lg font-medium">Annonce non trouvée</p>
            <Link href="/dashboard">
              <Button variant="outline" className="mt-4" data-testid="button-back-dashboard">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Retour au tableau de bord
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const TypeIcon = typeIcons[listing.type] || FileText;
  const documents = documentsData?.documents || [];
  const canResubmit = listing.moderationStatus === "rejected";

  const handleUploadDocument = () => {
    if (newDocument) {
      uploadDocumentMutation.mutate(newDocument);
    }
  };

  const handleResubmit = () => {
    resubmitMutation.mutate();
  };

  return (
    <div className="container mx-auto max-w-3xl py-8 px-4">
      <div className="mb-6">
        <Link href={`/listing/${listingId}`}>
          <Button variant="ghost" size="sm" data-testid="button-back-listing">
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retour à l'annonce
          </Button>
        </Link>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
              <TypeIcon className="h-6 w-6 text-primary" />
            </div>
            <div className="flex-1">
              <CardTitle className="text-xl">{listing.title}</CardTitle>
              <CardDescription className="flex items-center gap-2 mt-1">
                <Badge variant="secondary">{typeLabels[listing.type]}</Badge>
                {listing.moderationStatus === "rejected" && (
                  <Badge variant="destructive">Rejetée</Badge>
                )}
                {listing.moderationStatus === "pending_review" && (
                  <Badge variant="outline">En attente de validation</Badge>
                )}
              </CardDescription>
            </div>
          </div>
        </CardHeader>
      </Card>

      {listing.moderationStatus === "rejected" && listing.rejectionReason && (
        <Card className="mb-6 border-destructive">
          <CardHeader className="pb-2">
            <CardTitle className="text-base text-destructive flex items-center gap-2">
              <AlertCircle className="h-5 w-5" />
              Raison du rejet
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{listing.rejectionReason}</p>
          </CardContent>
        </Card>
      )}

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg">Détails de l'annonce</CardTitle>
          <CardDescription>Vérifiez les informations de votre annonce</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <Label className="text-muted-foreground">Destination</Label>
              <p className="font-medium">{listing.destination}</p>
            </div>
            <div>
              <Label className="text-muted-foreground">Date de voyage</Label>
              <p className="font-medium">{listing.travelDate}</p>
            </div>
            <div>
              <Label className="text-muted-foreground">Prix original</Label>
              <p className="font-medium">{parseFloat(listing.originalPrice as any).toLocaleString("fr-FR")} €</p>
            </div>
            <div>
              <Label className="text-muted-foreground">Prix de vente</Label>
              <p className="font-medium text-primary">{parseFloat(listing.sellingPrice as any).toLocaleString("fr-FR")} €</p>
            </div>
          </div>
          {listing.description && (
            <div>
              <Label className="text-muted-foreground">Description</Label>
              <p className="mt-1">{listing.description}</p>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Documents justificatifs
          </CardTitle>
          <CardDescription>
            {canResubmit 
              ? "Vous pouvez ajouter un nouveau document avant de resoumettre votre annonce"
              : "Documents associés à votre annonce"
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {documents.length > 0 && (
            <div className="space-y-2">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between gap-3 rounded-lg border p-3"
                  data-testid={`document-${doc.id}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-md bg-primary/10">
                      <FileText className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">{doc.originalName}</p>
                      <p className="text-xs text-muted-foreground">
                        {doc.fileSize ? (parseInt(doc.fileSize) / 1024).toFixed(1) : "0"} KB
                      </p>
                    </div>
                  </div>
                  <a
                    href={`/api/documents/${doc.id}/download`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button variant="outline" size="sm" data-testid={`download-doc-${doc.id}`}>
                      Télécharger
                    </Button>
                  </a>
                </div>
              ))}
            </div>
          )}

          {canResubmit && (
            <div className="pt-4 border-t">
              <Label className="text-sm font-medium mb-2 block">Ajouter un nouveau document</Label>
              <div className="space-y-3">
                {newDocument ? (
                  <div className="flex items-center justify-between gap-3 rounded-lg border border-primary/30 bg-primary/5 p-3">
                    <div className="flex items-center gap-3">
                      <FileText className="h-5 w-5 text-primary" />
                      <span className="text-sm font-medium">{newDocument.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setNewDocument(null)}
                        data-testid="button-remove-new-doc"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        onClick={handleUploadDocument}
                        disabled={uploadDocumentMutation.isPending}
                        data-testid="button-upload-doc"
                      >
                        {uploadDocumentMutation.isPending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Upload className="h-4 w-4 mr-1" />
                        )}
                        Uploader
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="relative flex items-center justify-center rounded-lg border-2 border-dashed p-6 transition-colors hover:border-primary/50">
                    <div className="text-center">
                      <Upload className="mx-auto h-8 w-8 text-muted-foreground" />
                      <p className="mt-2 text-sm text-muted-foreground">
                        Cliquez ou glissez un nouveau justificatif
                      </p>
                      <p className="text-xs text-muted-foreground">PDF, PNG ou JPG (max 10MB)</p>
                    </div>
                    <input
                      type="file"
                      className="absolute inset-0 cursor-pointer opacity-0"
                      accept=".pdf,.png,.jpg,.jpeg"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) setNewDocument(file);
                      }}
                      data-testid="input-new-document"
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {canResubmit && (
        <Card>
          <CardContent className="py-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div>
                <p className="font-medium">Prêt à resoumettre ?</p>
                <p className="text-sm text-muted-foreground">
                  Votre annonce sera envoyée pour une nouvelle vérification
                </p>
              </div>
              <Button
                onClick={handleResubmit}
                disabled={resubmitMutation.isPending}
                className="w-full sm:w-auto"
                data-testid="button-resubmit"
              >
                {resubmitMutation.isPending ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Check className="h-4 w-4 mr-2" />
                )}
                Resoumettre l'annonce
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {listing.moderationStatus === "pending_review" && (
        <Card>
          <CardContent className="py-6 text-center">
            <Loader2 className="h-8 w-8 mx-auto mb-3 animate-spin text-primary" />
            <p className="font-medium">En attente de validation</p>
            <p className="text-sm text-muted-foreground">
              Votre annonce est actuellement en cours de vérification par notre équipe
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
