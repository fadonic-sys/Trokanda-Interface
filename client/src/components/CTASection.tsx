import { Button } from "@/components/ui/button";
import { ArrowRight, Sparkles, TrendingUp, Users } from "lucide-react";
import { Link } from "wouter";

function MobileCTA() {
  return (
    <div className="lg:hidden py-6 bg-gradient-to-r from-primary to-primary/90">
      <div className="container mx-auto max-w-7xl px-4">
        <div className="flex flex-col items-center gap-4 text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-white">
            <Sparkles className="h-3 w-3" />
            +10 000 voyageurs
          </div>
          
          <h2 className="font-serif text-lg font-bold text-white leading-tight">
            Prêt à vendre ou acheter ?
          </h2>
          
          <div className="flex gap-2 w-full max-w-xs">
            <Link href="/sell" className="flex-1">
              <Button
                size="sm"
                variant="secondary"
                className="w-full gap-1.5 bg-white text-primary shadow-md text-sm"
                data-testid="button-cta-sell-mobile"
              >
                Vendre
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </Link>
            <Link href="/search" className="flex-1">
              <Button
                size="sm"
                variant="outline"
                className="w-full border-white/40 bg-white/10 text-white text-sm"
                data-testid="button-cta-explore-mobile"
              >
                Explorer
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

function DesktopCTA() {
  return (
    <section className="relative hidden lg:block overflow-hidden py-8">
      <div className="absolute inset-0 bg-gradient-to-br from-primary via-primary/95 to-primary/85" />
      <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmZmZmYiIGZpbGwtb3BhY2l0eT0iMC4wNSI+PGNpcmNsZSBjeD0iMzAiIGN5PSIzMCIgcj0iMiIvPjwvZz48L2c+PC9zdmc+')] opacity-40" />
      
      <div className="container relative z-10 mx-auto max-w-7xl px-8">
        <div className="flex items-center justify-between gap-10">
          <div className="max-w-xl">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-sm font-medium text-white backdrop-blur-sm">
              <Sparkles className="h-4 w-4" />
              Rejoignez +10 000 voyageurs
            </div>
            <h2 className="mb-3 font-serif text-2xl md:text-3xl font-bold text-white leading-tight tracking-tight">
              Prêt à donner une <span className="text-accent">seconde vie</span> à vos voyages ?
            </h2>
            <p className="text-sm text-white/90 leading-relaxed">
              Récupérez votre investissement ou dénicher une offre exceptionnelle avec TROKANDA.
            </p>
            
            <div className="mt-4 flex items-center gap-6 text-sm text-white/70">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4" />
                <span>Communauté active</span>
              </div>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4" />
                <span>+500 offres/mois</span>
              </div>
            </div>
          </div>
          
          <div className="flex flex-col gap-2">
            <Link href="/sell">
              <Button
                variant="secondary"
                className="group gap-2 bg-white text-primary shadow-lg transition-all duration-300 hover:scale-105"
                data-testid="button-cta-sell"
              >
                Vendre mon voyage
                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </Button>
            </Link>
            <Link href="/search">
              <Button
                variant="outline"
                className="gap-2 border-white/30 bg-white/10 text-white backdrop-blur-sm transition-all duration-300 hover:bg-white/20"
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

export function CTASection() {
  return (
    <div data-testid="section-cta">
      <MobileCTA />
      <DesktopCTA />
    </div>
  );
}
