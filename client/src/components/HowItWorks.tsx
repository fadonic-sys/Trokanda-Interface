import { Upload, Search, CreditCard, PartyPopper, ChevronRight } from "lucide-react";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "@/components/ui/hover-card";

const steps = [
  {
    icon: Upload,
    title: "Publiez",
    description: "Téléchargez votre justificatif et fixez votre prix.",
    shortDesc: "Ajoutez votre réservation",
    color: "bg-sky-600 dark:bg-sky-500",
    ringColor: "ring-sky-600/20 dark:ring-sky-500/20",
    detailedDescription: "Créez votre annonce en quelques minutes ! Téléchargez les documents de votre réservation (confirmation de vol, réservation d'hôtel, billets d'activité), ajoutez des photos si vous le souhaitez, et fixez votre prix de revente. Notre équipe vérifie chaque annonce sous 24h pour garantir son authenticité avant publication.",
  },
  {
    icon: Search,
    title: "Trouvez",
    description: "Connectez-vous avec acheteurs ou vendeurs.",
    shortDesc: "Trouvez un acheteur",
    color: "bg-violet-600 dark:bg-violet-500",
    ringColor: "ring-violet-600/20 dark:ring-violet-500/20",
    detailedDescription: "Parcourez notre marketplace avec plus de 185 destinations ! Utilisez nos filtres avancés pour trouver exactement ce que vous cherchez : type de voyage (vol, hôtel, activité), destination, dates et budget. Contactez directement les vendeurs via notre messagerie intégrée pour poser vos questions.",
  },
  {
    icon: CreditCard,
    title: "Paiement",
    description: "Paiement sécurisé, fonds protégés.",
    shortDesc: "Paiement sécurisé",
    color: "bg-primary",
    ringColor: "ring-primary/20",
    detailedDescription: "Payez en toute sécurité via Stripe, leader mondial des paiements en ligne. Vos fonds sont conservés en séquestre sur notre plateforme jusqu'à la confirmation du transfert. Aucun risque pour l'acheteur : si le transfert n'est pas effectué, vous êtes intégralement remboursé. Le vendeur ne reçoit son paiement qu'après votre confirmation.",
  },
  {
    icon: PartyPopper,
    title: "Confirmez",
    description: "Transfert validé, profitez de votre voyage !",
    shortDesc: "Profitez !",
    color: "bg-emerald-600 dark:bg-emerald-500",
    ringColor: "ring-emerald-600/20 dark:ring-emerald-500/20",
    detailedDescription: "Une fois le paiement effectué, le vendeur transfère les documents de réservation via la plateforme. Vous confirmez la réception et le vendeur reçoit son paiement dans son portefeuille TROKANDA. En cas de problème, notre équipe support intervient pour résoudre tout litige. Bon voyage !",
  },
];

function MobileStepper() {
  return (
    <div className="grid grid-cols-4 gap-2 lg:hidden">
      {steps.map((step, index) => (
        <HoverCard key={index} openDelay={100} closeDelay={100}>
          <HoverCardTrigger asChild>
            <div
              className="flex flex-col items-center text-center cursor-pointer hover-elevate active-elevate-2 rounded-lg p-1.5 transition-all"
              data-testid={`step-mobile-${index}`}
            >
              <div
                className={`${step.color} ${step.ringColor} flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white shadow-sm ring-2 mb-2`}
              >
                <step.icon className="h-5 w-5" />
              </div>
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-muted text-[9px] font-bold text-muted-foreground mb-1">
                {index + 1}
              </span>
              <h3 className="text-xs font-semibold text-foreground leading-tight">{step.title}</h3>
              <p className="mt-0.5 text-[10px] text-muted-foreground leading-tight hidden xs:block">{step.shortDesc}</p>
            </div>
          </HoverCardTrigger>
          <HoverCardContent className="w-72" side="bottom">
            <div className="flex gap-3">
              <div className={`${step.color} flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white`}>
                <step.icon className="h-5 w-5" />
              </div>
              <div>
                <h4 className="text-sm font-semibold">Étape {index + 1} : {step.title}</h4>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{step.detailedDescription}</p>
              </div>
            </div>
          </HoverCardContent>
        </HoverCard>
      ))}
    </div>
  );
}

function DesktopTimeline() {
  return (
    <div className="hidden lg:block">
      <div className="relative">
        <div className="absolute left-0 right-0 top-7 h-0.5 bg-gradient-to-r from-sky-500/30 via-violet-500/30 to-emerald-500/30" />
        
        <div className="grid grid-cols-4 gap-6">
          {steps.map((step, index) => (
            <HoverCard key={index} openDelay={100} closeDelay={200}>
              <HoverCardTrigger asChild>
                <div
                  className="group relative cursor-pointer"
                  data-testid={`step-desktop-${index}`}
                >
                  <div className="relative flex flex-col items-center text-center">
                    <div
                      className={`${step.color} ${step.ringColor} relative z-10 mb-4 flex h-14 w-14 items-center justify-center rounded-xl text-white shadow-md ring-4 transition-all duration-300 group-hover:scale-110 group-hover:shadow-lg`}
                    >
                      <step.icon className="h-7 w-7 transition-transform duration-300 group-hover:scale-110" />
                    </div>
                    
                    {index < steps.length - 1 && (
                      <ChevronRight className="absolute right-0 top-5 h-4 w-4 text-muted-foreground/40 transition-colors duration-300 group-hover:text-muted-foreground" style={{ right: '-0.5rem' }} />
                    )}
                    
                    <div className="mb-2 flex h-6 w-6 items-center justify-center rounded-full border-2 border-border bg-background text-xs font-bold text-muted-foreground transition-all duration-300 group-hover:border-primary group-hover:text-primary">
                      {index + 1}
                    </div>
                    
                    <h3 className="mb-2 text-lg font-semibold text-foreground transition-colors duration-300 group-hover:text-primary">{step.title}</h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">{step.description}</p>
                  </div>
                </div>
              </HoverCardTrigger>
              <HoverCardContent className="w-80" side="bottom">
                <div className="flex gap-3">
                  <div className={`${step.color} flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-white`}>
                    <step.icon className="h-6 w-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold">Étape {index + 1} : {step.title}</h4>
                    <p className="text-sm text-muted-foreground mt-2 leading-relaxed">{step.detailedDescription}</p>
                  </div>
                </div>
              </HoverCardContent>
            </HoverCard>
          ))}
        </div>
      </div>
    </div>
  );
}

export function HowItWorks() {
  return (
    <section className="py-4 sm:py-10 md:py-14 lg:py-16 bg-muted/40" data-testid="section-how-it-works">
      <div className="container-page">
        <div className="mb-3 sm:mb-8 lg:mb-10 text-center">
          <h2 className="font-serif text-lg font-bold sm:text-display-sm md:text-display-md text-balance">
            Comment ça marche ?
          </h2>
          <p className="mt-1 sm:mt-3 text-xs sm:text-body-md text-muted-foreground max-w-2xl mx-auto">
            <span className="hidden sm:inline">Vendez ou achetez en 4 étapes simples</span>
            <span className="sm:hidden">4 étapes simples</span>
          </p>
        </div>

        <MobileStepper />
        <DesktopTimeline />
      </div>
    </section>
  );
}
