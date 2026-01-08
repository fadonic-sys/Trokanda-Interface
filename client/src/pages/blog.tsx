import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { 
  Plane, Building2, Compass, Lightbulb, Shield, TrendingDown, 
  Clock, CreditCard, FileCheck, AlertTriangle, CheckCircle2, BookOpen,
  ArrowRight, Calendar, User
} from "lucide-react";
import { Link } from "wouter";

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
        text: "Plus vous mettez votre billet en vente tot, plus vous avez de chances de le revendre. Les acheteurs recherchent souvent des billets plusieurs semaines a l'avance."
      },
      {
        subtitle: "Fixez un prix attractif",
        text: "Proposez une remise de 30 a 50% par rapport au prix d'achat. Un prix trop eleve decouragera les acheteurs potentiels."
      },
      {
        subtitle: "Soyez transparent",
        text: "Indiquez clairement toutes les conditions: nom modifiable ou non, bagages inclus, classe de voyage, etc."
      },
      {
        subtitle: "Photos de qualite",
        text: "Ajoutez des captures d'ecran de votre confirmation de reservation pour rassurer les acheteurs."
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
        text: "Il existe trois types principaux: remboursable, partiellement remboursable, et non remboursable. Chaque type a ses avantages."
      },
      {
        subtitle: "Reservations non remboursables",
        text: "Ces reservations sont moins cheres mais ne peuvent etre annulees. C'est la que TROKANDA intervient pour vous aider a recuperer votre investissement."
      },
      {
        subtitle: "Prise en charge totale (PEC)",
        text: "Certaines reservations incluent tous les frais, y compris la taxe de sejour. Verifiez toujours ce qui est inclus dans votre reservation."
      },
      {
        subtitle: "Taxe de sejour",
        text: "Dans de nombreuses villes, une taxe de sejour est a payer sur place. Indiquez clairement si elle est incluse ou non dans votre annonce."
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
        text: "Utilisez exclusivement le systeme de paiement TROKANDA. Ne jamais accepter de paiements externes ou de virements directs."
      },
      {
        subtitle: "Verification des documents",
        text: "Notre equipe verifie chaque justificatif de reservation avant d'approuver une annonce."
      },
      {
        subtitle: "Protection acheteur",
        text: "En cas de probleme, notre service client intervient pour trouver une solution equitable."
      },
      {
        subtitle: "Avis et reputation",
        text: "Consultez les evaluations des vendeurs avant d'acheter. Un vendeur bien note est gage de confiance."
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
        text: "Les meilleures offres partent vite. Configurez des alertes pour etre notifie des nouvelles annonces."
      },
      {
        subtitle: "Flexibilite des dates",
        text: "Etre flexible sur vos dates de voyage vous permet de profiter de plus d'opportunites."
      },
      {
        subtitle: "Derniere minute",
        text: "Les vendeurs pressent de vendre baissent souvent leurs prix a l'approche de la date de voyage."
      },
      {
        subtitle: "Comparez les prix",
        text: "Verifiez toujours le prix actuel sur le site officiel pour vous assurer de faire une bonne affaire."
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
        text: "Incluez la destination, les dates et le type d'hebergement ou de vol. Ex: 'Vol Paris-Tokyo Emirates Business - 15-22 Mars'"
      },
      {
        subtitle: "2. Description detaillee",
        text: "Mentionnez tout ce qui est inclus: bagages, repas, transferts, petit-dejeuner, etc."
      },
      {
        subtitle: "3. Photos authentiques",
        text: "Ajoutez des captures d'ecran de votre reservation et des photos de l'hotel si disponibles."
      },
      {
        subtitle: "4. Prix competitif",
        text: "Analysez les offres similaires et positionnez-vous de maniere attractive."
      },
      {
        subtitle: "5. Reactivite",
        text: "Repondez rapidement aux questions des acheteurs potentiels."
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
        text: "Certaines compagnies permettent le changement de nom moyennant des frais. Verifiez toujours les conditions de votre billet."
      },
      {
        subtitle: "Hotels",
        text: "La plupart des reservations hoteliers peuvent etre transferees en contactant directement l'etablissement."
      },
      {
        subtitle: "Activites",
        text: "Les billets d'entree et excursions sont generalement plus faciles a transferer car souvent non nominatifs."
      },
      {
        subtitle: "Notre accompagnement",
        text: "TROKANDA vous guide dans chaque etape du processus de transfert pour garantir une transaction reussie."
      }
    ]
  }
];

