// api/send-push.js — Vercel serverless function
// Called by the app to schedule/send a push to a subscription

import webpush from 'web-push';

webpush.setVapidDetails(
  'mailto:kwwongg@gmail.com',                       // change to your email
  process.env.VAPID_PUBLIC_KEY,
  process.env.VAPID_PRIVATE_KEY
);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { subscription, title, body } = req.body;

  if (!subscription) {
    return res.status(400).json({ error: 'Missing subscription' });
  }

  try {
    await webpush.sendNotification(
      subscription,
      JSON.stringify({ title, body })
    );
    res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Push error:', err);
    res.status(500).json({ error: err.message });
  }
}
