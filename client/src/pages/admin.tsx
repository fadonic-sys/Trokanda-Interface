import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link, useLocation } from "wouter";
import { format, formatDistanceToNow } from "date-fns";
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
  Ban,
  UserX,
  UserCheck,
  Mail,
  Shield,
  Globe,
  Scale,
  AlertTriangle,
  LayoutDashboard,
  Users,
  ClipboardList,
  History,
  Euro,
  TrendingUp,
  CreditCard,
  Receipt,
  ArrowUpRight,
  ArrowDownRight,
  Wallet,
  Banknote,
  Plus,
  Minus,
  Trash2,
  Settings,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface AdminStats {
  users: {
    total: number;
    banned: number;
  };
  listings: {
    total: number;
    pending: number;
    active: number;
  };
  transactions: {
    total: number;
    completed: number;
    statusBreakdown: Record<string, number>;
  };
  disputes: {
    open: number;
  };
  finance: {
    totalVolume: number;
    totalPlatformFees: number;
    totalBuyerFees: number;
    totalSellerFees: number;
    totalCommissions: number;
  };
  monthlyRevenue: Array<{
    month: string;
    volume: number;
    platformFees: number;
    transactionCount: number;
  }>;
  recentTransactions: Array<{
    id: string;
    amount: string;
    platformFee: string;
    status: string;
    createdAt: string;
    listingTitle: string;
    buyerName: string;
    sellerName: string;
  }>;
}

interface PendingListing {
  id: string;
  title: string;
  description: string;
  type: string;
  destination: string;
  travelDate: string;
  originalPrice: string;
  sellingPrice: string;
  moderationStatus: string;
  sellerId: string;
  createdAt: string;
  seller: { id: string; name: string; email: string } | null;
  documentsCount: number;
}

interface ArchivedListing {
  id: string;
  title: string;
  description: string;
  type: string;
  destination: string;
  travelDate: string;
  originalPrice: string;
  sellingPrice: string;
  status: string;
  sellerId: string;
  createdAt: string;
  imageUrl?: string | null;
  seller: { id: string; name: string; email: string } | null;
}

interface UserData {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  country: string | null;
  isBanned: boolean;
  bannedAt: string | null;
  banReason: string | null;
  role: string;
  isAdmin: boolean;
  isProfessionalSeller: boolean;
  stripeAccountComplete: boolean;
  createdAt: string;
}

interface AuditLog {
  id: string;
  adminId: string;
  action: string;
  targetType: string;
  targetId: string;
  details: Record<string, any> | null;
  ipAddress: string | null;
  createdAt: string;
  admin: { id: string; name: string; email: string } | null;
}

interface WalletStats {
  totalAvailable: number;
  totalPending: number;
  totalLocked: number;
  totalCashback: number;
  pendingWithdrawals: number;
  pendingWithdrawalsAmount: number;
  completedWithdrawalsThisMonth: number;
}

interface AdminWallet {
  id: string;
  userId: string;
  pendingBalance: string;
  availableBalance: string;
  lockedBalance: string;
  cashbackBalance: string;
  currency: string;
  createdAt: string;
  updatedAt: string;
  user: { id: string; name: string; email: string } | null;
}

