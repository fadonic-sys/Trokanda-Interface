import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CreateListingForm } from "@/components/CreateListingForm";

export default function SellPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1 bg-muted/30 py-12">
        <div className="container mx-auto max-w-7xl px-4">
          <div className="mb-8 text-center">
            <h1 className="mb-2 font-serif text-3xl font-bold sm:text-4xl">
              Vendez votre voyage
            </h1>
            <p className="text-muted-foreground">
              Publiez votre annonce en quelques minutes et récupérez une partie de votre investissement
            </p>
          </div>
          <CreateListingForm />
        </div>
      </main>
      <Footer />
    </div>
  );
}
