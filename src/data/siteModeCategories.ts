import {
  Activity,
  Cat,
  Compass,
  Disc3,
  Film,
  Gamepad2,
  Mountain,
  Palette,
  Sparkles,
  Trophy,
  type LucideIcon,
} from "lucide-react";

export type SiteModeCategory = {
  id: string;
  label: string;
  icon: LucideIcon;
  presets: number[];
  colors: [string, string][];
};

export const siteModeCategories: SiteModeCategory[] = [
  { id: "gaming", label: "Gaming", icon: Gamepad2, presets: [1, 2, 3, 4, 5], colors: [["#35f2c1", "#13a6f5"], ["#ffcb52", "#ff5c7a"], ["#a7ff4f", "#37d4b4"], ["#e6a4ff", "#7e83ff"], ["#ff6b42", "#e941a5"]] },
  { id: "cinema", label: "Cinéma", icon: Film, presets: [1, 2, 3, 4, 5], colors: [["#ffc66d", "#ff725e"], ["#d0d8e6", "#7182a0"], ["#efb85a", "#9b423c"], ["#64d8ff", "#4564df"], ["#ff4f6d", "#f4a848"]] },
  { id: "music", label: "Musique", icon: Disc3, presets: [1, 2, 3, 4, 5], colors: [["#4fffd2", "#ff54b8"], ["#ffbd65", "#d94a45"], ["#6ce8ff", "#7e83ff"], ["#dc78ff", "#4b7cff"], ["#ffe15c", "#ff754e"]] },
  { id: "sport", label: "Sport", icon: Trophy, presets: [1, 2, 3, 4, 5], colors: [["#bcff5a", "#24d98b"], ["#ffcf60", "#f06b43"], ["#62eaff", "#4386ec"], ["#ff708d", "#ffb858"], ["#c0a0ff", "#54c8f1"]] },
  { id: "pets", label: "Animalerie", icon: Cat, presets: [1, 2, 3, 4, 5], colors: [["#ffca88", "#f47b75"], ["#a8e978", "#4eaa74"], ["#f7a6c8", "#c979c7"], ["#60dded", "#4e91dc"], ["#ffe07a", "#83c886"]] },
  { id: "exploration", label: "Exploration", icon: Compass, presets: [1, 2, 3, 4, 5], colors: [["#83d8ff", "#8c83ff"], ["#c5f2ff", "#5da8d5"], ["#e3b874", "#b86b58"], ["#55dbcd", "#348fc0"], ["#a6ec8b", "#49a99c"]] },
  { id: "racing", label: "Course", icon: Activity, presets: [1, 2, 3, 4, 5], colors: [["#f9ed66", "#f25357"], ["#ff9a5b", "#db4f60"], ["#6fffd4", "#12a9c6"], ["#7bc7ff", "#a365ff"], ["#f6bd62", "#b75745"]] },
  { id: "anime", label: "Anime & manga", icon: Sparkles, presets: [1, 2, 3, 4, 5], colors: [["#ff7c77", "#ffc763"], ["#ff9ed7", "#91caff"], ["#d6d1c6", "#ef8c72"], ["#59e8ff", "#7d85ff"], ["#d6a1ff", "#ff8eae"]] },
  { id: "nature", label: "Nature", icon: Mountain, presets: [1, 2, 3, 4, 5], colors: [["#85db89", "#278e70"], ["#b3ed78", "#42b9a1"], ["#9bc9ff", "#7d8fe8"], ["#ffc878", "#ee875f"], ["#6ce5dc", "#917cff"]] },
  { id: "creation", label: "Création", icon: Palette, presets: [1, 2, 3, 4, 5], colors: [["#ff8d75", "#ffcf68"], ["#54dfcb", "#858cff"], ["#ffc1d8", "#d499ff"], ["#7cceff", "#58d6aa"], ["#f2e7d5", "#9ca9bd"]] },
];