interface AdminWithdrawal {
  id: string;
  userId: string;
  walletId: string;
  amount: string;
  currency: string;
  status: string;
  bankAccountHolder: string | null;
  bankIban: string | null;
  bankBic: string | null;
  bankCountry: string | null;
  kycRequired: boolean;
  processedAt: string | null;
  failureReason: string | null;
  createdAt: string;
  user: { id: string; name: string; email: string; kycStatus: string } | null;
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

const actionConfig: Record<string, { label: string; color: string; icon: any }> = {
  listing_approved: { label: "Annonce approuvée", color: "bg-green-500/10 text-green-600 dark:text-green-400", icon: CheckCircle },
  listing_rejected: { label: "Annonce rejetée", color: "bg-red-500/10 text-red-600 dark:text-red-400", icon: XCircle },
  user_banned: { label: "Utilisateur banni", color: "bg-red-500/10 text-red-600 dark:text-red-400", icon: Ban },
  user_unbanned: { label: "Utilisateur réhabilité", color: "bg-green-500/10 text-green-600 dark:text-green-400", icon: UserCheck },
  document_verified: { label: "Document vérifié", color: "bg-blue-500/10 text-blue-600 dark:text-blue-400", icon: FileText },
};

export default function AdminDashboard() {
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("overview");
  
  const [listingSearch, setListingSearch] = useState("");
  const [userSearch, setUserSearch] = useState("");
  const [banFilter, setBanFilter] = useState<string>("all");
  
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [selectedListing, setSelectedListing] = useState<PendingListing | null>(null);
  const [rejectionReason, setRejectionReason] = useState("");
  
  const [banModalOpen, setBanModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const [banReason, setBanReason] = useState("");

  const [withdrawalFilter, setWithdrawalFilter] = useState<string>("pending");
  const [processWithdrawalId, setProcessWithdrawalId] = useState<string | null>(null);
  const [processWithdrawalNotes, setProcessWithdrawalNotes] = useState("");
  const [adjustWalletId, setAdjustWalletId] = useState<string | null>(null);
  const [adjustAmount, setAdjustAmount] = useState("");
  const [adjustType, setAdjustType] = useState<"credit" | "debit">("credit");
  const [adjustReason, setAdjustReason] = useState("");

  const [manageSearch, setManageSearch] = useState("");
  const [manageStatusFilter, setManageStatusFilter] = useState<string>("all");
  const [manageTypeFilter, setManageTypeFilter] = useState<string>("all");
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [listingToDelete, setListingToDelete] = useState<any | null>(null);
  const [deleteReason, setDeleteReason] = useState("");

  const { data: currentUser, isLoading: userLoading } = useQuery<any>({
    queryKey: ["/api/auth/user"],
  });

  const { data: stats, isLoading: statsLoading, refetch: refetchStats } = useQuery<AdminStats>({
    queryKey: ["/api/admin/stats"],
    enabled: !!currentUser?.isAdmin,
  });

  const { data: listingsData, isLoading: listingsLoading, refetch: refetchListings } = useQuery<{
    listings: PendingListing[];
    pagination: { total: number };
  }>({
    queryKey: ["/api/admin/listings/pending"],
    enabled: !!currentUser?.isAdmin,
  });

  const { data: usersData, isLoading: usersLoading, refetch: refetchUsers } = useQuery<{
    users: UserData[];
    pagination: { total: number };
  }>({
    queryKey: ["/api/admin/users", userSearch, banFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (userSearch) params.append("search", userSearch);
      if (banFilter !== "all") params.append("isBanned", banFilter);
      const res = await fetch(`/api/admin/users?${params.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch users");
      return res.json();
    },
    enabled: !!currentUser?.isAdmin,
  });

  const { data: logsData, isLoading: logsLoading, refetch: refetchLogs } = useQuery<{
    logs: AuditLog[];
    pagination: { total: number };
  }>({
    queryKey: ["/api/admin/logs"],
    enabled: !!currentUser?.isAdmin,
  });

  const { data: archivesData, isLoading: archivesLoading } = useQuery<ArchivedListing[]>({
    queryKey: ["/api/admin/archives"],
    enabled: !!currentUser?.isAdmin,
  });

  const { data: walletStats, isLoading: walletStatsLoading, refetch: refetchWalletStats } = useQuery<WalletStats>({
    queryKey: ["/api/admin/wallet-stats"],
    enabled: !!currentUser?.isAdmin,
  });

  const { data: walletsData, isLoading: walletsLoading, refetch: refetchWallets } = useQuery<{
    wallets: AdminWallet[];
    pagination: { total: number };
  }>({
    queryKey: ["/api/admin/wallets"],
    enabled: !!currentUser?.isAdmin,
  });

  const { data: withdrawalsData, isLoading: withdrawalsLoading, refetch: refetchWithdrawals } = useQuery<{
    withdrawals: AdminWithdrawal[];
    pagination: { total: number };
  }>({
    queryKey: ["/api/admin/withdrawals", withdrawalFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (withdrawalFilter !== "all") params.append("status", withdrawalFilter);
      const res = await fetch(`/api/admin/withdrawals?${params.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch withdrawals");
      return res.json();
    },
    enabled: !!currentUser?.isAdmin,
  });

  const { data: allListingsData, isLoading: allListingsLoading, refetch: refetchAllListings } = useQuery<{
    listings: any[];
    pagination: { total: number; page: number; limit: number; totalPages: number };
  }>({
    queryKey: ["/api/admin/listings/all", manageSearch, manageStatusFilter, manageTypeFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (manageSearch) params.append("search", manageSearch);
      if (manageStatusFilter !== "all") params.append("status", manageStatusFilter);
      if (manageTypeFilter !== "all") params.append("type", manageTypeFilter);
      const res = await fetch(`/api/admin/listings/all?${params.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch listings");
      return res.json();
    },
    enabled: !!currentUser?.isAdmin,
  });

  const approveMutation = useMutation({
    mutationFn: async (listingId: string) => {
      return apiRequest("POST", `/api/admin/listings/${listingId}/approve`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/listings/pending"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/logs"] });
      toast({ title: "Annonce approuvée" });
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
      queryClient.invalidateQueries({ queryKey: ["/api/admin/logs"] });
      toast({ title: "Annonce rejetée" });
    },
    onError: () => {
      toast({ title: "Erreur", description: "Impossible de rejeter l'annonce", variant: "destructive" });
    },
  });

  const banMutation = useMutation({
    mutationFn: async ({ userId, reason }: { userId: string; reason: string }) => {
      return apiRequest("POST", `/api/admin/users/${userId}/ban`, { reason });
    },
    onSuccess: () => {
      setBanModalOpen(false);
      setSelectedUser(null);
      setBanReason("");
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/logs"] });
      toast({ title: "Utilisateur banni" });
    },
    onError: () => {
      toast({ title: "Erreur", description: "Impossible de bannir l'utilisateur", variant: "destructive" });
    },
  });

  const unbanMutation = useMutation({
    mutationFn: async (userId: string) => {
      return apiRequest("POST", `/api/admin/users/${userId}/unban`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/logs"] });
      toast({ title: "Utilisateur réhabilité" });
    },
    onError: () => {
      toast({ title: "Erreur", variant: "destructive" });
    },
  });

  const processWithdrawalMutation = useMutation({
    mutationFn: async ({ id, status, notes }: { id: string; status: string; notes?: string }) => {
      return apiRequest("POST", `/api/admin/withdrawals/${id}/process`, { status, notes });
    },
    onSuccess: () => {
      setProcessWithdrawalId(null);
      setProcessWithdrawalNotes("");
      queryClient.invalidateQueries({ queryKey: ["/api/admin/withdrawals"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/wallet-stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/logs"] });
      toast({ title: "Retrait traité avec succès" });
    },
    onError: () => {
      toast({ title: "Erreur", description: "Impossible de traiter le retrait", variant: "destructive" });
    },
  });

  const adjustWalletMutation = useMutation({
    mutationFn: async ({ walletId, amount, type, reason }: { walletId: string; amount: string; type: string; reason: string }) => {
      return apiRequest("POST", `/api/admin/wallets/${walletId}/adjust`, { amount, type, reason });
    },
    onSuccess: () => {
      setAdjustWalletId(null);
      setAdjustAmount("");
      setAdjustType("credit");
      setAdjustReason("");
      queryClient.invalidateQueries({ queryKey: ["/api/admin/wallets"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/wallet-stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/logs"] });
      toast({ title: "Ajustement effectué avec succès" });
    },
    onError: () => {
      toast({ title: "Erreur", description: "Impossible d'effectuer l'ajustement", variant: "destructive" });
    },
  });

  const deleteListingMutation = useMutation({
    mutationFn: async ({ listingId, reason }: { listingId: string; reason?: string }) => {
      return apiRequest("DELETE", `/api/admin/listings/${listingId}`, { reason });
    },
    onSuccess: () => {
      setDeleteModalOpen(false);
      setListingToDelete(null);
      setDeleteReason("");
      queryClient.invalidateQueries({ queryKey: ["/api/admin/listings/all"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/listings/pending"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/stats"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/logs"] });
      toast({ title: "Annonce supprimée avec succès" });
    },
    onError: (error: any) => {
      toast({ 
        title: "Erreur", 
        description: error?.message || "Impossible de supprimer l'annonce", 
        variant: "destructive" 
      });
    },
  });

  if (userLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!currentUser?.isAdmin) {
    return (
      <div className="container mx-auto px-4 py-12 max-w-2xl text-center">
        <Shield className="h-16 w-16 mx-auto mb-4 text-muted-foreground" />
        <h1 className="text-2xl font-bold mb-2">Accès refusé</h1>
        <p className="text-muted-foreground mb-6">
          Vous n'avez pas les permissions nécessaires pour accéder au panneau d'administration.
        </p>
        <Button asChild>
          <Link href="/">Retour à l'accueil</Link>
        </Button>
      </div>
    );
  }

  const filteredListings = listingsData?.listings.filter((listing) => {
    if (!listingSearch) return true;
    const query = listingSearch.toLowerCase();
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
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Shield className="h-6 w-6 text-primary" />
            Panneau d'Administration
          </h1>
          <p className="text-muted-foreground">Gérez les annonces, utilisateurs et consultez les logs</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-7 lg:w-auto lg:inline-flex">
          <TabsTrigger value="overview" className="gap-2" data-testid="tab-overview">
            <LayoutDashboard className="h-4 w-4" />
            <span className="hidden sm:inline">Vue d'ensemble</span>
          </TabsTrigger>
          <TabsTrigger value="listings" className="gap-2" data-testid="tab-listings">
            <ClipboardList className="h-4 w-4" />
            <span className="hidden sm:inline">Modération</span>
            {stats?.listings?.pending ? (
              <Badge variant="destructive" className="ml-1 h-5 px-1.5 text-xs">
                {stats.listings.pending}
              </Badge>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="manage" className="gap-2" data-testid="tab-manage">
            <Settings className="h-4 w-4" />
            <span className="hidden sm:inline">Gestion</span>
          </TabsTrigger>
          <TabsTrigger value="finance" className="gap-2" data-testid="tab-finance">
            <Wallet className="h-4 w-4" />
            <span className="hidden sm:inline">Finance</span>
            {walletStats?.pendingWithdrawals ? (
              <Badge variant="destructive" className="ml-1 h-5 px-1.5 text-xs">
                {walletStats.pendingWithdrawals}
              </Badge>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="archives" className="gap-2" data-testid="tab-archives">
            <ClipboardList className="h-4 w-4" />
            <span className="hidden sm:inline">Archives</span>
          </TabsTrigger>
          <TabsTrigger value="users" className="gap-2" data-testid="tab-users">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Utilisateurs</span>
          </TabsTrigger>
          <TabsTrigger value="logs" className="gap-2" data-testid="tab-logs">
            <History className="h-4 w-4" />
            <span className="hidden sm:inline">Logs</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card className="cursor-pointer hover-elevate" onClick={() => setActiveTab("listings")}>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium">En attente</CardTitle>
                <Clock className="h-4 w-4 text-yellow-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="stat-pending">
                  {statsLoading ? "-" : stats?.listings?.pending || 0}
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
                  {statsLoading ? "-" : stats?.listings?.total || 0}
                </div>
                <p className="text-xs text-muted-foreground">{stats?.listings?.active || 0} actives</p>
              </CardContent>
            </Card>

            <Card className="cursor-pointer hover-elevate" onClick={() => setActiveTab("users")}>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium">Utilisateurs</CardTitle>
                <User className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="stat-total-users">
                  {statsLoading ? "-" : stats?.users?.total || 0}
                </div>
                <p className="text-xs text-muted-foreground">{stats?.users?.banned || 0} bannis</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium">Litiges ouverts</CardTitle>
                <Scale className="h-4 w-4 text-orange-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="stat-disputes">
                  {statsLoading ? "-" : stats?.disputes?.open || 0}
                </div>
                <p className="text-xs text-muted-foreground">À résoudre</p>
              </CardContent>
            </Card>

            </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20">
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium">Volume Total</CardTitle>
                <Euro className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-primary" data-testid="stat-volume">
                  {statsLoading ? "-" : `${(stats?.finance?.totalVolume || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })}€`}
                </div>
                <p className="text-xs text-muted-foreground">Transactions complétées</p>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-green-500/5 to-green-500/10 border-green-500/20">
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium">Commissions Totales</CardTitle>
                <TrendingUp className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600" data-testid="stat-commissions">
                  {statsLoading ? "-" : `${(stats?.finance?.totalCommissions || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })}€`}
                </div>
                <p className="text-xs text-muted-foreground">Revenus plateforme</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium">Frais Plateforme (20%)</CardTitle>
                <Receipt className="h-4 w-4 text-blue-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="stat-platform-fees">
                  {statsLoading ? "-" : `${(stats?.finance?.totalPlatformFees || 0).toLocaleString('fr-FR', { minimumFractionDigits: 2 })}€`}
                </div>
                <p className="text-xs text-muted-foreground">Commission principale</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium">Transactions</CardTitle>
                <CreditCard className="h-4 w-4 text-purple-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="stat-transactions">
                  {statsLoading ? "-" : stats?.transactions?.completed || 0}
                </div>
                <p className="text-xs text-muted-foreground">sur {stats?.transactions?.total || 0} total</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <CardTitle className="text-base">Annonces récentes en attente</CardTitle>
                <Button variant="ghost" size="sm" onClick={() => setActiveTab("listings")}>
                  Voir tout
                </Button>
              </CardHeader>
              <CardContent>
                {listingsLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : (listingsData?.listings.length || 0) === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <CheckCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Aucune annonce en attente</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {listingsData?.listings.slice(0, 3).map((listing) => {
                      const TypeIcon = typeIcons[listing.type] || FileText;
                      return (
                        <div key={listing.id} className="flex items-center justify-between gap-3 p-3 rounded-lg border">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <TypeIcon className="h-4 w-4 text-muted-foreground shrink-0" />
                              <span className="font-medium truncate">{listing.title}</span>
                            </div>
                            <p className="text-xs text-muted-foreground mt-1">
                              {listing.seller?.name} - {listing.sellingPrice}€
                            </p>
                          </div>
                          <div className="flex gap-1 shrink-0">
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8"
                              onClick={() => approveMutation.mutate(listing.id)}
                              disabled={approveMutation.isPending}
                              data-testid={`quick-approve-${listing.id}`}
                            >
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            </Button>
                            <Button
                              size="icon"
                              variant="ghost"
                              className="h-8 w-8"
                              onClick={() => {
                                setSelectedListing(listing);
                                setRejectModalOpen(true);
                              }}
                              data-testid={`quick-reject-${listing.id}`}
                            >
                              <XCircle className="h-4 w-4 text-red-600" />
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2">
                <CardTitle className="text-base">Activité récente</CardTitle>
                <Button variant="ghost" size="sm" onClick={() => setActiveTab("logs")}>
                  Voir tout
                </Button>
              </CardHeader>
              <CardContent>
                {logsLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : (logsData?.logs.length || 0) === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">Aucune activité récente</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {logsData?.logs.slice(0, 5).map((log) => {
                      const actionInfo = actionConfig[log.action] || {
                        label: log.action,
                        color: "bg-muted text-muted-foreground",
                        icon: FileText,
                      };
                      const ActionIcon = actionInfo.icon;
                      return (
                        <div key={log.id} className="flex items-center gap-3 text-sm">
                          <div className={`p-1.5 rounded ${actionInfo.color}`}>
                            <ActionIcon className="h-3 w-3" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate">{actionInfo.label}</p>
                            <p className="text-xs text-muted-foreground">
                              {log.admin?.name} - {formatDistanceToNow(new Date(log.createdAt), { addSuffix: true, locale: fr })}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="text-base">Transactions récentes</CardTitle>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {statsLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : !stats?.recentTransactions?.length ? (
                <div className="text-center py-8 text-muted-foreground">
                  <CreditCard className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Aucune transaction récente</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {stats.recentTransactions.map((tx) => {
                    const statusConfig: Record<string, { label: string; color: string }> = {
                      pending: { label: "En attente", color: "bg-yellow-500/10 text-yellow-600" },
                      escrowed: { label: "Sous séquestre", color: "bg-blue-500/10 text-blue-600" },
                      transfer_declared: { label: "Transfert déclaré", color: "bg-purple-500/10 text-purple-600" },
                      receipt_confirmed: { label: "Réception confirmée", color: "bg-cyan-500/10 text-cyan-600" },
                      completed: { label: "Complété", color: "bg-green-500/10 text-green-600" },
                      cancelled: { label: "Annulé", color: "bg-red-500/10 text-red-600" },
                      refunded: { label: "Remboursé", color: "bg-orange-500/10 text-orange-600" },
                    };
                    const txStatus = statusConfig[tx.status] || { label: tx.status, color: "bg-muted text-muted-foreground" };
                    return (
                      <div key={tx.id} className="flex items-center justify-between gap-3 p-3 rounded-lg border">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium truncate">{tx.listingTitle}</span>
                            <Badge variant="outline" className={`text-xs ${txStatus.color}`}>
                              {txStatus.label}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-1">
                            {tx.buyerName} → {tx.sellerName} | {formatDistanceToNow(new Date(tx.createdAt), { addSuffix: true, locale: fr })}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-medium">{parseFloat(tx.amount).toLocaleString('fr-FR', { minimumFractionDigits: 2 })}€</div>
                          <p className="text-xs text-green-600">+{parseFloat(tx.platformFee).toLocaleString('fr-FR', { minimumFractionDigits: 2 })}€</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Accès rapide</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Button variant="outline" className="h-auto py-4 flex-col gap-2" asChild>
                  <Link href="/admin/disputes">
                    <Scale className="h-5 w-5" />
                    <span>Gestion des litiges</span>
                  </Link>
                </Button>
                <Button variant="outline" className="h-auto py-4 flex-col gap-2" onClick={() => setActiveTab("listings")}>
                  <ClipboardList className="h-5 w-5" />
                  <span>Modérer les annonces</span>
                </Button>
                <Button variant="outline" className="h-auto py-4 flex-col gap-2" onClick={() => setActiveTab("users")}>
                  <Users className="h-5 w-5" />
                  <span>Gérer les utilisateurs</span>
                </Button>
                <Button variant="outline" className="h-auto py-4 flex-col gap-2" onClick={() => setActiveTab("logs")}>
                  <History className="h-5 w-5" />
                  <span>Consulter les logs</span>
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="listings" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <CardTitle>Annonces en attente de modération</CardTitle>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Rechercher..."
                      value={listingSearch}
                      onChange={(e) => setListingSearch(e.target.value)}
                      className="pl-8 w-[200px]"
                      data-testid="input-search-listings"
                    />
                  </div>
                  <Button variant="outline" size="icon" onClick={() => refetchListings()} data-testid="button-refresh-listings">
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
                    return (
                      <div
                        key={listing.id}
                        className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 rounded-lg border"
                        data-testid={`listing-row-${listing.id}`}
                      >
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
                              {listing.travelDate}
                            </span>
                            <span className="font-medium text-foreground">{listing.sellingPrice}€</span>
                          </div>
                          <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                            <User className="h-3 w-3" />
                            <span>{listing.seller?.name || "Vendeur inconnu"}</span>
                            <span className="text-muted-foreground/70">
                              {formatDistanceToNow(new Date(listing.createdAt), { addSuffix: true, locale: fr })}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <Button variant="outline" size="sm" asChild data-testid={`button-view-${listing.id}`}>
                            <Link href={`/listing/${listing.id}`}>Voir</Link>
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
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <CardTitle>Tous les utilisateurs</CardTitle>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Rechercher..."
                      value={userSearch}
                      onChange={(e) => setUserSearch(e.target.value)}
                      className="pl-8 w-[200px]"
                      data-testid="input-search-users"
                    />
                  </div>
                  <Select value={banFilter} onValueChange={setBanFilter}>
                    <SelectTrigger className="w-[130px]" data-testid="select-ban-filter">
                      <SelectValue placeholder="Statut" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tous</SelectItem>
                      <SelectItem value="false">Actifs</SelectItem>
                      <SelectItem value="true">Bannis</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="icon" onClick={() => refetchUsers()} data-testid="button-refresh-users">
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {usersLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : usersData?.users.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <User className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Aucun utilisateur trouvé</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {usersData?.users.map((user) => (
                    <div
                      key={user.id}
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-lg border ${
                        user.isBanned ? "bg-red-500/5 border-red-200 dark:border-red-900" : ""
                      }`}
                      data-testid={`user-row-${user.id}`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar className="h-10 w-10 shrink-0">
                          <AvatarImage src={user.avatarUrl || undefined} />
                          <AvatarFallback>{user.name?.charAt(0).toUpperCase() || "U"}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium truncate">{user.name}</span>
                            {user.isAdmin && (
                              <Badge variant="secondary" className="text-xs">
                                <Shield className="h-3 w-3 mr-1" />
                                Admin
                              </Badge>
                            )}
                            {user.isBanned && (
                              <Badge variant="destructive" className="text-xs">
                                <Ban className="h-3 w-3 mr-1" />
                                Banni
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground flex-wrap">
                            <span className="flex items-center gap-1">
                              <Mail className="h-3 w-3" />
                              {user.email}
                            </span>
                            {user.country && (
                              <span className="flex items-center gap-1">
                                <Globe className="h-3 w-3" />
                                {user.country}
                              </span>
                            )}
                          </div>
                          {user.isBanned && user.banReason && (
                            <p className="text-xs text-red-600 dark:text-red-400 mt-1">Raison: {user.banReason}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {!user.isAdmin &&
                          (user.isBanned ? (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => unbanMutation.mutate(user.id)}
                              disabled={unbanMutation.isPending}
                              data-testid={`button-unban-${user.id}`}
                            >
                              {unbanMutation.isPending ? (
                                <Loader2 className="h-4 w-4 animate-spin" />
                              ) : (
                                <UserCheck className="h-4 w-4 mr-1" />
                              )}
                              Réhabiliter
                            </Button>
                          ) : (
                            <Button
                              variant="destructive"
                              size="sm"
                              onClick={() => {
                                setSelectedUser(user);
                                setBanModalOpen(true);
                              }}
                              data-testid={`button-ban-${user.id}`}
                            >
                              <UserX className="h-4 w-4 mr-1" />
                              Bannir
                            </Button>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Journal d'audit
                </CardTitle>
                <Button variant="outline" size="icon" onClick={() => refetchLogs()} data-testid="button-refresh-logs">
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {logsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                </div>
              ) : logsData?.logs.length === 0 ? (
                <div className="text-center py-12 text-muted-foreground">
                  <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Aucune action enregistrée</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {logsData?.logs.map((log) => {
                    const actionInfo = actionConfig[log.action] || {
                      label: log.action,
                      color: "bg-muted text-muted-foreground",
                      icon: FileText,
                    };
                    const ActionIcon = actionInfo.icon;
                    return (
                      <div
                        key={log.id}
                        className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 p-4 rounded-lg border"
                        data-testid={`log-row-${log.id}`}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-2">
                            <Badge className={actionInfo.color}>
                              <ActionIcon className="h-3 w-3 mr-1" />
                              {actionInfo.label}
                            </Badge>
                          </div>
                          {log.details && (
                            <div className="text-sm mb-2">
                              {log.details.listingTitle && (
                                <p>
                                  <span className="text-muted-foreground">Annonce:</span> {log.details.listingTitle}
                                </p>
                              )}
                              {log.details.userName && (
                                <p>
                                  <span className="text-muted-foreground">Utilisateur:</span> {log.details.userName}
                                </p>
                              )}
                              {log.details.reason && (
                                <p className="text-sm mt-1">
                                  <span className="text-muted-foreground">Raison:</span> {log.details.reason}
                                </p>
                              )}
                            </div>
                          )}
                          <div className="flex items-center gap-3 text-xs text-muted-foreground flex-wrap">
                            <span className="flex items-center gap-1">
                              <User className="h-3 w-3" />
                              {log.admin?.name || "Admin inconnu"}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {format(new Date(log.createdAt), "dd/MM/yyyy HH:mm", { locale: fr })}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="manage" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <CardTitle>Gestion des annonces</CardTitle>
                  <CardDescription>Voir et supprimer toutes les annonces de la plateforme</CardDescription>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Rechercher..."
                      value={manageSearch}
                      onChange={(e) => setManageSearch(e.target.value)}
                      className="pl-9 w-48"
                      data-testid="input-manage-search"
                    />
                  </div>
                  <Select value={manageStatusFilter} onValueChange={setManageStatusFilter}>
                    <SelectTrigger className="w-32" data-testid="select-manage-status">
                      <SelectValue placeholder="Statut" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tous</SelectItem>
                      <SelectItem value="active">Actif</SelectItem>
                      <SelectItem value="sold">Vendu</SelectItem>
                      <SelectItem value="expired">Expiré</SelectItem>
                      <SelectItem value="archived">Archivé</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={manageTypeFilter} onValueChange={setManageTypeFilter}>
                    <SelectTrigger className="w-32" data-testid="select-manage-type">
                      <SelectValue placeholder="Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Tous</SelectItem>
                      <SelectItem value="flight">Vol</SelectItem>
                      <SelectItem value="hotel">Hôtel</SelectItem>
                      <SelectItem value="activity">Activité</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => refetchAllListings()}
                    data-testid="button-refresh-manage"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {allListingsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : !allListingsData?.listings?.length ? (
                <div className="text-center py-8 text-muted-foreground">
                  Aucune annonce trouvée
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-muted-foreground mb-4">
                    {allListingsData.pagination.total} annonce{allListingsData.pagination.total > 1 ? "s" : ""} trouvée{allListingsData.pagination.total > 1 ? "s" : ""}
                  </p>
                  {allListingsData.listings.map((listing) => {
                    const TypeIcon = typeIcons[listing.type] || FileText;
                    const statusColors: Record<string, string> = {
                      active: "bg-green-500/10 text-green-600 dark:text-green-400",
                      sold: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
                      expired: "bg-gray-500/10 text-gray-600 dark:text-gray-400",
                      archived: "bg-yellow-500/10 text-yellow-600 dark:text-yellow-400",
                    };
                    const statusLabels: Record<string, string> = {
                      active: "Actif",
                      sold: "Vendu",
                      expired: "Expiré",
                      archived: "Archivé",
                    };
                    return (
                      <div
                        key={listing.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-lg border bg-card"
                        data-testid={`manage-listing-${listing.id}`}
                      >
                        <div className="flex items-start gap-3 flex-1 min-w-0">
                          <div className="p-2 rounded-lg bg-muted">
                            <TypeIcon className="h-5 w-5 text-muted-foreground" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium truncate">{listing.title}</h4>
                            <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {listing.destination}
                              </span>
                              <span className="flex items-center gap-1">
                                <Euro className="h-3 w-3" />
                                {Number(listing.sellingPrice).toFixed(2)} EUR
                              </span>
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {format(new Date(listing.travelDate), "dd/MM/yyyy", { locale: fr })}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                              <User className="h-3 w-3" />
                              {listing.seller?.name || "Vendeur inconnu"}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <Badge className={statusColors[listing.status] || "bg-gray-500/10"}>
                            {statusLabels[listing.status] || listing.status}
                          </Badge>
                          <Button
                            variant="outline"
                            size="sm"
                            asChild
                            data-testid={`button-view-listing-${listing.id}`}
                          >
                            <Link href={`/listing/${listing.id}`}>
                              Voir
                            </Link>
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => {
                              setListingToDelete(listing);
                              setDeleteModalOpen(true);
                            }}
                            data-testid={`button-delete-listing-${listing.id}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="finance" className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium">Solde disponible total</CardTitle>
                <Euro className="h-4 w-4 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="stat-total-available">
                  {walletStatsLoading ? "-" : `${Number(walletStats?.totalAvailable || 0).toFixed(2)} EUR`}
                </div>
                <p className="text-xs text-muted-foreground">Fonds retirables par les vendeurs</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium">Solde en attente</CardTitle>
                <Clock className="h-4 w-4 text-yellow-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="stat-total-pending">
                  {walletStatsLoading ? "-" : `${Number(walletStats?.totalPending || 0).toFixed(2)} EUR`}
                </div>
                <p className="text-xs text-muted-foreground">En cours de confirmation</p>
              </CardContent>
            </Card>

            <Card className="cursor-pointer hover-elevate" onClick={() => setWithdrawalFilter("pending")}>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium">Retraits en attente</CardTitle>
                <Banknote className="h-4 w-4 text-orange-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="stat-pending-withdrawals">
                  {walletStatsLoading ? "-" : walletStats?.pendingWithdrawals || 0}
                </div>
                <p className="text-xs text-muted-foreground">
                  {Number(walletStats?.pendingWithdrawalsAmount || 0).toFixed(2)} EUR au total
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium">Retraits ce mois</CardTitle>
                <TrendingUp className="h-4 w-4 text-blue-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold" data-testid="stat-withdrawals-month">
                  {walletStatsLoading ? "-" : `${Number(walletStats?.completedWithdrawalsThisMonth || 0).toFixed(2)} EUR`}
                </div>
                <p className="text-xs text-muted-foreground">Virements effectués</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-4">
                <div>
                  <CardTitle>Demandes de retrait</CardTitle>
                  <CardDescription>Gérez les demandes de retrait des vendeurs</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Select value={withdrawalFilter} onValueChange={setWithdrawalFilter}>
                    <SelectTrigger className="w-[140px]" data-testid="select-withdrawal-filter">
                      <SelectValue placeholder="Filtrer" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pending">En attente</SelectItem>
                      <SelectItem value="processing">En cours</SelectItem>
                      <SelectItem value="completed">Terminés</SelectItem>
                      <SelectItem value="failed">Échoués</SelectItem>
                      <SelectItem value="all">Tous</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="icon" onClick={() => refetchWithdrawals()} data-testid="button-refresh-withdrawals">
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {withdrawalsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : !withdrawalsData?.withdrawals.length ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Aucune demande de retrait
                  </div>
                ) : (
                  <div className="space-y-4">
                    {withdrawalsData.withdrawals.map((withdrawal) => (
                      <div
                        key={withdrawal.id}
                        className="flex items-start justify-between gap-4 p-4 border rounded-md"
                        data-testid={`withdrawal-${withdrawal.id}`}
                      >
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium">{withdrawal.amount} {withdrawal.currency}</span>
                            <Badge 
                              variant={
                                withdrawal.status === "completed" ? "default" :
                                withdrawal.status === "pending" ? "secondary" :
                                withdrawal.status === "processing" ? "outline" :
                                "destructive"
                              }
                            >
                              {withdrawal.status === "pending" ? "En attente" :
                               withdrawal.status === "processing" ? "En cours" :
                               withdrawal.status === "completed" ? "Terminé" :
                               withdrawal.status === "failed" ? "Échoué" : withdrawal.status}
                            </Badge>
                            {withdrawal.kycRequired && (
                              <Badge variant="outline" className="text-amber-600">
                                KYC requis
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground flex-wrap">
                            <span className="flex items-center gap-1">
                              <User className="h-3 w-3" />
                              {withdrawal.user?.name || withdrawal.user?.email || "Inconnu"}
                            </span>
                            <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                              {format(new Date(withdrawal.createdAt), "dd/MM/yyyy HH:mm", { locale: fr })}
                            </span>
                          </div>
                          {withdrawal.bankIban && (
                            <p className="text-xs text-muted-foreground mt-1">
                              IBAN: {withdrawal.bankIban.slice(0, 4)}****{withdrawal.bankIban.slice(-4)}
                            </p>
                          )}
                        </div>
                        {(withdrawal.status === "pending" || withdrawal.status === "processing") && (
                          <div className="flex items-center gap-2">
                            <Button
                              size="sm"
                              onClick={() => processWithdrawalMutation.mutate({ id: withdrawal.id, status: "completed" })}
                              disabled={processWithdrawalMutation.isPending}
                              data-testid={`button-approve-withdrawal-${withdrawal.id}`}
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Approuver
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => setProcessWithdrawalId(withdrawal.id)}
                              data-testid={`button-reject-withdrawal-${withdrawal.id}`}
                            >
                              <XCircle className="h-4 w-4 mr-1" />
                              Rejeter
                            </Button>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-4">
                <div>
                  <CardTitle>Portefeuilles utilisateurs</CardTitle>
                  <CardDescription>Consultez et ajustez les soldes</CardDescription>
                </div>
                <Button variant="outline" size="icon" onClick={() => refetchWallets()} data-testid="button-refresh-wallets">
                  <RefreshCw className="h-4 w-4" />
                </Button>
              </CardHeader>
              <CardContent>
                {walletsLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : !walletsData?.wallets.length ? (
                  <div className="text-center py-8 text-muted-foreground">
                    Aucun portefeuille trouvé
                  </div>
                ) : (
                  <div className="space-y-4">
                    {walletsData.wallets.slice(0, 10).map((wallet) => (
                      <div
                        key={wallet.id}
                        className="flex items-center justify-between gap-4 p-3 border rounded-md"
                        data-testid={`wallet-${wallet.id}`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar className="h-8 w-8">
                            <AvatarFallback>{wallet.user?.name?.[0] || "?"}</AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="font-medium truncate">{wallet.user?.name || wallet.user?.email || "Inconnu"}</p>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                              <span className="text-green-600">{wallet.availableBalance} EUR dispo</span>
                              {parseFloat(wallet.pendingBalance) > 0 && (
                                <span className="text-yellow-600">{wallet.pendingBalance} EUR en attente</span>
                              )}
                            </div>
                          </div>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setAdjustWalletId(wallet.id)}
                          data-testid={`button-adjust-wallet-${wallet.id}`}
                        >
                          Ajuster
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="archives" className="space-y-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2 pb-4">
              <div>
                <CardTitle>Annonces archivées</CardTitle>
                <CardDescription>Annonces vendues ou archivées manuellement</CardDescription>
              </div>
            </CardHeader>
            <CardContent>
              {archivesLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin" />
                </div>
              ) : !archivesData || archivesData.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Aucune annonce archivée
                </div>
              ) : (
                <div className="space-y-4">
                  {archivesData.map((listing) => (
                    <div
                      key={listing.id}
                      className="flex items-start gap-4 p-4 border rounded-md"
                      data-testid={`archive-listing-${listing.id}`}
                    >
                      {listing.imageUrl && (
                        <img
                          src={listing.imageUrl}
                          alt={listing.title}
                          className="w-20 h-20 object-cover rounded-md flex-shrink-0"
                        />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 flex-wrap">
                          <div>
                            <h4 className="font-medium">{listing.title}</h4>
                            <p className="text-sm text-muted-foreground">{listing.destination}</p>
                          </div>
                          <Badge 
                            variant={listing.status === "sold" ? "default" : "secondary"}
                            data-testid={`badge-status-${listing.id}`}
                          >
                            {listing.status === "sold" ? "Vendue" : "Archivée"}
                          </Badge>
                        </div>
                        <div className="flex items-center gap-3 mt-2 text-sm text-muted-foreground flex-wrap">
                          <span>{listing.sellingPrice} EUR</span>
                          <span>{listing.type}</span>
                          {listing.seller && (
                            <span className="flex items-center gap-1">
                              <User className="h-3 w-3" />
                              {listing.seller.name}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog open={rejectModalOpen} onOpenChange={setRejectModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rejeter l'annonce</DialogTitle>
            <DialogDescription>{selectedListing?.title}</DialogDescription>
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
              onClick={() => {
                if (selectedListing && rejectionReason.trim()) {
                  rejectMutation.mutate({ listingId: selectedListing.id, reason: rejectionReason.trim() });
                }
              }}
              disabled={!rejectionReason.trim() || rejectMutation.isPending}
              data-testid="button-confirm-reject"
            >
              {rejectMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Confirmer le rejet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={banModalOpen} onOpenChange={setBanModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Bannir l'utilisateur</DialogTitle>
            <DialogDescription>
              {selectedUser?.name} ({selectedUser?.email})
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="ban-reason">Raison du bannissement</Label>
              <Textarea
                id="ban-reason"
                placeholder="Indiquez la raison du bannissement..."
                value={banReason}
                onChange={(e) => setBanReason(e.target.value)}
                rows={4}
                data-testid="textarea-ban-reason"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBanModalOpen(false)} data-testid="button-cancel-ban">
              Annuler
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (selectedUser && banReason.trim()) {
                  banMutation.mutate({ userId: selectedUser.id, reason: banReason.trim() });
                }
              }}
              disabled={!banReason.trim() || banMutation.isPending}
              data-testid="button-confirm-ban"
            >
              {banMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Confirmer le bannissement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!processWithdrawalId} onOpenChange={() => setProcessWithdrawalId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rejeter le retrait</DialogTitle>
            <DialogDescription>
              Indiquez la raison du rejet
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="withdrawal-reject-reason">Raison du rejet</Label>
              <Textarea
                id="withdrawal-reject-reason"
                placeholder="Indiquez pourquoi ce retrait est rejeté..."
                value={processWithdrawalNotes}
                onChange={(e) => setProcessWithdrawalNotes(e.target.value)}
                rows={4}
                data-testid="textarea-withdrawal-reject-reason"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setProcessWithdrawalId(null)} data-testid="button-cancel-withdrawal-reject">
              Annuler
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (processWithdrawalId) {
                  processWithdrawalMutation.mutate({ 
                    id: processWithdrawalId, 
                    status: "failed", 
                    notes: processWithdrawalNotes.trim() || "Retrait rejeté par l'administrateur"
                  });
                }
              }}
              disabled={processWithdrawalMutation.isPending}
              data-testid="button-confirm-withdrawal-reject"
            >
              {processWithdrawalMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Confirmer le rejet
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!adjustWalletId} onOpenChange={() => setAdjustWalletId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ajuster le portefeuille</DialogTitle>
            <DialogDescription>
              Effectuez un ajustement manuel du solde
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="adjust-type">Type d'ajustement</Label>
              <Select value={adjustType} onValueChange={(v) => setAdjustType(v as "credit" | "debit")}>
                <SelectTrigger data-testid="select-adjust-type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="credit">
                    <span className="flex items-center gap-2">
                      <Plus className="h-4 w-4 text-green-500" />
                      Crédit (ajouter)
                    </span>
                  </SelectItem>
                  <SelectItem value="debit">
                    <span className="flex items-center gap-2">
                      <Minus className="h-4 w-4 text-red-500" />
                      Débit (retirer)
                    </span>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="adjust-amount">Montant (EUR)</Label>
              <Input
                id="adjust-amount"
                type="number"
                placeholder="0.00"
                value={adjustAmount}
                onChange={(e) => setAdjustAmount(e.target.value)}
                step="0.01"
                min="0.01"
                data-testid="input-adjust-amount"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="adjust-reason">Raison</Label>
              <Textarea
                id="adjust-reason"
                placeholder="Indiquez la raison de l'ajustement..."
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                rows={3}
                data-testid="textarea-adjust-reason"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAdjustWalletId(null)} data-testid="button-cancel-adjust">
              Annuler
            </Button>
            <Button
              onClick={() => {
                if (adjustWalletId && adjustAmount && adjustReason.trim()) {
                  adjustWalletMutation.mutate({
                    walletId: adjustWalletId,
                    amount: adjustAmount,
                    type: adjustType,
                    reason: adjustReason.trim(),
                  });
                }
              }}
              disabled={!adjustAmount || !adjustReason.trim() || adjustWalletMutation.isPending}
              data-testid="button-confirm-adjust"
            >
              {adjustWalletMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Confirmer l'ajustement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={deleteModalOpen} onOpenChange={setDeleteModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="h-5 w-5" />
              Supprimer l'annonce
            </DialogTitle>
            <DialogDescription>
              Cette action est irréversible. L'annonce sera définitivement supprimée de la plateforme.
            </DialogDescription>
          </DialogHeader>
          {listingToDelete && (
            <div className="py-4">
              <div className="p-4 rounded-lg border bg-muted/50">
                <h4 className="font-medium">{listingToDelete.title}</h4>
                <p className="text-sm text-muted-foreground">
                  {listingToDelete.destination} - {Number(listingToDelete.sellingPrice).toFixed(2)} EUR
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  Vendeur: {listingToDelete.seller?.name || "Inconnu"}
                </p>
              </div>
              <div className="space-y-2 mt-4">
                <Label htmlFor="delete-reason">Raison de la suppression (optionnel)</Label>
                <Textarea
                  id="delete-reason"
                  placeholder="Indiquez la raison de la suppression..."
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  rows={2}
                  data-testid="textarea-delete-reason"
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => {
                setDeleteModalOpen(false);
                setListingToDelete(null);
                setDeleteReason("");
              }} 
              data-testid="button-cancel-delete"
            >
              Annuler
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                if (listingToDelete) {
                  deleteListingMutation.mutate({
                    listingId: listingToDelete.id,
                    reason: deleteReason.trim() || undefined,
                  });
                }
              }}
              disabled={deleteListingMutation.isPending}
              data-testid="button-confirm-delete"
            >
              {deleteListingMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Supprimer définitivement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
