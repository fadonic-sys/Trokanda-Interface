import { SearchFilters } from "../SearchFilters";
import { ThemeProvider } from "../ThemeProvider";

export default function SearchFiltersExample() {
  return (
    <ThemeProvider>
      <div className="max-w-sm p-4">
        <SearchFilters onFiltersChange={(filters) => console.log("Filters:", filters)} />
      </div>
    </ThemeProvider>
  );
}
