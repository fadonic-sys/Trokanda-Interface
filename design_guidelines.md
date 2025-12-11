# TROKANDA Design Guidelines

## Design Approach
**Reference-Based Approach** inspired by premium travel marketplaces and fintech platforms:
- **Airbnb**: Trust-building, clean cards, generous whitespace, quality imagery
- **Stripe**: Minimalist precision, subtle gradients, confidence through simplicity
- **Booking.com**: Efficient booking flows, clear pricing, urgency indicators
- **Linear**: Modern typography hierarchy, subtle interactions

**Core Principle**: Premium marketplace that inspires confidence while maintaining effortless usability.

---

## Typography

**Font Families** (via Google Fonts CDN):
- **Primary**: 'Inter' - All UI, body text, buttons
- **Accent**: 'Plus Jakarta Sans' - Headlines, hero sections

**Hierarchy**:
- **Hero Headlines**: 4xl-6xl, font-bold, Plus Jakarta Sans
- **Section Headlines**: 3xl-4xl, font-semibold, Plus Jakarta Sans  
- **Subsections**: xl-2xl, font-semibold, Inter
- **Body Large**: lg, font-normal, Inter (landing pages, feature descriptions)
- **Body Standard**: base, font-normal, Inter (forms, cards, listings)
- **Body Small**: sm, font-normal, Inter (metadata, timestamps)
- **Labels**: sm-xs, font-medium, uppercase tracking-wide

---

## Layout System

**Spacing Primitives** (Tailwind units):
- **Primary Scale**: 2, 4, 6, 8, 12, 16, 24
- **Section Padding**: py-16 (mobile) → py-24 (desktop)
- **Card Padding**: p-6 to p-8
- **Component Gaps**: gap-4, gap-6, gap-8
- **Container Max-Widths**: max-w-7xl (main), max-w-6xl (content), max-w-prose (text)

**Grid Strategy**:
- **Listings Grid**: grid-cols-1 md:grid-cols-2 lg:grid-cols-3
- **Feature Sections**: 2-column layouts for desktop (lg:grid-cols-2)
- **Dashboard Stats**: 3-4 column metrics (grid-cols-2 lg:grid-cols-4)

---

## Component Library

### Navigation
- **Fixed Header**: Transparent on landing hero, solid white with subtle shadow on scroll
- **Logo**: Left-aligned, medium weight
- **Primary CTA**: Right-aligned (e.g., "Créer une annonce", "S'inscrire")
- **Mobile**: Hamburger menu, full-screen overlay navigation

### Cards (Critical Component)
**Listing Cards**:
- Rounded-xl borders with subtle shadow (shadow-md hover:shadow-xl transition)
- **Image**: aspect-video or aspect-square, rounded-t-xl, object-cover
- **Content**: p-6 with clear hierarchy
- **Price**: Large, bold, prominent placement
- **Metadata**: Small badges (destination, date, type: "Vol", "Hôtel", "Activité")
- **Commission Badge**: Subtle "Commission incluse" indicator

**Dashboard Cards**:
- Clean, minimal cards with subtle borders
- Icon + title + value layout for stats
- Hover state: subtle lift (translate-y-1) with shadow change

### Forms
- **Input Fields**: Rounded-lg, border with focus ring, px-4 py-3
- **Labels**: Above inputs, font-medium, mb-2
- **File Upload**: Drag-and-drop zone with icon, bordered dashed area
- **Primary Button**: Rounded-lg, px-6 py-3, font-semibold
- **Secondary Button**: Rounded-lg, px-6 py-3, border variant

### Messaging
- **Chat Interface**: WhatsApp-inspired bubbles, rounded corners
- **Message Bubbles**: Different alignment for sender/receiver
- **Timestamp**: Small, muted, below messages

### Notifications
- **Toast Notifications**: Top-right, slide-in animation
- **Badge Indicators**: Small circular badges for unread counts

### Transaction Status
- **Status Pills**: Rounded-full px-3 py-1, font-medium text-sm
- Clear visual states: "En attente", "Validé", "Terminé", "Litige"

---

## Page-Specific Layouts

### Landing Page
1. **Hero Section** (80vh):
   - Full-width background image (blurred, overlay for text readability)
   - Centered headline + tagline + search bar
   - Primary CTA with blurred background (backdrop-blur-sm bg-white/90)
   
2. **How It Works** (3 columns):
   - Icon + title + description cards
   - Clear 1-2-3 step visualization

3. **Popular Listings Preview** (Grid):
   - 3-6 featured cards showcasing real listings
   - "Voir toutes les offres" CTA

4. **Trust Indicators**:
   - Commission transparency section
   - Security badges (Stripe, paiement sécurisé)
   - User testimonials (2-column)

5. **Final CTA**:
   - Split layout: Left (benefits), Right (sign-up form or CTA button)

### Dashboard
- **Header Stats**: 4-column metrics (voyages actifs, ventes totales, achats, commissions)
- **Main Grid**: 2-column (voyages actifs left, suggestions right)
- **Quick Actions**: Prominent "Créer une annonce" floating or sticky button

### Search/Browse
- **Filter Sidebar**: Left column (desktop), slide-out drawer (mobile)
- **Results Grid**: 3-column card grid
- **Sort Controls**: Top-right dropdown
- **Pagination**: Bottom-center, simple numbered pagination

### Create Listing
- **Multi-Step Form**: Progress indicator at top
- **Step 1**: Type selection (large icon cards: Vol, Hôtel, Activité)
- **Step 2**: Details input with file upload prominent
- **Step 3**: Pricing with AI recommendation callout box
- **Step 4**: Preview + publish

---

## Images

**Hero Section**: 
- Large, premium travel imagery (airplane window view, tropical destination, hotel luxury)
- Subtle dark overlay (bg-black/30) for text contrast
- Dimension: Full viewport width, 80vh height

**Listing Cards**:
- High-quality destination or activity photos
- Consistent aspect ratio (aspect-video preferred)
- All images should convey aspiration and travel excitement

**Trust Section**:
- Optional: Team photo or user-generated content showing satisfied customers
- Logos of payment partners (Stripe) for credibility

---

## Icons
**Library**: Heroicons (via CDN)
- Navigation: Bars-3, X-mark
- Features: Shield-check, Clock, CurrencyEuro, ChatBubble
- Listing types: Airplane, Building, MapPin
- User actions: Plus, Search, Bell, User-circle

---

## Interactions & Animations
**Minimal, purposeful animations**:
- Card hover: Subtle lift (translate-y-1) + shadow change
- Button hover: Slight scale (scale-105) or brightness change
- Page transitions: Fade in content on load
- Search: Smooth dropdown animation for results
- **NO** heavy parallax, excessive scroll effects, or distracting motion

---

## Mobile-First Considerations
- Stack all multi-column layouts to single column on mobile
- Touch-friendly button sizes (min h-12)
- Sticky bottom CTA bar on key pages (create listing, purchase)
- Simplified navigation with clear hierarchy
- Swipeable card galleries where appropriate

---

## Accessibility
- Clear focus states on all interactive elements
- Sufficient contrast ratios for all text
- Semantic HTML structure throughout
- Form labels and ARIA attributes
- Keyboard navigation support