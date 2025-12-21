import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Star, Send, Sparkles } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface RatingPopupProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  type: "listing_published" | "purchase_completed" | "transaction_completed";
  targetId?: string;
  targetType?: "listing" | "transaction" | "seller";
  onComplete?: () => void;
}

const typeConfig = {
  listing_published: {
    title: "Annonce publiée avec succès !",
    description: "Que pensez-vous de votre expérience de publication ?",
    placeholder: "Partagez votre avis sur le processus de création d'annonce...",
    successMessage: "Merci pour votre retour !",
  },
  purchase_completed: {
    title: "Achat confirmé !",
    description: "Comment évaluez-vous votre expérience d'achat ?",
    placeholder: "Partagez votre avis sur le processus d'achat...",
    successMessage: "Merci pour votre avis !",
  },
  transaction_completed: {
    title: "Transaction terminée !",
    description: "Évaluez cette transaction",
    placeholder: "Laissez un commentaire sur cette transaction...",
    successMessage: "Avis enregistré !",
  },
};

export function RatingPopup({
  open,
  onOpenChange,
  type,
  targetId,
  targetType,
  onComplete,
}: RatingPopupProps) {
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const { toast } = useToast();

  const config = typeConfig[type];

  const submitRatingMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/feedback", {
        type,
        rating,
        comment,
        targetId,
        targetType,
      });
      return response.json();
    },
    onSuccess: () => {
      setSubmitted(true);
      queryClient.invalidateQueries({ queryKey: ["/api/reviews"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/platform-reviews"] });
      setTimeout(() => {
        onOpenChange(false);
        onComplete?.();
        setSubmitted(false);
        setRating(0);
        setComment("");
      }, 2000);
    },
    onError: () => {
      toast({
        title: "Erreur",
        description: "Impossible d'enregistrer votre avis. Réessayez plus tard.",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    if (rating === 0) {
      toast({
        title: "Note requise",
        description: "Veuillez sélectionner une note avant de soumettre.",
        variant: "destructive",
      });
      return;
    }
    submitRatingMutation.mutate();
  };

  const handleSkip = () => {
    onOpenChange(false);
    onComplete?.();
  };

  const displayRating = hoveredRating || rating;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <AnimatePresence mode="wait">
          {!submitted ? (
            <motion.div
              key="form"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              <DialogHeader className="text-center">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.1, type: "spring", stiffness: 200 }}
                  className="mx-auto mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10"
                >
                  <Sparkles className="h-7 w-7 text-primary" />
                </motion.div>
                <DialogTitle className="text-xl" data-testid="text-rating-title">
                  {config.title}
                </DialogTitle>
                <DialogDescription>
                  {config.description}
                </DialogDescription>
              </DialogHeader>

              <div className="flex flex-col items-center gap-4">
                <div 
                  className="flex gap-1"
                  role="group"
                  aria-label="Notation par étoiles"
                >
                  {[1, 2, 3, 4, 5].map((star) => (
                    <motion.button
                      key={star}
                      type="button"
                      whileHover={{ scale: 1.15 }}
                      whileTap={{ scale: 0.95 }}
                      className="rounded-md p-1 focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                      onMouseEnter={() => setHoveredRating(star)}
                      onMouseLeave={() => setHoveredRating(0)}
                      onClick={() => setRating(star)}
                      data-testid={`button-star-${star}`}
                      aria-label={`${star} étoile${star > 1 ? "s" : ""}`}
                    >
                      <Star
                        className={`h-10 w-10 transition-colors duration-150 ${
                          star <= displayRating
                            ? "fill-amber-400 text-amber-400"
                            : "fill-muted text-muted-foreground/30"
                        }`}
                      />
                    </motion.button>
                  ))}
                </div>

                <p className="text-sm text-muted-foreground">
                  {displayRating === 0 && "Cliquez pour noter"}
                  {displayRating === 1 && "Très insatisfait"}
                  {displayRating === 2 && "Insatisfait"}
                  {displayRating === 3 && "Correct"}
                  {displayRating === 4 && "Satisfait"}
                  {displayRating === 5 && "Excellent !"}
                </p>
              </div>

              <Textarea
                placeholder={config.placeholder}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="min-h-[100px] resize-none"
                data-testid="input-rating-comment"
              />

              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <Button
                  variant="ghost"
                  onClick={handleSkip}
                  className="order-2 sm:order-1"
                  data-testid="button-skip-rating"
                >
                  Passer
                </Button>
                <Button
                  onClick={handleSubmit}
                  disabled={submitRatingMutation.isPending}
                  className="order-1 gap-2 sm:order-2"
                  data-testid="button-submit-rating"
                >
                  <Send className="h-4 w-4" />
                  {submitRatingMutation.isPending ? "Envoi..." : "Envoyer mon avis"}
                </Button>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center gap-4 py-8"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 10 }}
                className="flex h-20 w-20 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/30"
              >
                <Star className="h-10 w-10 fill-amber-400 text-amber-400" />
              </motion.div>
              <div className="text-center">
                <h3 className="text-xl font-semibold" data-testid="text-rating-success">
                  {config.successMessage}
                </h3>
                <p className="mt-1 text-muted-foreground">
                  Votre avis nous aide à améliorer TROKANDA
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}
