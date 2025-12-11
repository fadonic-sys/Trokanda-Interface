import { Upload, Search, CreditCard, PartyPopper } from "lucide-react";

const steps = [
  {
    icon: Upload,
    title: "Publiez votre annonce",
    description: "Téléchargez votre justificatif de réservation et fixez votre prix en quelques clics.",
    color: "bg-blue-500",
  },
  {
    icon: Search,
    title: "Trouvez un acheteur",
    description: "Notre plateforme connecte acheteurs et vendeurs. Répondez aux questions via la messagerie intégrée.",
    color: "bg-purple-500",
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
    color: "bg-green-500",
  },
];

export function HowItWorks() {
  return (
    <section className="bg-muted/30 py-16 sm:py-24">
      <div className="container mx-auto max-w-7xl px-4">
        <div className="mb-12 text-center">
          <h2 className="mb-4 font-serif text-3xl font-bold sm:text-4xl">
            Comment ça marche ?
          </h2>
          <p className="mx-auto max-w-2xl text-muted-foreground">
            Vendez ou achetez en toute simplicité en 4 étapes
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((step, index) => (
            <div key={index} className="relative">
              {index < steps.length - 1 && (
                <div className="absolute left-1/2 top-12 hidden h-0.5 w-full -translate-x-1/2 bg-border lg:block" />
              )}
              <div className="relative flex flex-col items-center text-center">
                <div
                  className={`${step.color} mb-4 flex h-16 w-16 items-center justify-center rounded-2xl text-white shadow-lg`}
                >
                  <step.icon className="h-8 w-8" />
                </div>
                <div className="mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-card text-sm font-bold shadow">
                  {index + 1}
                </div>
                <h3 className="mb-2 text-lg font-semibold">{step.title}</h3>
                <p className="text-sm text-muted-foreground">{step.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
