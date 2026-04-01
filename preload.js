const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  getTransactions: () => ipcRenderer.invoke('get-transactions'),
  checkNow: () => ipcRenderer.invoke('check-now'),
  resetTransactions: () => ipcRenderer.invoke('reset-transactions'),
  addTransaction: (tx) => ipcRenderer.invoke('add-transaction', tx),
  deleteTransaction: (id) => ipcRenderer.invoke('delete-transaction', id),
  editTransaction: (tx) => ipcRenderer.invoke('edit-transaction', tx),
  onNewTransactions: (callback) =>
    ipcRenderer.on('new-transactions', (_, data) => callback(data)),
});