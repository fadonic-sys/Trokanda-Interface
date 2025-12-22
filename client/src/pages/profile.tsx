import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { SellerOnboarding } from "@/components/SellerOnboarding";
import { VerifiedBadge } from "@/components/VerifiedBadge";
import { Link } from "wouter";
import { User, Building2, CreditCard, CheckCircle, XCircle, Loader2, Shield, Wallet, ShieldCheck, ArrowRight } from "lucide-react";

const profileFormSchema = z.object({
  name: z.string().min(1, "Le nom est requis"),
  phone: z.string().optional(),
  address: z.string().optional(),
  postalCode: z.string().optional(),
  city: z.string().optional(),
  country: z.string().optional(),
});

const bankDetailsFormSchema = z.object({
  iban: z.string().min(14, "IBAN invalide").max(34, "IBAN trop long"),
  bic: z.string().min(8, "BIC doit avoir au moins 8 caractères").max(11, "BIC trop long").optional().or(z.literal("")),
  accountHolder: z.string().min(1, "Titulaire du compte requis"),
  bankCountry: z.string().length(2, "Code pays à 2 lettres"),
});

const professionalFormSchema = z.object({
  isProfessionalSeller: z.boolean(),
  companyName: z.string().optional(),
  siret: z.string().optional(),
  legalStatus: z.string().optional(),
  tvaNumber: z.string().optional(),
  tvaCountry: z.string().optional(),
}).superRefine((data, ctx) => {
  if (data.isProfessionalSeller) {
    if (!data.companyName || data.companyName.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Nom de l'entreprise requis pour les vendeurs professionnels",
        path: ["companyName"],
      });
    }
    if (!data.tvaNumber || data.tvaNumber.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Numéro de TVA requis pour les vendeurs professionnels",
        path: ["tvaNumber"],
      });
    }
    if (!data.tvaCountry || data.tvaCountry.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Pays de TVA requis pour les vendeurs professionnels",
        path: ["tvaCountry"],
      });
    }
  }
});

interface UserProfile {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  phone?: string;
  address?: string;
  postalCode?: string;
  city?: string;
  country?: string;
  isProfessionalSeller: boolean;
  companyName?: string;
  siret?: string;
  legalStatus?: string;
  tvaNumber?: string;
  tvaCountry?: string;
  tvaVerified: boolean;
  tvaVerifiedAt?: string;
  kycStatus?: "not_started" | "pending" | "verified" | "rejected";
  bankDetails?: {
    iban: string;
    bic?: string;
    accountHolder: string;
    bankCountry: string;
    verified: boolean;
  };
  stripeAccountComplete: boolean;
}

const EU_COUNTRIES = [
  { code: "FR", name: "France" },
  { code: "DE", name: "Allemagne" },
  { code: "BE", name: "Belgique" },
  { code: "ES", name: "Espagne" },
  { code: "IT", name: "Italie" },
  { code: "NL", name: "Pays-Bas" },
  { code: "AT", name: "Autriche" },
  { code: "PT", name: "Portugal" },
  { code: "LU", name: "Luxembourg" },
  { code: "IE", name: "Irlande" },
  { code: "CH", name: "Suisse" },
  { code: "GB", name: "Royaume-Uni" },
];

