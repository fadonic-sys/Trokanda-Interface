import { Link } from "wouter";
import { ArrowLeft, ArrowRight, HelpCircle, MessageCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";

const faqs = [
  {
    question: "Qu'est-ce qu'une réservation non remboursable ?",
    answer: "Une réservation non remboursable est une réservation (hôtel, vol ou activité) pour laquelle vous ne pouvez pas récupérer l'argent en cas d'annulation, selon les conditions de l'établissement ou du fournisseur. Ces réservations sont souvent moins chères à l'achat mais présentent un risque si vos plans changent.",
    category: "general"
  },
  {
    question: "Comment publier ma réservation sur TROKANDA ?",
    answer: "Après avoir créé votre compte, cliquez sur 'Vendre' dans le menu et remplissez tous les détails requis : type de réservation (vol, hôtel, activité), dates, destination, prix original et votre prix de vente. Téléchargez ensuite votre justificatif de réservation. Une fois validée par notre équipe, votre annonce devient visible pour les autres utilisateurs.",
    category: "selling"
  },
  {
    question: "Est-ce que mes données de paiement sont sécurisées ?",
    answer: "Oui, absolument. Toutes les transactions passent par Stripe, un système de paiement sécurisé certifié PCI-DSS niveau 1, la norme de sécurité la plus élevée. Vos informations bancaires ne sont jamais stockées en clair sur nos serveurs. Nous utilisons également le chiffrement SSL/TLS pour toutes les communications.",
    category: "payment"
  },
  {
    question: "Que se passe-t-il si l'acheteur ne prend pas la réservation ?",
    answer: "Votre annonce reste visible sur la plateforme jusqu'à la date limite de la réservation. Vous pouvez soit attendre un autre acheteur intéressé, soit retirer votre annonce et en publier une nouvelle avec un prix ajusté. Si une transaction est en cours et que l'acheteur se désiste, les fonds vous sont automatiquement restitués.",
    category: "transaction"
  },
  {
    question: "Puis-je retirer mon annonce à tout moment ?",
    answer: "Oui, vous pouvez retirer votre annonce à tout moment tant qu'aucune transaction n'a été confirmée et que le paiement n'est pas en cours. Une fois qu'un acheteur a effectué le paiement et que les fonds sont en escrow, vous devez procéder au transfert de la réservation selon les termes convenus.",
    category: "selling"
  },
  {
    question: "Comment puis-je être sûr que l'échange est sécurisé ?",
    answer: "TROKANDA sécurise chaque transaction avec un système d'escrow : le paiement de l'acheteur est bloqué sur un compte sécurisé jusqu'à confirmation du transfert. Le vendeur doit déclarer avoir effectué le transfert, et l'acheteur doit confirmer la réception. En cas de litige, notre équipe de médiation intervient pour protéger les deux parties et trouver une solution équitable.",
    category: "security"
  },
  {
    question: "Qui peut utiliser TROKANDA ?",
    answer: "TROKANDA est accessible à tous les utilisateurs majeurs (18 ans et plus) résidant dans les pays où le service est disponible. L'inscription avec un compte Replit est obligatoire pour accéder aux fonctionnalités de vente et d'achat. Tous les utilisateurs doivent accepter nos conditions générales d'utilisation.",
    category: "general"
  },
  {
    question: "Y a-t-il des frais pour publier une réservation ?",
    answer: "La publication d'une annonce est gratuite. TROKANDA prélève une commission uniquement lorsqu'une transaction est finalisée avec succès. Cette commission représente 20% du montant de la transaction pour la plateforme, plus 5% de frais pour l'acheteur et 5% pour le vendeur. Ces frais sont clairement affichés avant toute confirmation de transaction.",
    category: "payment"
  }
];

const categories = [
  { id: "all", label: "Toutes les questions" },
  { id: "general", label: "Général" },
  { id: "selling", label: "Vente" },
  { id: "payment", label: "Paiement" },
  { id: "security", label: "Sécurité" },
  { id: "transaction", label: "Transactions" }
];

export default function FAQPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      <main className="flex-1">
        <section className="bg-primary/5 py-12 lg:py-20">
          <div className="container-page">
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
              <Link href="/" className="hover:text-primary transition-colors" data-testid="link-breadcrumb-home">
                Accueil
              </Link>
              <ArrowRight className="h-4 w-4" />
              <span className="text-foreground">FAQ</span>
            </div>
            
            <div className="text-center max-w-3xl mx-auto">
              <div className="flex justify-center mb-6">
                <div className="bg-primary/10 rounded-2xl p-4">
                  <HelpCircle className="h-12 w-12 text-primary" />
                </div>
              </div>
              <h1 className="text-display-lg mb-6" data-testid="text-page-title">
                Foire Aux Questions
              </h1>
              <p className="text-body-lg text-muted-foreground leading-relaxed">
                Retrouvez ici les réponses aux questions les plus fréquentes sur TROKANDA. 
                Si vous ne trouvez pas votre réponse, n'hésitez pas à nous contacter.
              </p>
            </div>
          </div>
        </section>
        
        <section className="py-12 lg:py-20">
          <div className="container-page max-w-4xl">
            <Accordion type="single" collapsible className="space-y-4" data-testid="accordion-faq">
              {faqs.map((faq, index) => (
                <AccordionItem 
                  key={index} 
                  value={`item-${index}`}
                  className="bg-card border border-border rounded-md px-6 data-[state=open]:shadow-md transition-shadow"
                  data-testid={`accordion-item-${index}`}
                >
                  <AccordionTrigger className="text-left py-5 gap-4" data-testid={`accordion-trigger-${index}`}>
                    <span className="font-semibold text-foreground">{faq.question}</span>
                  </AccordionTrigger>
                  <AccordionContent className="pb-5" data-testid={`accordion-content-${index}`}>
                    <p className="text-muted-foreground leading-relaxed">
                      {faq.answer}
                    </p>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </section>
        
        <section className="bg-muted/50 py-12 lg:py-16">
          <div className="container-page max-w-4xl">
            <Card className="bg-card border-primary/20">
              <CardContent className="p-8 lg:p-12">
                <div className="flex flex-col lg:flex-row items-center gap-8">
                  <div className="flex-shrink-0">
                    <div className="bg-primary/10 rounded-2xl p-6">
                      <MessageCircle className="h-16 w-16 text-primary" />
                    </div>
                  </div>
                  <div className="flex-1 text-center lg:text-left">
                    <h2 className="text-display-sm mb-4">
                      Vous avez d'autres questions ?
                    </h2>
                    <p className="text-muted-foreground leading-relaxed mb-2">
                      Notre équipe est disponible pour vous aider. N'hésitez pas à nous contacter.
                    </p>
                    <p className="text-primary font-medium">
                      contact@trokanda.com
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>
        
        <section className="py-8">
          <div className="container-page">
            <div className="flex items-center justify-between">
              <Link href="/how-it-works" data-testid="link-to-how-it-works">
                <Button variant="ghost" className="gap-2" data-testid="button-to-how-it-works">
                  <ArrowLeft className="h-4 w-4" />
                  Comment ça marche
                </Button>
              </Link>
              <Link href="/" data-testid="link-back-home">
                <Button variant="ghost" className="gap-2" data-testid="button-back-home">
                  Retour à l'accueil
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>
      
      <Footer />
    </div>
  );
}
