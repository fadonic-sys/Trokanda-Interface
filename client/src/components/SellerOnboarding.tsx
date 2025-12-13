import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, AlertCircle, ExternalLink, Loader2, CreditCard, ShieldCheck } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface AccountStatus {
  hasAccount: boolean;
  isComplete: boolean;
  chargesEnabled?: boolean;
  detailsSubmitted?: boolean;
  payoutsEnabled?: boolean;
  message?: string;
}

export function SellerOnboarding() {
  const { toast } = useToast();
  const [isRedirecting, setIsRedirecting] = useState(false);

  const { data: accountStatus, isLoading, refetch } = useQuery<AccountStatus>({
    queryKey: ["/api/stripe/account-status"],
    refetchInterval: 30000,
  });

  const createAccountMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/stripe/create-connect-account");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/stripe/account-status"] });
      startOnboardingMutation.mutate();
    },
    onError: (error: unknown) => {
      const errorMessage = error instanceof Error ? error.message : String(error);
      const isConnectNotEnabled = errorMessage.includes("signed up for Connect") || 
                                   errorMessage.includes("Connect is not enabled") ||
                                   errorMessage.includes("connect_not_enabled");
      toast({
        title: isConnectNotEnabled ? "Configuration en cours" : "Erreur",
        description: isConnectNotEnabled 
          ? "La fonctionnalité de paiement vendeur est en cours de configuration par l'équipe TROKANDA. Veuillez réessayer ultérieurement."
          : errorMessage || "Impossible de créer le compte Stripe",
        variant: isConnectNotEnabled ? "default" : "destructive",
      });
    },
  });

  const startOnboardingMutation = useMutation({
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
        description: error.message || "Impossible de démarrer l'onboarding",
        variant: "destructive",
      });
    },
  });

  const handleStartOnboarding = () => {
    if (accountStatus?.hasAccount) {
      startOnboardingMutation.mutate();
    } else {
      createAccountMutation.mutate();
    }
  };

  const isPending = createAccountMutation.isPending || startOnboardingMutation.isPending || isRedirecting;

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (accountStatus?.isComplete) {
    return (
      <Card className="border-green-200 bg-green-50/50 dark:border-green-800 dark:bg-green-950/20">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 dark:bg-green-900">
              <CheckCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
            </div>
            <div>
              <CardTitle className="text-lg">Compte vendeur vérifié</CardTitle>
              <CardDescription>
                Votre compte Stripe est configuré et prêt à recevoir des paiements
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-2">
            {accountStatus.chargesEnabled && (
              <Badge variant="secondary" className="gap-1 bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
                <CreditCard className="h-3 w-3" />
                Paiements activés
              </Badge>
            )}
            {accountStatus.payoutsEnabled && (
              <Badge variant="secondary" className="gap-1 bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300">
                <ShieldCheck className="h-3 w-3" />
                Virements activés
              </Badge>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (accountStatus?.hasAccount && !accountStatus.isComplete) {
    return (
      <Card className="border-amber-200 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/20">
        <CardHeader className="pb-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-900">
              <AlertCircle className="h-5 w-5 text-amber-600 dark:text-amber-400" />
            </div>
            <div>
              <CardTitle className="text-lg">Configuration incomplète</CardTitle>
              <CardDescription>
                Votre compte Stripe a été créé mais la vérification n'est pas terminée
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <p className="mb-4 text-sm text-muted-foreground">
            Pour vendre sur TROKANDA, vous devez compléter la vérification de votre identité et configurer vos informations bancaires.
          </p>
          <Button 
            onClick={handleStartOnboarding} 
            disabled={isPending}
            className="gap-2"
            data-testid="button-continue-onboarding"
          >
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ExternalLink className="h-4 w-4" />
            )}
            Continuer la configuration
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
            <CreditCard className="h-5 w-5 text-primary" />
          </div>
          <div>
            <CardTitle className="text-lg">Devenir vendeur</CardTitle>
            <CardDescription>
              Configurez votre compte pour recevoir les paiements de vos ventes
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-4 space-y-2 text-sm text-muted-foreground">
          <p>Pour vendre sur TROKANDA, vous devez configurer un compte Stripe sécurisé :</p>
          <ul className="ml-4 list-disc space-y-1">
            <li>Vérification d'identité rapide</li>
            <li>Configuration de vos coordonnées bancaires</li>
            <li>Paiements automatiques sur votre compte</li>
          </ul>
        </div>
        <Button 
          onClick={handleStartOnboarding} 
          disabled={isPending}
          className="gap-2"
          data-testid="button-start-onboarding"
        >
          {isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <ExternalLink className="h-4 w-4" />
          )}
          Configurer mon compte vendeur
        </Button>
      </CardContent>
    </Card>
  );
}
