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
import { ShoppingCart, FileText } from "lucide-react";

interface CGVModalProps {
  trigger?: React.ReactNode;
  variant?: "link" | "button";
}

export function CGVModal({ trigger, variant = "link" }: CGVModalProps) {
  const [open, setOpen] = useState(false);

  const defaultTrigger = variant === "button" ? (
    <Button variant="outline" className="gap-2" data-testid="button-cgv">
      <FileText className="h-4 w-4" />
      CGV
    </Button>
  ) : (
    <button 
      className="text-xs text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
      data-testid="link-legal-cgv"
    >
      CGV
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
              <ShoppingCart className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-xl font-semibold">
                Conditions Générales de Vente
              </DialogTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Conditions applicables aux transactions sur Trakanda
              </p>
            </div>
          </div>
        </DialogHeader>
        
        <ScrollArea className="h-[60vh] px-6 py-4">
          <div className="space-y-6 text-sm text-foreground">
            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">1. Objet</h3>
              <p className="text-muted-foreground leading-relaxed">
                Les présentes Conditions Générales de Vente (CGV) définissent les droits et obligations 
                des parties dans le cadre de la vente de réservations de voyage (vols, hôtels, activités) 
                entre utilisateurs via la plateforme Trakanda.
              </p>
              <p className="text-muted-foreground leading-relaxed mt-2">
                Trakanda agit en qualité d'intermédiaire technique facilitant la mise en relation entre 
                vendeurs et acheteurs. Trakanda n'est pas partie au contrat de vente conclu entre les utilisateurs.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">2. Champ d'application</h3>
              <p className="text-muted-foreground leading-relaxed">
                Les présentes CGV s'appliquent à toute transaction effectuée sur la plateforme Trakanda, 
                impliquant :
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2 mt-2">
                <li>la vente de billets d'avion non remboursables</li>
                <li>la revente de nuits d'hôtel réservées</li>
                <li>le transfert de réservations d'activités ou d'expériences</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">3. Prix et commission</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                Les prix affichés sur la plateforme sont fixés librement par les vendeurs. 
                Trakanda applique les frais suivants sur chaque transaction :
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                <li><strong>Commission plateforme :</strong> 20% du montant de la transaction</li>
                <li><strong>Frais acheteur :</strong> 5% du montant de la transaction</li>
                <li><strong>Frais vendeur :</strong> 5% du montant de la transaction</li>
              </ul>
              <p className="text-muted-foreground leading-relaxed mt-3">
                Le montant total à payer par l'acheteur comprend le prix de la réservation et les frais acheteur. 
                Le vendeur reçoit le prix de vente diminué de la commission plateforme et des frais vendeur.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">4. Processus de vente</h3>
              <div className="text-muted-foreground leading-relaxed space-y-2">
                <p><strong>4.1 Publication de l'annonce</strong></p>
                <p className="ml-4">
                  Le vendeur publie une annonce décrivant la réservation à vendre, incluant les documents 
                  justificatifs nécessaires (confirmation de réservation, billets, etc.).
                </p>
                <p className="mt-3"><strong>4.2 Achat et paiement</strong></p>
                <p className="ml-4">
                  L'acheteur procède au paiement sécurisé via Stripe. Les fonds sont conservés en séquestre 
                  jusqu'à la confirmation du transfert de la réservation.
                </p>
                <p className="mt-3"><strong>4.3 Transfert de la réservation</strong></p>
                <p className="ml-4">
                  Le vendeur transmet les documents et informations nécessaires au transfert de la réservation 
                  à l'acheteur via la messagerie de la plateforme.
                </p>
                <p className="mt-3"><strong>4.4 Confirmation et libération des fonds</strong></p>
                <p className="ml-4">
                  L'acheteur confirme la bonne réception de la réservation. Les fonds sont alors libérés 
                  au profit du vendeur, déduction faite des commissions.
                </p>
              </div>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">5. Obligations du vendeur</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                Le vendeur s'engage à :
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                <li>fournir des informations exactes et complètes sur la réservation</li>
                <li>disposer des droits nécessaires pour transférer la réservation</li>
                <li>transférer les documents dans les délais convenus</li>
                <li>répondre aux messages de l'acheteur dans un délai raisonnable</li>
                <li>respecter les conditions de transfert du prestataire d'origine</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">6. Obligations de l'acheteur</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                L'acheteur s'engage à :
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                <li>vérifier la compatibilité de la réservation avec ses besoins avant l'achat</li>
                <li>procéder au paiement dans les conditions prévues</li>
                <li>confirmer la réception de la réservation dans les délais impartis</li>
                <li>respecter les conditions d'utilisation de la réservation</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">7. Droit de rétractation</h3>
              <p className="text-muted-foreground leading-relaxed">
                Conformément à l'article L. 221-28 du Code de la consommation, le droit de rétractation 
                ne s'applique pas aux contrats de prestations de services d'hébergement, de transport, 
                de restauration ou de loisirs devant être fournis à une date déterminée.
              </p>
              <p className="text-muted-foreground leading-relaxed mt-2">
                Les réservations vendues sur Trakanda étant des prestations à date fixe, elles ne sont 
                pas soumises au droit de rétractation.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">8. Litiges et médiation</h3>
              <p className="text-muted-foreground leading-relaxed">
                En cas de litige entre vendeur et acheteur, Trakanda propose un service de médiation 
                interne accessible depuis le tableau de bord de l'utilisateur.
              </p>
              <p className="text-muted-foreground leading-relaxed mt-2">
                Si le litige persiste, les parties peuvent recourir à un médiateur de la consommation 
                conformément aux dispositions du Code de la consommation.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">9. Remboursement</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                Un remboursement peut être accordé dans les cas suivants :
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                <li>annulation de la réservation par le prestataire d'origine</li>
                <li>impossibilité de transfert de la réservation</li>
                <li>non-conformité avérée de la réservation par rapport à l'annonce</li>
                <li>décision favorable suite à une médiation</li>
              </ul>
              <p className="text-muted-foreground leading-relaxed mt-3">
                Les remboursements sont effectués via le moyen de paiement utilisé lors de l'achat, 
                dans un délai de 14 jours suivant la décision de remboursement.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">10. Responsabilité</h3>
              <p className="text-muted-foreground leading-relaxed">
                Trakanda agit en tant qu'intermédiaire technique et ne peut être tenu responsable :
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2 mt-2">
                <li>de la validité ou de la transférabilité des réservations</li>
                <li>des modifications ou annulations par les prestataires d'origine</li>
                <li>des litiges entre utilisateurs</li>
                <li>de l'inexécution des obligations par l'une des parties</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">11. Modification des CGV</h3>
              <p className="text-muted-foreground leading-relaxed">
                Trakanda se réserve le droit de modifier les présentes CGV à tout moment. 
                Les modifications entrent en vigueur dès leur publication sur la plateforme.
              </p>
              <p className="text-muted-foreground leading-relaxed mt-2">
                Les transactions en cours restent soumises aux CGV acceptées au moment de l'achat.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">12. Droit applicable</h3>
              <p className="text-muted-foreground leading-relaxed">
                Les présentes CGV sont régies par le droit français. En cas de litige et à défaut 
                de résolution amiable, les tribunaux français seront seuls compétents.
              </p>
            </section>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
