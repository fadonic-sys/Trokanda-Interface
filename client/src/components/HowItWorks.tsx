import { Upload, Search, CreditCard, PartyPopper, ChevronRight } from "lucide-react";

const steps = [
  {
    icon: Upload,
    title: "Publiez",
    description: "Téléchargez votre justificatif et fixez votre prix.",
    shortDesc: "Ajoutez votre réservation",
    color: "bg-sky-600 dark:bg-sky-500",
    ringColor: "ring-sky-600/20 dark:ring-sky-500/20",
  },
  {
    icon: Search,
    title: "Trouvez",
    description: "Connectez-vous avec acheteurs ou vendeurs.",
    shortDesc: "Trouvez un acheteur",
    color: "bg-violet-600 dark:bg-violet-500",
    ringColor: "ring-violet-600/20 dark:ring-violet-500/20",
  },
  {
    icon: CreditCard,
    title: "Paiement",
    description: "Paiement sécurisé, fonds protégés.",
    shortDesc: "Paiement sécurisé",
    color: "bg-primary",
    ringColor: "ring-primary/20",
  },
  {
    icon: PartyPopper,
    title: "Confirmez",
    description: "Transfert validé, profitez de votre voyage !",
    shortDesc: "Profitez !",
    color: "bg-emerald-600 dark:bg-emerald-500",
    ringColor: "ring-emerald-600/20 dark:ring-emerald-500/20",
  },
];

function MobileStepper() {
  return (
    <div className="flex flex-col gap-0 lg:hidden">
      {steps.map((step, index) => (
        <div key={index} className="relative flex items-start gap-3">
          <div className="flex flex-col items-center">
            <div
              className={`${step.color} ${step.ringColor} flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white shadow-sm ring-4`}
            >
              <step.icon className="h-5 w-5" />
            </div>
            {index < steps.length - 1 && (
              <div className="h-8 w-0.5 bg-gradient-to-b from-border to-transparent" />
            )}
          </div>
          <div className="flex-1 pb-6">
            <div className="flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-muted text-[10px] font-bold text-muted-foreground">
                {index + 1}
              </span>
              <h3 className="text-sm font-semibold text-foreground">{step.title}</h3>
            </div>
            <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{step.shortDesc}</p>
          </div>
        </div>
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
            <div key={index} className="group relative">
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
          ))}
        </div>
      </div>
    </div>
  );
}

export function HowItWorks() {
  return (
    <section className="section-alt" data-testid="section-how-it-works">
      <div className="container-page">
        <div className="section-header text-center">
          <h2 className="section-title">
            Comment ça marche ?
          </h2>
          <p className="section-subtitle mx-auto text-center">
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
