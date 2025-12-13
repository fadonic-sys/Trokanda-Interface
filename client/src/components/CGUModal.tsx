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
import { Shield, FileText } from "lucide-react";

interface CGUModalProps {
  trigger?: React.ReactNode;
  variant?: "link" | "button";
}

export function CGUModal({ trigger, variant = "link" }: CGUModalProps) {
  const [open, setOpen] = useState(false);

  const defaultTrigger = variant === "button" ? (
    <Button variant="outline" className="gap-2" data-testid="button-cgu">
      <FileText className="h-4 w-4" />
      Voir les CGU
    </Button>
  ) : (
    <button 
      className="text-xs text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
      data-testid="link-legal-cgu"
    >
      CGU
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
              <Shield className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-xl font-semibold">
                Conditions Générales d'Utilisation
              </DialogTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Règles de confiance TROKANDA
              </p>
            </div>
          </div>
        </DialogHeader>
        
        <ScrollArea className="h-[60vh] px-6 py-4">
          <div className="space-y-6 text-sm text-foreground">
            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">1. Objet</h3>
              <p className="text-muted-foreground leading-relaxed">
                TROKANDA permet aux utilisateurs de publier et échanger des réservations non remboursables de manière sécurisée. 
                La plateforme agit comme intermédiaire de confiance pour faciliter les transactions entre vendeurs et acheteurs.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">2. Accès à la plateforme</h3>
              <p className="text-muted-foreground leading-relaxed">
                L'accès à TROKANDA est réservé aux personnes majeures. L'inscription requiert des informations exactes et vérifiables. 
                La confidentialité des identifiants de connexion est obligatoire et relève de la responsabilité de l'utilisateur.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">3. Publication des annonces</h3>
              <p className="text-muted-foreground leading-relaxed">
                Les utilisateurs publient des réservations exactes et vérifiables. Chaque annonce doit inclure les documents justificatifs 
                (confirmation de réservation, billets, etc.). TROKANDA facilite les échanges mais n'est pas responsable du contenu publié 
                par les utilisateurs.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">4. Paiement et sécurité</h3>
              <p className="text-muted-foreground leading-relaxed">
                Toutes les transactions sont sécurisées via Stripe. Les fonds sont conservés en séquestre jusqu'à la validation 
                du transfert par l'acheteur. En cas de suspicion de fraude, les fonds peuvent être bloqués et une enquête sera menée.
              </p>
              <ul className="list-disc list-inside mt-2 space-y-1 text-muted-foreground">
                <li>Commission plateforme : 20%</li>
                <li>Frais acheteur : 5%</li>
                <li>Frais vendeur : 5%</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">5. Médiation et litiges</h3>
              <p className="text-muted-foreground leading-relaxed">
                En cas de litige entre vendeur et acheteur, TROKANDA intervient comme médiateur. Les fonds peuvent être suspendus 
                le temps de l'enquête. Les décisions de médiation sont prises de manière équitable en examinant les preuves fournies.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">6. Responsabilités des utilisateurs</h3>
              <p className="text-muted-foreground leading-relaxed">
                Chaque utilisateur s'engage à fournir des informations exactes, à respecter les lois en vigueur et les autres utilisateurs. 
                La publication de réservations fictives ou frauduleuses est strictement interdite et entraînera une suspension immédiate.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">7. Confidentialité des données</h3>
              <p className="text-muted-foreground leading-relaxed">
                Vos données personnelles sont protégées et ne sont jamais revendues. Elles sont collectées uniquement pour améliorer 
                le service et assurer la sécurité des transactions. Consultez notre politique de confidentialité pour plus de détails.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">8. Règles de confiance</h3>
              <div className="text-muted-foreground leading-relaxed space-y-2">
                <p>TROKANDA met en place plusieurs mécanismes pour garantir la confiance :</p>
                <ul className="list-disc list-inside space-y-1">
                  <li>Vérification d'identité des vendeurs</li>
                  <li>Système de notation et d'avis après chaque transaction</li>
                  <li>Protection contre la fraude avec analyse des documents</li>
                  <li>Communication sécurisée via messagerie intégrée</li>
                  <li>Badges "Vendeur vérifié" pour les utilisateurs de confiance</li>
                  <li>Historique visible des transactions réussies</li>
                </ul>
              </div>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">9. Modifications des CGU</h3>
              <p className="text-muted-foreground leading-relaxed">
                TROKANDA se réserve le droit de modifier les présentes CGU. Les utilisateurs seront notifiés de tout changement. 
                L'utilisation continue de la plateforme après notification vaut acceptation des nouvelles conditions.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">10. Résiliation</h3>
              <p className="text-muted-foreground leading-relaxed">
                TROKANDA peut suspendre ou supprimer un compte en cas de violation grave des CGU ou de fraude avérée. 
                L'utilisateur peut également demander la suppression de son compte à tout moment.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">11. Loi applicable</h3>
              <p className="text-muted-foreground leading-relaxed">
                Les présentes CGU sont régies par la législation française. Tout litige sera soumis aux tribunaux compétents 
                du ressort du siège social de TROKANDA.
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
          <Button onClick={() => setOpen(false)} className="w-full" data-testid="button-cgu-close">
            J'ai compris
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
