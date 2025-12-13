import { Shield, Lock, Clock, BadgeCheck, CreditCard, MessageCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const trustFeatures = [
  {
    icon: Shield,
    title: "Transactions protégées",
    description: "Paiements sécurisés, fonds conservés jusqu'à validation.",
  },
  {
    icon: Lock,
    title: "Données cryptées",
    description: "Protection niveau bancaire de vos informations.",
  },
  {
    icon: Clock,
    title: "Support 24/7",
    description: "Équipe disponible à tout moment.",
  },
  {
    icon: BadgeCheck,
    title: "Vendeurs vérifiés",
    description: "Processus de vérification rigoureux.",
  },
  {
    icon: CreditCard,
    title: "Paiement Stripe",
    description: "Leader mondial des paiements en ligne.",
  },
  {
    icon: MessageCircle,
    title: "Messagerie intégrée",
    description: "Communication directe et sécurisée.",
  },
];

export function TrustSection() {
  return (
    <section className="section-alt">
      <div className="container-page">
        <div className="section-header text-center">
          <h2 className="section-title">
            Voyagez en toute confiance
          </h2>
          <p className="section-subtitle mx-auto text-center">
            Transactions sécurisées et accompagnement de qualité
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {trustFeatures.map((feature, index) => (
            <Card 
              key={index} 
              className="card-hover border-card-border bg-card"
            >
              <CardContent className="flex flex-col items-center gap-2 p-3 text-center sm:flex-row sm:items-start sm:gap-3 sm:p-4 sm:text-left">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 sm:h-10 sm:w-10">
                  <feature.icon className="h-4 w-4 text-primary sm:h-5 sm:w-5" />
                </div>
                <div>
                  <h3 className="text-xs font-semibold text-card-foreground sm:text-sm">{feature.title}</h3>
                  <p className="text-[11px] text-muted-foreground sm:text-xs">{feature.description}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
