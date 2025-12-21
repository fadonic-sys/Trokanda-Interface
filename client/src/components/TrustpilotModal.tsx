import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import { Star, ThumbsUp, MessageSquare, Plane, Hotel, Sparkles, ArrowRight } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Link } from "wouter";

interface ReviewData {
  id: string;
  rating: string;
  comment?: string | null;
  reply?: string | null;
  replyAt?: Date | null;
  createdAt: Date;
  reviewer: {
    id: string;
    name: string;
    avatarUrl?: string | null;
  } | null;
  reviewee: {
    id: string;
    name: string;
    avatarUrl?: string | null;
  } | null;
  listing: {
    id: string;
    title: string;
    destination: string;
    type: string;
  } | null;
}

interface ReviewStats {
  averageRating: number;
  totalReviews: number;
  ratingBreakdown: Record<number, number>;
}

function StarRating({ rating, size = "sm" }: { rating: number; size?: "sm" | "md" | "lg" }) {
  const sizeClass = size === "lg" ? "h-6 w-6" : size === "md" ? "h-5 w-5" : "h-4 w-4";
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`${sizeClass} ${
            star <= rating
              ? "fill-amber-400 text-amber-400"
              : "fill-muted text-muted"
          }`}
        />
      ))}
    </div>
  );
}

function RatingBar({ rating, count, total }: { rating: number; count: number; total: number }) {
  const percentage = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="w-3 text-muted-foreground">{rating}</span>
      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
      <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
        <div
          className="h-full bg-amber-400 rounded-full transition-all"
          style={{ width: `${percentage}%` }}
        />
      </div>
      <span className="w-8 text-right text-muted-foreground">{count}</span>
    </div>
  );
}

function ReviewCard({ review }: { review: ReviewData }) {
  const rating = parseInt(review.rating) || 0;
  const typeIcon = review.listing?.type === "flight" ? Plane : 
                   review.listing?.type === "hotel" ? Hotel : Sparkles;
  const TypeIcon = typeIcon;

  return (
    <div className="border-b border-border pb-4 last:border-0 last:pb-0">
      <div className="flex items-start gap-3">
        <Avatar className="h-10 w-10 border border-border">
          <AvatarImage src={review.reviewer?.avatarUrl || undefined} />
          <AvatarFallback className="text-xs">
            {review.reviewer?.name?.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase() || "?"}
          </AvatarFallback>
        </Avatar>
        
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-medium text-sm">
              {review.reviewer?.name || "Utilisateur anonyme"}
            </span>
            <StarRating rating={rating} />
          </div>
          
          <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
            <span>{format(new Date(review.createdAt), "d MMMM yyyy", { locale: fr })}</span>
            {review.listing && (
              <>
                <span>-</span>
                <div className="flex items-center gap-1">
                  <TypeIcon className="h-3 w-3" />
                  <span className="truncate max-w-[150px]">{review.listing.destination}</span>
                </div>
              </>
            )}
          </div>
          
          {review.comment && (
            <p className="mt-2 text-sm text-foreground/90">{review.comment}</p>
          )}
          
          {review.reply && (
            <div className="mt-3 ml-4 pl-3 border-l-2 border-primary/30 bg-muted/30 rounded-r-md p-2">
              <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                <MessageSquare className="h-3 w-3" />
                <span>Réponse de {review.reviewee?.name || "le vendeur"}</span>
              </div>
              <p className="text-sm text-foreground/80">{review.reply}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function TrustpilotModal() {
  const [open, setOpen] = useState(false);

  const { data, isLoading } = useQuery<{
    reviews: ReviewData[];
    total: number;
    stats: ReviewStats;
  }>({
    queryKey: ["/api/platform-reviews"],
    enabled: open,
  });

  const stats = data?.stats;
  const reviews = data?.reviews || [];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <button
          className="text-xs text-muted-foreground transition-colors hover:text-foreground cursor-pointer"
          data-testid="link-trustpilot"
        >
          Avis clients
        </button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-4 border-b border-border">
          <DialogTitle className="flex items-center gap-2 text-xl">
            <ThumbsUp className="h-5 w-5 text-primary" />
            Avis de la communauté TROKANDA
          </DialogTitle>
          <DialogDescription>
            Découvrez ce que nos utilisateurs pensent de leurs échanges sur la plateforme
          </DialogDescription>
        </DialogHeader>

        <ScrollArea className="max-h-[calc(85vh-120px)]">
          <div className="p-6 space-y-6">
            {isLoading ? (
              <>
                <div className="flex items-center gap-6 p-4 bg-muted/30 rounded-lg">
                  <Skeleton className="h-20 w-20 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-6 w-32" />
                    <Skeleton className="h-4 w-24" />
                    <div className="space-y-1">
                      {[5, 4, 3, 2, 1].map((r) => (
                        <Skeleton key={r} className="h-2 w-full" />
                      ))}
                    </div>
                  </div>
                </div>
                {[1, 2, 3].map((i) => (
                  <div key={i} className="space-y-3 border-b border-border pb-4">
                    <div className="flex items-center gap-3">
                      <Skeleton className="h-10 w-10 rounded-full" />
                      <div className="space-y-2">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-20" />
                      </div>
                    </div>
                    <Skeleton className="h-16 w-full" />
                  </div>
                ))}
              </>
            ) : (
              <>
                {stats && stats.totalReviews > 0 ? (
                  <div className="flex flex-col sm:flex-row items-center gap-6 p-4 bg-muted/30 rounded-lg">
                    <div className="text-center">
                      <div className="text-4xl font-bold text-foreground">
                        {stats.averageRating.toFixed(1)}
                      </div>
                      <StarRating rating={Math.round(stats.averageRating)} size="md" />
                      <div className="text-sm text-muted-foreground mt-1">
                        {stats.totalReviews} avis
                      </div>
                    </div>
                    
                    <div className="flex-1 w-full space-y-1">
                      {[5, 4, 3, 2, 1].map((r) => (
                        <RatingBar
                          key={r}
                          rating={r}
                          count={stats.ratingBreakdown[r] || 0}
                          total={stats.totalReviews}
                        />
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <ThumbsUp className="h-12 w-12 mx-auto mb-3 opacity-30" />
                    <p>Aucun avis pour le moment</p>
                    <p className="text-sm mt-1">Soyez le premier à partager votre expérience !</p>
                  </div>
                )}

                {reviews.length > 0 && (
                  <div className="space-y-4">
                    <h3 className="font-medium text-sm text-muted-foreground uppercase tracking-wide">
                      Derniers avis ({reviews.length})
                    </h3>
                    {reviews.map((review) => (
                      <ReviewCard key={review.id} review={review} />
                    ))}
                  </div>
                )}

                <div className="pt-4 border-t border-border">
                  <Link href="/search">
                    <Button variant="outline" className="w-full gap-2" onClick={() => setOpen(false)} data-testid="button-explore-listings">
                      Explorer les annonces
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </div>
              </>
            )}
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
}
