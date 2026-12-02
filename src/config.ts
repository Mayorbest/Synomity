// Everything here is safe to show in the browser.
export const DEPARTMENT = {
  name: 'Electrical & Electronics Engineering',
  school: 'University of Lagos',
  logo: '/logo.png', // replace public/logo.png with the department logo
};

export const CATEGORIES = [
  'Academic',
  'Personal / Emotional',
  'Welfare',
  'Harassment',
  'Financial',
  'Other',
] as const;
export type Category = (typeof CATEGORIES)[number];

export const DAILY_LIMIT = 5;
export const URGENT_ALARM_MINUTES = 20;

// TODO: the Welfare Sec should confirm these before launch.
export const EMERGENCY_CONTACTS: { name: string; detail: string; phone?: string }[] = [
  { name: 'UNILAG Medical Centre', detail: 'On campus, open 24 hours', phone: '' },
  { name: 'UNILAG Counselling (G&C) Unit', detail: 'Office hours on weekdays', phone: '' },
  { name: 'Lagos State Emergency', detail: 'Police, fire, ambulance', phone: '112' },
];

export type ConversationStatus = 'new' | 'claimed' | 'forwarded' | 'closed';

export const STUDENT_STATUS_LABEL: Record<ConversationStatus, string> = {
  new: 'Received',
  claimed: 'Being reviewed',
  forwarded: 'With counsellor',
  closed: 'Closed',
};
