# TROKANDA - Patterns & Conventions

> Ce fichier documente tous les patterns de design et de code utilisés dans TROKANDA.  
> Il doit être consulté à chaque modification pour maintenir la cohérence du projet.

---

## 1. Identité & Vision

### Taglines (selon le thème)
- **Dark mode**: "Ta réservation mérite mieux que la poubelle. Ne la gâche pas, Trok-la !"
- **Light mode**: "Parce que payer pour rien, c'est du gâchis. Libère ta réservation !"

### Business Model
- Commission plateforme: 20%
- Frais vendeur: 5%
- Frais acheteur: 5%
- **Total marge plateforme: 30%**
- **Vendeur reçoit: 75% du prix**

### UX Principle
> L'utilisateur doit comprendre chaque offre en moins d'1 seconde.  
> Titres courts et émotionnels, prix visuellement dominants.

---

## 2. Système de Couleurs

### Palette Principale

| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| `primary` | `hsl(172 55% 38%)` | `hsl(174 65% 50%)` | CTAs, prix, badges |
| `background` | `hsl(40 30% 98%)` | `hsl(220 20% 6%)` | Fond de page |
| `card` | `#FFFFFF` | `hsl(220 18% 9%)` | Cartes |
| `accent` | `hsl(28 92% 52%)` | `hsl(174 65% 50%)` | CTAs spéciaux |

### Couleurs Sémantiques

| Couleur | Usage |
|---------|-------|
| `success` (vert) | États complétés, confirmations |
| `warning` (orange) | États en attente, alertes |
| `destructive` (rouge) | Erreurs, suppressions, litiges |

### Action Phrases (HeroSection)
- **Dark mode**: `text-amber-400` avec glow effet
- **Light mode**: `text-orange-400` avec glow effet
- Ces couleurs chaudes apportent de l'énergie et du contraste

---

## 3. Typographie

### Polices
```css
--font-sans: 'Inter', 'DM Sans', system-ui, sans-serif;
```

### Règles Strictes
- **JAMAIS de texte en MAJUSCULES** (pas de `uppercase`)
- Titres en sentence case
- Prix en gras avec classe `price-display` (teal, bold)
- Hiérarchie claire: H1 large/bold → H2 distinct → titres cartes medium

### Échelle Typographique

| Style | Taille | Poids | Usage |
|-------|--------|-------|-------|
| Display XL | 3.5rem | 700 | Hero headlines |
| Display LG | 2.75rem | 700 | Titres de page |
| Body MD | 1rem | 400 | Texte par défaut |
| Body SM | 0.875rem | 400 | Métadonnées |
| Caption | 0.75rem | 400 | Fine print |

---

## 4. Composants UI

### Règles Générales
- Utiliser les composants Shadcn existants (`@/components/ui/`)
- **Ne JAMAIS** réimplémenter Button, Card, Badge, etc.
- **Ne JAMAIS** ajouter `hover:bg-*` sur Button/Badge (déjà géré)
- Utiliser `hover-elevate` et `active-elevate-2` pour autres éléments

### Boutons

```tsx
// Icon button
<Button size="icon" variant="ghost">
  <Icon className="h-4 w-4" />
</Button>

// Bouton standard
<Button size="lg" className="gap-2">
  <Icon className="h-5 w-5" />
  Label
</Button>

// INTERDIT: Ne pas spécifier h-* w-* sur size="icon"
```

### Hauteurs des Boutons
- `size="default"`: `min-h-9`
- `size="sm"`: `min-h-8`
- `size="lg"`: `min-h-10`
- `size="icon"`: `h-9`

### Cards
- Ne jamais imbriquer Card dans Card
- Ne pas mettre Card comme sidebar
- Toujours padding autour des coins arrondis

### Sidebar
- Utiliser `@/components/ui/sidebar` (OBLIGATOIRE)
- Ne pas définir width sur `<Sidebar>`, utiliser `--sidebar-width` sur SidebarProvider

---

## 5. Layout & Responsive

### Breakpoints
- Mobile: < 640px (sm)
- Tablet: 640px - 1024px
- Desktop: > 1024px (lg)

### Touch Targets
- Minimum 44px sur mobile pour éléments cliquables

### Patterns de Layout

```tsx
// Flex row avec spacing
<div className="flex items-center justify-between gap-2">

// Grid responsive
<div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">

// Container page
<div className="container-page">
```

