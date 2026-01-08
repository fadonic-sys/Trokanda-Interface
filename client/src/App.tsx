import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import Home from "@/pages/home";
import SearchPage from "@/pages/search";
import SellPage from "@/pages/sell";
import DashboardPage from "@/pages/dashboard";
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import ListingDetailPage from "@/pages/listing-detail";
import CheckoutPage from "@/pages/checkout";
import CheckoutSuccessPage from "@/pages/checkout-success";
import TransactionDetailPage from "@/pages/transaction-detail";
import SellerOnboardingCompletePage from "@/pages/seller-onboarding-complete";
import SellerOnboardingRefreshPage from "@/pages/seller-onboarding-refresh";
import AdminDisputesPage from "@/pages/admin-disputes";
import AdminListingsPage from "@/pages/admin-listings";
import AdminUsersPage from "@/pages/admin-users";
import AdminLogsPage from "@/pages/admin-logs";
import AdminPage from "@/pages/admin";
import ProfilePage from "@/pages/profile";
import MessageriePage from "@/pages/messagerie";
import HowItWorksPage from "@/pages/how-it-works";
import FAQPage from "@/pages/faq";
import EditListingPage from "@/pages/edit-listing";
import AnalyticsPage from "@/pages/analytics";
import WalletPage from "@/pages/wallet";
import ContactPage from "@/pages/contact";
import BlogPage from "@/pages/blog";
import BlogArticlePage from "@/pages/blog-article";
import PartnershipPage from "@/pages/partnership";
import FlexibleSearchPage from "@/pages/flexible-search";
import NotFound from "@/pages/not-found";
import { ChatAssistant } from "@/components/ChatAssistant";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/search" component={SearchPage} />
      <Route path="/sell" component={SellPage} />
      <Route path="/dashboard" component={DashboardPage} />
      <Route path="/login" component={LoginPage} />
      <Route path="/register" component={RegisterPage} />
      <Route path="/listing/:id" component={ListingDetailPage} />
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
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light">
        <TooltipProvider>
          <Toaster />
          <Router />
          <ChatAssistant />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
