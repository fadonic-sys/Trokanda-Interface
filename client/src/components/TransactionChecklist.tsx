import { CheckCircle2, Circle, ArrowRight, Clock, Upload, Download, Shield, MessageSquare, AlertTriangle, Star } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

type ChecklistStep = {
  id: string;
  title: string;
  description: string;
  completed: boolean;
  current: boolean;
  icon: any;
  action?: {
    label: string;
    onClick?: () => void;
    disabled?: boolean;
    isPending?: boolean;
  };
};

type TransactionChecklistProps = {
  status: string;
  isSeller: boolean;
  hasDocument: boolean;
  onDeclareTransfer?: () => void;
  onConfirmReceipt?: () => void;
  onUploadDocument?: () => void;
  onDownloadDocument?: () => void;
  onContactOther?: () => void;
  onOpenDispute?: () => void;
  declareTransferPending?: boolean;
  confirmReceiptPending?: boolean;
  uploadPending?: boolean;
};

export function TransactionChecklist({
  status,
  isSeller,
  hasDocument,
  onDeclareTransfer,
  onConfirmReceipt,
  onUploadDocument,
  onDownloadDocument,
  onContactOther,
  onOpenDispute,
  declareTransferPending,
  confirmReceiptPending,
  uploadPending,
}: TransactionChecklistProps) {
  const isPaymentComplete = ["escrowed", "transfer_declared", "receipt_confirmed", "validated", "completed"].includes(status);
  const isTransferDeclared = ["transfer_declared", "receipt_confirmed", "validated", "completed"].includes(status);
  const isReceiptConfirmed = ["receipt_confirmed", "completed"].includes(status);
  const isCompleted = status === "completed";
  const isDisputed = status === "disputed";
  const isCancelled = status === "cancelled" || status === "refunded";

  const getSellerSteps = (): ChecklistStep[] => [
    {
      id: "payment",
      title: "Paiement reçu",
      description: isPaymentComplete 
        ? "L'acheteur a effectué le paiement. Les fonds sont sécurisés." 
        : "En attente du paiement de l'acheteur.",
      completed: isPaymentComplete,
      current: !isPaymentComplete && status === "pending",
      icon: Shield,
    },
    {
      id: "upload",
      title: "Envoyer les documents",
      description: hasDocument 
        ? "Documents de réservation envoyés." 
        : "Téléchargez les documents de réservation (billets, confirmation, etc.).",
      completed: hasDocument,
      current: isPaymentComplete && !hasDocument,
      icon: Upload,
      action: !hasDocument && isPaymentComplete && !isCompleted ? {
        label: "Envoyer le document",
        onClick: onUploadDocument,
        isPending: uploadPending,
      } : undefined,
    },
    {
      id: "declare",
      title: "Déclarer le transfert",
      description: isTransferDeclared 
        ? "Transfert déclaré. En attente de confirmation de l'acheteur." 
        : hasDocument 
          ? "Confirmez que vous avez transféré la réservation à l'acheteur."
          : "Envoyez d'abord les documents avant de déclarer le transfert.",
      completed: isTransferDeclared,
      current: isPaymentComplete && hasDocument && !isTransferDeclared,
      icon: ArrowRight,
      action: !isTransferDeclared && hasDocument && isPaymentComplete && !isCompleted ? {
        label: "Déclarer le transfert",
        onClick: onDeclareTransfer,
        isPending: declareTransferPending,
      } : undefined,
    },
    {
      id: "confirmation",
      title: "Confirmation de l'acheteur",
      description: isReceiptConfirmed 
        ? "L'acheteur a confirmé la réception." 
        : "L'acheteur doit confirmer qu'il a bien reçu la réservation.",
      completed: isReceiptConfirmed,
      current: isTransferDeclared && !isReceiptConfirmed,
      icon: CheckCircle2,
    },
    {
      id: "funds",
      title: "Fonds libérés",
      description: isCompleted 
        ? "Les fonds ont été versés sur votre compte." 
        : "Les fonds seront libérés après confirmation de l'acheteur.",
      completed: isCompleted,
      current: isReceiptConfirmed && !isCompleted,
      icon: Star,
    },
  ];

  const getBuyerSteps = (): ChecklistStep[] => [
    {
      id: "payment",
      title: "Paiement effectué",
      description: isPaymentComplete 
        ? "Votre paiement a été reçu. Les fonds sont sécurisés jusqu'à la fin de la transaction." 
        : "Finalisez votre paiement pour commencer la transaction.",
      completed: isPaymentComplete,
      current: !isPaymentComplete && status === "pending",
      icon: Shield,
    },
    {
      id: "wait_transfer",
      title: "Transfert du vendeur",
      description: isTransferDeclared 
        ? "Le vendeur a déclaré avoir effectué le transfert." 
        : "Le vendeur va transférer la réservation et envoyer les documents.",
      completed: isTransferDeclared,
      current: isPaymentComplete && !isTransferDeclared,
      icon: Clock,
    },
    {
      id: "download",
      title: "Récupérer les documents",
      description: hasDocument 
        ? "Les documents sont disponibles. Vérifiez-les attentivement avant de confirmer." 
        : isTransferDeclared 
          ? "Le vendeur n'a pas encore envoyé les documents. Contactez-le si nécessaire."
          : "Les documents seront disponibles une fois envoyés par le vendeur.",
      completed: hasDocument && isTransferDeclared,
      current: isTransferDeclared && !isReceiptConfirmed,
      icon: Download,
      action: hasDocument ? {
        label: "Télécharger",
        onClick: onDownloadDocument,
      } : undefined,
    },
    {
      id: "confirm",
      title: "Confirmer la réception",
      description: isReceiptConfirmed 
        ? "Vous avez confirmé la réception de la réservation." 
        : "Une fois les documents vérifiés, confirmez la réception pour finaliser.",
      completed: isReceiptConfirmed,
      current: isTransferDeclared && !isReceiptConfirmed,
      icon: CheckCircle2,
      action: isTransferDeclared && !isReceiptConfirmed && !isCompleted ? {
        label: "Confirmer la réception",
        onClick: onConfirmReceipt,
        isPending: confirmReceiptPending,
      } : undefined,
    },
    {
      id: "complete",
      title: "Transaction terminée",
      description: isCompleted 
        ? "La transaction est finalisée. Bon voyage !" 
        : "La transaction sera finalisée après votre confirmation.",
      completed: isCompleted,
      current: isReceiptConfirmed && !isCompleted,
      icon: Star,
    },
  ];

  const steps = isSeller ? getSellerSteps() : getBuyerSteps();
  const completedSteps = steps.filter(s => s.completed).length;
  const progress = (completedSteps / steps.length) * 100;
  const currentStep = steps.find(s => s.current);

  if (isCancelled) {
    return (
      <Card className="border-destructive/50">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Transaction annulée
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {status === "refunded" 
              ? "Cette transaction a été remboursée." 
              : "Cette transaction a été annulée."}
          </p>
        </CardContent>
      </Card>
    );
  }

  if (isDisputed) {
    return (
      <Card className="border-yellow-500/50">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-lg">
            <AlertTriangle className="h-5 w-5 text-yellow-500" />
            Litige en cours
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Un litige a été ouvert sur cette transaction. Notre équipe examine le dossier.
          </p>
          <Button variant="outline" size="sm" onClick={onContactOther}>
            <MessageSquare className="h-4 w-4 mr-2" />
            Contacter {isSeller ? "l'acheteur" : "le vendeur"}
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-4">
          <CardTitle className="text-lg">
            {isSeller ? "Vos actions vendeur" : "Vos actions acheteur"}
          </CardTitle>
          <Badge variant="outline" className="font-normal">
            {completedSteps}/{steps.length} étapes
          </Badge>
        </div>
        <Progress value={progress} className="h-2 mt-2" />
      </CardHeader>
      <CardContent className="space-y-1">
        {steps.map((step, index) => {
          const StepIcon = step.icon;
          const isLast = index === steps.length - 1;
          
          return (
            <div key={step.id} className="relative">
              <div className={`flex gap-3 p-3 rounded-lg transition-colors ${
                step.current ? "bg-primary/5 border border-primary/20" : ""
              }`}>
                <div className="flex flex-col items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${
                    step.completed 
                      ? "bg-primary text-primary-foreground" 
                      : step.current 
                        ? "bg-primary/20 text-primary border-2 border-primary" 
                        : "bg-muted text-muted-foreground"
                  }`}>
                    {step.completed ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <StepIcon className="h-4 w-4" />
                    )}
                  </div>
                  {!isLast && (
                    <div className={`w-0.5 h-full min-h-[20px] mt-1 ${
                      step.completed ? "bg-primary" : "bg-muted"
                    }`} />
                  )}
                </div>
                <div className="flex-1 min-w-0 pb-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className={`font-medium text-sm ${
                      step.completed ? "text-foreground" : step.current ? "text-foreground" : "text-muted-foreground"
                    }`}>
                      {step.title}
                    </h4>
                    {step.current && (
                      <Badge variant="default" className="text-xs">
                        Action requise
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {step.description}
                  </p>
                  {step.action && step.current && (
                    <Button
                      size="sm"
                      className="mt-2"
                      onClick={step.action.onClick}
                      disabled={step.action.disabled || step.action.isPending}
                      data-testid={`button-action-${step.id}`}
                    >
                      {step.action.isPending ? "Chargement..." : step.action.label}
                    </Button>
                  )}
                  {step.action && !step.current && step.completed && step.id === "download" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="mt-2"
                      onClick={step.action.onClick}
                      data-testid={`button-download-doc`}
                    >
                      {step.action.label}
                    </Button>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {!isCompleted && isPaymentComplete && (
          <div className="pt-4 border-t mt-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <Button variant="ghost" size="sm" onClick={onContactOther} data-testid="button-contact-other">
                <MessageSquare className="h-4 w-4 mr-2" />
                Contacter {isSeller ? "l'acheteur" : "le vendeur"}
              </Button>
              {!isSeller && isTransferDeclared && !isReceiptConfirmed && (
                <Button variant="ghost" size="sm" onClick={onOpenDispute} className="text-destructive" data-testid="button-open-dispute-checklist">
                  <AlertTriangle className="h-4 w-4 mr-2" />
                  Signaler un problème
                </Button>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