### Règles de Spacing
- Grille de 8px
- Padding cards: `p-4` ou `p-6`
- Gaps sections: `gap-6` ou `gap-8`
- Sections majeures: `py-12` ou `py-16`

---

## 6. Patterns React

### State Management
- TanStack React Query pour les données serveur
- useState pour état local UI

### React Query Patterns

```tsx
// Query
const { data, isLoading } = useQuery({
  queryKey: ['/api/resource', id],  // Array pour hierarchie
  // pas de queryFn (fetcher par défaut)
});

// Mutation
const mutation = useMutation({
  mutationFn: (data) => apiRequest('/api/resource', { method: 'POST', body: data }),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ['/api/resource'] });
  },
});
```

### Routing (Wouter)

```tsx
import { Link, useLocation } from "wouter";

// Navigation
<Link href="/page">Label</Link>

// Programmatic
const [, navigate] = useLocation();
navigate("/page");
```

### Forms (react-hook-form + zod)

```tsx
const form = useForm<FormData>({
  resolver: zodResolver(schema),
  defaultValues: { field: "" },
});

<Form {...form}>
  <FormField
    control={form.control}
    name="field"
    render={({ field }) => (
      <FormItem>
        <FormLabel>Label</FormLabel>
        <FormControl>
          <Input {...field} />
        </FormControl>
        <FormMessage />
      </FormItem>
    )}
  />
</Form>
```

---

## 7. Patterns Backend

### Structure API
- Routes dans `server/routes.ts`
- Storage interface dans `server/storage.ts`
- Types partagés dans `shared/schema.ts`

### Validation
```ts
import { insertListingSchema } from "@shared/schema";

app.post("/api/listings", async (req, res) => {
  const parsed = insertListingSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error });
  }
  // ...
});
```

### Auth Pattern
```ts
import { isAuthenticated } from "./replitAuth";

app.get("/api/protected", isAuthenticated, (req, res) => {
  const user = req.user;
  // ...
});
```

### Login Redirect avec returnTo
```tsx
// Frontend - préserver l'URL de retour
const returnUrl = encodeURIComponent(window.location.pathname);
window.location.href = `/api/login?returnTo=${returnUrl}`;
```

---

## 8. Schema Drizzle

### Pattern Type

```ts
// Table
export const listings = pgTable("listings", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  price: numeric("price", { precision: 10, scale: 2 }).notNull(),
  type: text("type", { enum: ["flight", "hotel", "activity"] }).notNull(),
  // ...
});

// Insert schema
export const insertListingSchema = createInsertSchema(listings).omit({
  id: true,
  createdAt: true,
});

// Types
export type Listing = typeof listings.$inferSelect;
export type InsertListing = z.infer<typeof insertListingSchema>;
```

### Arrays
```ts
// CORRECT
images: text("images").array()

// INCORRECT
images: array(text("images"))
```

---

## 9. Tests Data Attributes

Tous les éléments interactifs doivent avoir un `data-testid`:

```tsx
// Boutons
data-testid="button-{action}"

// Inputs
data-testid="input-{field}"

// Links
data-testid="link-{destination}"

// Dynamiques
data-testid={`card-listing-${listing.id}`}
```

---

## 10. Fichiers Clés

| Fichier | Rôle |
|---------|------|
| `client/src/index.css` | Variables CSS, thème, utilitaires |
| `design_guidelines.md` | Guide design détaillé |
| `shared/schema.ts` | Schéma DB et types |
| `server/routes.ts` | API endpoints |
| `server/storage.ts` | Interface stockage |
| `client/src/App.tsx` | Router et providers |

---

## 11. À Éviter (Anti-patterns)

- `text-primary` pour du texte (sauf hero/branding)
- `uppercase` sur tout texte
- `hover:bg-*` sur Button/Badge
- Imbrication Card dans Card
- `display: table`
- `p-0` sur Textarea
- `h-*` ou `w-*` sur `size="icon"` Button
- Mock data en production
- Bordures partielles sur éléments arrondis

---

## 12. Changelog

| Date | Changement |
|------|------------|
| 2026-01-08 | Création initiale du fichier patterns.md |
| 2026-01-08 | Action phrases en amber/orange |
| 2026-01-08 | Menu mobile simplifié |
| 2026-01-08 | Login redirect avec returnTo |
| 2026-01-08 | Budget filter étendu à 50000€ |

---

*Dernière mise à jour: 2026-01-08*
