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
import { Scale, FileText } from "lucide-react";

interface MentionsLegalesModalProps {
  trigger?: React.ReactNode;
  variant?: "link" | "button";
}

export function MentionsLegalesModal({ trigger, variant = "link" }: MentionsLegalesModalProps) {
  const [open, setOpen] = useState(false);

  const defaultTrigger = variant === "button" ? (
    <Button variant="outline" className="gap-2" data-testid="button-mentions-legales">
      <FileText className="h-4 w-4" />
      Mentions légales
    </Button>
  ) : (
    <button 
      className="text-xs text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
      data-testid="link-legal-mentions"
    >
      Mentions légales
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
              <Scale className="h-5 w-5 text-primary" />
            </div>
            <div>
              <DialogTitle className="text-xl font-semibold">
                Mentions Légales
              </DialogTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Informations légales de la plateforme TROKANDA
              </p>
            </div>
          </div>
        </DialogHeader>
        
        <ScrollArea className="h-[60vh] px-6 py-4">
          <div className="space-y-6 text-sm text-foreground">
            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">1. Éditeur du site</h3>
              <div className="text-muted-foreground leading-relaxed space-y-1">
                <p><strong>Raison sociale :</strong> [Nom de la société]</p>
                <p><strong>Forme juridique :</strong> [SAS, SARL, etc.]</p>
                <p><strong>Capital social :</strong> [Montant] euros</p>
                <p><strong>Siège social :</strong> [Adresse complète]</p>
                <p><strong>RCS :</strong> [Ville] B [Numéro]</p>
                <p><strong>SIRET :</strong> [Numéro SIRET]</p>
                <p><strong>TVA intracommunautaire :</strong> FR [Numéro]</p>
                <p><strong>Directeur de la publication :</strong> [Nom du dirigeant]</p>
              </div>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">2. Contact</h3>
              <div className="text-muted-foreground leading-relaxed space-y-1">
                <p><strong>Email :</strong> contact@trokanda.com</p>
                <p><strong>Téléphone :</strong> [Numéro de téléphone]</p>
                <p><strong>Adresse postale :</strong> [Adresse]</p>
              </div>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">3. Hébergement</h3>
              <div className="text-muted-foreground leading-relaxed space-y-1">
                <p><strong>Hébergeur :</strong> [Nom de l'hébergeur]</p>
                <p><strong>Adresse :</strong> [Adresse de l'hébergeur]</p>
                <p><strong>Téléphone :</strong> [Numéro]</p>
              </div>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">4. Activité commerciale</h3>
              <p className="text-muted-foreground leading-relaxed">
                TROKANDA est une plateforme de marketplace permettant la revente de réservations de voyage 
                (vols, hôtels, activités) entre particuliers. La plateforme agit en tant qu'intermédiaire 
                et perçoit une commission sur chaque transaction réalisée.
              </p>
              <div className="text-muted-foreground leading-relaxed space-y-1 mt-2">
                <p><strong>Code APE/NAF :</strong> [Code]</p>
                <p><strong>Activité principale :</strong> Intermédiaire du commerce en ligne</p>
              </div>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">5. Commission et frais</h3>
              <p className="text-muted-foreground leading-relaxed">
                TROKANDA applique les frais suivants sur chaque transaction :
              </p>
              <ul className="list-disc list-inside text-muted-foreground mt-2 space-y-1">
                <li>Commission plateforme : 20% du montant de la transaction</li>
                <li>Frais acheteur : 5% du montant de la transaction</li>
                <li>Frais vendeur : 5% du montant de la transaction</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">6. Propriété intellectuelle</h3>
              <p className="text-muted-foreground leading-relaxed">
                L'ensemble du contenu du site TROKANDA (textes, images, logos, marques, graphismes, 
                logiciels) est protégé par le droit de la propriété intellectuelle. Toute reproduction, 
                représentation, modification ou exploitation non autorisée de tout ou partie du site 
                est interdite et peut donner lieu à des poursuites.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">7. Responsabilité</h3>
              <p className="text-muted-foreground leading-relaxed">
                TROKANDA s'efforce d'assurer au mieux l'exactitude et la mise à jour des informations 
                diffusées sur ce site. Toutefois, TROKANDA ne peut garantir l'exactitude, la précision 
                ou l'exhaustivité des informations mises à disposition sur ce site. En conséquence, 
                TROKANDA décline toute responsabilité pour toute imprécision, inexactitude ou omission 
                portant sur des informations disponibles sur ce site.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">8. Médiation</h3>
              <p className="text-muted-foreground leading-relaxed">
                Conformément aux dispositions du Code de la consommation concernant le règlement amiable 
                des litiges, le consommateur a le droit de recourir gratuitement au service de médiation 
                proposé par TROKANDA. En cas de litige, vous pouvez contacter :
              </p>
              <div className="text-muted-foreground leading-relaxed space-y-1 mt-2">
                <p><strong>Médiateur :</strong> [Nom du médiateur ou organisme]</p>
                <p><strong>Site web :</strong> [URL du médiateur]</p>
              </div>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">9. Droit applicable</h3>
              <p className="text-muted-foreground leading-relaxed">
                Les présentes mentions légales sont régies par le droit français. En cas de litige 
                et à défaut d'accord amiable, le litige sera porté devant les tribunaux français 
                conformément aux règles de compétence en vigueur.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">10. Mise à jour</h3>
              <p className="text-muted-foreground leading-relaxed">
                Les présentes mentions légales peuvent être modifiées à tout moment. Nous vous invitons 
                à les consulter régulièrement. Dernière mise à jour : {new Date().toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' })}.
              </p>
            </section>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
