import { CreateListingForm } from "../CreateListingForm";
import { ThemeProvider } from "../ThemeProvider";

export default function CreateListingFormExample() {
  return (
    <ThemeProvider>
      <div className="bg-background p-6">
        <CreateListingForm />
      </div>
    </ThemeProvider>
  );
}