export default function ProfilePage() {
  const { toast } = useToast();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [tvaVerifying, setTvaVerifying] = useState(false);

  const { data: profile, isLoading } = useQuery<UserProfile>({
    queryKey: ["/api/user/profile"],
    enabled: isAuthenticated,
  });

  const profileForm = useForm({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      name: "",
      phone: "",
      address: "",
      postalCode: "",
      city: "",
      country: "",
    },
    values: profile ? {
      name: profile.name || "",
      phone: profile.phone || "",
      address: profile.address || "",
      postalCode: profile.postalCode || "",
      city: profile.city || "",
      country: profile.country || "",
    } : undefined,
  });

  const bankForm = useForm({
    resolver: zodResolver(bankDetailsFormSchema),
    defaultValues: {
      iban: "",
      bic: "",
      accountHolder: "",
      bankCountry: "FR",
    },
    values: profile?.bankDetails ? {
      iban: "",
      bic: "",
      accountHolder: profile.bankDetails.accountHolder || "",
      bankCountry: profile.bankDetails.bankCountry || "FR",
    } : undefined,
  });

  const professionalForm = useForm({
    resolver: zodResolver(professionalFormSchema),
    defaultValues: {
      isProfessionalSeller: false,
      companyName: "",
      siret: "",
      legalStatus: "",
      tvaNumber: "",
      tvaCountry: "",
    },
    values: profile ? {
      isProfessionalSeller: profile.isProfessionalSeller || false,
      companyName: profile.companyName || "",
      siret: profile.siret || "",
      legalStatus: profile.legalStatus || "",
      tvaNumber: profile.tvaNumber || "",
      tvaCountry: profile.tvaCountry || "",
    } : undefined,
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (data: z.infer<typeof profileFormSchema>) => {
      const response = await apiRequest("PATCH", "/api/user/profile", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user/profile"] });
      toast({ title: "Profil mis à jour", description: "Vos informations ont été enregistrées." });
    },
    onError: (error: any) => {
      toast({ title: "Erreur", description: error.message || "Une erreur est survenue", variant: "destructive" });
    },
  });

  const updateBankDetailsMutation = useMutation({
    mutationFn: async (data: z.infer<typeof bankDetailsFormSchema>) => {
      const response = await apiRequest("POST", "/api/user/bank-details", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/user/profile"] });
      bankForm.reset();
      toast({ title: "Coordonnées bancaires enregistrées", description: "Vos informations bancaires ont été sécurisées." });
    },
    onError: (error: any) => {
      toast({ title: "Erreur", description: error.message || "IBAN ou BIC invalide", variant: "destructive" });
    },
  });

  const updateProfessionalMutation = useMutation({
    mutationFn: async (data: z.infer<typeof professionalFormSchema>) => {
      const response = await apiRequest("PUT", "/api/user/professional-status", data);
      return response.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/user/profile"] });
      toast({ 
        title: "Statut mis à jour", 
        description: data.tvaVerified 
          ? "Votre numéro de TVA a été vérifié avec succès." 
          : "Votre statut professionnel a été mis à jour."
      });
    },
    onError: (error: any) => {
      toast({ title: "Erreur", description: error.message || "Une erreur est survenue", variant: "destructive" });
    },
  });

  const verifyTvaMutation = useMutation({
    mutationFn: async (tvaNumber: string) => {
      setTvaVerifying(true);
      const response = await apiRequest("POST", "/api/user/verify-tva", { tvaNumber });
      return response.json();
    },
    onSuccess: (data: any) => {
      setTvaVerifying(false);
      if (data.valid) {
        toast({ title: "TVA vérifiée", description: `Entreprise: ${data.name || "Vérifiée"}` });
      } else {
        toast({ title: "TVA non valide", description: data.message, variant: "destructive" });
      }
    },
    onError: (error: any) => {
      setTvaVerifying(false);
      toast({ title: "Erreur de vérification", description: error.message, variant: "destructive" });
    },
  });

  if (authLoading || isLoading) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1 bg-muted/30 py-8">
          <div className="container mx-auto max-w-4xl px-4">
            <Skeleton className="mb-8 h-10 w-48" />
            <Skeleton className="h-96 rounded-lg" />
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="flex min-h-screen flex-col">
        <Header />
        <main className="flex-1 bg-muted/30 py-8">
          <div className="container mx-auto max-w-4xl px-4 text-center">
            <h1 className="text-2xl font-bold">Connexion requise</h1>
            <p className="mt-2 text-muted-foreground">Veuillez vous connecter pour accéder à votre profil.</p>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  const isPro = professionalForm.watch("isProfessionalSeller");

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 bg-muted/30 py-8">
        <div className="container mx-auto max-w-4xl px-4">
          <div className="mb-8">
            <h1 className="text-3xl font-bold" data-testid="text-page-title">Mon Profil</h1>
            <p className="text-muted-foreground">Gérez vos informations personnelles et paramètres de vendeur</p>
          </div>

          <Tabs defaultValue="profile" className="space-y-6">
            <TabsList className="grid w-full grid-cols-4 gap-2">
              <TabsTrigger value="profile" className="flex items-center gap-2" data-testid="tab-profile">
                <User className="h-4 w-4" />
                <span className="hidden sm:inline">Profil</span>
              </TabsTrigger>
              <TabsTrigger value="seller" className="flex items-center gap-2" data-testid="tab-seller">
                <Wallet className="h-4 w-4" />
                <span className="hidden sm:inline">Vendeur</span>
              </TabsTrigger>
              <TabsTrigger value="bank" className="flex items-center gap-2" data-testid="tab-bank">
                <CreditCard className="h-4 w-4" />
                <span className="hidden sm:inline">Bancaire</span>
              </TabsTrigger>
              <TabsTrigger value="professional" className="flex items-center gap-2" data-testid="tab-professional">
                <Building2 className="h-4 w-4" />
                <span className="hidden sm:inline">Pro</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="profile">
              <Card>
                <CardHeader>
                  <CardTitle>Informations personnelles</CardTitle>
                  <CardDescription>Mettez à jour vos coordonnées et informations de contact</CardDescription>
                </CardHeader>
                <CardContent>
                  <Form {...profileForm}>
                    <form onSubmit={profileForm.handleSubmit((data) => updateProfileMutation.mutate(data))} className="space-y-4">
                      <FormField
                        control={profileForm.control}
                        name="name"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Nom complet</FormLabel>
                            <FormControl>
                              <Input placeholder="Jean Dupont" {...field} data-testid="input-name" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={profileForm.control}
                        name="phone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Téléphone</FormLabel>
                            <FormControl>
                              <Input placeholder="+33 6 12 34 56 78" {...field} data-testid="input-phone" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={profileForm.control}
                        name="address"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Adresse</FormLabel>
                            <FormControl>
                              <Input placeholder="123 Rue de la Paix" {...field} data-testid="input-address" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={profileForm.control}
                          name="postalCode"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Code postal</FormLabel>
                              <FormControl>
                                <Input placeholder="75001" {...field} data-testid="input-postal-code" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />

                        <FormField
                          control={profileForm.control}
                          name="city"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Ville</FormLabel>
                              <FormControl>
                                <Input placeholder="Paris" {...field} data-testid="input-city" />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      <FormField
                        control={profileForm.control}
                        name="country"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Pays</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-country">
                                  <SelectValue placeholder="Sélectionnez un pays" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {EU_COUNTRIES.map((country) => (
                                  <SelectItem key={country.code} value={country.code}>
                                    {country.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <Button type="submit" disabled={updateProfileMutation.isPending} data-testid="button-save-profile">
                        {updateProfileMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Enregistrer
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="seller">
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <ShieldCheck className="h-5 w-5 text-primary" />
                      Vérification d'identité
                    </CardTitle>
                    <CardDescription>
                      Vérifiez votre identité pour gagner la confiance des acheteurs
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        {profile?.kycStatus === "verified" ? (
                          <>
                            <VerifiedBadge />
                            <span className="text-sm text-muted-foreground">
                              Votre identité est vérifiée
                            </span>
                          </>
                        ) : profile?.kycStatus === "pending" ? (
                          <Badge className="bg-amber-500/10 text-amber-600 border-amber-500/20">
                            Vérification en cours
                          </Badge>
                        ) : (
                          <span className="text-sm text-muted-foreground">
                            Vérifiez votre identité pour afficher un badge de confiance
                          </span>
                        )}
                      </div>
                      {profile?.kycStatus !== "verified" && (
                        <Link href="/settings/kyc">
                          <Button variant="outline" data-testid="button-go-kyc">
                            {profile?.kycStatus === "pending" ? "Voir le statut" : "Vérifier mon identité"}
                            <ArrowRight className="h-4 w-4 ml-2" />
                          </Button>
                        </Link>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Wallet className="h-5 w-5 text-primary" />
                      Configuration vendeur
                    </CardTitle>
                    <CardDescription>
                      Configurez votre compte vendeur pour recevoir des paiements
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <SellerOnboarding />
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="bank">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="h-5 w-5 text-primary" />
                    Coordonnées bancaires
                  </CardTitle>
                  <CardDescription>
                    Vos informations bancaires sont chiffrées de bout en bout (AES-256)
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  {profile?.bankDetails && (
                    <div className="mb-6 rounded-lg border bg-muted/50 p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm text-muted-foreground">IBAN enregistré</p>
                          <p className="font-mono text-lg">{profile.bankDetails.iban}</p>
                          <p className="text-sm text-muted-foreground">{profile.bankDetails.accountHolder}</p>
                        </div>
                        {profile.bankDetails.verified ? (
                          <Badge variant="secondary" className="gap-1">
                            <CheckCircle className="h-3 w-3" />
                            Vérifié
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="gap-1">
                            <XCircle className="h-3 w-3" />
                            Non vérifié
                          </Badge>
                        )}
                      </div>
                    </div>
                  )}

                  <Form {...bankForm}>
                    <form onSubmit={bankForm.handleSubmit((data) => updateBankDetailsMutation.mutate(data))} className="space-y-4">
                      <FormField
                        control={bankForm.control}
                        name="iban"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>IBAN</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="FR76 1234 5678 9012 3456 7890 123" 
                                {...field} 
                                className="font-mono"
                                data-testid="input-iban" 
                              />
                            </FormControl>
                            <FormDescription>Numéro de compte international</FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={bankForm.control}
                        name="bic"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>BIC / SWIFT (optionnel)</FormLabel>
                            <FormControl>
                              <Input 
                                placeholder="BNPAFRPP" 
                                {...field} 
                                className="font-mono"
                                data-testid="input-bic" 
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={bankForm.control}
                        name="accountHolder"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Titulaire du compte</FormLabel>
                            <FormControl>
                              <Input placeholder="Jean Dupont" {...field} data-testid="input-account-holder" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={bankForm.control}
                        name="bankCountry"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Pays de la banque</FormLabel>
                            <Select onValueChange={field.onChange} value={field.value}>
                              <FormControl>
                                <SelectTrigger data-testid="select-bank-country">
                                  <SelectValue placeholder="Sélectionnez" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {EU_COUNTRIES.map((country) => (
                                  <SelectItem key={country.code} value={country.code}>
                                    {country.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <Button type="submit" disabled={updateBankDetailsMutation.isPending} data-testid="button-save-bank">
                        {updateBankDetailsMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Enregistrer les coordonnées bancaires
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="professional">
              <Card>
                <CardHeader>
                  <CardTitle>Statut professionnel</CardTitle>
                  <CardDescription>
                    Activez le mode professionnel pour vendre en tant qu'entreprise
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <Form {...professionalForm}>
                    <form onSubmit={professionalForm.handleSubmit((data) => updateProfessionalMutation.mutate(data))} className="space-y-6">
                      <FormField
                        control={professionalForm.control}
                        name="isProfessionalSeller"
                        render={({ field }) => (
                          <FormItem className="flex items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">Vendeur professionnel</FormLabel>
                              <FormDescription>
                                Activez cette option si vous vendez en tant qu'entreprise
                              </FormDescription>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                                data-testid="switch-professional"
                              />
                            </FormControl>
                          </FormItem>
                        )}
                      />

                      {isPro && (
                        <div className="space-y-4 rounded-lg border p-4">
                          <FormField
                            control={professionalForm.control}
                            name="companyName"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Nom de l'entreprise</FormLabel>
                                <FormControl>
                                  <Input placeholder="Ma Société SAS" {...field} data-testid="input-company-name" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />

                          <div className="grid grid-cols-2 gap-4">
                            <FormField
                              control={professionalForm.control}
                              name="siret"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>SIRET</FormLabel>
                                  <FormControl>
                                    <Input placeholder="123 456 789 00012" {...field} data-testid="input-siret" />
                                  </FormControl>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />

                            <FormField
                              control={professionalForm.control}
                              name="legalStatus"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Statut juridique</FormLabel>
                                  <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl>
                                      <SelectTrigger data-testid="select-legal-status">
                                        <SelectValue placeholder="Sélectionnez" />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      <SelectItem value="auto-entrepreneur">Auto-entrepreneur</SelectItem>
                                      <SelectItem value="eurl">EURL</SelectItem>
                                      <SelectItem value="sarl">SARL</SelectItem>
                                      <SelectItem value="sas">SAS</SelectItem>
                                      <SelectItem value="sasu">SASU</SelectItem>
                                      <SelectItem value="sa">SA</SelectItem>
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>

                          <div className="grid grid-cols-3 gap-4">
                            <div className="col-span-2">
                              <FormField
                                control={professionalForm.control}
                                name="tvaNumber"
                                render={({ field }) => (
                                  <FormItem>
                                    <FormLabel className="flex items-center gap-2">
                                      Numéro de TVA intracommunautaire
                                      {profile?.tvaVerified && (
                                        <Badge variant="secondary" className="gap-1">
                                          <CheckCircle className="h-3 w-3" />
                                          Vérifié
                                        </Badge>
                                      )}
                                    </FormLabel>
                                    <div className="flex gap-2">
                                      <FormControl>
                                        <Input 
                                          placeholder="FR12345678901" 
                                          {...field} 
                                          className="font-mono"
                                          data-testid="input-tva-number" 
                                        />
                                      </FormControl>
                                      <Button 
                                        type="button" 
                                        variant="outline"
                                        onClick={() => field.value && verifyTvaMutation.mutate(field.value)}
                                        disabled={!field.value || tvaVerifying}
                                        data-testid="button-verify-tva"
                                      >
                                        {tvaVerifying ? <Loader2 className="h-4 w-4 animate-spin" /> : "Vérifier"}
                                      </Button>
                                    </div>
                                    <FormDescription>Format: XX suivi du numéro (ex: FR12345678901)</FormDescription>
                                    <FormMessage />
                                  </FormItem>
                                )}
                              />
                            </div>

                            <FormField
                              control={professionalForm.control}
                              name="tvaCountry"
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Pays TVA</FormLabel>
                                  <Select onValueChange={field.onChange} value={field.value}>
                                    <FormControl>
                                      <SelectTrigger data-testid="select-tva-country">
                                        <SelectValue placeholder="Pays" />
                                      </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                      {EU_COUNTRIES.map((country) => (
                                        <SelectItem key={country.code} value={country.code}>
                                          {country.code}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                        </div>
                      )}

                      <Button type="submit" disabled={updateProfessionalMutation.isPending} data-testid="button-save-professional">
                        {updateProfessionalMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Enregistrer le statut
                      </Button>
                    </form>
                  </Form>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </main>
      <Footer />
    </div>
  );
}
