import type { DoctorSummary } from './doctor';

export type TriageUrgency = 'low' | 'moderate' | 'urgent';

export interface TriageResult {
  reply: string;
  department: string;
  urgency: TriageUrgency;
  disclaimer: string;
  doctors: DoctorSummary[];
}

export interface TriageApiResponse extends TriageResult {
  success: boolean;
}
