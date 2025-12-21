import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { Star, Send } from "lucide-react";

interface ReviewFormProps {
  transactionId: string;
  onSuccess?: () => void;
}

export default function ReviewForm({ transactionId, onSuccess }: ReviewFormProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");

  const { data: canReviewData, isLoading: checkingEligibility } = useQuery<{
    canReview: boolean;
    reason?: string;
  }>({
    queryKey: ["/api/transactions", transactionId, "can-review"],
    enabled: !!transactionId,
  });

  const submitMutation = useMutation({
    mutationFn: async (data: { transactionId: string; rating: number; comment?: string }) => {
      const response = await apiRequest("POST", "/api/reviews", data);
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Merci pour votre avis",
        description: "Votre évaluation a été enregistrée",
      });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions", transactionId] });
      queryClient.invalidateQueries({ queryKey: ["/api/transactions", transactionId, "can-review"] });
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      queryClient.invalidateQueries({ queryKey: ["/api/reviews"] });
      queryClient.invalidateQueries({ queryKey: ["/api/platform-reviews"] });
      onSuccess?.();
    },
    onError: (error: Error) => {
      toast({
        title: "Erreur",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  async function handleSubmit() {
    if (rating < 1) {
      toast({
        title: "Note requise",
        description: "Veuillez sélectionner une note de 1 à 5 étoiles",
        variant: "destructive",
      });
      return;
    }

    await submitMutation.mutateAsync({
      transactionId,
      rating,
      comment: comment.trim() || undefined,
    });
  }

  if (checkingEligibility) {
    return null;
  }

  if (!canReviewData?.canReview) {
    return null;
  }

  const displayRating = hoverRating || rating;

  return (
    <Card data-testid="card-review-form">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Star className="h-5 w-5" />
          Évaluez cette transaction
        </CardTitle>
        <CardDescription>
          Partagez votre expérience pour aider les autres utilisateurs
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label>Votre note</Label>
          <div className="flex items-center gap-1">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                className="p-1 transition-transform hover:scale-110 focus:outline-none"
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                onClick={() => setRating(star)}
                data-testid={`button-star-${star}`}
              >
                <Star
                  className={`h-8 w-8 ${
                    star <= displayRating
                      ? "fill-amber-400 text-amber-400"
                      : "fill-muted text-muted-foreground"
                  }`}
                />
              </button>
            ))}
            {rating > 0 && (
              <span className="ml-2 text-lg font-medium">
                {rating === 5 ? "Excellent" :
                 rating === 4 ? "Très bien" :
                 rating === 3 ? "Bien" :
                 rating === 2 ? "Passable" :
                 "Décevant"}
              </span>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="review-comment">Commentaire (optionnel)</Label>
          <Textarea
            id="review-comment"
            placeholder="Décrivez votre expérience avec ce vendeur/acheteur..."
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={4}
            maxLength={1000}
            className="resize-none"
            data-testid="input-review-comment"
          />
          <p className="text-xs text-muted-foreground text-right">
            {comment.length}/1000 caractères
          </p>
        </div>

        <Button
          onClick={handleSubmit}
          disabled={rating < 1 || submitMutation.isPending}
          className="w-full"
          data-testid="button-submit-review"
        >
          <Send className="h-4 w-4 mr-2" />
          {submitMutation.isPending ? "Envoi en cours..." : "Envoyer mon avis"}
        </Button>
      </CardContent>
    </Card>
  );
}
