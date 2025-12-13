import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { CreditCard, ShieldCheck, Bell, Lock, Banknote } from "lucide-react";

interface PaymentsSecurityModalProps {
  trigger?: React.ReactNode;
}

export function PaymentsSecurityModal({ trigger }: PaymentsSecurityModalProps) {
  const [open, setOpen] = useState(false);

  const defaultTrigger = (
    <button 
      className="text-xs text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
      data-testid="link-legal-paiements"
    >
      Sécurité Paiements
    </button>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || defaultTrigger}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] p-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/10">
              <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            </div>
            <div>
              <DialogTitle className="text-xl font-semibold">
                Sécurité des Paiements
              </DialogTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Transactions protégées par Stripe
              </p>
            </div>
          </div>
        </DialogHeader>
        
        <ScrollArea className="h-[55vh] px-6 py-4">
          <div className="space-y-5 text-sm text-foreground">
            <div className="grid gap-4">
              <div className="flex items-start gap-4 p-4 rounded-lg bg-muted/40 border border-border">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <Lock className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground mb-1">1. Plateforme sécurisée</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Tous les paiements passent par un système chiffré et certifié PCI-DSS, 
                    la norme de sécurité la plus élevée de l'industrie des paiements.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-4 rounded-lg bg-muted/40 border border-border">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10">
                  <Banknote className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground mb-1">2. Fonds en séquestre</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    L'argent n'est transféré au vendeur que lorsque la réservation est validée par l'acheteur. 
                    Vos fonds sont protégés jusqu'à confirmation du transfert.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-4 rounded-lg bg-muted/40 border border-border">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/10">
                  <ShieldCheck className="h-5 w-5 text-amber-600 dark:text-amber-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground mb-1">3. Médiation en cas de litige</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    En cas de litige, TROKANDA peut bloquer temporairement les fonds jusqu'à résolution. 
                    Notre équipe analyse chaque situation pour une décision équitable.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-4 rounded-lg bg-muted/40 border border-border">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-violet-500/10">
                  <CreditCard className="h-5 w-5 text-violet-600 dark:text-violet-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground mb-1">4. Protection des informations bancaires</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Les données bancaires ne sont jamais stockées en clair sur nos serveurs. 
                    Elles sont uniquement accessibles à notre prestataire de paiement certifié (Stripe).
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 p-4 rounded-lg bg-muted/40 border border-border">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-500/10">
                  <Bell className="h-5 w-5 text-sky-600 dark:text-sky-400" />
                </div>
                <div>
                  <h3 className="font-semibold text-foreground mb-1">5. Notifications instantanées</h3>
                  <p className="text-muted-foreground leading-relaxed">
                    Chaque transaction génère une confirmation instantanée par email et sur la plateforme. 
                    Vous êtes informé en temps réel de l'état de vos paiements.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-4 p-4 rounded-lg bg-primary/5 border border-primary/20">
              <div className="flex items-center gap-2 mb-2">
                <div className="rounded border border-border bg-background px-2 py-0.5 text-xs font-semibold">
                  Stripe
                </div>
                <span className="text-xs text-muted-foreground">Partenaire de paiement</span>
              </div>
              <p className="text-xs text-muted-foreground">
                TROKANDA utilise Stripe, leader mondial des paiements en ligne, utilisé par des millions 
                d'entreprises dans le monde pour sécuriser leurs transactions.
              </p>
            </div>

            <div className="pt-4 border-t border-border">
              <p className="text-xs text-muted-foreground text-center">
                Dernière mise à jour : Décembre 2025
              </p>
            </div>
          </div>
        </ScrollArea>

        <div className="px-6 py-4 border-t border-border bg-muted/30">
          <Button onClick={() => setOpen(false)} className="w-full" data-testid="button-payments-close">
            J'ai compris
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
