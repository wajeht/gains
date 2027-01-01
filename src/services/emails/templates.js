export const templates = {
  'download-user-data': ({ username }) =>
    `Hi ${username},

We've finished creating a copy of the Gains data you requested. You can download your files attached.

Gains team`,

  'account-deleted': ({ reason, feedback }) =>
    `Someone deleted their account.

Reason: ${reason || 'not given'}
Feedback: ${feedback || 'not given'}

Gains`,

  'happy-birthday': ({ username }) =>
    `Hi ${username},

We would like to wish you a Happy Birthday!

Gains team`,
};
