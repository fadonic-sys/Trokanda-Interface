import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Handshake, Building, Users, TrendingUp, Globe, CheckCircle2,
  Mail, Phone, Send, Sparkles, Award, Target
} from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

const partnershipTypes = [
  {
    icon: Building,
    title: "Agences de voyage",
    description: "Integrez TROKANDA a votre offre et proposez une solution de revente a vos clients.",
    benefits: ["Commission sur les ventes", "Interface personnalisee", "Support dedie"]
  },
  {
    icon: Globe,
    title: "Compagnies aeriennes",
    description: "Offrez a vos passagers une alternative flexible pour leurs billets non utilises.",
    benefits: ["Integration API", "Co-branding", "Fidelisation client"]
  },
  {
    icon: Users,
    title: "Hotels et hebergements",
    description: "Permettez a vos clients de revendre leurs reservations non remboursables.",
    benefits: ["Widget integrable", "Gestion simplifiee", "Nouveaux clients"]
  },
  {
    icon: TrendingUp,
    title: "Influenceurs voyage",
    description: "Partagez TROKANDA avec votre communaute et gagnez des commissions.",
    benefits: ["Programme affiliation", "Codes promo exclusifs", "Contenu sponsor"]
  }
];

const stats = [
  { value: "50K+", label: "Utilisateurs actifs" },
  { value: "2M+", label: "Euros economises" },
  { value: "98%", label: "Satisfaction client" },
  { value: "15+", label: "Partenaires" }
];

