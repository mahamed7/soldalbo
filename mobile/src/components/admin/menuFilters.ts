// Menu screen filtering and grouping (pure, tested).
import type { AdminCategory } from '../../api/admin';
import type { MenuItem } from '../../types/api';

export type Availability = 'all' | 'available' | 'unavailable';

export interface MenuSection {
  key: string;
  title: string;
  data: MenuItem[];
}

/** Pure grouping (category order = sortOrder); items whose category is gone go to "Other". */
export function groupMenu(
  items: MenuItem[],
  categories: AdminCategory[],
  { categoryId, search, availability }: { categoryId?: string; search: string; availability: Availability },
): MenuSection[] {
  const q = search.trim().toLowerCase();
  const visible = items.filter(
    (m) =>
      (!categoryId || m.categoryId === categoryId) &&
      (!q || m.name.toLowerCase().includes(q) || m.description.toLowerCase().includes(q)) &&
      (availability === 'all' || m.isAvailable === (availability === 'available')),
  );
  const known = new Set(categories.map((c) => c.id));
  const sections: MenuSection[] = [...categories]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((c) => ({ key: c.id, title: c.name, data: visible.filter((m) => m.categoryId === c.id) }));
  const other = visible.filter((m) => !known.has(m.categoryId));
  if (other.length) sections.push({ key: 'other', title: 'Other', data: other });
  return sections.filter((s) => s.data.length > 0);
}
