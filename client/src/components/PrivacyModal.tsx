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
import { Lock, Mail } from "lucide-react";

interface PrivacyModalProps {
  trigger?: React.ReactNode;
}

export function PrivacyModal({ trigger }: PrivacyModalProps) {
  const [open, setOpen] = useState(false);

  const defaultTrigger = (
    <button 
      className="text-xs text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
      data-testid="link-legal-confidentialité"
    >
      Confidentialité
    </button>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {trigger || defaultTrigger}
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[85vh] p-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
              <Lock className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-xl font-semibold">
                Politique de Confidentialité
              </DialogTitle>
              <p className="text-sm text-muted-foreground mt-1">
                RGPD & Protection des données
              </p>
            </div>
          </div>
        </DialogHeader>
        
        <ScrollArea className="h-[60vh] px-6 py-4">
          <div className="space-y-6 text-sm text-foreground">
            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">1. Collecte des données</h3>
              <p className="text-muted-foreground leading-relaxed">
                Nous collectons uniquement les informations nécessaires à la publication et au transfert sécurisé des réservations : 
                nom, email, téléphone et informations de paiement. Ces données sont essentielles au bon fonctionnement du service.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">2. Utilisation des données</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                Les données collectées servent exclusivement à :
              </p>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-2">
                <li>Gérer les transactions sécurisées entre utilisateurs</li>
                <li>Communiquer avec vous concernant vos réservations</li>
                <li>Améliorer le service et prévenir la fraude</li>
                <li>Respecter nos obligations légales</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">3. Consentement</h3>
              <p className="text-muted-foreground leading-relaxed">
                En utilisant TROKANDA, vous consentez à la collecte et au traitement de vos données conformément au 
                Règlement Général sur la Protection des Données (RGPD). Ce consentement peut être retiré à tout moment.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">4. Sécurité des données</h3>
              <p className="text-muted-foreground leading-relaxed">
                Vos données personnelles et informations de paiement sont stockées de manière sécurisée et chiffrée. 
                Nous utilisons des protocoles HTTPS et notre système de paiement est conforme aux normes PCI-DSS.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">5. Partage des données</h3>
              <p className="text-muted-foreground leading-relaxed">
                Vos données ne sont jamais vendues à des tiers. Le partage n'est possible que pour l'exécution 
                d'une transaction (entre acheteur et vendeur) ou pour respecter des obligations légales.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">6. Vos droits (RGPD)</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                Conformément au RGPD, vous disposez des droits suivants :
              </p>
              <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-2">
                <li><strong>Accès</strong> : consulter vos données personnelles</li>
                <li><strong>Rectification</strong> : corriger des informations inexactes</li>
                <li><strong>Suppression</strong> : demander l'effacement de vos données</li>
                <li><strong>Portabilité</strong> : recevoir vos données dans un format lisible</li>
                <li><strong>Opposition</strong> : refuser certains traitements</li>
                <li><strong>Retrait du consentement</strong> : à tout moment</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">7. Cookies</h3>
              <p className="text-muted-foreground leading-relaxed">
                Nous utilisons des cookies pour améliorer votre expérience sur la plateforme. 
                Vous pouvez personnaliser vos préférences de cookies dans les paramètres de votre navigateur.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">8. Conservation des données</h3>
              <p className="text-muted-foreground leading-relaxed">
                Vos données sont conservées uniquement le temps nécessaire à l'exécution du service et au respect 
                de nos obligations légales. Après suppression de votre compte, les données sont effacées dans un délai de 30 jours.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">9. Contact</h3>
              <div className="text-muted-foreground leading-relaxed">
                <p className="mb-2">Pour toute question concernant vos données personnelles :</p>
                <div className="flex items-center gap-2 text-primary">
                  <Mail className="h-4 w-4" />
                  <a href="mailto:contact@trokanda.com" className="underline">contact@trokanda.com</a>
                </div>
              </div>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">10. Modifications</h3>
              <p className="text-muted-foreground leading-relaxed">
                Cette politique peut être mise à jour pour conformité légale ou amélioration du service. 
                Toute modification sera notifiée sur la plateforme.
              </p>
            </section>

            <div className="pt-4 border-t border-border">
              <p className="text-xs text-muted-foreground text-center">
                Dernière mise à jour : Décembre 2025
              </p>
            </div>
          </div>
        </ScrollArea>

        <div className="px-6 py-4 border-t border-border bg-muted/30">
          <Button onClick={() => setOpen(false)} className="w-full" data-testid="button-privacy-close">
            J'ai compris
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