export default function PartnershipPage() {
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    companyName: "",
    contactName: "",
    email: "",
    phone: "",
    partnershipType: "",
    message: ""
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    toast({
      title: "Demande envoyee",
      description: "Notre equipe partenariats vous contactera sous 48h.",
    });
    
    setFormData({
      companyName: "",
      contactName: "",
      email: "",
      phone: "",
      partnershipType: "",
      message: ""
    });
    setIsSubmitting(false);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <section className="bg-gradient-to-b from-primary/5 to-background py-12 md:py-20">
          <div className="container mx-auto max-w-7xl px-4">
            <div className="text-center">
              <Badge variant="secondary" className="mb-4">
                <Handshake className="mr-1.5 h-3.5 w-3.5" />
                Partenariat
              </Badge>
              <h1 className="mb-4 font-serif text-3xl font-bold sm:text-4xl md:text-5xl">
                Devenez partenaire TROKANDA
              </h1>
              <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
                Rejoignez notre ecosysteme et offrez a vos clients une solution innovante 
                pour leurs reservations non utilisees.
              </p>
            </div>
          </div>
        </section>

        <section className="border-b py-8">
          <div className="container mx-auto max-w-7xl px-4">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              {stats.map((stat) => (
                <div key={stat.label} className="text-center">
                  <p className="text-2xl font-bold text-primary sm:text-3xl">{stat.value}</p>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="py-12">
          <div className="container mx-auto max-w-7xl px-4">
            <div className="mb-10 text-center">
              <h2 className="mb-4 font-serif text-2xl font-bold sm:text-3xl">Types de partenariat</h2>
              <p className="mx-auto max-w-2xl text-muted-foreground">
                Choisissez le modele qui correspond le mieux a votre activite
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              {partnershipTypes.map((type) => (
                <Card key={type.title} className="hover-elevate" data-testid={`card-partnership-${type.title.toLowerCase().replace(/\s+/g, '-')}`}>
                  <CardHeader>
                    <div className="mb-2 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10">
                      <type.icon className="h-6 w-6 text-primary" />
                    </div>
                    <CardTitle>{type.title}</CardTitle>
                    <CardDescription>{type.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {type.benefits.map((benefit) => (
                        <li key={benefit} className="flex items-center gap-2 text-sm">
                          <CheckCircle2 className="h-4 w-4 text-primary" />
                          {benefit}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-muted/30 py-12">
          <div className="container mx-auto max-w-7xl px-4">
            <div className="mb-10 text-center">
              <h2 className="mb-4 font-serif text-2xl font-bold sm:text-3xl">Pourquoi devenir partenaire ?</h2>
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              <Card className="text-center">
                <CardContent className="pt-6">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                    <TrendingUp className="h-7 w-7 text-primary" />
                  </div>
                  <h3 className="mb-2 text-lg font-semibold">Revenus supplementaires</h3>
                  <p className="text-sm text-muted-foreground">
                    Generez des commissions sur chaque transaction realisee via votre partenariat.
                  </p>
                </CardContent>
              </Card>
              <Card className="text-center">
                <CardContent className="pt-6">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/10">
                    <Award className="h-7 w-7 text-emerald-600" />
                  </div>
                  <h3 className="mb-2 text-lg font-semibold">Image innovante</h3>
                  <p className="text-sm text-muted-foreground">
                    Associez votre marque a une solution eco-responsable et centree client.
                  </p>
                </CardContent>
              </Card>
              <Card className="text-center">
                <CardContent className="pt-6">
                  <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-amber-500/10">
                    <Target className="h-7 w-7 text-amber-600" />
                  </div>
                  <h3 className="mb-2 text-lg font-semibold">Fidelisation client</h3>
                  <p className="text-sm text-muted-foreground">
                    Offrez une valeur ajoutee unique qui renforce la relation avec vos clients.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        <section className="py-12">
          <div className="container mx-auto max-w-3xl px-4">
            <Card>
              <CardHeader className="text-center">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
                  <Mail className="h-7 w-7 text-primary" />
                </div>
                <CardTitle className="text-2xl">Contactez-nous</CardTitle>
                <CardDescription>
                  Remplissez ce formulaire et notre equipe partenariats vous recontactera sous 48h.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="companyName">Nom de l'entreprise</Label>
                      <Input
                        id="companyName"
                        placeholder="Votre entreprise"
                        value={formData.companyName}
                        onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                        className="mt-2"
                        required
                        data-testid="input-company-name"
                      />
                    </div>
                    <div>
                      <Label htmlFor="contactName">Nom du contact</Label>
                      <Input
                        id="contactName"
                        placeholder="Prenom Nom"
                        value={formData.contactName}
                        onChange={(e) => setFormData({ ...formData, contactName: e.target.value })}
                        className="mt-2"
                        required
                        data-testid="input-contact-name"
                      />
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <Label htmlFor="email">Email professionnel</Label>
                      <Input
                        id="email"
                        type="email"
                        placeholder="contact@entreprise.com"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="mt-2"
                        required
                        data-testid="input-email"
                      />
                    </div>
                    <div>
                      <Label htmlFor="phone">Telephone</Label>
                      <Input
                        id="phone"
                        type="tel"
                        placeholder="+33 1 23 45 67 89"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="mt-2"
                        data-testid="input-phone"
                      />
                    </div>
                  </div>
                  <div>
                    <Label>Type de partenariat souhaite</Label>
                    <Select
                      value={formData.partnershipType}
                      onValueChange={(value) => setFormData({ ...formData, partnershipType: value })}
                    >
                      <SelectTrigger className="mt-2" data-testid="select-partnership-type">
                        <SelectValue placeholder="Selectionnez un type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="agency">Agence de voyage</SelectItem>
                        <SelectItem value="airline">Compagnie aerienne</SelectItem>
                        <SelectItem value="hotel">Hotel / Hebergement</SelectItem>
                        <SelectItem value="influencer">Influenceur voyage</SelectItem>
                        <SelectItem value="other">Autre</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="message">Message</Label>
                    <Textarea
                      id="message"
                      placeholder="Decrivez votre projet de partenariat..."
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      className="mt-2 min-h-[120px]"
                      data-testid="textarea-message"
                    />
                  </div>
                  <Button type="submit" className="w-full gap-2" disabled={isSubmitting} data-testid="button-submit-partnership">
                    {isSubmitting ? (
                      "Envoi en cours..."
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Envoyer ma demande
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
