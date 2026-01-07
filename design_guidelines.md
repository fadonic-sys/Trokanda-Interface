# TROKANDA Design System

## Overview

TROKANDA is a premium B2C travel marketplace for reselling unused travel bookings. This design system ensures visual consistency, accessibility, and a premium user experience across all touchpoints.

**Design Philosophy**: Premium dark UI that inspires trust and clarity. Every element should feel intentional, modern, and travel-oriented. Users should understand each offer in under 1 second.

**Reference Platforms**:
- **Airbnb**: Trust-building, generous whitespace, quality imagery
- **Stripe**: Minimalist precision, subtle depth, confidence through simplicity
- **Linear**: Modern typography, subtle interactions

---

## Color System

### Primary - Luminous Turquoise/Teal
Bright, luminous teal that stands out on dark backgrounds for CTAs, prices, and badges.

| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| `primary` | `hsl(172 55% 38%)` | `hsl(174 65% 50%)` | Primary actions, prices, CTAs, badges |
| `primary-foreground` | `#FFFFFF` | `hsl(220 20% 6%)` | Text on primary backgrounds |

### Secondary - Soft Charcoal
Subtle charcoal tones for supporting elements.

| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| `secondary` | `hsl(40 18% 93%)` | `hsl(220 15% 14%)` | Secondary buttons, backgrounds |
| `secondary-foreground` | `hsl(220 18% 18%)` | `hsl(210 20% 98%)` | Text on secondary backgrounds |

### Accent - Turquoise (Same as Primary in Dark Mode)
In dark mode, accent matches primary for consistent teal-focused CTAs.

| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| `accent` | `hsl(28 92% 52%)` | `hsl(174 65% 50%)` | Special CTAs, promotions, badges |
| `accent-foreground` | `#FFFFFF` | `hsl(220 20% 6%)` | Text on accent backgrounds |

### Semantic Colors

| Token | Light Mode | Dark Mode | Usage |
|-------|-------|-------|-------|
| `success` | `hsl(158 64% 32%)` | `hsl(160 60% 48%)` | Completed states, positive feedback |
| `warning` | `hsl(38 92% 48%)` | `hsl(38 90% 52%)` | Pending states, cautions |
| `destructive` | `hsl(0 72% 51%)` | `hsl(0 70% 55%)` | Errors, delete actions, disputes |

### Neutral Palette

| Token | Light Mode | Dark Mode | Usage |
|-------|------------|-----------|-------|
| `background` | `hsl(40 30% 98%)` | `hsl(220 20% 6%)` | Page background (warm ivory / deep charcoal) |
| `foreground` | `hsl(220 20% 12%)` | `hsl(210 20% 98%)` | Primary text |
| `muted` | `hsl(40 15% 95%)` | `hsl(220 15% 12%)` | Subtle backgrounds |
| `muted-foreground` | `hsl(220 10% 45%)` | `hsl(220 15% 55%)` | Secondary text |
| `border` | `hsl(40 15% 88%)` | `hsl(220 15% 14%)` | Borders, dividers |

### Card Surfaces

| Token | Light Mode | Dark Mode |
|-------|------------|-----------|
| `card` | `#FFFFFF` | `hsl(220 18% 9%)` |
| `card-foreground` | `hsl(220 20% 12%)` | `hsl(210 20% 98%)` |
| `card-border` | `hsl(40 12% 90%)` | `hsl(220 15% 12%)` |

---

## Typography

### Font Families

```css
--font-sans: 'Inter', 'DM Sans', system-ui, sans-serif;
--font-serif: 'Inter', 'DM Sans', system-ui, sans-serif;
--font-mono: 'JetBrains Mono', 'SF Mono', 'Monaco', monospace;
```

### Type Scale

| Style | Size | Line Height | Weight | Font | Usage |
|-------|------|-------------|--------|------|-------|
| Display XL | 3.5rem (56px) | 1.1 | 700 | Inter | Hero headlines |
| Display LG | 2.75rem (44px) | 1.15 | 700 | Inter | Page titles |
| Display MD | 2.25rem (36px) | 1.2 | 600 | Inter | Section headers |
| Display SM | 1.75rem (28px) | 1.25 | 600 | Inter | Subsection titles |
| Body LG | 1.125rem (18px) | 1.7 | 400 | Inter | Feature descriptions |
| Body MD | 1rem (16px) | 1.625 | 400 | Inter | Default body text |
| Body SM | 0.875rem (14px) | 1.5 | 400 | Inter | Metadata, timestamps |
| Caption | 0.75rem (12px) | 1.4 | 400 | Inter | Legal, fine print |
| Label | 0.875rem (14px) | 1.25 | 500 | Inter | Form labels, badges |

