const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');
const Database = require('better-sqlite3');
const { fetchTransferEmails } = require('./gmailService');

let win;
const db = new Database('transactions.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS transactions (
    id TEXT PRIMARY KEY,
    amount REAL,
    referenceNumber TEXT,
    date TEXT,
    sourceAccount TEXT,
    destinationAccount TEXT,
    fetchedAt TEXT
  )
`);

function createWindow() {
  win = new BrowserWindow({
    width: 1300,
    height: 800,
    resizable: false,
    maximizable: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  win.setMenuBarVisibility(false);
  win.loadURL('http://localhost:3000');
}

async function checkEmails() {
  try {
    const emails = await fetchTransferEmails();
    const insert = db.prepare(`
      INSERT OR IGNORE INTO transactions 
      (id, amount, referenceNumber, date, sourceAccount, destinationAccount, fetchedAt)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    for (const tx of emails) {
      insert.run(tx.id, tx.amount, tx.referenceNumber, tx.date, tx.sourceAccount, tx.destinationAccount, tx.fetchedAt);
    }

    if (win) win.webContents.send('new-transactions', emails);
    return emails;
  } catch (err) {
    console.error('Error checking emails:', err);
    return [];
  }
}

app.whenReady().then(() => {
  createWindow();

  // Auto-check every 5 minutes
  setInterval(checkEmails, 5 * 60 * 1000);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

ipcMain.handle('get-transactions', () => {
  return db.prepare('SELECT * FROM transactions ORDER BY date DESC').all();
});

ipcMain.handle('check-now', async () => {
  return await checkEmails();
});

ipcMain.handle('reset-transactions', () => {
  db.prepare('DELETE FROM transactions').run();
  return true;
});

ipcMain.handle('add-transaction', (_, tx) => {
  const insert = db.prepare(`
    INSERT OR IGNORE INTO transactions 
    (id, amount, referenceNumber, date, sourceAccount, destinationAccount, fetchedAt)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  insert.run(tx.id, tx.amount, tx.referenceNumber, tx.date, tx.sourceAccount, tx.destinationAccount, tx.fetchedAt);
  return true;
});

ipcMain.handle('delete-transaction', (_, id) => {
  db.prepare('DELETE FROM transactions WHERE id = ?').run(id);
  return true;
});

ipcMain.handle('edit-transaction', (_, tx) => {
  db.prepare(`
    UPDATE transactions 
    SET amount = ?, date = ?, sourceAccount = ?, destinationAccount = ?, referenceNumber = ?
    WHERE id = ?
  `).run(tx.amount, tx.date, tx.sourceAccount, tx.destinationAccount, tx.referenceNumber || '-', tx.id);
  return true;
});