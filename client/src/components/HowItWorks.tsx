import { Upload, Search, CreditCard, PartyPopper } from "lucide-react";

const steps = [
  {
    icon: Upload,
    title: "Publiez",
    description: "Téléchargez votre justificatif et fixez votre prix.",
    color: "bg-sky-600 dark:bg-sky-500",
  },
  {
    icon: Search,
    title: "Trouvez",
    description: "Connectez-vous avec acheteurs ou vendeurs.",
    color: "bg-violet-600 dark:bg-violet-500",
  },
  {
    icon: CreditCard,
    title: "Paiement",
    description: "Paiement sécurisé, fonds protégés.",
    color: "bg-primary",
  },
  {
    icon: PartyPopper,
    title: "Confirmez",
    description: "Transfert validé, profitez de votre voyage !",
    color: "bg-emerald-600 dark:bg-emerald-500",
  },
];

export function HowItWorks() {
  return (
    <section className="section-alt">
      <div className="container-page">
        <div className="section-header text-center">
          <h2 className="section-title">
            Comment ça marche ?
          </h2>
          <p className="section-subtitle mx-auto text-center">
            Vendez ou achetez en 4 étapes simples
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
          {steps.map((step, index) => (
            <div key={index} className="relative">
              {index < steps.length - 1 && (
                <div className="absolute left-1/2 top-7 hidden h-px w-full bg-border/60 lg:block" style={{ width: 'calc(100% - 1.5rem)', left: 'calc(50% + 0.75rem)' }} />
              )}
              <div className="relative flex flex-col items-center text-center">
                <div
                  className={`${step.color} mb-2 flex h-10 w-10 items-center justify-center rounded-lg text-white shadow-sm sm:mb-3 sm:h-12 sm:w-12`}
                >
                  <step.icon className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <div className="mb-1.5 flex h-5 w-5 items-center justify-center rounded-full border border-border bg-background text-[10px] font-bold text-muted-foreground sm:h-6 sm:w-6 sm:text-xs sm:mb-2">
                  {index + 1}
                </div>
                <h3 className="mb-0.5 text-sm font-semibold text-foreground sm:text-base sm:mb-1">{step.title}</h3>
                <p className="text-[11px] text-muted-foreground leading-snug sm:text-sm">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
