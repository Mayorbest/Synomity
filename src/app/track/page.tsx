'use client';
import { StudentOnly } from '@/components/AuthProvider';
import { TrackForm } from '@/components/TrackForm';
import { BarHeader, StudentPage } from '@/components/ui';

export default function TrackPage() {
  return (
    <StudentOnly>
      <StudentPage>
        <BarHeader title="Track a conversation" subtitle="Use your tracking ID and PIN" />
        <div className="p-[18px]"><TrackForm title="Your conversation" /></div>
      </StudentPage>
    </StudentOnly>
  );
}
