const { fetchTransferEmails } = require('./gmailService');

fetchTransferEmails().then(results => {
  if (results.length === 0) {
    console.log('No unread transfer confirmation emails found.');
    console.log('Try marking your RCBC Fund Transfer Confirmation email as unread in Gmail and run again.');
  } else {
    console.log(`Found ${results.length} transaction(s):\n`);
    results.forEach(tx => {
      console.log('---');
      console.log('Amount:     PHP', tx.amount);
      console.log('Ref No:    ', tx.referenceNumber);
      console.log('Date:      ', tx.date);
      console.log('From:      ', tx.sourceAccount);
      console.log('To:        ', tx.destinationAccount);
      console.log('Fetched At:', tx.fetchedAt);
    });
  }
}).catch(console.error);