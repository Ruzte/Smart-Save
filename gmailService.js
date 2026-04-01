const { google } = require('googleapis');
const fs = require('fs');

const TOKEN_PATH = './token.json';
const CREDENTIALS_PATH = './credentials.json';

function getAuthClient() {
  const credentials = JSON.parse(fs.readFileSync(CREDENTIALS_PATH));
  const { client_secret, client_id } = credentials.installed;
  const auth = new google.auth.OAuth2(client_id, client_secret, 'http://localhost:3333');
  auth.setCredentials(JSON.parse(fs.readFileSync(TOKEN_PATH)));
  return auth;
}

function parseTransactionDetails(body) {
  const amountMatch = body.match(/PHP\s+([\d,]+\.?\d{0,2})/);
  const amount = amountMatch ? parseFloat(amountMatch[1].replace(/,/g, '')) : null;

  const refMatch = body.match(/Reference Number\s*:\s*(\d+)/);
  const referenceNumber = refMatch ? refMatch[1] : null;

  const dateMatch = body.match(/Date\s*:\s*([\d/]+)/);
  const date = dateMatch ? dateMatch[1] : null;

  const sourceMatch = body.match(/Source Account\s*:\s*([^\n]+)/);
  const sourceAccount = sourceMatch ? sourceMatch[1].trim() : null;

  const destMatch = body.match(/Destination Account\s*:\s*([^\n]+)/);
  const destinationAccount = destMatch ? destMatch[1].trim() : null;

  return { amount, referenceNumber, date, sourceAccount, destinationAccount };
}

async function fetchTransferEmails() {
  const auth = getAuthClient();
  const gmail = google.gmail({ version: 'v1', auth });

  const response = await gmail.users.messages.list({
    userId: 'me',
    q: 'from:notify@rcbc.com subject:"Fund Transfer Confirmation"', 
    maxResults: 100,
  });

  const messages = response.data.messages || [];
  const results = [];

  for (const msg of messages) {
    const detail = await gmail.users.messages.get({
      userId: 'me',
      id: msg.id,
      format: 'full',
    });

    const payload = detail.data.payload;
    let bodyData = payload.body?.data;

    if (!bodyData && payload.parts) {
      const textPart = payload.parts.find(p => p.mimeType === 'text/plain');
      const htmlPart = payload.parts.find(p => p.mimeType === 'text/html');
      bodyData = textPart?.body?.data || htmlPart?.body?.data;
    }

    if (!bodyData) continue;

    const decoded = Buffer.from(bodyData, 'base64').toString('utf-8');
    const details = parseTransactionDetails(decoded);

    if (details.amount) {
      results.push({
        id: msg.id,
        ...details,
        fetchedAt: new Date().toISOString(),
      });
    }
  }

  return results;
}

module.exports = { getAuthClient, fetchTransferEmails };