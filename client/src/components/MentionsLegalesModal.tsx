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
                Version pré-juridique - plateforme en phase de lancement
              </p>
            </div>
          </div>
        </DialogHeader>
        
        <ScrollArea className="h-[60vh] px-6 py-4">
          <div className="space-y-6 text-sm text-foreground">
            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">1. Éditeur du site</h3>
              <p className="text-muted-foreground leading-relaxed mb-3">
                Le site Trakanda est édité par une structure en cours de constitution.
              </p>
              <div className="text-muted-foreground leading-relaxed space-y-1">
                <p><strong>Dénomination commerciale :</strong> Trakanda</p>
                <p><strong>Statut :</strong> Projet de plateforme numérique - société en cours de création</p>
                <p><strong>Forme juridique envisagée :</strong> Société par Actions Simplifiée (SAS)</p>
                <p><strong>Siège social envisagé :</strong> Paris, France</p>
                <p><strong>Capital social envisagé :</strong> 50 000 euros</p>
                <p><strong>Immatriculation :</strong> en cours auprès du Registre du Commerce et des Sociétés</p>
              </div>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">2. Direction de la publication</h3>
              <div className="text-muted-foreground leading-relaxed space-y-1">
                <p><strong>Directeur de la publication :</strong> Adonice</p>
                <p className="mt-2">
                  Le directeur de la publication est responsable du contenu éditorial du site, 
                  dans les limites prévues par la législation en vigueur.
                </p>
              </div>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">3. Objet du site</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                La plateforme Trakanda a pour objet :
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                <li>la mise en relation de particuliers, professionnels et entreprises</li>
                <li>la publication d'annonces liées à l'échange, au troc, à l'hébergement, aux services ou à des expériences</li>
                <li>la facilitation d'accords entre utilisateurs, avec ou sans contrepartie financière</li>
              </ul>
              <p className="text-muted-foreground leading-relaxed mt-3">
                Trakanda agit en qualité d'intermédiaire technique, et n'est pas partie aux contrats 
                conclus entre les utilisateurs.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">4. Accès au service</h3>
              <p className="text-muted-foreground leading-relaxed">
                L'accès à certaines fonctionnalités du site nécessite la création d'un compte utilisateur.
              </p>
              <p className="text-muted-foreground leading-relaxed mt-2">
                L'utilisateur s'engage à fournir des informations exactes et à jour.
              </p>
              <p className="text-muted-foreground leading-relaxed mt-2">
                Trakanda se réserve le droit de suspendre ou supprimer tout compte en cas de non-respect 
                des conditions d'utilisation ou de comportement contraire à l'esprit de la plateforme.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">5. Responsabilité</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                Trakanda ne saurait être tenue responsable :
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                <li>des contenus publiés par les utilisateurs</li>
                <li>de l'exactitude des annonces</li>
                <li>de la bonne exécution des échanges ou accords conclus entre utilisateurs</li>
              </ul>
              <p className="text-muted-foreground leading-relaxed mt-3">
                Chaque utilisateur demeure seul responsable de ses engagements, déclarations et 
                obligations légales, fiscales ou sociales.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">6. Données personnelles</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                Les données personnelles collectées sur la plateforme sont utilisées exclusivement pour :
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                <li>le fonctionnement du service</li>
                <li>la gestion des comptes utilisateurs</li>
                <li>la communication liée à l'utilisation de la plateforme</li>
              </ul>
              <p className="text-muted-foreground leading-relaxed mt-3">
                Elles ne sont ni vendues ni cédées à des tiers.
              </p>
              <p className="text-muted-foreground leading-relaxed mt-2">
                Conformément à la réglementation applicable, l'utilisateur dispose d'un droit d'accès, 
                de rectification et de suppression de ses données, en adressant une demande via la page de contact.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">7. Cookies</h3>
              <p className="text-muted-foreground leading-relaxed">
                Le site Trakanda peut utiliser des cookies ou technologies similaires à des fins de fonctionnement, 
                de mesure d'audience et d'amélioration de l'expérience utilisateur.
              </p>
              <p className="text-muted-foreground leading-relaxed mt-2">
                L'utilisateur peut configurer son navigateur pour refuser les cookies.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">8. Propriété intellectuelle</h3>
              <p className="text-muted-foreground leading-relaxed">
                L'ensemble des éléments présents sur le site Trakanda (structure, textes, logos, interfaces, 
                fonctionnalités) est protégé par le droit de la propriété intellectuelle.
              </p>
              <p className="text-muted-foreground leading-relaxed mt-2">
                Toute reproduction, représentation ou exploitation, totale ou partielle, sans autorisation 
                préalable, est strictement interdite.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">9. Droit applicable</h3>
              <p className="text-muted-foreground leading-relaxed">
                Les présentes mentions légales sont régies par le droit français.
              </p>
              <p className="text-muted-foreground leading-relaxed mt-2">
                En cas de litige, et à défaut de résolution amiable, les juridictions françaises 
                seront seules compétentes.
              </p>
            </section>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
