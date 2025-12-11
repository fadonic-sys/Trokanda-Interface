import { DashboardStats } from "../DashboardStats";
import { ThemeProvider } from "../ThemeProvider";

export default function DashboardStatsExample() {
  return (
    <ThemeProvider>
      <div className="bg-background p-6">
        <DashboardStats />
      </div>
    </ThemeProvider>
  );
}
