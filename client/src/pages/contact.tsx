import { useState } from "react";
import { Link } from "wouter";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useMutation } from "@tanstack/react-query";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { ArrowLeft, ArrowRight, Mail, MessageSquare, HelpCircle, AlertTriangle, CheckCircle } from "lucide-react";

const contactFormSchema = z.object({
  name: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
  email: z.string().email("Veuillez entrer une adresse email valide"),
  subject: z.string().min(1, "Veuillez sélectionner un sujet"),
  message: z.string().min(10, "Le message doit contenir au moins 10 caractères"),
});

type ContactFormData = z.infer<typeof contactFormSchema>;

const subjectOptions = [
  { value: "general", label: "Question générale" },
  { value: "buying", label: "Question sur l'achat" },
  { value: "selling", label: "Question sur la vente" },
  { value: "payment", label: "Problème de paiement" },
  { value: "account", label: "Mon compte" },
  { value: "dispute", label: "Litige / Réclamation" },
  { value: "partnership", label: "Partenariat" },
  { value: "other", label: "Autre" },
];

export default function ContactPage() {
  const { toast } = useToast();
  const [isSubmitted, setIsSubmitted] = useState(false);

  const form = useForm<ContactFormData>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      name: "",
      email: "",
      subject: "",
      message: "",
    },
  });

  const submitMutation = useMutation({
    mutationFn: async (data: ContactFormData) => {
      await new Promise(resolve => setTimeout(resolve, 1000));
      console.log("Contact form submitted:", data);
      return { success: true };
    },
    onSuccess: () => {
      setIsSubmitted(true);
      toast({
        title: "Message envoyé",
        description: "Nous avons bien reçu votre message et vous répondrons dans les plus brefs délais.",
      });
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Une erreur est survenue. Veuillez réessayer.",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: ContactFormData) => {
    submitMutation.mutate(data);
  };

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      
      <main className="flex-1">
        <section className="bg-primary/5 py-12 lg:py-16">
          <div className="container-page">
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-4">
              <Link href="/" className="hover:text-primary transition-colors" data-testid="link-breadcrumb-home">
                Accueil
              </Link>
              <ArrowRight className="h-4 w-4" />
              <span className="text-foreground">Contact</span>
            </div>
            
            <div className="text-center max-w-3xl mx-auto">
              <h1 className="text-display-lg mb-4" data-testid="text-page-title">
                Contactez-nous
              </h1>
              <p className="text-body-lg text-muted-foreground leading-relaxed">
                Une question, une suggestion ou un problème ? Notre équipe est là pour vous aider.
              </p>
            </div>
          </div>
        </section>

        <section className="py-12 lg:py-16">
          <div className="container-page">
            <div className="grid gap-8 lg:grid-cols-3">
              <div className="lg:col-span-2">
                {isSubmitted ? (
                  <Card>
                    <CardContent className="p-8 text-center">
                      <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-primary/10">
                        <CheckCircle className="h-8 w-8 text-primary" />
                      </div>
                      <h2 className="text-display-sm mb-4">Message envoyé avec succès</h2>
                      <p className="text-muted-foreground mb-6 max-w-md mx-auto">
                        Merci de nous avoir contactés. Notre équipe vous répondra dans les plus brefs délais, généralement sous 24 à 48 heures.
                      </p>
                      <div className="flex flex-col sm:flex-row gap-4 justify-center">
                        <Link href="/">
                          <Button variant="outline" data-testid="button-back-home">
                            Retour à l'accueil
                          </Button>
                        </Link>
                        <Button onClick={() => { setIsSubmitted(false); form.reset(); }} data-testid="button-new-message">
                          Envoyer un autre message
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <MessageSquare className="h-5 w-5 text-primary" />
                        Envoyez-nous un message
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Form {...form}>
                        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                          <div className="grid gap-4 sm:grid-cols-2">
                            <FormField
                              control={form.control}
                              name="name"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Nom complet</FormLabel>
                                  <FormControl>
                                    <Input placeholder="Votre nom" {...field} data-testid="input-name" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name="email"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Email</FormLabel>
                                  <FormControl>
                                    <Input type="email" placeholder="votre@email.com" {...field} data-testid="input-email" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          
                          <FormField
                            control={form.control}
                            name="subject"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Sujet</FormLabel>
                                <Select onValueChange={field.onChange} defaultValue={field.value}>
                                  <FormControl>
                                    <SelectTrigger data-testid="select-subject">
                                      <SelectValue placeholder="Sélectionnez un sujet" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                    {subjectOptions.map((option) => (
                                      <SelectItem key={option.value} value={option.value}>
                                        {option.label}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <FormField
                            control={form.control}
                            name="message"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Message</FormLabel>
                                <FormControl>
                                  <Textarea 
                                    placeholder="Décrivez votre demande en détail..." 
                                    className="min-h-[150px]"
                                    {...field} 
                                    data-testid="input-message"
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          
                          <Button 
                            type="submit" 
                            className="w-full sm:w-auto"
                            disabled={submitMutation.isPending}
                            data-testid="button-submit"
                          >
                            {submitMutation.isPending ? "Envoi en cours..." : "Envoyer le message"}
                          </Button>
                        </form>
                      </Form>
                    </CardContent>
                  </Card>
                )}
              </div>
              
              <div className="space-y-6">
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                        <Mail className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold mb-1">Email</h3>
                        <p className="text-sm text-muted-foreground">
                          contact@trokanda.com
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                        <HelpCircle className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-semibold mb-1">Questions fréquentes</h3>
                        <p className="text-sm text-muted-foreground mb-3">
                          Trouvez rapidement des réponses à vos questions.
                        </p>
                        <Link href="/faq">
                          <Button variant="outline" size="sm" data-testid="button-faq">
                            Consulter la FAQ
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardContent className="p-6">
                    <div className="flex items-start gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/10">
                        <AlertTriangle className="h-5 w-5 text-amber-500" />
                      </div>
                      <div>
                        <h3 className="font-semibold mb-1">Litige ou réclamation</h3>
                        <p className="text-sm text-muted-foreground">
                          En cas de problème avec une transaction, utilisez le formulaire en sélectionnant "Litige / Réclamation" comme sujet.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </section>
        
        <section className="py-8">
          <div className="container-page">
            <Link href="/" data-testid="link-back-home">
              <Button variant="ghost" className="gap-2" data-testid="button-back-home-bottom">
                <ArrowLeft className="h-4 w-4" />
                Retour à l'accueil
              </Button>
            </Link>
          </div>
        </section>
      </main>
      
      <Footer />
    </div>
  );
}
