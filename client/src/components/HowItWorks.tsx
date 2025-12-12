import { Upload, Search, CreditCard, PartyPopper } from "lucide-react";

const steps = [
  {
    icon: Upload,
    title: "Publiez votre annonce",
    description: "Téléchargez votre justificatif de réservation et fixez votre prix en quelques clics.",
    color: "bg-sky-600 dark:bg-sky-500",
  },
  {
    icon: Search,
    title: "Trouvez un acheteur",
    description: "Notre plateforme connecte acheteurs et vendeurs. Répondez aux questions via la messagerie intégrée.",
    color: "bg-violet-600 dark:bg-violet-500",
  },
  {
    icon: CreditCard,
    title: "Paiement sécurisé",
    description: "L'acheteur paie en toute sécurité. Les fonds sont protégés jusqu'à la validation.",
    color: "bg-primary",
  },
  {
    icon: PartyPopper,
    title: "Voyage confirmé",
    description: "Transfert des documents et des fonds automatique. Profitez de votre voyage !",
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
            Vendez ou achetez en toute simplicité en 4 étapes
          </p>
        </div>

        <div className="grid gap-6 sm:gap-8 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <div key={index} className="relative">
              {index < steps.length - 1 && (
                <div className="absolute left-1/2 top-10 hidden h-px w-full bg-border/60 lg:block" style={{ width: 'calc(100% - 2rem)', left: 'calc(50% + 1rem)' }} />
              )}
              <div className="relative flex flex-col items-center text-center">
                <div
                  className={`${step.color} mb-5 flex h-14 w-14 items-center justify-center rounded-xl text-white shadow-md transition-transform duration-200 hover:scale-[1.02] sm:h-16 sm:w-16`}
                >
                  <step.icon className="h-7 w-7 sm:h-8 sm:w-8" />
                </div>
                <div className="mb-4 flex h-7 w-7 items-center justify-center rounded-full border border-border bg-background text-xs font-bold text-muted-foreground">
                  {index + 1}
                </div>
                <h3 className="mb-2 text-base font-semibold text-foreground sm:text-lg">{step.title}</h3>
                <p className="text-body-sm text-muted-foreground leading-relaxed">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
