export type ModuleId =
  | 'dashboard'
  | 'contacts'
  | 'companies'
  | 'deals'
  | 'activities';

export const MODULES: ModuleId[] = [
  'dashboard',
  'contacts',
  'companies',
  'deals',
  'activities',
];

export const MODULE_LABELS: Record<ModuleId, string> = {
  dashboard: 'Dashboard',
  contacts: 'Contacts',
  companies: 'Companies',
  deals: 'Deals',
  activities: 'Activities',
};
