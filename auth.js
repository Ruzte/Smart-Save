const { google } = require('googleapis');
const fs = require('fs');
const http = require('http');
const url = require('url');

const CREDENTIALS_PATH = './credentials.json';
const TOKEN_PATH = './token.json';
const SCOPES = ['https://www.googleapis.com/auth/gmail.readonly',
                'https://www.googleapis.com/auth/gmail.modify'];

async function authenticate() {
  const credentials = JSON.parse(fs.readFileSync(CREDENTIALS_PATH));
  const { client_secret, client_id, redirect_uris } = credentials.installed;

  const oAuth2Client = new google.auth.OAuth2(
    client_id,
    client_secret,
    'http://localhost:3333'
  );

  const authUrl = oAuth2Client.generateAuthUrl({
    access_type: 'offline',
    scope: SCOPES,
  });

  console.log('\n✅ Opening browser for authentication...');
  console.log('If it does not open, paste this URL in your browser:\n');
  console.log(authUrl);

  // Open the URL in the default browser
  const open = (await import('open')).default;
  await open(authUrl);

  // Start a local server to catch the redirect
  const code = await new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const qs = new url.URL(req.url, 'http://localhost:3333').searchParams;
      const code = qs.get('code');
      res.end('Authentication successful! You can close this tab.');
      server.close();
      resolve(code);
    });
    server.listen(3333);
  });

  const { tokens } = await oAuth2Client.getToken(code);
  fs.writeFileSync(TOKEN_PATH, JSON.stringify(tokens));
  console.log('\n✅ token.json saved! You are authenticated.');
}

authenticate().catch(console.error);