### Usage Guidelines

- **Headlines**: Use Inter with bold weights (600-700) for all display text - NO UPPERCASE
- **Body**: Use Inter for all UI and body text
- **Prices**: Use the `price-display` class for visually dominant, bold prices in teal
- **Hierarchy**: Clear hierarchy: H1 large/bold, H2 smaller but distinct, card titles medium/semi-bold
- **Line Length**: Keep body text at 65-75 characters per line for readability
- **Card Titles**: Short, emotional, human-readable (sentence case, NOT ALL CAPS)

---

## Spacing System

Based on an **8px grid** with a 4px sub-grid for fine adjustments.

### Scale

| Token | Value | Tailwind | Usage |
|-------|-------|----------|-------|
| 1 | 4px | `p-1` | Minimal gaps |
| 2 | 8px | `p-2` | Component internal spacing |
| 3 | 12px | `p-3` | Small element gaps |
| 4 | 16px | `p-4` | Default component padding |
| 5 | 20px | `p-5` | Medium gaps |
| 6 | 24px | `p-6` | Card padding, section gaps |
| 8 | 32px | `p-8` | Large card padding |
| 10 | 40px | `p-10` | Section margins |
| 12 | 48px | `p-12` | Major section spacing |
| 16 | 64px | `p-16` | Page section padding |
| 24 | 96px | `p-24` | Hero section padding |

### Layout Containers

| Breakpoint | Max Width | Usage |
|------------|-----------|-------|
| Default | 100% | Mobile-first |
| `sm` | 640px | Small tablets |
| `md` | 768px | Tablets |
| `lg` | 1024px | Laptops |
| `xl` | 1280px | Desktops |
| `max-w-7xl` | 1280px | Main content container |

---

## Border Radius

| Token | Value | Tailwind | Usage |
|-------|-------|----------|-------|
| xs | 4px | `rounded-xs` | Badges, small pills |
| sm | 8px | `rounded-sm` | Inputs, small buttons |
| md | 12px | `rounded-md` | Cards, modals, containers |
| lg | 16px | `rounded-lg` | Large images, hero elements |
| xl | 20px | `rounded-xl` | Feature sections |
| full | 9999px | `rounded-full` | Avatars, pills, circular buttons |

---

## Shadows & Elevation

### Shadow Scale

| Token | Tailwind | Usage |
|-------|----------|-------|
| 2xs | `shadow-2xs` | Subtle lift |
| xs | `shadow-xs` | Minimal depth |
| sm | `shadow-sm` | Buttons, badges |
| DEFAULT | `shadow` | Cards at rest |
| md | `shadow-md` | Cards hovered |
| lg | `shadow-lg` | Modals, dropdowns |
| xl | `shadow-xl` | Floating elements |
| 2xl | `shadow-2xl` | Full-screen overlays |

### Card Shadows

```css
/* At rest */
box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.04), 0 1px 2px -1px rgba(0, 0, 0, 0.02);

/* On hover */
box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.04);
```

---

## Component Patterns

### Cards

- **Border radius**: `rounded-md` (12px)
- **Padding**: `p-6` (24px)
- **Border**: `border border-card-border`
- **Shadow**: `shadow-card` at rest, `shadow-card-hover` on hover
- **Transition**: `transition-all duration-300 ease-out`
- **Hover**: `-translate-y-1` lift effect

### Listing Cards

```tsx
<Card className="group overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
  <div className="relative aspect-video overflow-hidden">
    {/* Image with gradient overlay */}
    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
    {/* Type badge top-left */}
    {/* Favorite button top-right */}
    {/* Destination bottom-left */}
  </div>
  <CardContent className="p-4">
    {/* Title, date */}
  </CardContent>
  <CardFooter className="flex items-center justify-between gap-4 border-t p-4">
    {/* Prices, CTA */}
  </CardFooter>
</Card>
```

### Buttons

| Variant | Usage |
|---------|-------|
| `default` | Primary actions (Sea Teal) |
| `secondary` | Secondary actions |
| `outline` | Tertiary actions |
| `ghost` | Minimal actions, icons |
| `destructive` | Delete, cancel |

### Status Badges

| Status | Classes |
|--------|---------|
| Pending | `status-pending` (amber) |
| Validated | `status-validated` (blue) |
| Completed | `status-completed` (emerald) |
| Dispute | `status-dispute` (red) |

### Type Badges

| Type | Classes |
|------|---------|
| Flight | `type-flight` (sky blue) |
| Hotel | `type-hotel` (violet) |
| Activity | `type-activity` (orange) |

