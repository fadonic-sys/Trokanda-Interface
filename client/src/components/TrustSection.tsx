import { Shield, Lock, Clock, BadgeCheck, CreditCard, MessageCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const trustFeatures = [
  {
    icon: Shield,
    title: "Transactions protégées",
    description: "Vos paiements sont sécurisés et les fonds conservés jusqu'à validation.",
  },
  {
    icon: Lock,
    title: "Données cryptées",
    description: "Toutes vos informations personnelles sont protégées par un cryptage de niveau bancaire.",
  },
  {
    icon: Clock,
    title: "Support 24/7",
    description: "Notre équipe est disponible à tout moment pour vous accompagner.",
  },
  {
    icon: BadgeCheck,
    title: "Vendeurs vérifiés",
    description: "Chaque vendeur passe par un processus de vérification rigoureux.",
  },
  {
    icon: CreditCard,
    title: "Paiement Stripe",
    description: "Paiement sécurisé via Stripe, leader mondial des paiements en ligne.",
  },
  {
    icon: MessageCircle,
    title: "Messagerie intégrée",
    description: "Communiquez directement avec vendeurs et acheteurs en toute sécurité.",
  },
];

export function TrustSection() {
  return (
    <section className="bg-muted/40 py-16 sm:py-24">
      <div className="container mx-auto max-w-7xl px-4">
        <div className="mb-12 text-center">
          <h2 className="mb-4 font-serif text-display-sm font-bold sm:text-display-md">
            Voyagez en toute confiance
          </h2>
          <p className="mx-auto max-w-2xl text-body-md text-muted-foreground">
            TROKANDA garantit des transactions sécurisées et un accompagnement de qualité
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {trustFeatures.map((feature, index) => (
            <Card 
              key={index} 
              className="card-hover border-card-border bg-card"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <CardContent className="flex gap-4 p-6">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                  <feature.icon className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <h3 className="mb-1 font-serif font-semibold text-card-foreground">{feature.title}</h3>
                  <p className="text-body-sm text-muted-foreground">{feature.description}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
