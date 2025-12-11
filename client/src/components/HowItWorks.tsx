import { Upload, Search, CreditCard, PartyPopper } from "lucide-react";

const steps = [
  {
    icon: Upload,
    title: "Publiez votre annonce",
    description: "Téléchargez votre justificatif de réservation et fixez votre prix en quelques clics.",
    color: "bg-sky-500 dark:bg-sky-600",
  },
  {
    icon: Search,
    title: "Trouvez un acheteur",
    description: "Notre plateforme connecte acheteurs et vendeurs. Répondez aux questions via la messagerie intégrée.",
    color: "bg-violet-500 dark:bg-violet-600",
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
    color: "bg-emerald-500 dark:bg-emerald-600",
  },
];

export function HowItWorks() {
  return (
    <section className="bg-muted/40 py-16 sm:py-24">
      <div className="container mx-auto max-w-7xl px-4">
        <div className="mb-12 text-center">
          <h2 className="mb-4 font-serif text-display-sm font-bold sm:text-display-md">
            Comment ça marche ?
          </h2>
          <p className="mx-auto max-w-2xl text-body-md text-muted-foreground">
            Vendez ou achetez en toute simplicité en 4 étapes
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <div key={index} className="relative">
              {index < steps.length - 1 && (
                <div className="absolute left-1/2 top-12 hidden h-0.5 w-full -translate-x-1/2 bg-border/50 lg:block" />
              )}
              <div className="relative flex flex-col items-center text-center">
                <div
                  className={`${step.color} mb-4 flex h-16 w-16 items-center justify-center rounded-xl text-white shadow-lg transition-transform duration-300 hover:scale-105`}
                >
                  <step.icon className="h-8 w-8" />
                </div>
                <div className="mb-3 flex h-8 w-8 items-center justify-center rounded-full border border-border bg-card text-body-sm font-bold text-foreground shadow-sm">
                  {index + 1}
                </div>
                <h3 className="mb-2 font-serif text-lg font-semibold text-foreground">{step.title}</h3>
                <p className="text-body-sm text-muted-foreground">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
