import { TransactionCard } from "../TransactionCard";
import { ThemeProvider } from "../ThemeProvider";

const mockTransaction = {
  id: "1",
  type: "flight" as const,
  title: "Vol Paris CDG → Bali Denpasar",
  status: "validated" as const,
  price: 680,
  date: "15-22 Mars 2025",
  isSeller: true,
  otherParty: {
    name: "Thomas L.",
  },
};

export default function TransactionCardExample() {
  return (
    <ThemeProvider>
      <div className="max-w-md bg-background p-4">
        <TransactionCard
          transaction={mockTransaction}
          onViewDetails={(id) => console.log("Voir détails:", id)}
          onMessage={(id) => console.log("Message:", id)}
        />
      </div>
    </ThemeProvider>
  );
}
