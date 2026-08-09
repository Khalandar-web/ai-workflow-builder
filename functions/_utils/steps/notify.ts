import { adminQuery } from '../graphql';

function replaceTemplateVars(template: string, input: any): string {
  if (typeof template !== 'string') return template;
  return template.replace(/\{\{input\.([a-zA-Z0-9_]+)\}\}/g, (match, p1) => {
    return input && input[p1] !== undefined ? String(input[p1]) : match;
  });
}

export async function executeNotify(stepConfig: any, input: any, orgId?: string): Promise<{ output: any, error?: string }> {
  try {
    const { channel, recipient, subject_template, body_template } = stepConfig;

    if (!orgId) throw new Error("org_id is required for notify step");

    const subject = replaceTemplateVars(subject_template || '', input);
    const body = replaceTemplateVars(body_template || '', input);

    const query = `
      mutation InsertNotification($channel: String!, $recipient: String!, $subject: String, $body: String!, $orgId: uuid!) {
        insert_notifications_one(object: {
          org_id: $orgId,
          channel: $channel,
          recipient: $recipient,
          subject: $subject,
          body: $body,
          status: "pending"
        }) {
          id
        }
      }
    `;

    const result = await adminQuery(query, {
      channel,
      recipient,
      subject,
      body,
      orgId
    });

    return { output: { notification_id: result.insert_notifications_one.id } };
  } catch (error: any) {
    return { output: null, error: error.message || 'Unknown error during notify' };
  }
}
