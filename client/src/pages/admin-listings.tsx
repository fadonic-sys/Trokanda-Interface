import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import {
  ArrowLeft,
  Search,
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  Plane,
  Hotel,
  MapPin,
  Loader2,
  RefreshCw,
  User,
  Calendar,
  Download,
  Eye,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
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
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ListingDocument {
  id: string;
  listingId: string;
  documentType: string;
  filename: string;
  originalName: string;
  mimeType: string;
  fileSize: string;
  createdAt: string;
}

interface PendingListing {
  id: string;
  title: string;
  description: string;
  type: string;
  destination: string;
  departureCity: string;
  travelDate: string;
  returnDate: string | null;
  originalPrice: string;
  sellingPrice: string;
  moderationStatus: string;
  sellerId: string;
  createdAt: string;
  seller: { id: string; name: string; email: string } | null;
  documentsCount: number;
}

interface AdminStats {
  pendingListings: number;
  totalListings: number;
  totalUsers: number;
  bannedUsers: number;
}

const typeIcons: Record<string, any> = {
  flight: Plane,
  hotel: Hotel,
  activity: MapPin,
};

const typeLabels: Record<string, string> = {
  flight: "Vol",
  hotel: "Hôtel",
  activity: "Activité",
};

function DocumentViewer({ listingId }: { listingId: string }) {
  const { data, isLoading } = useQuery<{ documents: ListingDocument[] }>({
    queryKey: ["/api/listings", listingId, "documents"],
  });

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 p-3 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" />
        Chargement des documents...
      </div>
    );
  }

  const documents = data?.documents || [];

  if (documents.length === 0) {
    return (
      <div className="p-3 text-sm text-muted-foreground">
        Aucun document uploadé
      </div>
    );
  }

  const isImage = (mimeType: string) => mimeType?.startsWith("image/");

  return (
    <div className="p-4 space-y-3 bg-muted/30 rounded-lg">
      <h5 className="text-sm font-medium">Documents justificatifs</h5>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {documents.map((doc) => (
          <div
            key={doc.id}
            className="flex flex-col gap-2 p-3 rounded-md border bg-background"
            data-testid={`document-${doc.id}`}
          >
            {isImage(doc.mimeType) ? (
              <div className="relative aspect-video rounded overflow-hidden bg-muted">
                <img
                  src={`/api/documents/${doc.id}/download`}
                  alt={doc.originalName}
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
              </div>
            ) : (
              <div className="flex items-center justify-center aspect-video rounded bg-muted">
                <FileText className="h-12 w-12 text-muted-foreground" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium truncate" title={doc.originalName}>
                {doc.originalName}
              </p>
              <p className="text-xs text-muted-foreground">
                {(parseInt(doc.fileSize) / 1024).toFixed(1)} KB
              </p>
            </div>
            <a
              href={`/api/documents/${doc.id}/download`}
              download={doc.originalName}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex"
            >
              <Button size="sm" variant="outline" data-testid={`button-download-doc-${doc.id}`}>
                <Download className="h-3 w-3 mr-1" />
                Télécharger
              </Button>
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminListings() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [selectedListing, setSelectedListing] = useState<PendingListing | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [expandedListings, setExpandedListings] = useState<Set<string>>(new Set());

  const toggleExpanded = (listingId: string) => {
    setExpandedListings((prev) => {
      const next = new Set(prev);
      if (next.has(listingId)) {
        next.delete(listingId);
      } else {
        next.add(listingId);
      }
      return next;
    });
  };

  const { data: stats, isLoading: statsLoading } = useQuery<AdminStats>({
    queryKey: ["/api/admin/stats"],
  });

  const {
    data: listingsData,
    isLoading: listingsLoading,
    refetch: refetchListings,
  } = useQuery<{
    listings: PendingListing[];
    pagination: { total: number; limit: number; offset: number };
  }>({
    queryKey: ["/api/admin/listings/pending"],
  });

  const approveMutation = useMutation({
    mutationFn: async (listingId: string) => {
      return apiRequest("POST", `/api/admin/listings/${listingId}/approve`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/listings/pending"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "Annonce approuvée", description: "L'annonce est maintenant visible." });
    },
    onError: () => {
      toast({ title: "Erreur", description: "Impossible d'approuver l'annonce", variant: "destructive" });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: async ({ listingId, reason }: { listingId: string; reason: string }) => {
      return apiRequest("POST", `/api/admin/listings/${listingId}/reject`, { reason });
    },
    onSuccess: () => {
      setRejectModalOpen(false);
      setSelectedListing(null);
      setRejectionReason("");
      queryClient.invalidateQueries({ queryKey: ["/api/admin/listings/pending"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      toast({ title: "Annonce rejetée", description: "Le vendeur a été notifié." });
    },
    onError: () => {
      toast({ title: "Erreur", description: "Impossible de rejeter l'annonce", variant: "destructive" });
    },
  });

  const handleReject = () => {
    if (!selectedListing || !rejectionReason.trim()) return;
    rejectMutation.mutate({ listingId: selectedListing.id, reason: rejectionReason.trim() });
  };

  const filteredListings =
    listingsData?.listings.filter((listing) => {
      if (!searchQuery) return true;
      const query = searchQuery.toLowerCase();
      return (
        listing.title.toLowerCase().includes(query) ||
        listing.destination.toLowerCase().includes(query) ||
        listing.seller?.name.toLowerCase().includes(query)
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
          <h1 className="text-2xl font-bold tracking-tight">Modération des Annonces</h1>
          <p className="text-muted-foreground">Approuver ou rejeter les nouvelles annonces</p>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">En attente</CardTitle>
            <Clock className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-pending">
              {statsLoading ? "-" : stats?.pendingListings || 0}
            </div>
            <p className="text-xs text-muted-foreground">Annonces à modérer</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Total Annonces</CardTitle>
            <FileText className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-total-listings">
              {statsLoading ? "-" : stats?.totalListings || 0}
            </div>
            <p className="text-xs text-muted-foreground">Toutes les annonces</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Utilisateurs</CardTitle>
            <User className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-total-users">
              {statsLoading ? "-" : stats?.totalUsers || 0}
            </div>
            <p className="text-xs text-muted-foreground">Utilisateurs inscrits</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
            <CardTitle className="text-sm font-medium">Bannis</CardTitle>
            <XCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold" data-testid="stat-banned-users">
              {statsLoading ? "-" : stats?.bannedUsers || 0}
            </div>
            <p className="text-xs text-muted-foreground">Utilisateurs bannis</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <CardTitle>Annonces en attente de modération</CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Rechercher..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 w-[200px]"
                  data-testid="input-search-listings"
                />
              </div>
              <Button variant="outline" size="icon" onClick={() => refetchListings()} data-testid="button-refresh">
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {listingsLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : filteredListings.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <CheckCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Aucune annonce en attente de modération</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredListings.map((listing) => {
                const TypeIcon = typeIcons[listing.type] || FileText;
                const isExpanded = expandedListings.has(listing.id);
                return (
                  <div
                    key={listing.id}
                    className="rounded-lg border overflow-hidden"
                    data-testid={`listing-row-${listing.id}`}
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap mb-2">
                          <Badge variant="secondary" className="text-xs">
                            <TypeIcon className="h-3 w-3 mr-1" />
                            {typeLabels[listing.type] || listing.type}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            <Clock className="h-3 w-3 mr-1" />
                            En attente
                          </Badge>
                          {listing.documentsCount > 0 && (
                            <Badge variant="outline" className="text-xs">
                              <FileText className="h-3 w-3 mr-1" />
                              {listing.documentsCount} doc(s)
                            </Badge>
                          )}
                        </div>
                        <h4 className="font-medium truncate">{listing.title}</h4>
                        <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{listing.description}</p>
                        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground flex-wrap">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {listing.destination}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            {new Date(listing.travelDate).toLocaleDateString("fr-FR")}
                          </span>
                          <span className="font-medium text-foreground">{listing.sellingPrice}€</span>
                          <span className="text-muted-foreground/70 line-through">{listing.originalPrice}€</span>
                        </div>
                        <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                          <User className="h-3 w-3" />
                          <span>{listing.seller?.name || "Vendeur inconnu"}</span>
                          <span className="text-muted-foreground/70">
                            {formatDistanceToNow(new Date(listing.createdAt), { addSuffix: true, locale: fr })}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 flex-wrap">
                        {listing.documentsCount > 0 && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => toggleExpanded(listing.id)}
                            data-testid={`button-toggle-docs-${listing.id}`}
                          >
                            {isExpanded ? (
                              <ChevronUp className="h-4 w-4 mr-1" />
                            ) : (
                              <Eye className="h-4 w-4 mr-1" />
                            )}
                            {isExpanded ? "Masquer" : "Voir docs"}
                          </Button>
                        )}
                        <Button
                          variant="outline"
                          size="sm"
                          asChild
                          data-testid={`button-view-${listing.id}`}
                        >
                          <Link href={`/listing/${listing.id}`}>
                            Voir
                          </Link>
                        </Button>
                        <Button
                          variant="default"
                          size="sm"
                          onClick={() => approveMutation.mutate(listing.id)}
                          disabled={approveMutation.isPending}
                          data-testid={`button-approve-${listing.id}`}
                        >
                          {approveMutation.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <CheckCircle className="h-4 w-4 mr-1" />
                          )}
                          Approuver
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => {
                            setSelectedListing(listing);
                            setRejectModalOpen(true);
                          }}
                          data-testid={`button-reject-${listing.id}`}
                        >
                          <XCircle className="h-4 w-4 mr-1" />
                          Rejeter
                        </Button>
                      </div>
                    </div>
                    {isExpanded && listing.documentsCount > 0 && (
                      <div className="border-t">
                        <DocumentViewer listingId={listing.id} />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={rejectModalOpen} onOpenChange={setRejectModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rejeter l'annonce</DialogTitle>
            <DialogDescription>
              {selectedListing?.title}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="rejection-reason">Raison du rejet</Label>
              <Textarea
                id="rejection-reason"
                placeholder="Indiquez la raison du rejet..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                rows={4}
                data-testid="textarea-rejection-reason"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectModalOpen(false)} data-testid="button-cancel-reject">
              Annuler
            </Button>
            <Button
              variant="destructive"
              onClick={handleReject}
              disabled={!rejectionReason.trim() || rejectMutation.isPending}
              data-testid="button-confirm-reject"
            >
              {rejectMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              Confirmer le rejet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
