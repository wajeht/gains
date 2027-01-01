export const templates = {
  'download-user-data': ({ username }: { username: string }) =>
    `Hi ${username},

We've finished creating a copy of the Gains data you requested. You can download your files attached.

Gains team`,

  'account-deleted': ({ reason, feedback }: { reason?: string; feedback?: string }) =>
    `Someone deleted their account.

Reason: ${reason || 'not given'}
Feedback: ${feedback || 'not given'}

Gains`,

  'happy-birthday': ({ username }: { username: string }) =>
    `Hi ${username},

We would like to wish you a Happy Birthday!

Gains team`,
};

export type Templates = typeof templates;
