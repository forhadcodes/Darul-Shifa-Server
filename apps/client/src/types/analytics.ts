export interface MonthlyVolumeItem {
  month: string; // YYYY-MM
  appointments: number;
  revenue: number; // BDT
}

export interface OperatorAnalytics {
  totalRevenue: number;
  totalConsultations: number;
  avgRating: number;
  reviewCount: number;
  monthlyVolume: MonthlyVolumeItem[];
}

export interface TopSpecialtyItem {
  department: string;
  count: number;
  revenue: number;
}

export interface AdminAnalytics {
  totalRevenue: number;
  totalUsers: number;
  activeAppointments: number;
  topSpecialties: TopSpecialtyItem[];
}

export interface OperatorAnalyticsResponse {
  success: boolean;
  data: OperatorAnalytics;
}

export interface AdminAnalyticsResponse {
  success: boolean;
  data: AdminAnalytics;
}
