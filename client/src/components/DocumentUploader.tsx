import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { Upload, FileText, Trash2, CheckCircle, XCircle, Clock, Eye } from "lucide-react";
import type { ListingDocument } from "@shared/schema";

interface DocumentUploaderProps {
  listingId: string;
  isOwner: boolean;
}

const DOCUMENT_TYPES = [
  { value: "electronic_ticket", label: "Billet électronique" },
  { value: "reservation_confirmation", label: "Confirmation de réservation" },
  { value: "receipt", label: "Reçu / Facture" },
  { value: "identity_document", label: "Pièce d'identité" },
  { value: "other", label: "Autre document" },
];

function getStatusBadge(status: string) {
  switch (status) {
    case "verified":
      return (
        <Badge variant="secondary" className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100">
          <CheckCircle className="h-3 w-3 mr-1" />
          Vérifié
        </Badge>
      );
    case "rejected":
      return (
        <Badge variant="destructive">
          <XCircle className="h-3 w-3 mr-1" />
          Rejeté
        </Badge>
      );
    default:
      return (
        <Badge variant="outline">
          <Clock className="h-3 w-3 mr-1" />
          En attente
        </Badge>
      );
  }
}

export default function DocumentUploader({ listingId, isOwner }: DocumentUploaderProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [uploading, setUploading] = useState(false);
  const [documentType, setDocumentType] = useState("reservation_confirmation");
  const [description, setDescription] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const { data, isLoading } = useQuery<{ documents: ListingDocument[] }>({
    queryKey: ["/api/listings", listingId, "documents"],
    enabled: !!listingId,
  });

  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await fetch(`/api/listings/${listingId}/documents`, {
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
      toast({
        title: "Document uploadé",
        description: "Le document est en attente de vérification",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/listings", listingId, "documents"] });
      setSelectedFile(null);
      setDescription("");
    },
    onError: (error: Error) => {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (documentId: string) => {
      const response = await fetch(`/api/documents/${documentId}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.message || "Erreur lors de la suppression");
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Document supprimé",
        description: "Le document a été supprimé avec succès",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/listings", listingId, "documents"] });
      setDeleteId(null);
    },
    onError: (error: Error) => {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  async function handleUpload() {
    if (!selectedFile) {
      toast({
        title: "Erreur",
        description: "Veuillez sélectionner un fichier",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append("document", selectedFile);
    formData.append("document_type", documentType);
    if (description) {
      formData.append("description", description);
    }

    await uploadMutation.mutateAsync(formData);
    setUploading(false);
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "Fichier trop volumineux",
          description: "La taille maximale est de 10 Mo",
          variant: "destructive",
        });
        return;
      }
      setSelectedFile(file);
    }
  }

  const documents = data?.documents || [];

  return (
    <Card data-testid="card-document-uploader">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Documents justificatifs
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isOwner && (
          <div className="space-y-4 p-4 border rounded-md bg-muted/50">
            <div className="space-y-2">
              <Label htmlFor="document-type">Type de document</Label>
              <Select value={documentType} onValueChange={setDocumentType}>
                <SelectTrigger data-testid="select-document-type">
                  <SelectValue placeholder="Sélectionner le type" />
                </SelectTrigger>
                <SelectContent>
                  {DOCUMENT_TYPES.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="file-upload">Fichier</Label>
              <Input
                id="file-upload"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleFileChange}
                data-testid="input-file-upload"
              />
              {selectedFile && (
                <p className="text-sm text-muted-foreground">
                  {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} Ko)
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description (optionnel)</Label>
              <Textarea
                id="description"
                placeholder="Ajoutez une description ou des notes..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="resize-none"
                rows={2}
                data-testid="input-document-description"
              />
            </div>

            <Button
              onClick={handleUpload}
              disabled={!selectedFile || uploading || uploadMutation.isPending}
              className="w-full"
              data-testid="button-upload-document"
            >
              <Upload className="h-4 w-4 mr-2" />
              {uploading || uploadMutation.isPending ? "Upload en cours..." : "Uploader le document"}
            </Button>
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-4 text-muted-foreground">
            Chargement des documents...
          </div>
        ) : documents.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground">
            <FileText className="h-8 w-8 mx-auto mb-2 opacity-50" />
            Aucun document uploadé
          </div>
        ) : (
          <div className="space-y-2">
            {documents.map((doc) => (
              <div
                key={doc.id}
                className="flex items-center justify-between gap-2 p-3 border rounded-md bg-background"
                data-testid={`document-row-${doc.id}`}
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-medium truncate">{doc.originalName}</p>
                    {getStatusBadge(doc.status)}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {DOCUMENT_TYPES.find((t) => t.value === doc.documentType)?.label || doc.documentType}
                    {doc.description && ` - ${doc.description}`}
                  </p>
                  {doc.verificationNotes && doc.status === "rejected" && (
                    <p className="text-sm text-destructive mt-1">
                      Motif: {doc.verificationNotes}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    asChild
                    data-testid={`button-view-document-${doc.id}`}
                  >
                    <a href={`/uploads/${doc.filename}`} target="_blank" rel="noopener noreferrer">
                      <Eye className="h-4 w-4" />
                    </a>
                  </Button>
                  {isOwner && doc.status !== "verified" && (
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => setDeleteId(doc.id)}
                      data-testid={`button-delete-document-${doc.id}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        <AlertDialog open={!!deleteId} onOpenChange={() => setDeleteId(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Supprimer le document ?</AlertDialogTitle>
              <AlertDialogDescription>
                Cette action est irréversible. Le document sera définitivement supprimé.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Annuler</AlertDialogCancel>
              <AlertDialogAction
                onClick={() => deleteId && deleteMutation.mutate(deleteId)}
                className="bg-destructive text-destructive-foreground"
                data-testid="button-confirm-delete"
              >
                Supprimer
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardContent>
    </Card>
  );
}
