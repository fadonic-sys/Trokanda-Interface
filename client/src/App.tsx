import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Suspense, lazy } from "react";
import { Skeleton } from "@/components/ui/skeleton";

// Critical pages - load immediately
import Home from "@/pages/home";
import SearchPage from "@/pages/search";
import ListingDetailPage from "@/pages/listing-detail";

// Lazy-loaded pages - load on demand
const SellPage = lazy(() => import("@/pages/sell"));
const DashboardPage = lazy(() => import("@/pages/dashboard"));
const LoginPage = lazy(() => import("@/pages/login"));
const RegisterPage = lazy(() => import("@/pages/register"));
const CheckoutPage = lazy(() => import("@/pages/checkout"));
const CheckoutSuccessPage = lazy(() => import("@/pages/checkout-success"));
const TransactionDetailPage = lazy(() => import("@/pages/transaction-detail"));
const SellerOnboardingCompletePage = lazy(() => import("@/pages/seller-onboarding-complete"));
const SellerOnboardingRefreshPage = lazy(() => import("@/pages/seller-onboarding-refresh"));
const AdminDisputesPage = lazy(() => import("@/pages/admin-disputes"));
const AdminListingsPage = lazy(() => import("@/pages/admin-listings"));
const AdminUsersPage = lazy(() => import("@/pages/admin-users"));
const AdminLogsPage = lazy(() => import("@/pages/admin-logs"));
const AdminPage = lazy(() => import("@/pages/admin"));
const ProfilePage = lazy(() => import("@/pages/profile"));
const MessageriePage = lazy(() => import("@/pages/messagerie"));
const HowItWorksPage = lazy(() => import("@/pages/how-it-works"));
const FAQPage = lazy(() => import("@/pages/faq"));
const EditListingPage = lazy(() => import("@/pages/edit-listing"));
const AnalyticsPage = lazy(() => import("@/pages/analytics"));
const WalletPage = lazy(() => import("@/pages/wallet"));
const ContactPage = lazy(() => import("@/pages/contact"));
const BlogPage = lazy(() => import("@/pages/blog"));
const BlogArticlePage = lazy(() => import("@/pages/blog-article"));
const PartnershipPage = lazy(() => import("@/pages/partnership"));
const FlexibleSearchPage = lazy(() => import("@/pages/flexible-search"));
const NotFound = lazy(() => import("@/pages/not-found"));

// Lazy load ChatAssistant
const ChatAssistant = lazy(() => import("@/components/ChatAssistant").then(m => ({ default: m.ChatAssistant })));

function PageLoader() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="space-y-4 w-full max-w-md px-4">
        <Skeleton className="h-8 w-3/4 mx-auto" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-5/6" />
        <Skeleton className="h-32 w-full rounded-lg" />
      </div>
    </div>
  );
}

function Router() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/search" component={SearchPage} />
        <Route path="/listing/:id" component={ListingDetailPage} />
        <Route path="/sell" component={SellPage} />
        <Route path="/dashboard" component={DashboardPage} />
        <Route path="/login" component={LoginPage} />
        <Route path="/register" component={RegisterPage} />
        <Route path="/listing/:id/edit" component={EditListingPage} />
        <Route path="/checkout/success" component={CheckoutSuccessPage} />
        <Route path="/checkout/:listingId" component={CheckoutPage} />
        <Route path="/transaction/:id" component={TransactionDetailPage} />
        <Route path="/seller/onboarding/complete" component={SellerOnboardingCompletePage} />
        <Route path="/seller/onboarding/refresh" component={SellerOnboardingRefreshPage} />
        <Route path="/admin" component={AdminPage} />
        <Route path="/admin/disputes" component={AdminDisputesPage} />
        <Route path="/admin/listings" component={AdminListingsPage} />
        <Route path="/admin/users" component={AdminUsersPage} />
        <Route path="/admin/logs" component={AdminLogsPage} />
        <Route path="/profile" component={ProfilePage} />
        <Route path="/messagerie" component={MessageriePage} />
        <Route path="/how-it-works" component={HowItWorksPage} />
        <Route path="/faq" component={FAQPage} />
        <Route path="/analytics" component={AnalyticsPage} />
        <Route path="/wallet" component={WalletPage} />
        <Route path="/contact" component={ContactPage} />
        <Route path="/blog" component={BlogPage} />
        <Route path="/blog/:id" component={BlogArticlePage} />
        <Route path="/partnership" component={PartnershipPage} />
        <Route path="/search/flexible" component={FlexibleSearchPage} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
          <Suspense fallback={null}>
            <ChatAssistant />
          </Suspense>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
