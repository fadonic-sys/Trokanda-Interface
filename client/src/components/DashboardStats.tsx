import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Plane, ShoppingCart, Euro, Clock } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";

interface StatCardProps {
  title: string;
  value: string;
  icon: React.ElementType;
  description?: string;
  isLoading?: boolean;
}

function StatCard({ title, value, icon: Icon, description, isLoading }: StatCardProps) {
  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-start justify-between gap-4">
            <Skeleton className="h-12 w-12 rounded-xl" />
          </div>
          <div className="mt-4 space-y-2">
            <Skeleton className="h-8 w-20" />
            <Skeleton className="h-4 w-24" />
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Icon className="h-6 w-6 text-primary" />
          </div>
        </div>
        <div className="mt-4">
          <p className="text-2xl font-bold" data-testid={`stat-${title.toLowerCase().replace(/\s/g, "-")}`}>
            {value}
          </p>
          <p className="text-sm text-muted-foreground">{title}</p>
          {description && (
            <p className="mt-1 text-xs text-muted-foreground">{description}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

interface DashboardStatsData {
  activeListings: number;
  totalSales: number;
  totalPurchases: number;
  pendingCount: number;
}

export function DashboardStats() {
  const { isAuthenticated } = useAuth();

  const { data: stats, isLoading } = useQuery<DashboardStatsData>({
    queryKey: ["/api/dashboard/stats"],
    enabled: isAuthenticated,
  });

  const statsConfig = [
    {
      title: "Annonces actives",
      value: stats?.activeListings?.toString() || "0",
      icon: Plane,
      description: "Vos annonces en ligne",
    },
    {
      title: "Ventes totales",
      value: `${(stats?.totalSales || 0).toLocaleString("fr-FR")} €`,
      icon: Euro,
      description: "Revenus générés",
    },
    {
      title: "Achats",
      value: `${(stats?.totalPurchases || 0).toLocaleString("fr-FR")} €`,
      icon: ShoppingCart,
      description: "Total des achats",
    },
    {
      title: "En attente",
      value: stats?.pendingCount?.toString() || "0",
      icon: Clock,
      description: "Transactions en cours",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {statsConfig.map((stat, index) => (
        <StatCard key={index} {...stat} isLoading={isLoading} />
      ))}
    </div>
  );
}
