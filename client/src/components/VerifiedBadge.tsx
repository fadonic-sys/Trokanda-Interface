import { Badge } from "@/components/ui/badge";
import { ShieldCheck } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface VerifiedBadgeProps {
  size?: "sm" | "default";
  showLabel?: boolean;
  className?: string;
}

export function VerifiedBadge({ size = "default", showLabel = true, className = "" }: VerifiedBadgeProps) {
  const iconSize = size === "sm" ? "h-3 w-3" : "h-4 w-4";
  
  const badge = (
    <Badge 
      className={`bg-green-500/10 text-green-600 border-green-500/20 no-default-hover-elevate no-default-active-elevate ${className}`}
      data-testid="badge-verified"
    >
      <ShieldCheck className={`${iconSize} ${showLabel ? "mr-1" : ""}`} />
      {showLabel && (size === "sm" ? "Vérifié" : "Identité vérifiée")}
    </Badge>
  );

  if (!showLabel) {
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          {badge}
        </TooltipTrigger>
        <TooltipContent>
          <p>Identité vérifiée</p>
        </TooltipContent>
      </Tooltip>
    );
  }

  return badge;
}
