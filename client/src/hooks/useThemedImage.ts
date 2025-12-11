import { useTheme } from "@/components/ThemeProvider";
import { ThemeImagePair, getThemedImage } from "@/lib/themeImages";

export function useThemedImage(imagePair: ThemeImagePair): string {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  return getThemedImage(imagePair, isDark);
}

export function useThemedImages(imagePairs: ThemeImagePair[]): string[] {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  return imagePairs.map(pair => getThemedImage(pair, isDark));
}
