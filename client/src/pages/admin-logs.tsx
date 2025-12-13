import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import {
  ArrowLeft,
  FileText,
  User,
  CheckCircle,
  XCircle,
  Ban,
  UserCheck,
  Shield,
  Loader2,
  RefreshCw,
  Clock,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface AuditLog {
  id: string;
  adminId: string;
  action: string;
  targetType: string;
  targetId: string;
  details: Record<string, any> | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  admin: { id: string; name: string; email: string } | null;
}

const actionConfig: Record<string, { label: string; color: string; icon: any }> = {
  listing_approved: { label: "Annonce approuvée", color: "bg-green-500/10 text-green-600 dark:text-green-400", icon: CheckCircle },
  listing_rejected: { label: "Annonce rejetée", color: "bg-red-500/10 text-red-600 dark:text-red-400", icon: XCircle },
  user_banned: { label: "Utilisateur banni", color: "bg-red-500/10 text-red-600 dark:text-red-400", icon: Ban },
  user_unbanned: { label: "Utilisateur réhabilité", color: "bg-green-500/10 text-green-600 dark:text-green-400", icon: UserCheck },
  document_verified: { label: "Document vérifié", color: "bg-blue-500/10 text-blue-600 dark:text-blue-400", icon: FileText },
};

const targetTypeLabels: Record<string, string> = {
  listing: "Annonce",
  user: "Utilisateur",
  document: "Document",
  dispute: "Litige",
};

export default function AdminLogs() {
  const {
    data: logsData,
    isLoading: logsLoading,
    refetch: refetchLogs,
  } = useQuery<{
    logs: AuditLog[];
    pagination: { total: number; limit: number; offset: number };
  }>({
    queryKey: ["/api/admin/logs"],
  });

  return (
    <div className="container mx-auto px-4 py-6 max-w-7xl">
      <div className="flex items-center gap-4 mb-6">
        <Button variant="ghost" size="icon" asChild data-testid="button-back">
          <Link href="/dashboard">
            <ArrowLeft className="h-5 w-5" />
          </Link>
        </Button>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Journal d'Audit</h1>
          <p className="text-muted-foreground">Historique des actions d'administration</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <CardTitle className="flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Actions récentes
            </CardTitle>
            <Button variant="outline" size="icon" onClick={() => refetchLogs()} data-testid="button-refresh">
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
                        <Badge variant="outline" className="text-xs">
                          {targetTypeLabels[log.targetType] || log.targetType}
                        </Badge>
                      </div>
                      
                      {log.details && (
                        <div className="text-sm mb-2">
                          {log.details.listingTitle && (
                            <p><span className="text-muted-foreground">Annonce:</span> {log.details.listingTitle}</p>
                          )}
                          {log.details.userName && (
                            <p><span className="text-muted-foreground">Utilisateur:</span> {log.details.userName}</p>
                          )}
                          {log.details.userEmail && (
                            <p className="text-xs text-muted-foreground">{log.details.userEmail}</p>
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
                        {log.ipAddress && (
                          <span className="text-muted-foreground/70">IP: {log.ipAddress}</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {logsData?.pagination && logsData.pagination.total > 50 && (
            <div className="flex items-center justify-center mt-6">
              <p className="text-sm text-muted-foreground">
                Affichage des 50 dernières actions sur {logsData.pagination.total}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
