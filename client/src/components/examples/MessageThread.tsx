import { MessageThread } from "../MessageThread";
import { ThemeProvider } from "../ThemeProvider";

export default function MessageThreadExample() {
  return (
    <ThemeProvider>
      <div className="max-w-lg bg-background p-4">
        <MessageThread />
      </div>
    </ThemeProvider>
  );
}
