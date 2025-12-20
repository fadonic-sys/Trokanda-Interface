import { useState, useEffect } from "react";
import { Link } from "wouter";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, ArrowRight, MessageCircle, FileText } from "lucide-react";
import { motion } from "framer-motion";
import { RatingPopup } from "@/components/RatingPopup";

export default function CheckoutSuccess() {
  const [showRatingPopup, setShowRatingPopup] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setShowRatingPopup(true);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex flex-1 items-center justify-center bg-muted/30 px-4 py-12">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="w-full max-w-lg"
        >
          <Card className="text-center">
            <CardContent className="space-y-6 p-8">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30"
              >
                <CheckCircle2 className="h-12 w-12 text-green-600 dark:text-green-400" />
              </motion.div>

              <div className="space-y-2">
                <h1 className="font-display text-3xl font-bold uppercase tracking-wide" data-testid="text-success-title">
                  Paiement Confirmé
                </h1>
                <p className="text-muted-foreground">
                  Votre achat a été enregistré avec succès. Le vendeur a été notifié et va procéder au transfert de la réservation.
                </p>
              </div>

              <div className="space-y-3 rounded-lg bg-muted p-4 text-left text-sm">
                <h3 className="font-semibold">Prochaines étapes :</h3>
                <ol className="list-inside list-decimal space-y-2 text-muted-foreground">
                  <li>Le vendeur va valider et transférer la réservation</li>
                  <li>Vous recevrez les documents par message</li>
                  <li>Confirmez la réception pour libérer les fonds</li>
                </ol>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:justify-center">
                <Link href="/dashboard?tab=transactions">
                  <Button className="w-full gap-2 sm:w-auto" data-testid="button-view-transactions">
                    <FileText className="h-4 w-4" />
                    Voir mes transactions
                  </Button>
                </Link>
                <Link href="/dashboard?tab=messages">
                  <Button variant="outline" className="w-full gap-2 sm:w-auto" data-testid="button-messages">
                    <MessageCircle className="h-4 w-4" />
                    Contacter le vendeur
                  </Button>
                </Link>
              </div>

              <div className="pt-4">
                <Link href="/" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
                  Retour à l'accueil
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <RatingPopup
          open={showRatingPopup}
          onOpenChange={setShowRatingPopup}
          type="purchase_completed"
          targetType="transaction"
        />
      </main>
      <Footer />
    </div>
  );
}
