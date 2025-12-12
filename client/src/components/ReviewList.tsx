import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Star, MessageCircle, Flag, ChevronRight, User } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";

interface ReviewListProps {
  userId: string;
  showStats?: boolean;
  limit?: number;
}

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
  listing: {
    id: string;
    title: string;
    destination: string;
  } | null;
}

interface ReviewStats {
  averageRating: number;
  totalReviews: number;
  ratingBreakdown: Record<number, number>;
}

function StarRating({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={`h-4 w-4 ${
            star <= rating
              ? "fill-amber-400 text-amber-400"
              : "fill-muted text-muted"
          }`}
        />
      ))}
    </div>
  );
}

function RatingBadge({ rating, size = "default" }: { rating: number; size?: "default" | "lg" }) {
  const bgColor = rating >= 4.5 ? "bg-green-100 dark:bg-green-900" :
                  rating >= 3.5 ? "bg-blue-100 dark:bg-blue-900" :
                  rating >= 2.5 ? "bg-amber-100 dark:bg-amber-900" :
                  "bg-red-100 dark:bg-red-900";
  
  const textColor = rating >= 4.5 ? "text-green-800 dark:text-green-100" :
                    rating >= 3.5 ? "text-blue-800 dark:text-blue-100" :
                    rating >= 2.5 ? "text-amber-800 dark:text-amber-100" :
                    "text-red-800 dark:text-red-100";

  return (
    <Badge variant="secondary" className={`${bgColor} ${textColor} ${size === "lg" ? "text-lg px-3 py-1" : ""}`}>
      <Star className={`${size === "lg" ? "h-5 w-5" : "h-3 w-3"} mr-1 fill-current`} />
      {rating.toFixed(1)}
    </Badge>
  );
}

export default function ReviewList({ userId, showStats = true, limit = 10 }: ReviewListProps) {
  const { data, isLoading } = useQuery<{
    reviews: ReviewData[];
    total: number;
    stats: ReviewStats;
  }>({
    queryKey: ["/api/users", userId, "reviews", { limit }],
    enabled: !!userId,
  });

  if (isLoading) {
    return (
      <Card data-testid="card-review-list-loading">
        <CardHeader>
          <Skeleton className="h-6 w-32" />
        </CardHeader>
        <CardContent className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ))}
        </CardContent>
      </Card>
    );
  }

  const reviews = data?.reviews || [];
  const stats = data?.stats;
  const total = data?.total || 0;

  return (
    <Card data-testid="card-review-list">
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2">
            <MessageCircle className="h-5 w-5" />
            Avis ({total})
          </span>
          {stats && stats.totalReviews > 0 && (
            <RatingBadge rating={stats.averageRating} size="lg" />
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {showStats && stats && stats.totalReviews > 0 && (
          <div className="space-y-3 p-4 bg-muted/50 rounded-md">
            <div className="text-center mb-4">
              <p className="text-4xl font-bold">{stats.averageRating.toFixed(1)}</p>
              <StarRating rating={Math.round(stats.averageRating)} />
              <p className="text-sm text-muted-foreground mt-1">
                Basé sur {stats.totalReviews} avis
              </p>
            </div>
            <div className="space-y-2">
              {[5, 4, 3, 2, 1].map((rating) => {
                const count = stats.ratingBreakdown[rating] || 0;
                const percentage = stats.totalReviews > 0 
                  ? (count / stats.totalReviews) * 100 
                  : 0;
                return (
                  <div key={rating} className="flex items-center gap-2">
                    <span className="text-sm w-3">{rating}</span>
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    <Progress value={percentage} className="flex-1 h-2" />
                    <span className="text-sm text-muted-foreground w-8 text-right">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {reviews.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <MessageCircle className="h-10 w-10 mx-auto mb-3 opacity-50" />
            <p>Aucun avis pour le moment</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviews.map((review) => (
              <div
                key={review.id}
                className="p-4 border rounded-md space-y-3"
                data-testid={`review-item-${review.id}`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-10 w-10">
                      <AvatarImage src={review.reviewer?.avatarUrl || ""} />
                      <AvatarFallback>
                        <User className="h-4 w-4" />
                      </AvatarFallback>
                    </Avatar>
                    <div>
                      <p className="font-medium">
                        {review.reviewer?.name || "Utilisateur"}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {formatDistanceToNow(new Date(review.createdAt), {
                          addSuffix: true,
                          locale: fr,
                        })}
                      </p>
                    </div>
                  </div>
                  <StarRating rating={parseInt(review.rating) || 0} />
                </div>

                {review.listing && (
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <ChevronRight className="h-3 w-3" />
                    {review.listing.title} - {review.listing.destination}
                  </div>
                )}

                {review.comment && (
                  <p className="text-sm">{review.comment}</p>
                )}

                {review.reply && (
                  <div className="ml-6 p-3 bg-muted rounded-md border-l-2 border-primary">
                    <p className="text-xs font-medium text-muted-foreground mb-1">
                      Réponse du vendeur
                    </p>
                    <p className="text-sm">{review.reply}</p>
                  </div>
                )}
              </div>
            ))}

            {total > reviews.length && (
              <div className="text-center">
                <Button variant="outline" data-testid="button-load-more-reviews">
                  Voir tous les avis ({total})
                </Button>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export { StarRating, RatingBadge };
