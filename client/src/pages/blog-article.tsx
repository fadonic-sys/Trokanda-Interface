import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Plane, Building2, Compass, Lightbulb, Shield, TrendingDown, 
  Clock, FileCheck, CheckCircle2, BookOpen, ArrowLeft, Calendar
} from "lucide-react";
import { Link, useParams } from "wouter";

const blogPosts = [
  {
    id: "revendre-billet-avion",
    title: "Comment revendre son billet d'avion efficacement",
    description: "Guide complet pour maximiser vos chances de revendre votre billet d'avion et recuperer une partie de votre investissement.",
    category: "Astuces",
    icon: Plane,
    color: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
    date: "15 Dec 2025",
    readTime: "5 min",
    content: [
      {
        subtitle: "Agissez rapidement",
        text: "Plus vous mettez votre billet en vente tot, plus vous avez de chances de le revendre. Les acheteurs recherchent souvent des billets plusieurs semaines a l'avance. Ne tardez pas des que vous savez que vous ne pourrez pas utiliser votre reservation."
      },
      {
        subtitle: "Fixez un prix attractif",
        text: "Proposez une remise de 30 a 50% par rapport au prix d'achat. Un prix trop eleve decouragera les acheteurs potentiels. Analysez les offres similaires sur TROKANDA pour vous positionner de maniere competitive."
      },
      {
        subtitle: "Soyez transparent",
        text: "Indiquez clairement toutes les conditions: nom modifiable ou non, bagages inclus, classe de voyage, escales eventuelles, etc. Les acheteurs apprecient la transparence et cela accelere la vente."
      },
      {
        subtitle: "Photos de qualite",
        text: "Ajoutez des captures d'ecran de votre confirmation de reservation pour rassurer les acheteurs. Montrez clairement les dates, la compagnie, et les details du vol."
      }
    ]
  },
  {
    id: "conditions-remboursement-hotel",
    title: "Comprendre les conditions de remboursement hotel",
    description: "Tout ce que vous devez savoir sur les politiques d'annulation des hotels et comment en tirer parti.",
    category: "Bonnes pratiques",
    icon: Building2,
    color: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
    date: "10 Dec 2025",
    readTime: "7 min",
    content: [
      {
        subtitle: "Types de reservations",
        text: "Il existe trois types principaux: remboursable, partiellement remboursable, et non remboursable. Chaque type a ses avantages. Les reservations remboursables offrent plus de flexibilite mais sont generalement plus cheres."
      },
      {
        subtitle: "Reservations non remboursables",
        text: "Ces reservations sont moins cheres mais ne peuvent etre annulees. C'est la que TROKANDA intervient pour vous aider a recuperer votre investissement en revendant votre reservation a un autre voyageur."
      },
      {
        subtitle: "Prise en charge totale (PEC)",
        text: "Certaines reservations incluent tous les frais, y compris la taxe de sejour. Verifiez toujours ce qui est inclus dans votre reservation avant de creer votre annonce."
      },
      {
        subtitle: "Taxe de sejour",
        text: "Dans de nombreuses villes, une taxe de sejour est a payer sur place. Indiquez clairement si elle est incluse ou non dans votre annonce pour eviter toute confusion avec l'acheteur."
      }
    ]
  },
  {
    id: "securiser-transaction",
    title: "Securiser votre transaction sur TROKANDA",
    description: "Les bonnes pratiques pour une transaction sans risque entre acheteur et vendeur.",
    category: "Securite",
    icon: Shield,
    color: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    date: "5 Dec 2025",
    readTime: "4 min",
    content: [
      {
        subtitle: "Paiement securise",
        text: "Utilisez exclusivement le systeme de paiement TROKANDA. Ne jamais accepter de paiements externes ou de virements directs. Notre systeme de paiement protege les deux parties."
      },
      {
        subtitle: "Verification des documents",
        text: "Notre equipe verifie chaque justificatif de reservation avant d'approuver une annonce. Cela garantit que les reservations mises en vente sont authentiques."
      },
      {
        subtitle: "Protection acheteur",
        text: "En cas de probleme, notre service client intervient pour trouver une solution equitable. Les fonds sont bloques jusqu'a la confirmation de la reception des documents de reservation."
      },
      {
        subtitle: "Avis et reputation",
        text: "Consultez les evaluations des vendeurs avant d'acheter. Un vendeur bien note est gage de confiance. Laissez egalement un avis apres votre transaction pour aider la communaute."
      }
    ]
  },
  {
    id: "maximiser-economies",
    title: "Comment trouver les meilleures affaires",
    description: "Strategies pour denicher des voyages a prix reduit sur la marketplace.",
    category: "Bons plans",
    icon: TrendingDown,
    color: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    date: "1 Dec 2025",
    readTime: "6 min",
    content: [
      {
        subtitle: "Surveillez les nouvelles annonces",
        text: "Les meilleures offres partent vite. Configurez des alertes pour etre notifie des nouvelles annonces correspondant a vos criteres de voyage."
      },
      {
        subtitle: "Flexibilite des dates",
        text: "Etre flexible sur vos dates de voyage vous permet de profiter de plus d'opportunites. Une difference de quelques jours peut faire toute la difference sur le prix."
      },
      {
        subtitle: "Derniere minute",
        text: "Les vendeurs presses de vendre baissent souvent leurs prix a l'approche de la date de voyage. C'est le moment ideal pour les chasseurs de bonnes affaires."
      },
      {
        subtitle: "Comparez les prix",
        text: "Verifiez toujours le prix actuel sur le site officiel pour vous assurer de faire une bonne affaire. Une remise de 30% ou plus est generalement un excellent deal."
      }
    ]
  },
  {
    id: "preparer-annonce-parfaite",
    title: "Creer l'annonce parfaite en 5 etapes",
    description: "Les elements essentiels pour une annonce qui attire les acheteurs et se vend rapidement.",
    category: "Methodologie",
    icon: FileCheck,
    color: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
    date: "25 Nov 2025",
    readTime: "5 min",
    content: [
      {
        subtitle: "1. Titre accrocheur",
        text: "Incluez la destination, les dates et le type d'hebergement ou de vol. Exemple: 'Vol Paris-Tokyo Emirates Business - 15-22 Mars'. Un bon titre attire immediatement l'attention."
      },
      {
        subtitle: "2. Description detaillee",
        text: "Mentionnez tout ce qui est inclus: bagages, repas, transferts, petit-dejeuner, etc. Plus vous etes precis, plus vous attirez des acheteurs serieux."
      },
      {
        subtitle: "3. Photos authentiques",
        text: "Ajoutez des captures d'ecran de votre reservation et des photos de l'hotel si disponibles. Les visuels rassurent les acheteurs potentiels."
      },
      {
        subtitle: "4. Prix competitif",
        text: "Analysez les offres similaires et positionnez-vous de maniere attractive. Un prix trop eleve fera fuir les acheteurs, trop bas eveillera la mefiance."
      },
      {
        subtitle: "5. Reactivite",
        text: "Repondez rapidement aux questions des acheteurs potentiels. Une reponse rapide montre votre serieux et augmente vos chances de conclure la vente."
      }
    ]
  },
  {
    id: "transfert-reservation",
    title: "Le processus de transfert de reservation",
    description: "Comprendre comment fonctionne le transfert de nom sur les differents types de reservations.",
    category: "Methodologie",
    icon: Compass,
    color: "bg-orange-500/10 text-orange-600 dark:text-orange-400",
    date: "20 Nov 2025",
    readTime: "8 min",
    content: [
      {
        subtitle: "Vols",
        text: "Certaines compagnies permettent le changement de nom moyennant des frais. Verifiez toujours les conditions de votre billet avant de le mettre en vente. Les compagnies low-cost sont souvent plus flexibles."
      },
      {
        subtitle: "Hotels",
        text: "La plupart des reservations hoteliers peuvent etre transferees en contactant directement l'etablissement. Un simple email ou appel suffit generalement pour changer le nom."
      },
      {
        subtitle: "Activites",
        text: "Les billets d'entree et excursions sont generalement plus faciles a transferer car souvent non nominatifs. Verifiez neanmoins les conditions specifiques."
      },
      {
        subtitle: "Notre accompagnement",
        text: "TROKANDA vous guide dans chaque etape du processus de transfert pour garantir une transaction reussie. Notre equipe est la pour vous aider en cas de difficulte."
      }
    ]
  }
];

