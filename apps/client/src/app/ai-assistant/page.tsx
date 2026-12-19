import type { Metadata } from 'next';
import { AiAssistantView } from '@/components/ai/AiAssistantView';

export const metadata: Metadata = {
  title: 'AI Assistant',
  description:
    'Describe your symptoms to the Darul Shifa AI assistant and get a suggested department, urgency guidance, and BMDC-verified doctor recommendations in Dhaka.',
};

export default function AiAssistantPage() {
  return <AiAssistantView />;
}
