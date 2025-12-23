import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Wallet, ArrowRight, CheckCircle, Clock, Loader2 } from "lucide-react";
import { Link } from "wouter";
import type { Wallet as WalletType } from "@shared/schema";

export function SellerOnboarding() {
  const { data: wallet, isLoading } = useQuery<WalletType>({
    queryKey: ["/api/wallet"],
  });

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  const pendingBalance = parseFloat(wallet?.pendingBalance || "0");
  const availableBalance = parseFloat(wallet?.availableBalance || "0");
  const totalBalance = pendingBalance + availableBalance;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
            <Wallet className="h-5 w-5 text-primary" />
          </div>
          <div>
            <CardTitle className="text-lg">Portefeuille TROKANDA</CardTitle>
            <CardDescription>
              Vos gains de ventes sont automatiquement crédités ici
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Solde disponible</span>
            <span className="text-lg font-semibold text-green-600 dark:text-green-400">
              {availableBalance.toFixed(2)} EUR
            </span>
          </div>
          {pendingBalance > 0 && (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-amber-500" />
                <span className="text-sm text-muted-foreground">En attente</span>
              </div>
              <span className="text-sm text-amber-600 dark:text-amber-400">
                {pendingBalance.toFixed(2)} EUR
              </span>
            </div>
          )}
        </div>
        
        <div className="flex flex-col gap-2">
          <Link href="/wallet">
            <Button className="w-full gap-2" data-testid="button-view-wallet">
              <Wallet className="h-4 w-4" />
              Gérer mon portefeuille
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
        
        <div className="mt-4 rounded-md bg-muted/50 p-3">
          <div className="flex items-start gap-2">
            <CheckCircle className="h-4 w-4 mt-0.5 text-green-600" />
            <div className="text-xs text-muted-foreground">
              <p className="font-medium text-foreground">Vendre sans vérification</p>
              <p>Publiez vos annonces librement. La vérification d'identité est requise uniquement pour les retraits de 500 EUR ou plus.</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
