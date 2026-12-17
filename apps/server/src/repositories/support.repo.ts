import crypto from 'node:crypto';
import { collections } from '../db/collections.ts';
import type { SupportTicketDoc } from '../types/index.ts';

function generateTicketId(): string {
  return `TKT-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
}

export async function createSupportTicket(input: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<SupportTicketDoc> {
  const now = new Date();
  const ticket: SupportTicketDoc = {
    ticketId: generateTicketId(),
    name: input.name,
    email: input.email,
    subject: input.subject,
    message: input.message,
    status: 'Open',
    createdAt: now,
    updatedAt: now,
  };
  await collections.supportTickets().insertOne(ticket);
  return ticket;
}
