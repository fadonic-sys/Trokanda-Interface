import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";
import NotificationBell from "@/components/NotificationBell";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Menu, X, LogIn, User, LayoutDashboard, LogOut, Plus, MessageCircle, ShoppingBag, HelpCircle, Mail } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import logoImage from "@assets/trokanda-logo.png";

export function Header() {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [location] = useLocation();
  const { user, isAuthenticated, isLoading } = useAuth();

  const navLinks = [
    { href: "/", label: "Accueil" },
    { href: "/search", label: "Explorer" },
    { href: "/how-it-works", label: "Comment ça marche" },
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/50 bg-background/95 backdrop-blur-xl supports-[backdrop-filter]:bg-background/80">
      <div className="container-page flex h-14 items-center justify-between gap-4 sm:h-16">
        <Link href="/" className="flex items-center gap-2" data-testid="link-logo">
          <img 
            src={logoImage} 
            alt="TROKANDA" 
            className="h-9 w-9 sm:h-10 sm:w-10 object-contain"
          />
          <span className="font-serif text-lg font-bold tracking-tight text-primary sm:text-xl">TROKANDA</span>
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex">
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href}>
              <Button
                variant="ghost"
                size="sm"
                className={`text-sm font-medium ${location === link.href ? "bg-muted text-foreground" : "text-muted-foreground"}`}
                data-testid={`link-nav-${link.label.toLowerCase().replace(/\s+/g, "-")}`}
              >
                {link.label}
              </Button>
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-1 sm:gap-2">
          <Link href="/search" className="hidden sm:block">
            <Button size="sm" className="gap-1.5" data-testid="button-buy-header">
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden md:inline">Acheter</span>
            </Button>
          </Link>
          <Link href="/sell" className="hidden sm:block">
            <Button size="sm" variant="outline" className="gap-1.5" data-testid="button-sell-header">
              <Plus className="h-4 w-4" />
              <span className="hidden md:inline">Vendre</span>
            </Button>
          </Link>
          {isAuthenticated && user && (
            <NotificationBell />
          )}
          
          <ThemeToggle />
          
          {!isLoading && (
            <>
              {isAuthenticated ? (
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="icon" className="relative" data-testid="button-user-menu">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={user?.avatarUrl || undefined} alt={user?.name || "User"} />
                        <AvatarFallback className="bg-primary/10 text-primary text-xs font-medium">
                          {user?.name?.charAt(0)?.toUpperCase() || "U"}
                        </AvatarFallback>
                      </Avatar>
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-48">
                    <div className="px-2 py-1.5">
                      <p className="text-sm font-medium truncate">{user?.name || "Utilisateur"}</p>
                      <p className="text-xs text-muted-foreground truncate">{user?.email}</p>
                    </div>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <Link href="/dashboard" className="flex items-center gap-2 cursor-pointer">
                        <LayoutDashboard className="h-4 w-4" />
                        Tableau de bord
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/profile" className="flex items-center gap-2 cursor-pointer">
                        <User className="h-4 w-4" />
                        Profil
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuItem asChild>
                      <Link href="/messagerie" className="flex items-center gap-2 cursor-pointer">
                        <MessageCircle className="h-4 w-4" />
                        Messagerie
                      </Link>
                    </DropdownMenuItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem asChild>
                      <a href="/api/logout" className="flex items-center gap-2 cursor-pointer text-destructive">
                        <LogOut className="h-4 w-4" />
                        Déconnexion
                      </a>
                    </DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              ) : (
                <div className="hidden items-center gap-1.5 sm:flex">
                  <a href="/api/login">
                    <Button variant="ghost" size="sm" data-testid="button-login">
                      <LogIn className="mr-1.5 h-4 w-4" />
                      Connexion
                    </Button>
                  </a>
                </div>
              )}
            </>
          )}
          
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
            data-testid="button-mobile-menu"
          >
            {isMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {isMenuOpen && (
        <div className="border-t bg-background lg:hidden animate-fade-in">
          <nav className="container-page flex flex-col gap-1 py-4">
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href}>
                <Button
                  variant="ghost"
                  className={`w-full justify-start ${location === link.href ? "bg-muted" : ""}`}
                  onClick={() => setIsMenuOpen(false)}
                  data-testid={`link-mobile-${link.label.toLowerCase().replace(/\s+/g, "-")}`}
                >
                  {link.label}
                </Button>
              </Link>
            ))}
            {!isAuthenticated && !isLoading && (
              <div className="mt-3 flex flex-col gap-2 border-t pt-4">
                <a href="/api/login">
                  <Button variant="outline" className="w-full" onClick={() => setIsMenuOpen(false)}>
                    <LogIn className="mr-2 h-4 w-4" />
                    Connexion
                  </Button>
                </a>
              </div>
            )}
            <div className="mt-3 flex flex-col gap-2 border-t pt-4">
              <Link href="/search">
                <Button className="w-full" onClick={() => setIsMenuOpen(false)} data-testid="link-mobile-acheter">
                  <ShoppingBag className="mr-2 h-4 w-4" />
                  Acheter
                </Button>
              </Link>
              <Link href="/sell">
                <Button variant="outline" className="w-full" onClick={() => setIsMenuOpen(false)} data-testid="link-mobile-vendre">
                  <Plus className="mr-2 h-4 w-4" />
                  Vendre
                </Button>
              </Link>
            </div>
            {isAuthenticated && (
              <div className="mt-3 flex flex-col gap-2 border-t pt-4">
                <Link href="/dashboard">
                  <Button variant="ghost" className="w-full justify-start" onClick={() => setIsMenuOpen(false)}>
                    <LayoutDashboard className="mr-2 h-4 w-4" />
                    Tableau de bord
                  </Button>
                </Link>
                <Link href="/messagerie">
                  <Button variant="ghost" className="w-full justify-start" onClick={() => setIsMenuOpen(false)}>
                    <MessageCircle className="mr-2 h-4 w-4" />
                    Messagerie
                  </Button>
                </Link>
              </div>
            )}
            <div className="mt-3 flex flex-col gap-2 border-t pt-4">
              <Link href="/faq">
                <Button variant="ghost" className="w-full justify-start" onClick={() => setIsMenuOpen(false)} data-testid="link-mobile-faq">
                  <HelpCircle className="mr-2 h-4 w-4" />
                  FAQ
                </Button>
              </Link>
              <Link href="/contact">
                <Button variant="ghost" className="w-full justify-start" onClick={() => setIsMenuOpen(false)} data-testid="link-mobile-contact">
                  <Mail className="mr-2 h-4 w-4" />
                  Contact
                </Button>
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