---

## Interactions & Animation

### Principles

- **Duration**: 150-300ms for micro-interactions
- **Easing**: `ease-out` for entrances, `ease-in` for exits
- **Subtlety**: Animations should enhance, not distract

### Standard Transitions

```css
.transition-premium {
  transition: all 300ms ease-out;
}
```

### Card Hover

```css
.card-hover:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-lg);
}
```

### Button States

- **Hover**: Subtle brightness increase via elevation system
- **Active**: Slight scale down (0.98) or brightness decrease
- **Focus**: 2px ring with ring-offset

---

## Dark Mode

### Key Differences

1. **Surfaces**: Slightly elevated backgrounds (`#141A24` → `#1A2332`)
2. **Primary**: Brighter teal for visibility (`#2DD4BF`)
3. **Shadows**: More subtle, darker rgba values
4. **Text contrast**: Ensure 4.5:1 minimum ratio

### Implementation

- Toggle via `.dark` class on `<html>`
- All tokens automatically adapt
- Test all components in both modes

---

## Accessibility

### Contrast Requirements

- **Normal text**: Minimum 4.5:1 ratio (WCAG AA)
- **Large text**: Minimum 3:1 ratio
- **UI components**: Minimum 3:1 ratio

### Focus States

```css
*:focus-visible {
  outline: none;
  ring: 2px;
  ring-color: hsl(var(--ring));
  ring-offset: 2px;
  ring-offset-color: hsl(var(--background));
}
```

### Keyboard Navigation

- All interactive elements must be focusable
- Tab order should follow visual order
- Escape closes modals and dropdowns

---

## Icons

**Library**: Lucide React (primary), React Icons for brand logos

### Common Icons

| Action | Icon |
|--------|------|
| Search | `Search` |
| Menu | `Menu` |
| Close | `X` |
| Add | `Plus` |
| Flight | `Plane` |
| Hotel | `Building2` |
| Activity | `Compass` |
| Heart | `Heart` |
| User | `User` |
| Settings | `Settings` |
| Message | `MessageCircle` |

---

## Image Guidelines

### Hero Images

- Full-width, 80vh height
- Apply `.hero-overlay` for text contrast
- Use high-quality travel photography

### Listing Images

- Aspect ratio: `aspect-video` (16:9)
- Apply gradient overlay for text on image
- Use `object-cover` for consistency

### Overlay Gradient

```css
.hero-overlay {
  background: linear-gradient(
    180deg,
    rgba(11, 23, 38, 0.5) 0%,
    rgba(11, 23, 38, 0.3) 50%,
    rgba(11, 23, 38, 0.6) 100%
  );
}
```

---

## Responsive Breakpoints

| Breakpoint | Width | Usage |
|------------|-------|-------|
| `sm` | 640px | Tablets portrait |
| `md` | 768px | Tablets landscape |
| `lg` | 1024px | Small laptops |
| `xl` | 1280px | Desktops |
| `2xl` | 1536px | Large screens |

### Grid Patterns

- **Listings**: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`
- **Stats**: `grid-cols-2 lg:grid-cols-4`
- **Features**: `lg:grid-cols-2`

---

## Quick Reference

### Utility Classes

| Class | Effect |
|-------|--------|
| `.card-hover` | Card lift + shadow on hover |
| `.text-gradient` | Primary gradient text |
| `.hero-overlay` | Dark overlay for hero images |
| `.glass` | Frosted glass effect |
| `.input-premium` | Enhanced input styling |
| `.transition-premium` | 300ms all ease-out |

### Typography Utilities

| Class | Size | Font | Usage |
|-------|------|------|-------|
| `.text-display-xl` | 4rem | Bebas Neue | Hero headlines (uppercase) |
| `.text-display-lg` | 3rem | Bebas Neue | Page titles (uppercase) |
| `.text-display-md` | 2.5rem | Bebas Neue | Section headers (uppercase) |
| `.text-display-sm` | 2rem | Bebas Neue | Card titles (uppercase) |
| `.text-body-lg` | 1.125rem | Poppins | Feature descriptions |
| `.text-body-md` | 1rem | Poppins | Default body text |
| `.text-body-sm` | 0.875rem | Poppins | Metadata, timestamps |
| `.text-caption` | 0.75rem | Poppins | Legal, fine print |

**Note**: Display utilities automatically scale down on mobile (< 640px) and are uppercase by default.

### CSS Variables

All design tokens are available as CSS custom properties:

```css
var(--primary)
var(--background)
var(--foreground)
var(--border)
var(--radius)
var(--shadow-lg)
/* etc. */
```
