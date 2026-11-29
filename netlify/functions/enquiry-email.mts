// Emails each new "Book your first conversation" enquiry.
// Runs automatically after Netlify Forms accepts a submission (spam is filtered out first).

const RECIPIENT = 'mimiofsevenoaks@gmail.com'

const FIELDS: [key: string, label: string][] = [
  ['name', 'Name'],
  ['email', 'Email'],
  ['phone', 'Phone'],
  ['topic', 'What would you like help with?'],
  ['consent', 'Agreed to be contacted'],
]

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export default {
  async formSubmitted(event: { data: Record<string, string> }) {
    const data = event.data ?? {}
    const get = (key: string) => String(data[key] ?? '').trim()
    const topic = get('topic') || 'Investments'
    const subject = get('subject') || `${get('name')}+${topic}`
    const values: Record<string, string> = { ...data, topic }

    const rows = FIELDS.map(([key, label]) => [label, String(values[key] ?? '').trim() || '-'])
    const text = rows.map(([label, value]) => `${label}: ${value}`).join('\n')
    const html =
      '<h2 style="font-family:Georgia,serif;color:#2a1d4a">New enquiry from the website</h2>' +
      '<table cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:15px">' +
      rows
        .map(
          ([label, value]) =>
            `<tr><td style="font-weight:bold;vertical-align:top;padding-right:16px">${escapeHtml(label)}</td><td>${escapeHtml(value)}</td></tr>`,
        )
        .join('') +
      '</table>'

    // Until a Resend API key is added, no email is sent: a preview is written to the function log instead.
    const apiKey = Netlify.env.get('RESEND_API_KEY')
    if (!apiKey) {
      console.warn(
        `[EMAIL NOT SENT - RESEND_API_KEY is not set] Preview of the email to ${RECIPIENT}\nSubject: ${subject}\n${text}`,
      )
      return
    }

    const replyTo = get('email')
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: Netlify.env.get('EMAIL_FROM') || 'Daya Investments website <onboarding@resend.dev>',
        to: [RECIPIENT],
        subject,
        text,
        html,
        ...(replyTo ? { reply_to: replyTo } : {}),
      }),
    })

    const result = await response.text()
    if (!response.ok) {
      // Thrown so the failure shows up as an error in the function logs.
      throw new Error(`Enquiry email to ${RECIPIENT} was rejected by Resend (${response.status}): ${result}`)
    }
    console.log(`Enquiry email to ${RECIPIENT} accepted by Resend: ${result} (subject: ${subject})`)
  },
}
