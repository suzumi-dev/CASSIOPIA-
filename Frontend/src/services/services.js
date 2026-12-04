import { translations } from './languages.js';

const SERVICE_CATEGORY_KEYS = {
  health: 'find.category.health',
  legal: 'find.category.legal',
  counseling: 'find.category.counseling',
  shelter: 'find.category.shelter',
};

export function serviceCategoryLabel(t, category) {
  const key = SERVICE_CATEGORY_KEYS[category];
  return key ? t(key) : category;
}

export function serviceCategoryCode(name) {
  const lower = String(name || '').toLowerCase();
  if (lower.includes('health')) return 'health';
  if (lower.includes('legal')) return 'legal';
  if (lower.includes('counsel')) return 'counseling';
  if (lower.includes('shelter')) return 'shelter';
  return lower;
}

/* Sample data only. Names come from the original project demo data.
   Coordinates are approximate city-centre samples, not verified addresses.
   No phone numbers or street addresses are invented. */
export const SAMPLE_SERVICES = [
  {
    id: 'svc-1',
    name: 'Gandhi Memorial Hospital',
    category: 'health',
    area: 'Addis Ababa',
    areaKey: 'find.area.addis',
    noteKey: 'find.category.health',
    available: true,
    coords: [9.0129, 38.7466],
  },
  {
    id: 'svc-2',
    name: 'Menelik II Hospital',
    category: 'health',
    area: 'Addis Ababa',
    areaKey: 'find.area.addis',
    noteKey: 'find.category.health',
    available: true,
    coords: [9.0184, 38.7578],
  },
  {
    id: 'svc-3',
    name: 'Tirunesh Beijing Hospital',
    category: 'health',
    area: 'Addis Ababa',
    areaKey: 'find.area.addis',
    noteKey: 'find.category.health',
    available: false,
    coords: [8.9958, 38.7891],
  },
  {
    id: 'svc-4',
    name: 'Ethiopian Women Lawyers Association',
    category: 'legal',
    area: 'Addis Ababa',
    areaKey: 'find.area.addis',
    noteKey: 'find.category.legal',
    available: true,
    coords: [9.0152, 38.7525],
  },
  {
    id: 'svc-5',
    name: 'Sample counseling center',
    category: 'counseling',
    area: 'Addis Ababa',
    areaKey: 'find.area.addis',
    noteKey: 'find.category.counseling',
    available: true,
    coords: [9.0273, 38.7469],
  },
  {
    id: 'svc-6',
    name: 'Sample safe shelter',
    category: 'shelter',
    area: 'Location kept private',
    areaKey: 'find.area.private',
    noteKey: 'find.category.shelter',
    available: false,
    coords: null,
  },
];

export const SERVICE_CATEGORIES = ['all', 'health', 'legal', 'counseling', 'shelter'];

export function getSampleServiceCopy(t) {
  return SAMPLE_SERVICES.map((service) => ({
    ...service,
    area: service.areaKey ? t(service.areaKey) : service.area,
    categoryLabel: serviceCategoryLabel(t, service.category),
    note: service.noteKey
      ? service.category === 'health'
        ? 'One-Stop Center'
        : service.category === 'legal'
          ? 'Free legal aid'
          : service.category === 'counseling'
            ? 'Free sessions'
            : 'Full this week'
      : '',
  }));
}

export function getServiceCategoryOptions(t) {
  return SERVICE_CATEGORIES.map((code) => ({
    code,
    label: code === 'all' ? t('find.category.all') : serviceCategoryLabel(t, code),
  }));
}

export { translations };
