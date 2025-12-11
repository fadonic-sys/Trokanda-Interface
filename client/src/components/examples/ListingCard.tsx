import { ListingCard, type Listing } from "../ListingCard";
import { ThemeProvider } from "../ThemeProvider";
import flightImage from "@assets/generated_images/airplane_window_sunset_view.png";

const mockListing: Listing = {
  id: "1",
  type: "flight",
  title: "Vol Paris CDG → Bali Denpasar",
  destination: "Bali, Indonésie",
  imageUrl: flightImage,
  originalPrice: 1200,
  sellingPrice: 680,
  date: "15-22 Mars 2025",
  seller: {
    name: "Marie D.",
  },
};

export default function ListingCardExample() {
  return (
    <ThemeProvider>
      <div className="max-w-sm p-4">
        <ListingCard
          listing={mockListing}
          onViewDetails={(id) => console.log("Voir détails:", id)}
        />
      </div>
    </ThemeProvider>
  );
}
