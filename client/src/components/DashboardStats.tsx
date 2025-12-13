import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Plane, ShoppingCart, Euro, Clock, TrendingUp, TrendingDown } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell
} from "recharts";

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

const CHART_COLORS = ["hsl(var(--primary))", "hsl(var(--accent))", "hsl(var(--muted-foreground))"];

interface ChartData {
  monthlyData: Array<{ month: string; sales: number; purchases: number }>;
  typeDistribution: Array<{ name: string; value: number }>;
}

interface DashboardStatsData {
  activeListings: number;
  totalSales: number;
  totalPurchases: number;
  pendingCount: number;
  monthlyData?: Array<{ month: string; sales: number; purchases: number }>;
  typeDistribution?: Array<{ name: string; value: number }>;
}

const defaultMonthlyData = [
  { month: "Jan", sales: 0, purchases: 0 },
  { month: "Fév", sales: 0, purchases: 0 },
  { month: "Mar", sales: 0, purchases: 0 },
  { month: "Avr", sales: 0, purchases: 0 },
  { month: "Mai", sales: 0, purchases: 0 },
  { month: "Jun", sales: 0, purchases: 0 },
];

const defaultTypeDistribution = [
  { name: "Vols", value: 0 },
  { name: "Hôtels", value: 0 },
  { name: "Activités", value: 0 },
];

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

  const monthlyData = stats?.monthlyData || defaultMonthlyData;
  const typeDistribution = stats?.typeDistribution || defaultTypeDistribution;
  const hasActivityData = monthlyData.some(d => d.sales > 0 || d.purchases > 0);
  const hasTypeData = typeDistribution.some(d => d.value > 0);

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statsConfig.map((stat, index) => (
          <StatCard key={index} {...stat} isLoading={isLoading} />
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-medium">Activité mensuelle</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-[200px] w-full" />
            ) : hasActivityData ? (
              <ResponsiveContainer width="100%" height={200}>
                <AreaChart data={monthlyData}>
                  <defs>
                    <linearGradient id="salesGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="purchasesGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--accent))" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="hsl(var(--accent))" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis 
                    dataKey="month" 
                    tick={{ fontSize: 12 }} 
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis 
                    tick={{ fontSize: 12 }} 
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `${v}€`}
                  />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      fontSize: "12px"
                    }}
                    formatter={(value: number) => [`${value.toLocaleString("fr-FR")} €`]}
                  />
                  <Area
                    type="monotone"
                    dataKey="sales"
                    stroke="hsl(var(--primary))"
                    fill="url(#salesGradient)"
                    strokeWidth={2}
                    name="Ventes"
                  />
                  <Area
                    type="monotone"
                    dataKey="purchases"
                    stroke="hsl(var(--accent))"
                    fill="url(#purchasesGradient)"
                    strokeWidth={2}
                    name="Achats"
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-[200px] items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <TrendingUp className="mx-auto h-8 w-8 mb-2 opacity-50" />
                  <p className="text-sm">Pas encore de données</p>
                  <p className="text-xs">Les statistiques apparaîtront après vos transactions</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-medium">Répartition par type</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-[200px] w-full" />
            ) : hasTypeData ? (
              <div className="flex items-center gap-4">
                <ResponsiveContainer width="50%" height={200}>
                  <PieChart>
                    <Pie
                      data={typeDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
                      paddingAngle={2}
                      dataKey="value"
                    >
                      {typeDistribution.map((_, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: "hsl(var(--card))",
                        border: "1px solid hsl(var(--border))",
                        borderRadius: "8px",
                        fontSize: "12px"
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex-1 space-y-3">
                  {typeDistribution.map((item, index) => (
                    <div key={item.name} className="flex items-center gap-2">
                      <div 
                        className="h-3 w-3 rounded-full" 
                        style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
                      />
                      <span className="text-sm flex-1">{item.name}</span>
                      <span className="text-sm font-medium">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex h-[200px] items-center justify-center text-muted-foreground">
                <div className="text-center">
                  <Plane className="mx-auto h-8 w-8 mb-2 opacity-50" />
                  <p className="text-sm">Pas encore d'annonces</p>
                  <p className="text-xs">La répartition apparaîtra avec vos annonces</p>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
