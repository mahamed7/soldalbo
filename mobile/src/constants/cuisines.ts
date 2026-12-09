export const CUISINES = [
  { key: 'somali', label: 'Somali' },
  { key: 'grill', label: 'Grill' },
  { key: 'fast_food', label: 'Fast food' },
  { key: 'cafe', label: 'Cafe' },
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'juice_desserts', label: 'Juice & desserts' },
] as const;

export type CuisineKey = (typeof CUISINES)[number]['key'];

export const cuisineLabel = (key: string) => CUISINES.find((c) => c.key === key)?.label ?? key;
