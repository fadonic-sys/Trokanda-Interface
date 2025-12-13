import { Shield, Lock, Clock, BadgeCheck, CreditCard, MessageCircle, Star } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const trustFeatures = [
  {
    icon: Shield,
    title: "Transactions protégées",
    description: "Paiements sécurisés, fonds conservés jusqu'à validation.",
    shortDesc: "Fonds sécurisés",
    priority: true,
  },
  {
    icon: Lock,
    title: "Données cryptées",
    description: "Protection niveau bancaire de vos informations.",
    shortDesc: "Niveau bancaire",
    priority: true,
  },
  {
    icon: Clock,
    title: "Support 24/7",
    description: "Équipe disponible à tout moment.",
    shortDesc: "Toujours là",
    priority: false,
  },
  {
    icon: BadgeCheck,
    title: "Vendeurs vérifiés",
    description: "Processus de vérification rigoureux.",
    shortDesc: "Vérification stricte",
    priority: true,
  },
  {
    icon: CreditCard,
    title: "Paiement Stripe",
    description: "Leader mondial des paiements en ligne.",
    shortDesc: "Leader mondial",
    priority: false,
  },
  {
    icon: MessageCircle,
    title: "Messagerie intégrée",
    description: "Communication directe et sécurisée.",
    shortDesc: "Chat sécurisé",
    priority: false,
  },
];

function MobileTrust() {
  const priorityFeatures = trustFeatures.filter(f => f.priority);
  const otherFeatures = trustFeatures.filter(f => !f.priority);
  
  return (
    <div className="lg:hidden">
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
        {priorityFeatures.map((feature, index) => (
          <div 
            key={index}
            className="flex shrink-0 items-center gap-2.5 rounded-lg bg-card border border-card-border px-3 py-2.5 shadow-sm"
          >
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-primary/10">
              <feature.icon className="h-4 w-4 text-primary" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-card-foreground truncate">{feature.title}</p>
              <p className="text-[10px] text-muted-foreground">{feature.shortDesc}</p>
            </div>
          </div>
        ))}
      </div>
      
      <div className="mt-3 grid grid-cols-3 gap-2">
        {otherFeatures.map((feature, index) => (
          <div 
            key={index}
            className="flex flex-col items-center gap-1.5 rounded-md bg-muted/50 p-2.5 text-center"
          >
            <feature.icon className="h-4 w-4 text-muted-foreground" />
            <p className="text-[10px] font-medium text-muted-foreground leading-tight">{feature.shortDesc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function DesktopTrust() {
  return (
    <div className="hidden lg:block">
      <div className="grid grid-cols-3 gap-4">
        {trustFeatures.map((feature, index) => (
          <Card 
            key={index} 
            className="group card-hover border-card-border bg-card overflow-visible"
          >
            <CardContent className="flex items-start gap-4 p-5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 transition-all duration-300 group-hover:bg-primary/15 group-hover:scale-105">
                <feature.icon className="h-6 w-6 text-primary transition-transform duration-300 group-hover:scale-110" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-semibold text-card-foreground transition-colors duration-300 group-hover:text-primary">{feature.title}</h3>
                <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{feature.description}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      
      <div className="mt-6 flex items-center justify-center gap-2 text-sm text-muted-foreground">
        <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
        <span>Plus de 10 000 voyageurs nous font confiance</span>
      </div>
    </div>
  );
}

export function TrustSection() {
  return (
    <section className="section-alt" data-testid="section-trust">
      <div className="container-page">
        <div className="section-header text-center">
          <h2 className="section-title">
            <span className="hidden sm:inline">Voyagez en toute confiance</span>
            <span className="sm:hidden">Confiance garantie</span>
          </h2>
          <p className="section-subtitle mx-auto text-center">
            <span className="hidden sm:inline">Transactions sécurisées et accompagnement de qualité</span>
            <span className="sm:hidden">Sécurité maximale</span>
          </p>
        </div>

        <MobileTrust />
        <DesktopTrust />
      </div>
    </section>
  );
}
