import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, RefreshCw, AlertTriangle } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

export default function SellerOnboardingRefreshPage() {
  const { toast } = useToast();
  const [isRedirecting, setIsRedirecting] = useState(false);

  const refreshLinkMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/stripe/create-account-link");
      return response.json();
    },
    onSuccess: (data: { url: string }) => {
      if (data.url) {
        setIsRedirecting(true);
        window.location.href = data.url;
      }
    },
    onError: (error: Error) => {
      toast({
        title: "Erreur",
        description: error.message || "Impossible de générer un nouveau lien",
        variant: "destructive",
      });
    },
  });

  const handleRefresh = () => {
    refreshLinkMutation.mutate();
  };

  const isPending = refreshLinkMutation.isPending || isRedirecting;

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex flex-1 items-center justify-center bg-muted/30 p-4">
        <Card className="w-full max-w-lg text-center">
          <CardHeader className="pb-4">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900">
              <AlertTriangle className="h-8 w-8 text-amber-600 dark:text-amber-400" />
            </div>
            <CardTitle className="text-2xl">Session expirée</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <p className="text-muted-foreground">
              Votre session d'inscription Stripe a expiré ou le lien n'est plus valide. Vous pouvez générer un nouveau lien pour continuer la configuration de votre compte vendeur.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Button 
                onClick={handleRefresh} 
                disabled={isPending}
                className="w-full gap-2 sm:w-auto"
                data-testid="button-refresh-link"
              >
                {isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                Générer un nouveau lien
              </Button>
              <Link href="/dashboard">
                <Button variant="outline" className="w-full sm:w-auto" data-testid="button-go-dashboard">
                  Retour au tableau de bord
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </main>
      <Footer />
    </div>
  );
}
