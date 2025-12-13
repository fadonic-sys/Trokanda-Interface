import { Link } from "wouter";
import { Upload, Users, CreditCard, CheckCircle, Star, ArrowLeft, ArrowRight, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

const steps = [
  {
    number: 1,
    icon: Upload,
    title: "Publier votre réservation",
    description: "Entrez les détails exacts de votre réservation : hôtel, vol ou activité, dates, prix et conditions. Une fois publiée, votre réservation devient visible pour d'autres utilisateurs intéressés.",
    details: [
      "Renseignez le type de réservation (vol, hôtel, activité)",
      "Ajoutez les dates et la destination",
      "Fixez votre prix de vente",
      "Téléchargez votre justificatif de réservation"
    ]
  },
  {
    number: 2,
    icon: Users,
    title: "Sélection de l'acheteur",
    description: "Les autres voyageurs peuvent visualiser votre annonce. Lorsqu'un utilisateur souhaite reprendre votre réservation, vous êtes notifié pour accepter ou refuser la transaction.",
    details: [
      "Votre annonce est visible par tous les voyageurs",
      "Recevez des notifications dès qu'un acheteur est intéressé",
      "Échangez via la messagerie interne sécurisée",
      "Acceptez ou refusez les demandes selon vos préférences"
    ]
  },
  {
    number: 3,
    icon: CreditCard,
    title: "Paiement sécurisé",
    description: "Le paiement se fait via le système sécurisé intégré de TROKANDA. Les fonds sont bloqués jusqu'à la confirmation que la réservation a bien été transférée.",
    details: [
      "Paiement 100% sécurisé via Stripe",
      "Fonds bloqués en escrow jusqu'à validation",
      "Protection acheteur et vendeur garantie",
      "Aucune information bancaire stockée"
    ]
  },
  {
    number: 4,
    icon: CheckCircle,
    title: "Confirmation et transfert",
    description: "Une fois la transaction validée par les deux parties, l'argent est libéré et la réservation est transférée. Vous récupérez votre argent et l'acheteur bénéficie de votre réservation.",
    details: [
      "Le vendeur déclare le transfert effectué",
      "L'acheteur confirme la réception",
      "Les fonds sont automatiquement libérés",
      "Transaction enregistrée pour votre historique"
    ]
  },
  {
    number: 5,
    icon: Star,
    title: "Notation et retour d'expérience",
    description: "Après la transaction, vous pouvez laisser un avis et noter votre expérience. Cela contribue à créer un environnement fiable et sécurisé pour tous les utilisateurs.",
    details: [
      "Notez votre expérience de 1 à 5 étoiles",
      "Laissez un commentaire détaillé",
      "Aidez la communauté à identifier les bons profils",
      "Construisez votre réputation sur la plateforme"
    ]
  }
];

function StepCard({ step, index }: { step: typeof steps[0]; index: number }) {
  const isEven = index % 2 === 0;
  
  return (
    <div className={`flex flex-col lg:flex-row gap-6 lg:gap-12 items-center ${!isEven ? 'lg:flex-row-reverse' : ''}`} data-testid={`step-card-${step.number}`}>
      <div className="flex-shrink-0 w-full lg:w-1/3">
        <div className="bg-primary ring-primary/20 relative mx-auto flex h-24 w-24 lg:h-32 lg:w-32 items-center justify-center rounded-2xl text-primary-foreground shadow-lg ring-8">
          <step.icon className="h-12 w-12 lg:h-16 lg:w-16" />
          <span className="absolute -top-3 -right-3 flex h-10 w-10 items-center justify-center rounded-full bg-accent text-accent-foreground text-lg font-bold shadow-md">
            {step.number}
          </span>
        </div>
      </div>
      
      <Card className="flex-1 w-full">
        <CardContent className="p-6 lg:p-8">
          <h3 className="text-display-sm mb-4">{step.title}</h3>
          <p className="text-muted-foreground leading-relaxed mb-6">
            {step.description}
          </p>
          <ul className="space-y-3">
            {step.details.map((detail, idx) => (
              <li key={idx} className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-primary shrink-0 mt-0.5" />
                <span className="text-sm text-muted-foreground">{detail}</span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      <main className="flex-1">
        <section className="bg-primary/5 py-12 lg:py-20">
          <div className="container-page">
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
              <Link href="/" className="hover:text-primary transition-colors" data-testid="link-breadcrumb-home">
                Accueil
              </Link>
              <ArrowRight className="h-4 w-4" />
              <span className="text-foreground">Comment ça marche</span>
            </div>
            
            <div className="text-center max-w-3xl mx-auto">
              <h1 className="text-display-lg mb-6" data-testid="text-page-title">
                Comment ça marche sur TROKANDA
              </h1>
              <p className="text-body-lg text-muted-foreground leading-relaxed">
                TROKANDA vous permet de récupérer tout ou partie de votre argent sur des réservations non remboursables en les transférant à d'autres voyageurs. Voici le processus détaillé, étape par étape.
              </p>
            </div>
          </div>
        </section>
        
        <section className="py-12 lg:py-20">
          <div className="container-page">
            <div className="space-y-12 lg:space-y-20">
              {steps.map((step, index) => (
                <StepCard key={step.number} step={step} index={index} />
              ))}
            </div>
          </div>
        </section>
        
        <section className="bg-muted/50 py-12 lg:py-16">
          <div className="container-page">
            <Card className="bg-card border-primary/20">
              <CardContent className="p-8 lg:p-12">
                <div className="flex flex-col lg:flex-row items-center gap-8">
                  <div className="flex-shrink-0">
                    <div className="bg-primary/10 rounded-2xl p-6">
                      <ShieldCheck className="h-16 w-16 text-primary" />
                    </div>
                  </div>
                  <div className="flex-1 text-center lg:text-left">
                    <h2 className="text-display-sm mb-4">
                      TROKANDA simplifie tout
                    </h2>
                    <p className="text-muted-foreground leading-relaxed mb-6">
                      Notre plateforme transforme vos annulations en opportunités pour d'autres voyageurs. 
                      Plus besoin de perdre votre argent sur une réservation non remboursable.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
                      <Link href="/sell" data-testid="link-sell">
                        <Button size="lg" data-testid="button-sell-now">
                          Vendre ma réservation
                        </Button>
                      </Link>
                      <Link href="/search" data-testid="link-search">
                        <Button variant="outline" size="lg" data-testid="button-browse">
                          Parcourir les annonces
                        </Button>
                      </Link>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
        
        <section className="py-8">
          <div className="container-page">
            <div className="flex items-center justify-between">
              <Link href="/" data-testid="link-back-home">
                <Button variant="ghost" className="gap-2" data-testid="button-back-home">
                  <ArrowLeft className="h-4 w-4" />
                  Retour à l'accueil
                </Button>
              </Link>
              <Link href="/faq" data-testid="link-to-faq">
                <Button variant="ghost" className="gap-2" data-testid="button-to-faq">
                  Voir la FAQ
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>
      
      <Footer />
    </div>
  );
}
