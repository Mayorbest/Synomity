import type { Timestamp } from 'firebase/firestore';

export type ConvRow = {
  id: string;
  category: string;
  preview: string;
  status: 'new' | 'claimed' | 'forwarded' | 'closed';
  urgent: boolean;
  urgentAt: Timestamp | null;
  alarm: boolean;
  claimedBy: string | null;
  claimedByName: string | null;
  forwardedToName: string | null;
  lastActivityAt: Timestamp;
};

export type StaffMsg = { id: string; seq: number; from: 'student' | 'welfare' | 'counsellor' | 'system'; text: string; at: Timestamp | null };
