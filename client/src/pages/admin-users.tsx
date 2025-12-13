import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Link } from "wouter";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import {
  ArrowLeft,
  Search,
  Ban,
  CheckCircle,
  User,
  Mail,
  Shield,
  Loader2,
  RefreshCw,
  UserX,
  UserCheck,
  Globe,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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

export default function AdminUsers() {
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [banFilter, setBanFilter] = useState<string>("all");
  const [banModalOpen, setBanModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const [banReason, setBanReason] = useState("");

  const {
    data: usersData,
    isLoading: usersLoading,
    refetch: refetchUsers,
  } = useQuery<{
    users: UserData[];
    pagination: { page: number; limit: number; total: number; totalPages: number };
  }>({
    queryKey: ["/api/admin/users", searchQuery, banFilter],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (searchQuery) params.append("search", searchQuery);
      if (banFilter !== "all") params.append("isBanned", banFilter);
      const res = await fetch(`/api/admin/users?${params.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch users");
      return res.json();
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
      toast({ title: "Utilisateur réhabilité" });
    },
    onError: () => {
      toast({ title: "Erreur", description: "Impossible de réhabiliter l'utilisateur", variant: "destructive" });
    },
  });

  const handleBan = () => {
    if (!selectedUser || !banReason.trim()) return;
    banMutation.mutate({ userId: selectedUser.id, reason: banReason.trim() });
  };

  return (
    <div className="container mx-auto px-4 py-6 max-w-7xl">
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="icon" asChild data-testid="button-back">
          <Link href="/dashboard">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Gestion des Utilisateurs</h1>
          <p className="text-muted-foreground">Gérer les utilisateurs et les bannissements</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <CardTitle>Tous les utilisateurs</CardTitle>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Rechercher par nom ou email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 w-[250px]"
                  data-testid="input-search-users"
                />
              </div>
              <Select value={banFilter} onValueChange={setBanFilter}>
                <SelectTrigger className="w-[150px]" data-testid="select-ban-filter">
                  <SelectValue placeholder="Statut" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tous</SelectItem>
                  <SelectItem value="false">Actifs</SelectItem>
                  <SelectItem value="true">Bannis</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="icon" onClick={() => refetchUsers()} data-testid="button-refresh">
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
                      <AvatarFallback>
                        {user.name?.charAt(0).toUpperCase() || "U"}
                      </AvatarFallback>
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
                        {user.isProfessionalSeller && (
                          <Badge variant="outline" className="text-xs">Pro</Badge>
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
                        <span>
                          Inscrit {formatDistanceToNow(new Date(user.createdAt), { addSuffix: true, locale: fr })}
                        </span>
                      </div>
                      {user.isBanned && user.banReason && (
                        <p className="text-xs text-red-600 dark:text-red-400 mt-1">
                          Raison: {user.banReason}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!user.isAdmin && (
                      user.isBanned ? (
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
                      )
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {usersData?.pagination && usersData.pagination.totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-6">
              <p className="text-sm text-muted-foreground">
                Page {usersData.pagination.page} sur {usersData.pagination.totalPages} ({usersData.pagination.total} utilisateurs)
              </p>
            </div>
          )}
        </CardContent>
      </Card>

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
              onClick={handleBan}
              disabled={!banReason.trim() || banMutation.isPending}
              data-testid="button-confirm-ban"
            >
              {banMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : null}
              Confirmer le bannissement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
