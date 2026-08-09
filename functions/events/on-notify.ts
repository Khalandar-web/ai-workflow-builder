import type { Request, Response } from 'express';
import { adminQuery } from '../_utils/graphql';

export default async function handler(req: Request, res: Response) {
  try {
    const { event } = req.body;
    
    if (!event || !event.data || !event.data.new) {
      return res.status(400).json({ message: 'Invalid event payload' });
    }

    const notification = event.data.new;
    console.log(`Sending ${notification.channel} to ${notification.recipient}:`, notification.subject);

    // Simulate sending time
    await new Promise(resolve => setTimeout(resolve, 500));

    // Update status to sent
    const query = `
      mutation UpdateNotificationStatus($id: uuid!) {
        update_notifications_by_pk(pk_columns: {id: $id}, _set: { status: "sent", sent_at: "${new Date().toISOString()}" }) {
          id
        }
      }
    `;
    await adminQuery(query, { id: notification.id });

    return res.status(200).json({ message: 'Notification sent' });
  } catch (error: any) {
    console.error('on-notify error:', error);
    return res.status(500).json({ message: error.message || 'Internal Server Error' });
  }
}
