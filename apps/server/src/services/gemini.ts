import { GoogleGenAI, Type } from '@google/genai';
import { env } from '../config/env.ts';
import { listDepartments } from '../repositories/department.repo.ts';
import { type DoctorListItem, featuredDoctors, listDoctors } from '../repositories/doctor.repo.ts';

export type TriageUrgency = 'low' | 'moderate' | 'urgent';

export interface TriageResult {
  reply: string;
  department: string;
  urgency: TriageUrgency;
  disclaimer: string;
  doctors: DoctorListItem[];
}

const MEDICAL_DISCLAIMER =
  'This AI assistant provides general medical navigation only and is not a substitute for professional medical diagnosis or emergency care. For life-threatening emergencies in Bangladesh, call 999 or visit the nearest hospital emergency department immediately.';

const RED_FLAG_PATTERN =
  /\b(chest pain|heart attack|shortness of breath|difficulty breathing|can'?t breathe|unconscious|fainting|stroke|paralysis|slurred speech|seizure|convulsion|severe bleeding|coughing blood|vomiting blood|suicidal|suicide|self[- ]harm|anaphylaxis|severe allergic)\b/i;

const FALLBACK_DEPARTMENTS = [
  'Cardiology',
  'Neurology',
  'Pediatrics',
  'Dermatology',
  'Orthopedics',
  'General Medicine',
];

let genAiClient: GoogleGenAI | null = null;

function getGenAI(): GoogleGenAI | null {
  if (!env.GEMINI_API_KEY) return null;
  if (!genAiClient) {
    genAiClient = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  }
  return genAiClient;
}

function heuristicDepartment(message: string, available: string[]): string {
  const text = message.toLowerCase();
  const rules: Array<[RegExp, string]> = [
    [/\b(chest|heart|palpitation|blood pressure|hypertension|bp|ecg)\b/, 'Cardiology'],
    [/\b(headache|migraine|dizzy|dizziness|seizure|numbness|stroke|nerve|memory)\b/, 'Neurology'],
    [/\b(child|baby|infant|toddler|kid|pediatric|vaccination)\b/, 'Pediatrics'],
    [/\b(skin|rash|acne|eczema|itch|hair loss|allergy|nail)\b/, 'Dermatology'],
    [/\b(bone|joint|knee|back pain|spine|fracture|sprain|arthritis|shoulder)\b/, 'Orthopedics'],
  ];

  for (const [pattern, dept] of rules) {
    if (pattern.test(text)) {
      const match = available.find((d) => d.toLowerCase() === dept.toLowerCase());
      if (match) return match;
    }
  }

  return available.find((d) => d.toLowerCase() === 'general medicine') ?? available[0] ?? 'General Medicine';
}

function normalizeDepartment(candidate: string | undefined, available: string[]): string {
  if (!candidate) return available[0] ?? 'General Medicine';
  const match = available.find((d) => d.toLowerCase() === candidate.trim().toLowerCase());
  return match ?? available.find((d) => d.toLowerCase() === 'general medicine') ?? available[0] ?? 'General Medicine';
}

async function topDoctorsForDepartment(department: string): Promise<DoctorListItem[]> {
  const matched = await listDoctors({
    department,
    sort: 'rating',
    page: 1,
    limit: 3,
  });

  const doctors = [...matched.data];
  if (doctors.length < 3) {
    const fallback = await featuredDoctors(6);
    const seen = new Set(doctors.map((d) => d._id?.toHexString()));
    for (const doc of fallback) {
      const id = doc._id?.toHexString();
      if (id && !seen.has(id)) {
        doctors.push(doc);
        seen.add(id);
      }
      if (doctors.length >= 3) break;
    }
  }

  return doctors.slice(0, 3);
}

export async function runSymptomTriage(message: string): Promise<TriageResult> {
  const deptDocs = await listDepartments();
  const availableDepartments = deptDocs.length > 0 ? deptDocs.map((d) => d.name) : FALLBACK_DEPARTMENTS;
  const hasRedFlag = RED_FLAG_PATTERN.test(message);

  let reply = '';
  let department = heuristicDepartment(message, availableDepartments);
  let urgency: TriageUrgency = hasRedFlag ? 'urgent' : 'moderate';

  const ai = getGenAI();
  if (ai) {
    try {
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-flash-lite',
        contents: [
          `You are a compassionate clinical triage assistant for Darul Shifa Doctor Portal in Bangladesh.`,
          `Available departments: ${availableDepartments.join(', ')}.`,
          `Patient symptoms: "${message}"`,
          `Respond concisely with:`,
          `- reply: 2-4 helpful, compassionate sentences recommending next steps without diagnosing.`,
          `- department: exactly one department name from the available departments list.`,
          `- urgency: "urgent" for red-flag/emergency symptoms (chest pain, breathing difficulty, stroke signs, severe bleeding, unconsciousness, seizure, suicidal crisis), "moderate" for symptoms needing timely doctor consultation, or "low" for mild routine queries.`,
        ].join('\n'),
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: { type: Type.STRING },
              department: { type: Type.STRING },
              urgency: { type: Type.STRING, enum: ['low', 'moderate', 'urgent'] },
            },
            required: ['reply', 'department', 'urgency'],
          },
        },
      });

      const parsed = JSON.parse(response.text ?? '{}') as {
        reply?: string;
        department?: string;
        urgency?: TriageUrgency;
      };

      if (parsed.reply?.trim()) reply = parsed.reply.trim();
      department = normalizeDepartment(parsed.department, availableDepartments);
      if (parsed.urgency === 'low' || parsed.urgency === 'moderate' || parsed.urgency === 'urgent') {
        urgency = hasRedFlag ? 'urgent' : parsed.urgency;
      }
    } catch {
      // Fall back cleanly if Gemini rate-limits or is temporarily unavailable.
    }
  }

  if (!reply) {
    reply = hasRedFlag
      ? `Your symptoms may require urgent medical attention. Please seek immediate emergency care (call 999 or visit the nearest emergency department in Dhaka) and consult a ${department} specialist as soon as possible.`
      : `Based on the symptoms you described, consulting a verified ${department} specialist is recommended for a proper clinical evaluation. You can review the top-rated specialists below and book an in-person or online appointment.`;
  }

  const doctors = await topDoctorsForDepartment(department);

  return {
    reply,
    department,
    urgency,
    disclaimer: MEDICAL_DISCLAIMER,
    doctors,
  };
}
