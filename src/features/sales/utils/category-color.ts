/** Whole names, so that Tailwind finds them. */
const COLORS = ['bg-category-1', 'bg-category-2', 'bg-category-3', 'bg-category-4', 'bg-category-5', 'bg-category-6', 'bg-category-7', 'bg-category-8'];
const COLOR_VARS = ['--color-category-1', '--color-category-2', '--color-category-3', '--color-category-4', '--color-category-5', '--color-category-6', '--color-category-7', '--color-category-8'] as const;

/** From the ninth category on they start again. The name is always there too. */
export const categoryColor = (color: number) => COLORS[color % COLORS.length];
export const categoryColorVar = (color: number) => COLOR_VARS[color % COLOR_VARS.length];

/** Two crisp uppercase letters for items that do not have a photo yet. */
export function itemInitials(name: string) {
  const words = name.match(/[A-Za-z]+/g) ?? [];
  if (words.length >= 2) return `${words[0]![0]}${words[1]![0]}`.toUpperCase();
  if (words.length === 1) return words[0]!.slice(0, 2).toUpperCase();
  return name.trim().slice(0, 2).toUpperCase() || '•';
}
