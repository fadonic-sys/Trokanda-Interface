import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { 
  BarChart3, TrendingUp, MapPin, Plane, Building2, Compass, 
  Search, Eye, Heart, ShoppingCart, Activity
} from "lucide-react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

interface AnalyticsStats {
  totalActivities: number;
  topTypes: Array<{ type: string; count: number }>;
  topDestinations: Array<{ destination: string; count: number }>;
  recentSearches: string[];
}

interface PopularDestination {
  destination: string;
  count: number;
}

interface ListingType {
  type: string;
  count: number;
}

const typeConfig: Record<string, { label: string; icon: any; color: string }> = {
  flight: { label: "Vols", icon: Plane, color: "#3b82f6" },
  hotel: { label: "Hôtels", icon: Building2, color: "#8b5cf6" },
  activity: { label: "Activités", icon: Compass, color: "#22c55e" },
};

const COLORS = ["#3b82f6", "#8b5cf6", "#22c55e", "#f59e0b", "#ef4444"];

export default function Analytics() {
  const { isAuthenticated } = useAuth();

  const { data: userStats, isLoading: userStatsLoading } = useQuery<AnalyticsStats>({
    queryKey: ["/api/analytics/stats"],
    enabled: isAuthenticated,
  });

  const { data: popularDestinations, isLoading: destinationsLoading } = useQuery<PopularDestination[]>({
    queryKey: ["/api/analytics/popular-destinations"],
  });

  const { data: listingTypes, isLoading: typesLoading } = useQuery<ListingType[]>({
    queryKey: ["/api/analytics/listing-types"],
  });

  const pieData = listingTypes?.map((item, index) => ({
    name: typeConfig[item.type]?.label || item.type,
    value: item.count,
    color: COLORS[index % COLORS.length],
  })) || [];

  const barData = popularDestinations?.slice(0, 8).map(d => ({
    destination: d.destination.length > 15 ? d.destination.substring(0, 15) + "..." : d.destination,
    annonces: d.count,
  })) || [];

  return (
    <div className="container max-w-6xl py-8">
      <div className="flex items-center gap-3 mb-8">
        <div className="p-2 rounded-lg bg-primary/10">
          <BarChart3 className="h-6 w-6 text-primary" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Analytics & Tendances</h1>
          <p className="text-muted-foreground">Découvrez les tendances du marché et vos préférences</p>
        </div>
      </div>

      {isAuthenticated && (
        <section className="mb-8">
          <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Votre activité
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium">Total activités</CardTitle>
                <Eye className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {userStatsLoading ? (
                  <Skeleton className="h-8 w-20" />
                ) : (
                  <div className="text-2xl font-bold" data-testid="stat-total-activities">
                    {userStats?.totalActivities || 0}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium">Type préféré</CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {userStatsLoading ? (
                  <Skeleton className="h-8 w-24" />
                ) : userStats?.topTypes && userStats.topTypes.length > 0 ? (
                  <div className="flex items-center gap-2">
                    {(() => {
                      const topType = userStats.topTypes[0];
                      const config = typeConfig[topType.type];
                      const Icon = config?.icon || Compass;
                      return (
                        <>
                          <Icon className="h-5 w-5 text-primary" />
                          <span className="text-lg font-semibold">{config?.label || topType.type}</span>
                        </>
                      );
                    })()}
                  </div>
                ) : (
                  <span className="text-muted-foreground">Aucun</span>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium">Destination favorite</CardTitle>
                <MapPin className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {userStatsLoading ? (
                  <Skeleton className="h-8 w-24" />
                ) : userStats?.topDestinations && userStats.topDestinations.length > 0 ? (
                  <div className="text-lg font-semibold truncate" data-testid="stat-top-destination">
                    {userStats.topDestinations[0].destination}
                  </div>
                ) : (
                  <span className="text-muted-foreground">Aucune</span>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium">Recherches récentes</CardTitle>
                <Search className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                {userStatsLoading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <div className="text-2xl font-bold">
                    {userStats?.recentSearches?.length || 0}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {userStats?.recentSearches && userStats.recentSearches.length > 0 && (
            <Card className="mt-4">
              <CardHeader>
                <CardTitle className="text-base">Vos recherches récentes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {userStats.recentSearches.map((query, index) => (
                    <Badge key={index} variant="secondary">
                      <Search className="h-3 w-3 mr-1" />
                      {query}
                    </Badge>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </section>
      )}

      <section className="mb-8">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <TrendingUp className="h-5 w-5" />
          Tendances du marché
        </h2>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Répartition par type</CardTitle>
              <CardDescription>Distribution des annonces actives</CardDescription>
            </CardHeader>
            <CardContent>
              {typesLoading ? (
                <Skeleton className="h-[250px] w-full" />
              ) : pieData.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                    >
                      {pieData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[250px] flex items-center justify-center text-muted-foreground">
                  Aucune donnée disponible
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Destinations populaires</CardTitle>
              <CardDescription>Les destinations les plus recherchées</CardDescription>
            </CardHeader>
            <CardContent>
              {destinationsLoading ? (
                <Skeleton className="h-[250px] w-full" />
              ) : barData.length > 0 ? (
                <ResponsiveContainer width="100%" height={250}>
                  <BarChart data={barData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis dataKey="destination" type="category" width={100} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="annonces" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="h-[250px] flex items-center justify-center text-muted-foreground">
                  Aucune donnée disponible
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          Top destinations
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {destinationsLoading
            ? Array.from({ length: 5 }).map((_, i) => (
                <Card key={i}>
                  <CardContent className="p-4">
                    <Skeleton className="h-5 w-full mb-2" />
                    <Skeleton className="h-4 w-16" />
                  </CardContent>
                </Card>
              ))
            : popularDestinations?.slice(0, 5).map((dest, index) => (
                <Card key={dest.destination} className="hover-elevate" data-testid={`card-destination-${index}`}>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="outline" className="w-6 h-6 p-0 flex items-center justify-center">
                        {index + 1}
                      </Badge>
                      <span className="font-medium truncate">{dest.destination}</span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {dest.count} annonce{dest.count > 1 ? "s" : ""}
                    </p>
                  </CardContent>
                </Card>
              ))}
        </div>
      </section>
    </div>
  );
}
