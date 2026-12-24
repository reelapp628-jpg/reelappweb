/**
 * State/city options for creator onboarding and profile editing.
 * "Other" lets creators type a custom state or city not listed here.
 */
export const STATES = ['Chhattisgarh', 'Maharashtra'] as const;

export const CITIES_BY_STATE: Record<string, string[]> = {
  Chhattisgarh: ['Bhilai', 'Durg', 'Raipur'],
  Maharashtra: ['Nagpur'],
};

export const OTHER_OPTION = 'Other';
