import { Link } from "wouter";
import { Facebook, Twitter, Instagram, Linkedin, CreditCard, Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CGUModal } from "@/components/CGUModal";
import { PrivacyModal } from "@/components/PrivacyModal";
import { PaymentsSecurityModal } from "@/components/PaymentsSecurityModal";
import { MentionsLegalesModal } from "@/components/MentionsLegalesModal";
import { CGVModal } from "@/components/CGVModal";
import { TrustpilotModal } from "@/components/TrustpilotModal";
import { SiVisa, SiMastercard, SiApplepay, SiGooglepay, SiStripe, SiTiktok } from "react-icons/si";
import logoImage from "@assets/trokanda-logo.png";

export function Footer() {
  const mainLinks = [
    { label: "Explorer", href: "/search" },
    { label: "Vendre", href: "/sell" },
    { label: "Comment ça marche", href: "/how-it-works" },
    { label: "Blog", href: "/blog" },
    { label: "FAQ", href: "/faq" },
    { label: "Contact", href: "/contact" },
    { label: "Partenariat", href: "/partnership" },
  ];

  const socialLinks = [
    { icon: Facebook, href: "#", label: "Facebook" },
    { icon: Twitter, href: "#", label: "Twitter" },
    { icon: Instagram, href: "#", label: "Instagram" },
    { icon: Linkedin, href: "#", label: "LinkedIn" },
    { icon: SiTiktok, href: "#", label: "TikTok" },
  ];

  return (
    <footer className="border-t border-border bg-card">
      <div className="container mx-auto max-w-7xl px-4 py-6 md:py-10">
        <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
          <div className="flex flex-col items-center md:items-start">
            <Link href="/" className="mb-3 flex items-center gap-2">
              <img 
                src={logoImage} 
                alt="TROKANDA" 
                className="h-10 w-10 object-contain"
              />
              <span className="font-serif text-lg font-bold tracking-tight text-primary">TROKANDA</span>
            </Link>
            <p className="mb-3 max-w-xs text-center text-xs text-muted-foreground md:text-left">
              La marketplace qui donne une seconde vie à vos réservations.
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

          <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 md:gap-x-6">
            {mainLinks.map((link) => (
              link.label === "Blog" || link.label === "FAQ" ? (
                <Link key={link.href} href={link.href}>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="text-sm font-medium"
                    data-testid={`link-footer-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
                  >
                    {link.label}
                  </Button>
                </Link>
              ) : (
                <Link 
                  key={link.href} 
                  href={link.href} 
                  className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  data-testid={`link-footer-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  {link.label}
                </Link>
              )
            ))}
          </nav>

          <div className="flex flex-col items-center gap-2 md:items-end">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Shield className="h-3.5 w-3.5" />
              <span>Paiement 100% sécurisé</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center justify-center rounded border border-border bg-white px-2 py-1" title="Visa">
                <SiVisa className="h-5 w-8 text-[#1A1F71]" />
              </div>
              <div className="flex items-center justify-center rounded border border-border bg-white px-2 py-1" title="Mastercard">
                <SiMastercard className="h-5 w-5 text-[#EB001B]" />
              </div>
              <div className="flex items-center justify-center rounded border border-border bg-white px-2 py-1" title="Apple Pay">
                <SiApplepay className="h-5 w-8 text-black" />
              </div>
              <div className="flex items-center justify-center rounded border border-border bg-white px-2 py-1" title="Google Pay">
                <SiGooglepay className="h-5 w-8 text-[#4285F4]" />
              </div>
              <div className="flex items-center justify-center rounded border border-border bg-white px-2 py-1" title="Stripe">
                <SiStripe className="h-4 w-8 text-[#635BFF]" />
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col items-center gap-3 border-t border-border pt-4 md:flex-row md:justify-between">
          <p className="text-xs text-muted-foreground">
            © {new Date().getFullYear()} TROKANDA. Tous droits réservés.
          </p>
          <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1">
            <CGUModal />
            <CGVModal />
            <MentionsLegalesModal />
            <PrivacyModal />
            <PaymentsSecurityModal />
            <TrustpilotModal />
          </nav>
        </div>
      </div>
    </footer>
  );
}