const categories = [
  { name: "Tous", count: blogPosts.length },
  { name: "Astuces", count: blogPosts.filter(p => p.category === "Astuces").length },
  { name: "Bonnes pratiques", count: blogPosts.filter(p => p.category === "Bonnes pratiques").length },
  { name: "Securite", count: blogPosts.filter(p => p.category === "Securite").length },
  { name: "Bons plans", count: blogPosts.filter(p => p.category === "Bons plans").length },
  { name: "Methodologie", count: blogPosts.filter(p => p.category === "Methodologie").length },
];

export default function BlogPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <section className="bg-gradient-to-b from-primary/5 to-background py-12 md:py-16">
          <div className="container mx-auto max-w-7xl px-4">
            <div className="text-center">
              <Badge variant="secondary" className="mb-4">
                <BookOpen className="mr-1.5 h-3.5 w-3.5" />
                Blog & Conseils
              </Badge>
              <h1 className="mb-4 font-serif text-3xl font-bold sm:text-4xl md:text-5xl">
                Astuces et bons plans voyage
              </h1>
              <p className="mx-auto max-w-2xl text-muted-foreground">
                Decouvrez nos guides, conseils et methodologies pour revendre vos reservations 
                ou trouver les meilleures affaires sur TROKANDA.
              </p>
            </div>
          </div>
        </section>

        <section className="py-8 border-b">
          <div className="container mx-auto max-w-7xl px-4">
            <div className="flex flex-wrap justify-center gap-2">
              {categories.map((cat) => (
                <Button
                  key={cat.name}
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  data-testid={`filter-${cat.name.toLowerCase().replace(/\s+/g, '-')}`}
                >
                  {cat.name}
                  <Badge variant="secondary" className="ml-1 text-xs">
                    {cat.count}
                  </Badge>
                </Button>
              ))}
            </div>
          </div>
        </section>

        <section className="py-12">
          <div className="container mx-auto max-w-7xl px-4">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {blogPosts.map((post) => (
                <Link key={post.id} href={`/blog/${post.id}`}>
                  <Card className="group cursor-pointer overflow-visible hover-elevate h-full" data-testid={`card-blog-${post.id}`}>
                    <CardHeader className="pb-3">
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <Badge variant="secondary" className={post.color}>
                          <post.icon className="mr-1.5 h-3.5 w-3.5" />
                          {post.category}
                        </Badge>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Clock className="h-3.5 w-3.5" />
                          {post.readTime}
                        </div>
                      </div>
                      <CardTitle className="text-lg leading-tight">{post.title}</CardTitle>
                      <CardDescription className="line-clamp-2">{post.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        {post.content.slice(0, 2).map((item, idx) => (
                          <div key={idx} className="flex items-start gap-2">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                            <div>
                              <p className="text-sm font-medium">{item.subtitle}</p>
                              <p className="text-xs text-muted-foreground line-clamp-2">{item.text}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="mt-4 flex items-center justify-between gap-2 border-t pt-4">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Calendar className="h-3.5 w-3.5" />
                          {post.date}
                        </div>
                        <Button variant="ghost" size="sm" className="gap-1" data-testid={`button-read-${post.id}`}>
                          Lire plus
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="border-t bg-muted/30 py-12">
          <div className="container mx-auto max-w-7xl px-4">
            <div className="text-center">
              <h2 className="mb-4 font-serif text-2xl font-bold sm:text-3xl">Points cles a retenir</h2>
              <p className="mx-auto mb-8 max-w-2xl text-muted-foreground">
                Les conseils essentiels pour reussir sur TROKANDA
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="text-center">
                <CardContent className="pt-6">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
                    <Clock className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="mb-1 font-semibold">Rapidite</h3>
                  <p className="text-sm text-muted-foreground">
                    Mettez en vente des que possible
                  </p>
                </CardContent>
              </Card>
              <Card className="text-center">
                <CardContent className="pt-6">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/10">
                    <TrendingDown className="h-6 w-6 text-emerald-600" />
                  </div>
                  <h3 className="mb-1 font-semibold">Prix attractif</h3>
                  <p className="text-sm text-muted-foreground">
                    30-50% de remise recommandee
                  </p>
                </CardContent>
              </Card>
              <Card className="text-center">
                <CardContent className="pt-6">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-amber-500/10">
                    <FileCheck className="h-6 w-6 text-amber-600" />
                  </div>
                  <h3 className="mb-1 font-semibold">Transparence</h3>
                  <p className="text-sm text-muted-foreground">
                    Details complets de l'offre
                  </p>
                </CardContent>
              </Card>
              <Card className="text-center">
                <CardContent className="pt-6">
                  <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-500/10">
                    <Shield className="h-6 w-6 text-blue-600" />
                  </div>
                  <h3 className="mb-1 font-semibold">Securite</h3>
                  <p className="text-sm text-muted-foreground">
                    Paiement via TROKANDA uniquement
                  </p>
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
