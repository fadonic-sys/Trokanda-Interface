import { Link } from "wouter";
import { Plane, Facebook, Twitter, Instagram, Linkedin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CGUModal } from "@/components/CGUModal";

export function Footer() {
  const mainLinks = [
    { label: "Explorer", href: "/search" },
    { label: "Vendre", href: "/sell" },
    { label: "Comment ça marche", href: "/how-it-works" },
    { label: "FAQ", href: "/faq" },
    { label: "Contact", href: "/contact" },
  ];

  const otherLegalLinks = [
    { label: "Confidentialité", href: "/privacy" },
    { label: "Mentions légales", href: "/legal" },
  ];

  const socialLinks = [
    { icon: Facebook, href: "#", label: "Facebook" },
    { icon: Twitter, href: "#", label: "Twitter" },
    { icon: Instagram, href: "#", label: "Instagram" },
    { icon: Linkedin, href: "#", label: "LinkedIn" },
  ];

  return (
    <footer className="border-t border-border bg-card">
      <div className="container mx-auto max-w-7xl px-4 py-6 md:py-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col items-center md:items-start">
            <Link href="/" className="mb-3 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary">
                <Plane className="h-4 w-4 text-primary-foreground" />
              </div>
              <span className="font-serif text-lg font-bold tracking-tight text-foreground">TROKANDA</span>
            </Link>
            <p className="mb-3 max-w-xs text-center text-xs text-muted-foreground md:text-left">
              La marketplace qui donne une seconde vie à vos voyages.
            </p>
            <div className="flex gap-1">
              {socialLinks.map((social) => (
                <Button
                  key={social.label}
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  asChild
                  data-testid={`link-social-${social.label.toLowerCase()}`}
                >
                  <a href={social.href} aria-label={social.label}>
                    <social.icon className="h-4 w-4" />
                  </a>
                </Button>
              ))}
            </div>
          </div>

          <nav className="flex flex-wrap justify-center gap-x-4 gap-y-2 md:gap-x-6">
            {mainLinks.map((link) => (
              <Link 
                key={link.href} 
                href={link.href} 
                className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                data-testid={`link-footer-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground md:justify-end">
            <span>Paiement sécurisé</span>
            <div className="rounded border border-border bg-muted/50 px-2 py-0.5 text-xs font-medium text-foreground">
              Stripe
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center gap-3 border-t border-border pt-4 md:flex-row md:justify-between">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} TROKANDA. Tous droits réservés.
          </p>
          <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <CGUModal />
            {otherLegalLinks.map((link) => (
              <Link 
                key={link.href} 
                href={link.href} 
                className="text-xs text-muted-foreground transition-colors hover:text-foreground"
                data-testid={`link-legal-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
