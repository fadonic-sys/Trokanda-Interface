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
import { Lock, Mail, Shield } from "lucide-react";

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
      RGPD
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
                Politique de Confidentialité RGPD
              </DialogTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Règlement Général sur la Protection des Données
              </p>
            </div>
          </div>
        </DialogHeader>
        
        <ScrollArea className="h-[60vh] px-6 py-4">
          <div className="space-y-6 text-sm text-foreground">
            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">1. Responsable du traitement</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                Le responsable du traitement des données personnelles est :
              </p>
              <div className="text-muted-foreground leading-relaxed space-y-1 ml-2">
                <p><strong>Dénomination :</strong> Trakanda (société en cours de constitution)</p>
                <p><strong>Siège social :</strong> Paris, France</p>
                <p><strong>Email DPO :</strong> dpo@trakanda.com</p>
              </div>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">2. Données personnelles collectées</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                Conformément au principe de minimisation des données (Article 5 RGPD), nous collectons uniquement 
                les données strictement nécessaires :
              </p>
              
              <div className="space-y-3 ml-2">
                <div>
                  <p className="font-medium text-foreground">Données d'identification :</p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                    <li>Nom et prénom</li>
                    <li>Adresse email</li>
                    <li>Numéro de téléphone (optionnel)</li>
                    <li>Photo de profil (optionnel)</li>
                  </ul>
                </div>
                
                <div>
                  <p className="font-medium text-foreground">Données de transaction :</p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                    <li>Historique des achats et ventes</li>
                    <li>Montants des transactions</li>
                    <li>Documents de réservation échangés</li>
                  </ul>
                </div>
                
                <div>
                  <p className="font-medium text-foreground">Données de paiement :</p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                    <li>Informations bancaires (gérées par Stripe, certifié PCI-DSS)</li>
                    <li>Historique des paiements</li>
                  </ul>
                </div>
                
                <div>
                  <p className="font-medium text-foreground">Données techniques :</p>
                  <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                    <li>Adresse IP</li>
                    <li>Données de navigation (cookies)</li>
                    <li>Type de navigateur et appareil</li>
                  </ul>
                </div>
              </div>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">3. Bases légales du traitement</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                Conformément à l'Article 6 du RGPD, nous traitons vos données sur les bases légales suivantes :
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-2">
                <li><strong>Exécution du contrat (Art. 6.1.b) :</strong> traitement des transactions, gestion des comptes utilisateurs, communication relative aux réservations</li>
                <li><strong>Consentement (Art. 6.1.a) :</strong> envoi de newsletters, cookies non essentiels, amélioration des services</li>
                <li><strong>Intérêt légitime (Art. 6.1.f) :</strong> prévention de la fraude, sécurité de la plateforme, amélioration du service</li>
                <li><strong>Obligation légale (Art. 6.1.c) :</strong> conservation des données de facturation, réponse aux réquisitions judiciaires</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">4. Finalités du traitement</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                Vos données personnelles sont traitées pour les finalités suivantes :
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                <li>Création et gestion de votre compte utilisateur</li>
                <li>Publication et gestion de vos annonces</li>
                <li>Exécution des transactions entre vendeurs et acheteurs</li>
                <li>Traitement des paiements et virements</li>
                <li>Communication relative à vos transactions</li>
                <li>Gestion des litiges et du service client</li>
                <li>Prévention de la fraude et sécurité</li>
                <li>Amélioration de nos services</li>
                <li>Respect de nos obligations légales</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">5. Destinataires des données</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                Vos données peuvent être partagées avec :
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                <li><strong>Autres utilisateurs :</strong> informations nécessaires à la transaction (nom, contact pour le transfert de réservation)</li>
                <li><strong>Stripe :</strong> prestataire de paiement certifié PCI-DSS</li>
                <li><strong>Hébergeur :</strong> stockage sécurisé des données</li>
                <li><strong>Autorités compétentes :</strong> en cas d'obligation légale</li>
              </ul>
              <p className="text-muted-foreground leading-relaxed mt-3">
                <strong>Vos données ne sont jamais vendues à des tiers à des fins commerciales.</strong>
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">6. Transferts hors UE</h3>
              <p className="text-muted-foreground leading-relaxed">
                Certains de nos prestataires (notamment Stripe) peuvent traiter des données en dehors de 
                l'Union Européenne. Ces transferts sont encadrés par des garanties appropriées conformément 
                au Chapitre V du RGPD :
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2 mt-2">
                <li>Clauses contractuelles types de la Commission Européenne</li>
                <li>Certification des prestataires (Privacy Shield, SOC 2)</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">7. Durée de conservation</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                Conformément au principe de limitation de conservation, vos données sont conservées :
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                <li><strong>Données de compte :</strong> durée de l'inscription + 3 ans après suppression</li>
                <li><strong>Données de transaction :</strong> 10 ans (obligation comptable et fiscale)</li>
                <li><strong>Documents de réservation :</strong> 1 an après la date de voyage</li>
                <li><strong>Messages :</strong> 3 ans après le dernier échange</li>
                <li><strong>Cookies :</strong> 13 mois maximum</li>
                <li><strong>Logs de connexion :</strong> 1 an</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">8. Vos droits RGPD</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                Conformément aux Articles 15 à 22 du RGPD, vous disposez des droits suivants :
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-2">
                <li><strong>Droit d'accès (Art. 15) :</strong> obtenir une copie de vos données personnelles</li>
                <li><strong>Droit de rectification (Art. 16) :</strong> corriger des données inexactes ou incomplètes</li>
                <li><strong>Droit à l'effacement (Art. 17) :</strong> demander la suppression de vos données ("droit à l'oubli")</li>
                <li><strong>Droit à la limitation (Art. 18) :</strong> limiter le traitement de vos données</li>
                <li><strong>Droit à la portabilité (Art. 20) :</strong> recevoir vos données dans un format structuré et lisible</li>
                <li><strong>Droit d'opposition (Art. 21) :</strong> vous opposer au traitement de vos données</li>
                <li><strong>Droit de retrait du consentement :</strong> retirer votre consentement à tout moment</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">9. Exercice de vos droits</h3>
              <p className="text-muted-foreground leading-relaxed mb-3">
                Pour exercer vos droits, vous pouvez :
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                <li>Accéder aux paramètres de votre compte sur la plateforme</li>
                <li>Nous contacter par email à l'adresse ci-dessous</li>
                <li>Envoyer un courrier à notre siège social</li>
              </ul>
              <div className="mt-3 p-3 bg-muted/50 rounded-md">
                <div className="flex items-center gap-2 text-primary">
                  <Mail className="h-4 w-4" />
                  <a href="mailto:dpo@trakanda.com" className="underline">dpo@trakanda.com</a>
                </div>
              </div>
              <p className="text-muted-foreground leading-relaxed mt-3">
                Nous répondrons à votre demande dans un délai d'un mois, conformément au RGPD. 
                Ce délai peut être prolongé de deux mois en cas de demande complexe.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">10. Sécurité des données</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                Conformément à l'Article 32 du RGPD, nous mettons en œuvre des mesures techniques et 
                organisationnelles appropriées :
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2">
                <li>Chiffrement des données en transit (HTTPS/TLS)</li>
                <li>Chiffrement des données sensibles au repos</li>
                <li>Authentification sécurisée</li>
                <li>Contrôle d'accès strict aux données</li>
                <li>Surveillance et détection des intrusions</li>
                <li>Sauvegardes régulières et sécurisées</li>
                <li>Formation du personnel à la protection des données</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">11. Cookies et traceurs</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                Nous utilisons différents types de cookies :
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-2 ml-2">
                <li><strong>Cookies essentiels :</strong> nécessaires au fonctionnement du site (authentification, panier, sécurité)</li>
                <li><strong>Cookies de performance :</strong> mesure d'audience et amélioration du service (avec consentement)</li>
                <li><strong>Cookies fonctionnels :</strong> mémorisation de vos préférences (langue, thème)</li>
              </ul>
              <p className="text-muted-foreground leading-relaxed mt-3">
                Vous pouvez gérer vos préférences de cookies via les paramètres de votre navigateur 
                ou via notre bandeau de consentement.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">12. Violation de données</h3>
              <p className="text-muted-foreground leading-relaxed">
                Conformément aux Articles 33 et 34 du RGPD, en cas de violation de données personnelles 
                susceptible d'engendrer un risque pour vos droits et libertés, nous nous engageons à :
              </p>
              <ul className="list-disc list-inside text-muted-foreground space-y-1 ml-2 mt-2">
                <li>Notifier la CNIL dans les 72 heures</li>
                <li>Vous informer dans les meilleurs délais si le risque est élevé</li>
                <li>Documenter l'incident et les mesures correctives</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">13. Réclamation auprès de la CNIL</h3>
              <p className="text-muted-foreground leading-relaxed">
                Si vous estimez que le traitement de vos données personnelles n'est pas conforme au RGPD, 
                vous avez le droit d'introduire une réclamation auprès de la Commission Nationale de 
                l'Informatique et des Libertés (CNIL) :
              </p>
              <div className="mt-2 p-3 bg-muted/50 rounded-md text-muted-foreground">
                <p><strong>CNIL</strong></p>
                <p>3 Place de Fontenoy, TSA 80715</p>
                <p>75334 Paris Cedex 07</p>
                <p>Site : <a href="https://www.cnil.fr" className="text-primary underline" target="_blank" rel="noopener noreferrer">www.cnil.fr</a></p>
              </div>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2 text-foreground">14. Modifications de la politique</h3>
              <p className="text-muted-foreground leading-relaxed">
                Cette politique de confidentialité peut être modifiée pour refléter les évolutions légales 
                ou les changements de nos pratiques. En cas de modification substantielle, vous serez informé 
                par email ou via une notification sur la plateforme.
              </p>
            </section>

            <div className="pt-4 border-t border-border">
              <p className="text-xs text-muted-foreground text-center">
                Dernière mise à jour : {new Date().toLocaleDateString('fr-FR', { year: 'numeric', month: 'long', day: 'numeric' })}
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
