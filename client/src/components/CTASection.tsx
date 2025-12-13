import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles } from "lucide-react";
import { Link } from "wouter";

export function CTASection() {
  return (
    <section className="relative overflow-hidden py-8 sm:py-12 md:py-16">
      <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/95 to-primary/85" />
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-40" />
      
      <div className="container relative z-10 mx-auto max-w-7xl px-4">
        <div className="flex flex-col items-center gap-5 text-center sm:gap-6 lg:flex-row lg:justify-between lg:text-left">
          <div className="max-w-xl">
            <div className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium text-white backdrop-blur-sm sm:mb-4 sm:gap-2 sm:px-4 sm:py-2 sm:text-sm">
              <Sparkles className="h-3 w-3 sm:h-4 sm:w-4" />
              Rejoignez +10 000 voyageurs
            </div>
            <h2 className="mb-3 font-serif text-xl font-bold text-white sm:text-2xl md:text-3xl lg:text-display-md">
              Prêt à donner une seconde vie à vos voyages ?
            </h2>
            <p className="text-sm text-white/90 sm:text-base">
              Récupérez votre investissement ou dénicher une offre exceptionnelle avec TROKANDA.
            </p>
          </div>
          
          <div className="flex flex-col gap-2 sm:flex-row sm:gap-3">
            <Link href="/sell">
              <Button
                size="default"
                variant="secondary"
                className="gap-2 bg-white text-primary shadow-lg"
                data-testid="button-cta-sell"
              >
                Vendre mon voyage
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <Link href="/search">
              <Button
                size="default"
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
