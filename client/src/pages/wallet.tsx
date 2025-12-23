import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  Wallet, 
  ArrowDownCircle, 
  ArrowUpCircle, 
  Clock, 
  Lock, 
  Gift, 
  Loader2,
  AlertCircle,
  CheckCircle,
  ShieldCheck,
  ArrowRight
} from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import type { Wallet as WalletType, WalletTransaction, WithdrawalRequest } from "@shared/schema";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Link } from "wouter";

type WalletConfig = {
  kycWithdrawalThreshold: number;
  currency: string;
  minWithdrawal: number;
  withdrawalFee: number;
};

export default function WalletPage() {
  const { user, isLoading: authLoading } = useAuth();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const [isWithdrawDialogOpen, setIsWithdrawDialogOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [bankDetails, setBankDetails] = useState({
    bankAccountHolder: "",
    bankIban: "",
    bankBic: "",
    bankCountry: "FR",
  });

  const { data: walletConfig } = useQuery<WalletConfig>({
    queryKey: ["/api/wallet/config"],
  });

  const KYC_THRESHOLD = walletConfig?.kycWithdrawalThreshold ?? 500;

  const { data: wallet, isLoading: walletLoading } = useQuery<WalletType>({
    queryKey: ["/api/wallet"],
    enabled: !!user,
  });

  const { data: transactionsData, isLoading: txLoading } = useQuery<{ transactions: WalletTransaction[]; total: number }>({
    queryKey: ["/api/wallet/transactions"],
    enabled: !!user,
  });

  const { data: withdrawals } = useQuery<WithdrawalRequest[]>({
    queryKey: ["/api/wallet/withdrawals"],
    enabled: !!user,
  });

  const checkWithdrawalMutation = useMutation({
    mutationFn: async (amount: number) => {
      const response = await apiRequest("POST", "/api/wallet/check-withdrawal", { amount });
      return response.json();
    },
  });

  const withdrawMutation = useMutation({
    mutationFn: async (data: { amount: number } & typeof bankDetails) => {
      const response = await apiRequest("POST", "/api/wallet/withdraw", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Demande de retrait envoyée",
        description: "Votre demande de retrait a été enregistrée et sera traitée sous 2-3 jours ouvrés.",
      });
      setIsWithdrawDialogOpen(false);
      setWithdrawAmount("");
      queryClient.invalidateQueries({ queryKey: ["/api/wallet"] });
      queryClient.invalidateQueries({ queryKey: ["/api/wallet/transactions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/wallet/withdrawals"] });
    },
    onError: (error: any) => {
      const message = error?.message || "Impossible de traiter le retrait";
      if (error?.kycRequired) {
        toast({
          title: "Vérification requise",
          description: message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Erreur",
          description: message,
          variant: "destructive",
        });
      }
    },
  });

  if (authLoading || walletLoading) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex flex-1 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </main>
        <Footer />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex flex-1 items-center justify-center p-4">
          <Card className="w-full max-w-md text-center">
            <CardHeader>
              <CardTitle>Connexion requise</CardTitle>
              <CardDescription>
                Connectez-vous pour accéder à votre portefeuille
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/login">
                <Button className="gap-2" data-testid="button-login">
                  Se connecter
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </CardContent>
          </Card>
        </main>
        <Footer />
      </div>
    );
  }

  const pendingBalance = parseFloat(wallet?.pendingBalance || "0");
  const availableBalance = parseFloat(wallet?.availableBalance || "0");
  const lockedBalance = parseFloat(wallet?.lockedBalance || "0");
  const cashbackBalance = parseFloat(wallet?.cashbackBalance || "0");
  const totalBalance = pendingBalance + availableBalance + lockedBalance + cashbackBalance;
  const canWithdrawAmount = parseFloat(withdrawAmount) || 0;
  const needsKyc = canWithdrawAmount >= KYC_THRESHOLD && user.kycStatus !== "verified";

  const handleWithdraw = () => {
    if (!withdrawAmount || canWithdrawAmount <= 0) {
      toast({
        title: "Montant invalide",
        description: "Veuillez entrer un montant valide",
        variant: "destructive",
      });
      return;
    }

    if (canWithdrawAmount > availableBalance) {
      toast({
        title: "Solde insuffisant",
        description: "Le montant demandé dépasse votre solde disponible",
        variant: "destructive",
      });
      return;
    }

    if (!bankDetails.bankAccountHolder || !bankDetails.bankIban) {
      toast({
        title: "Informations manquantes",
        description: "Veuillez renseigner vos coordonnées bancaires",
        variant: "destructive",
      });
      return;
    }

    withdrawMutation.mutate({
      amount: canWithdrawAmount,
      ...bankDetails,
    });
  };

  const getTransactionIcon = (type: string, direction: string) => {
    if (direction === "credit") {
      return <ArrowDownCircle className="h-4 w-4 text-green-600" />;
    }
    return <ArrowUpCircle className="h-4 w-4 text-red-600" />;
  };

  const getTransactionLabel = (type: string) => {
    const labels: Record<string, string> = {
      sale: "Vente",
      cashback: "Cashback",
      withdrawal: "Retrait",
      refund: "Remboursement",
      purchase: "Achat",
      fee: "Frais",
      release: "Libération fonds",
      lock: "Blocage",
      unlock: "Déblocage",
    };
    return labels[type] || type;
  };

  const getWithdrawalStatusBadge = (status: string) => {
    const variants: Record<string, { variant: "default" | "secondary" | "destructive" | "outline"; label: string }> = {
      pending: { variant: "secondary", label: "En attente" },
      processing: { variant: "default", label: "En traitement" },
      completed: { variant: "outline", label: "Effectué" },
      failed: { variant: "destructive", label: "Échoué" },
      cancelled: { variant: "destructive", label: "Annulé" },
    };
    const config = variants[status] || { variant: "secondary", label: status };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 bg-muted/30 p-4 md:p-6">
        <div className="mx-auto max-w-6xl space-y-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <h1 className="text-2xl font-bold md:text-3xl">Mon Portefeuille</h1>
              <p className="text-muted-foreground">Gérez vos gains et effectuez des retraits</p>
            </div>
            <Dialog open={isWithdrawDialogOpen} onOpenChange={setIsWithdrawDialogOpen}>
              <DialogTrigger asChild>
                <Button 
                  disabled={availableBalance <= 0}
                  className="gap-2"
                  data-testid="button-withdraw"
                >
                  <ArrowUpCircle className="h-4 w-4" />
                  Retirer des fonds
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Demande de retrait</DialogTitle>
                  <DialogDescription>
                    Retirez vos gains vers votre compte bancaire. Délai: 2-3 jours ouvrés.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="amount">Montant (EUR)</Label>
                    <Input
                      id="amount"
                      type="number"
                      placeholder="0.00"
                      value={withdrawAmount}
                      onChange={(e) => setWithdrawAmount(e.target.value)}
                      max={availableBalance}
                      step="0.01"
                      data-testid="input-withdraw-amount"
                    />
                    <p className="text-xs text-muted-foreground">
                      Solde disponible: {availableBalance.toFixed(2)} EUR
                    </p>
                  </div>
                  
                  {needsKyc && (
                    <div className="rounded-md border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/30">
                      <div className="flex items-start gap-2">
                        <ShieldCheck className="h-5 w-5 text-amber-600 mt-0.5" />
                        <div>
                          <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
                            Vérification requise
                          </p>
                          <p className="text-xs text-amber-700 dark:text-amber-300">
                            Pour retirer {KYC_THRESHOLD} EUR ou plus, vous devez vérifier votre identité.
                          </p>
                          <Link href="/profile">
                            <Button variant="ghost" size="sm" className="h-auto px-0 text-amber-700 underline dark:text-amber-300">
                              Compléter la vérification
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="holder">Titulaire du compte</Label>
                    <Input
                      id="holder"
                      placeholder="Jean Dupont"
                      value={bankDetails.bankAccountHolder}
                      onChange={(e) => setBankDetails(prev => ({ ...prev, bankAccountHolder: e.target.value }))}
                      data-testid="input-bank-holder"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="iban">IBAN</Label>
                    <Input
                      id="iban"
                      placeholder="FR76 XXXX XXXX XXXX XXXX XXXX XXX"
                      value={bankDetails.bankIban}
                      onChange={(e) => setBankDetails(prev => ({ ...prev, bankIban: e.target.value }))}
                      data-testid="input-bank-iban"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="bic">BIC (optionnel)</Label>
                    <Input
                      id="bic"
                      placeholder="BNPAFRPP"
                      value={bankDetails.bankBic}
                      onChange={(e) => setBankDetails(prev => ({ ...prev, bankBic: e.target.value }))}
                      data-testid="input-bank-bic"
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button 
                    variant="outline" 
                    onClick={() => setIsWithdrawDialogOpen(false)}
                    data-testid="button-cancel-withdraw"
                  >
                    Annuler
                  </Button>
                  <Button 
                    onClick={handleWithdraw}
                    disabled={withdrawMutation.isPending || needsKyc || canWithdrawAmount <= 0 || canWithdrawAmount > availableBalance}
                    data-testid="button-confirm-withdraw"
                  >
                    {withdrawMutation.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      "Confirmer le retrait"
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium">Disponible</CardTitle>
                <CheckCircle className="h-4 w-4 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{availableBalance.toFixed(2)} EUR</div>
                <p className="text-xs text-muted-foreground">Prêt à retirer</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium">En attente</CardTitle>
                <Clock className="h-4 w-4 text-amber-600" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-amber-600">{pendingBalance.toFixed(2)} EUR</div>
                <p className="text-xs text-muted-foreground">Ventes en cours de validation</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium">Cashback</CardTitle>
                <Gift className="h-4 w-4 text-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-primary">{cashbackBalance.toFixed(2)} EUR</div>
                <p className="text-xs text-muted-foreground">Bonus utilisables</p>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader className="flex flex-row items-center justify-between gap-2 pb-2">
                <CardTitle className="text-sm font-medium">Bloqué</CardTitle>
                <Lock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{lockedBalance.toFixed(2)} EUR</div>
                <p className="text-xs text-muted-foreground">Litige en cours</p>
              </CardContent>
            </Card>
          </div>

          {user.kycStatus !== "verified" && (
            <Card className="border-blue-200 bg-blue-50/50 dark:border-blue-800 dark:bg-blue-950/20">
              <CardContent className="flex items-center gap-4 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900">
                  <ShieldCheck className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="flex-1">
                  <h3 className="font-medium">Vérification d'identité</h3>
                  <p className="text-sm text-muted-foreground">
                    {user.kycStatus === "pending" 
                      ? "Votre vérification est en cours d'examen."
                      : `Vérifiez votre identité pour retirer ${KYC_THRESHOLD} EUR ou plus.`
                    }
                  </p>
                </div>
                {user.kycStatus !== "pending" && (
                  <Link href="/profile">
                    <Button variant="outline" size="sm" data-testid="button-start-kyc">
                      Vérifier
                    </Button>
                  </Link>
                )}
                {user.kycStatus === "pending" && (
                  <Badge variant="secondary">En attente</Badge>
                )}
              </CardContent>
            </Card>
          )}

          {withdrawals && withdrawals.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Historique des retraits</CardTitle>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Montant</TableHead>
                      <TableHead>Statut</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {withdrawals.slice(0, 5).map((w) => (
                      <TableRow key={w.id}>
                        <TableCell className="text-sm">
                          {format(new Date(w.createdAt), "dd MMM yyyy", { locale: fr })}
                        </TableCell>
                        <TableCell className="font-medium">
                          {parseFloat(w.amount).toFixed(2)} EUR
                        </TableCell>
                        <TableCell>
                          {getWithdrawalStatusBadge(w.status)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Historique des transactions</CardTitle>
            </CardHeader>
            <CardContent>
              {txLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                </div>
              ) : transactionsData?.transactions && transactionsData.transactions.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead className="text-right">Montant</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactionsData.transactions.map((tx) => (
                      <TableRow key={tx.id}>
                        <TableCell className="text-sm">
                          {format(new Date(tx.createdAt), "dd MMM yyyy HH:mm", { locale: fr })}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {getTransactionIcon(tx.type, tx.direction)}
                            <span className="text-sm">{getTransactionLabel(tx.type)}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {tx.description || "-"}
                        </TableCell>
                        <TableCell className={`text-right font-medium ${tx.direction === "credit" ? "text-green-600" : "text-red-600"}`}>
                          {tx.direction === "credit" ? "+" : "-"}{parseFloat(tx.amount).toFixed(2)} EUR
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="flex flex-col items-center justify-center py-8 text-center">
                  <Wallet className="h-12 w-12 text-muted-foreground/50 mb-3" />
                  <p className="text-muted-foreground">Aucune transaction pour le moment</p>
                  <p className="text-sm text-muted-foreground">
                    Vos gains apparaîtront ici après vos premières ventes
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
      <Footer />
    </div>
  );
}