export default function BlogArticlePage() {
  const { id } = useParams<{ id: string }>();
  const post = blogPosts.find(p => p.id === id);

  if (!post) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <h1 className="text-2xl font-bold mb-4">Article non trouve</h1>
            <Link href="/blog">
              <Button variant="default" data-testid="button-back-blog">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Retour au blog
              </Button>
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const IconComponent = post.icon;

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <section className="bg-gradient-to-b from-primary/5 to-background py-12 md:py-16">
          <div className="container mx-auto max-w-4xl px-4">
            <Link href="/blog">
              <Button variant="ghost" size="sm" className="mb-6" data-testid="button-back-blog">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Retour au blog
              </Button>
            </Link>
            <div className="flex items-center gap-3 mb-4">
              <Badge variant="secondary" className={post.color}>
                <IconComponent className="mr-1.5 h-3.5 w-3.5" />
                {post.category}
              </Badge>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Clock className="h-4 w-4" />
                {post.readTime}
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Calendar className="h-4 w-4" />
                {post.date}
              </div>
            </div>
            <h1 className="font-serif text-3xl font-bold sm:text-4xl md:text-5xl mb-4" data-testid="text-article-title">
              {post.title}
            </h1>
            <p className="text-lg text-muted-foreground">
              {post.description}
            </p>
          </div>
        </section>

        <section className="py-12">
          <div className="container mx-auto max-w-4xl px-4">
            <div className="space-y-8">
              {post.content.map((item, idx) => (
                <Card key={idx} data-testid={`card-section-${idx}`}>
                  <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10">
                        <CheckCircle2 className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <h2 className="text-xl font-semibold mb-2">{item.subtitle}</h2>
                        <p className="text-muted-foreground leading-relaxed">{item.text}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="mt-12 text-center">
              <Card className="bg-primary/5 border-primary/20">
                <CardContent className="pt-6">
                  <BookOpen className="mx-auto h-12 w-12 text-primary mb-4" />
                  <h3 className="text-xl font-semibold mb-2">Pret a vous lancer ?</h3>
                  <p className="text-muted-foreground mb-4">
                    Decouvrez toutes les offres disponibles sur TROKANDA ou mettez en vente votre reservation.
                  </p>
                  <div className="flex flex-wrap justify-center gap-3">
                    <Link href="/search">
                      <Button variant="default" data-testid="button-browse-listings">
                        Parcourir les annonces
                      </Button>
                    </Link>
                    <Link href="/create-listing">
                      <Button variant="outline" data-testid="button-create-listing">
                        Creer une annonce
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
