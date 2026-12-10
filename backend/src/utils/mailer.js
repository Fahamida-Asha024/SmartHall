
export async function sendMail({ to, subject, text }) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.MAIL_FROM;

  if (!apiKey || !senderEmail) {
    throw new Error("Brevo email configuration is incomplete.");
  }

  if (!to || !subject || !text) {
    throw new Error("Email recipient, subject, and text are required.");
  }

  const response = await fetch(
    "https://api.brevo.com/v3/smtp/email",
    {
      method: "POST",
      headers: {
        accept: "application/json",
        "api-key": apiKey,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender: {
          name: process.env.MAIL_FROM_NAME || "SmartHall",
          email: senderEmail,
        },
        to: [{ email: to }],
        subject,
        textContent: text,
      }),
    }
  );

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Brevo email failed: ${error}`);
  }

  return response.json();
}
