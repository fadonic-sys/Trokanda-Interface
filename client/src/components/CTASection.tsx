import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";
import { Link } from "wouter";

export function CTASection() {
  return (
    <section className="relative overflow-hidden py-16 sm:py-24">
      <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/95 to-primary/85" />
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-40" />
      
      <div className="container relative z-10 mx-auto max-w-7xl px-4">
        <div className="flex flex-col items-center gap-10 lg:flex-row lg:justify-between">
          <div className="max-w-xl text-center lg:text-left">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-body-sm font-medium text-white backdrop-blur-sm">
              <Sparkles className="h-4 w-4" />
              Rejoignez +10 000 voyageurs
            </div>
            <h2 className="mb-5 font-serif text-display-sm font-bold text-white sm:text-display-md lg:text-display-lg">
              Prêt à donner une seconde vie à vos voyages ?
            </h2>
            <p className="text-body-lg text-white/90">
              Que vous souhaitiez récupérer une partie de votre investissement ou 
              dénicher une offre exceptionnelle, TROKANDA est là pour vous.
            </p>
          </div>
          
          <div className="flex flex-col gap-4 sm:flex-row">
            <Link href="/sell">
              <Button
                size="lg"
                variant="secondary"
                className="gap-2 bg-white text-primary shadow-lg"
                data-testid="button-cta-sell"
              >
                Vendre mon voyage
                <ArrowRight className="h-5 w-5" />
              </Button>
            </Link>
            <Link href="/search">
              <Button
                size="lg"
                variant="outline"
                className="gap-2 border-white/30 bg-white/10 text-white backdrop-blur-sm"
                data-testid="button-cta-explore"
              >
                Explorer les offres
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
