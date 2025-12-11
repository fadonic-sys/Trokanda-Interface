import { Card, CardContent } from "@/components/ui/card";
import { TrendingUp, TrendingDown, Plane, ShoppingCart, Euro, Clock } from "lucide-react";

interface StatCardProps {
  title: string;
  value: string;
  change?: number;
  icon: React.ElementType;
  description?: string;
}

function StatCard({ title, value, change, icon: Icon, description }: StatCardProps) {
  const isPositive = change && change > 0;
  const isNegative = change && change < 0;

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
            <Icon className="h-6 w-6 text-primary" />
          </div>
          {change !== undefined && (
            <div
              className={`flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${
                isPositive
                  ? "bg-green-500/10 text-green-600 dark:text-green-400"
                  : isNegative
                  ? "bg-red-500/10 text-red-600 dark:text-red-400"
                  : "bg-muted text-muted-foreground"
              }`}
            >
              {isPositive ? (
                <TrendingUp className="h-3 w-3" />
              ) : isNegative ? (
                <TrendingDown className="h-3 w-3" />
              ) : null}
              {Math.abs(change)}%
            </div>
          )}
        </div>
        <div className="mt-4">
          <p className="text-2xl font-bold">{value}</p>
          <p className="text-sm text-muted-foreground">{title}</p>
          {description && (
            <p className="mt-1 text-xs text-muted-foreground">{description}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// todo: remove mock functionality
const mockStats = [
  {
    title: "Voyages actifs",
    value: "4",
    change: 25,
    icon: Plane,
    description: "2 vols, 1 hôtel, 1 activité",
  },
  {
    title: "Ventes totales",
    value: "2 450 €",
    change: 12,
    icon: Euro,
    description: "3 transactions ce mois",
  },
  {
    title: "Achats",
    value: "1 890 €",
    change: -5,
    icon: ShoppingCart,
    description: "Économie de 680€",
  },
  {
    title: "En attente",
    value: "2",
    icon: Clock,
    description: "Validation sous 24h",
  },
];

export function DashboardStats() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {mockStats.map((stat, index) => (
        <StatCard key={index} {...stat} />
      ))}
    </div>
  );
}
