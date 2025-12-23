import { Bell, BellOff, Loader2, AlertCircle, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { usePushNotifications } from '@/hooks/use-push-notifications';

interface PushNotificationToggleProps {
  variant?: 'switch' | 'button' | 'card';
  showDescription?: boolean;
}

export function PushNotificationToggle({ 
  variant = 'switch',
  showDescription = true,
}: PushNotificationToggleProps) {
  const {
    isSupported,
    permission,
    isSubscribed,
    isLoading,
    error,
    subscribe,
    unsubscribe,
  } = usePushNotifications();

  const handleToggle = async () => {
    if (isSubscribed) {
      await unsubscribe();
    } else {
      await subscribe();
    }
  };

  if (!isSupported) {
    if (variant === 'card') {
      return (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BellOff className="h-5 w-5 text-muted-foreground" />
              Notifications
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Les notifications push ne sont pas supportées sur ce navigateur.
            </p>
          </CardContent>
        </Card>
      );
    }
    return null;
  }

  if (permission === 'denied') {
    if (variant === 'card') {
      return (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BellOff className="h-5 w-5 text-destructive" />
              Notifications bloquées
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Les notifications ont été bloquées. Veuillez les autoriser dans les paramètres de votre navigateur.
              </AlertDescription>
            </Alert>
          </CardContent>
        </Card>
      );
    }
    return (
      <div className="flex items-center gap-2 text-sm text-destructive">
        <BellOff className="h-4 w-4" />
        <span>Notifications bloquées</span>
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Bell className="h-5 w-5" />
            Notifications Push
          </CardTitle>
          <CardDescription>
            Recevez des alertes en temps réel pour les messages, transactions et mises à jour importantes.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="push-toggle" className="flex items-center gap-2">
              {isSubscribed ? (
                <>
                  <Check className="h-4 w-4 text-green-500" />
                  Notifications activées
                </>
              ) : (
                'Activer les notifications'
              )}
            </Label>
            <Switch
              id="push-toggle"
              checked={isSubscribed}
              onCheckedChange={handleToggle}
              disabled={isLoading}
              data-testid="switch-push-notifications"
            />
          </div>
          
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    );
  }

  if (variant === 'button') {
    return (
      <Button
        variant={isSubscribed ? 'secondary' : 'default'}
        onClick={handleToggle}
        disabled={isLoading}
        className="gap-2"
        data-testid="button-push-notifications"
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : isSubscribed ? (
          <Bell className="h-4 w-4" />
        ) : (
          <BellOff className="h-4 w-4" />
        )}
        {isSubscribed ? 'Notifications activées' : 'Activer les notifications'}
      </Button>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <Switch
        id="push-toggle"
        checked={isSubscribed}
        onCheckedChange={handleToggle}
        disabled={isLoading}
        data-testid="switch-push-notifications"
      />
      <Label htmlFor="push-toggle" className="flex items-center gap-2 cursor-pointer">
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : isSubscribed ? (
          <Bell className="h-4 w-4 text-primary" />
        ) : (
          <BellOff className="h-4 w-4 text-muted-foreground" />
        )}
        {showDescription && (
          <span className="text-sm">
            {isSubscribed ? 'Notifications activées' : 'Activer les notifications'}
          </span>
        )}
      </Label>
    </div>
  );
}
