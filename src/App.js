import { useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFilter, faArrowRotateLeft, faPenToSquare, faTrash, faDeleteLeft, faPiggyBank, faHouse } from '@fortawesome/free-solid-svg-icons';
import './App.css';

function App() {
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [lastChecked, setLastChecked] = useState(null);
  const [sortOrder, setSortOrder] = useState('newest');
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const [showGroupByModal, setShowGroupByModal] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [groupByMonth, setGroupByMonth] = useState(new Date().getMonth() + 1);
  const [groupByYear, setGroupByYear] = useState(new Date().getFullYear());
  const [activeFilter, setActiveFilter] = useState(null);
  const [editTx, setEditTx] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [activePage, setActivePage] = useState('transactions');
  const [showNavTab, setShowNavTab] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);

  const [newTx, setNewTx] = useState({
    date: new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }),
    amount: '',
    sourceAccount: '',
    destinationAccount: '',
    referenceNumber: '',
  });

  useEffect(() => {
    window.electronAPI.getTransactions().then(setTransactions);

    window.electronAPI.onNewTransactions((newTxs) => {
      if (newTxs.length > 0) {
        setTransactions(prev => {
          const existingIds = new Set(prev.map(t => t.id));
          const fresh = newTxs.filter(t => !existingIds.has(t.id));
          return [...fresh, ...prev];
        });
      }
      setLastChecked(new Date().toLocaleTimeString());
      setLoading(false);
    });
  }, []);

  const handleCheckNow = async () => {
    setLoading(true);
    await window.electronAPI.checkNow();
    setLastChecked(new Date().toLocaleTimeString());
    setLoading(false);
  };

  const handleReset = () => {
    setShowResetModal(true);
  };

  const confirmReset = async () => {
    await window.electronAPI.resetTransactions();
    setTransactions([]);
    setLastChecked(null);
    setShowResetModal(false);
  };

  const handleAmountChange = (e) => {
    const raw = e.target.value.replace(/,/g, '');
    if (!/^\d*\.?\d*$/.test(raw)) return;
    const formatted = raw.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    setNewTx({ ...newTx, amount: formatted });
  };

  const handleAddTransaction = async () => {
    if (!newTx.date || !newTx.amount || !newTx.sourceAccount || !newTx.destinationAccount) {
      alert('Please fill in all required fields.');
      return;
    }
    const tx = {
      id: `manual-${Date.now()}`,
      amount: parseFloat(newTx.amount.replace(/,/g, '')),
      date: newTx.date,
      sourceAccount: newTx.sourceAccount,
      destinationAccount: newTx.destinationAccount,
      referenceNumber: newTx.referenceNumber || '-',
      fetchedAt: new Date().toISOString(),
    };
    await window.electronAPI.addTransaction(tx);
    setTransactions(prev => [tx, ...prev]);
    setShowAddModal(false);
    setNewTx({ date: '', amount: '', sourceAccount: '', destinationAccount: '', referenceNumber: '' });
  };

  const totalAmount = transactions.reduce((sum, tx) => sum + tx.amount, 0);

  const sortedTransactions = [...transactions]
    .filter(tx => {
      if (!activeFilter) return true;
      const [month, _day, year] = tx.date.split('/');
      return parseInt(month) === activeFilter.month && parseInt(year) === activeFilter.year;
    })
    .sort((a, b) => {
      const [monthA, dayA, yearA] = a.date.split('/');
      const [monthB, dayB, yearB] = b.date.split('/');
      const dateA = new Date(yearA, monthA - 1, dayA);
      const dateB = new Date(yearB, monthB - 1, dayB);
      return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
    });

  function formatAccount(account) {
    if (!account) return '';
    const bankMatch = account.match(/\(([^)]+)\)/);
    if (!bankMatch) return account;
    const lastFour = account.replace(/X/g, '').trim().slice(-4);
    const bankName = bankMatch[1].replace(/\s*-\s*$/, '').trim();
    return `${bankName} - ${lastFour}`;
  }

  const resetNewTx = () => {
    setNewTx({
      date: new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }),
      amount: '',
      sourceAccount: '',
      destinationAccount: '',
      referenceNumber: '',
    });
    setShowAddModal(false);
  };

  const handleEditTransaction = async () => {
    if (!editTx.date || !editTx.amount || !editTx.sourceAccount || !editTx.destinationAccount) {
      alert('Please fill in all required fields.');
      return;
    }
    const updated = {
      ...editTx,
      amount: parseFloat(editTx.amount.toString().replace(/,/g, '')),
    };
    await window.electronAPI.editTransaction(updated);
    setTransactions(prev => prev.map(tx => tx.id === updated.id ? updated : tx));
    setEditTx(null);
  };

  const handleDeleteTransaction = async (id) => {
    setDeleteId(id);
  };

  const confirmDelete = async () => {
    await window.electronAPI.deleteTransaction(deleteId);
    setTransactions(prev => prev.filter(tx => tx.id !== deleteId));
    setDeleteId(null);
  };

  return (
    <div className="root">

      {/* Logo Bar */}
      <div className="logo-bar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <img
            src="/Smart Save Logo.png"
            alt="Smart Save"
            className="logo-img"
            onClick={() => setShowNavTab(!showNavTab)}
            style={{ cursor: 'pointer' }}
          />
          <div className={`nav-tab ${showNavTab ? 'nav-tab-visible' : ''}`}>
            <button
              onClick={() => { setActivePage('savings'); setShowNavTab(false); }}
              className={`nav-button ${activePage === 'savings' ? 'nav-button-active' : ''}`}
            >
              <FontAwesomeIcon icon={faPiggyBank} />
            </button>
            <button
              onClick={() => { setActivePage('transactions'); setShowNavTab(false); }}
              className={`nav-button ${activePage === 'transactions' ? 'nav-button-active' : ''}`}
            >
              <FontAwesomeIcon icon={faHouse} />
            </button>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {lastChecked && (
            <span className="last-checked">Last checked: {lastChecked}</span>
          )}
          <button onClick={handleCheckNow} disabled={loading} className="reset-button">
            {loading ? <span className="spinner"></span> : <FontAwesomeIcon icon={faArrowRotateLeft} />}
          </button>
          <button onClick={handleReset} className="clear-button">
            <FontAwesomeIcon icon={faDeleteLeft} />
          </button>
        </div>
      </div>

      {/* Main Content */}
      {activePage === 'transactions' ? (
        <div className="main-content">

          {/* Left Column */}
          <div className="left-column">

            {/* Function Bar */}
            <div className="function-bar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <button onClick={() => setShowAddModal(true)} className="check-button">
                  Add Transaction
                </button>
              </div>
              <div style={{ position: 'relative' }}>
                <button className="groupby-button" onClick={() => setShowGroupByModal(true)}>
                  Group By {activeFilter ? `(${new Date(activeFilter.year, activeFilter.month - 1).toLocaleString('default', { month: 'long' })} ${activeFilter.year})` : ''}
                </button>
                {activeFilter && (
                  <button className="clear-filter-button" onClick={() => setActiveFilter(null)}>
                    ✕
                  </button>
                )}
                <button
                  onClick={() => setShowSortDropdown(!showSortDropdown)}
                  className="sort-button"
                >
                  <FontAwesomeIcon icon={faFilter} />
                </button>
                {showSortDropdown && (
                  <div className="sort-dropdown">
                    <div
                      className={`sort-option ${sortOrder === 'newest' ? 'active' : ''}`}
                      onClick={() => { setSortOrder('newest'); setShowSortDropdown(false); }}
                    >
                      Newest First
                    </div>
                    <div
                      className={`sort-option ${sortOrder === 'oldest' ? 'active' : ''}`}
                      onClick={() => { setSortOrder('oldest'); setShowSortDropdown(false); }}
                    >
                      Oldest First
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Transaction Table */}
            <div className="table-container">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Amount</th>
                    <th>From</th>
                    <th>To</th>
                    <th>Ref No.</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {sortedTransactions.length === 0 ? (
                    <tr className="empty-row">
                      <td colSpan={6}>No transactions yet. Click the sync button to fetch.</td>
                    </tr>
                  ) : (
                    sortedTransactions.map((tx) => (
                      <tr key={tx.id}>
                        <td>{tx.date}</td>
                        <td className="amount-cell">PHP {tx.amount.toLocaleString()}</td>
                        <td>{formatAccount(tx.sourceAccount)}</td>
                        <td>{formatAccount(tx.destinationAccount)}</td>
                        <td>{tx.referenceNumber === 'N/A' ? '-' : tx.referenceNumber}</td>
                        {tx.id.startsWith('manual-') && (
                          <td>
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                              <button className="row-edit-button" onClick={() => setEditTx({ ...tx, amount: tx.amount.toLocaleString() })}>
                                <FontAwesomeIcon icon={faPenToSquare} />
                              </button>
                              <button className="row-delete-button" onClick={() => handleDeleteTransaction(tx.id)}>
                                <FontAwesomeIcon icon={faTrash} />
                              </button>
                            </div>
                          </td>
                        )}
                        {!tx.id.startsWith('manual-') && <td></td>}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

          </div>

          {/* Right Column */}
          <div className="right-column">
            <div className="graph-placeholder">
              <span className="placeholder-text">📊 Graphs coming soon</span>
            </div>
            <div className="output-box">
              <span className="output-label">Total Transferred</span>
              <span className="output-value">PHP {totalAmount.toLocaleString()}</span>
            </div>
          </div>

        </div>
      ) : (
        <div className="main-content">
          <div className="savings-placeholder">
            <FontAwesomeIcon icon={faPiggyBank} style={{ fontSize: 48, color: 'rgba(255,255,255,0.3)', marginBottom: 16 }} />
            <span className="placeholder-text">Savings page coming soon</span>
          </div>
        </div>
      )}

      {/* Group By Modal */}
      {showGroupByModal && (
        <div className="modal-overlay" onClick={() => setShowGroupByModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Group By</h3>
            <div className="modal-dropdowns">
              <select
                className="modal-select"
                value={groupByMonth}
                onChange={(e) => setGroupByMonth(Number(e.target.value))}
              >
                <option value={1}>January</option>
                <option value={2}>February</option>
                <option value={3}>March</option>
                <option value={4}>April</option>
                <option value={5}>May</option>
                <option value={6}>June</option>
                <option value={7}>July</option>
                <option value={8}>August</option>
                <option value={9}>September</option>
                <option value={10}>October</option>
                <option value={11}>November</option>
                <option value={12}>December</option>
              </select>
              <select
                className="modal-select"
                value={groupByYear}
                onChange={(e) => setGroupByYear(Number(e.target.value))}
              >
                {[2023, 2024, 2025, 2026].map(year => (
                  <option key={year} value={year}>{year}</option>
                ))}
              </select>
            </div>
            <button className="modal-apply-button" onClick={() => {
              setActiveFilter({ month: groupByMonth, year: groupByYear });
              setShowGroupByModal(false);
            }}>
              Apply
            </button>
          </div>
        </div>
      )}

      {/* Add Transaction Modal */}
      {showAddModal && (
        <div className="modal-overlay" onClick={resetNewTx}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Add Offline Transaction</h3>
            <div className="modal-form">
              <div className="form-group">
                <label className="form-label">Date</label>
                <input
                  className="form-input"
                  type="text"
                  placeholder="MM/DD/YYYY"
                  value={newTx.date}
                  onChange={(e) => setNewTx({ ...newTx, date: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Amount (PHP)</label>
                <input
                  className="form-input"
                  type="text"
                  placeholder="0.00"
                  value={newTx.amount}
                  onChange={handleAmountChange}
                />
              </div>
              <div className="form-group">
                <label className="form-label">From Where</label>
                <select
                  className="form-input"
                  value={newTx.sourceAccount}
                  onChange={(e) => {
                    if (e.target.value === '__add__') return;
                    setNewTx({ ...newTx, sourceAccount: e.target.value });
                  }}
                >
                  <option value="" disabled hidden>Select Option</option>
                  <option value="RCBC ATM">RCBC ATM</option>
                  <option value="__add__">+ Add</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">To Where</label>
                <select
                  className="form-input"
                  value={newTx.destinationAccount}
                  onChange={(e) => {
                    if (e.target.value === '__add__') return;
                    setNewTx({ ...newTx, destinationAccount: e.target.value });
                  }}
                >
                  <option value="" disabled hidden>Select Option</option>
                  <option value="Personal">Personal</option>
                  <option value="__add__">+ Add</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reference Number <span style={{ opacity: 0.5 }}>(optional)</span></label>
                <input
                  className="form-input"
                  type="text"
                  placeholder="e.g. 00012345"
                  value={newTx.referenceNumber}
                  onChange={(e) => setNewTx({ ...newTx, referenceNumber: e.target.value })}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
              <button className="modal-cancel-button" onClick={resetNewTx}>
                Cancel
              </button>
              <button className="modal-apply-button" onClick={handleAddTransaction}>
                Add Transaction
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Transaction Modal */}
      {editTx && (
        <div className="modal-overlay" onClick={() => setEditTx(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Edit Transaction</h3>
            <div className="modal-form">
              <div className="form-group">
                <label className="form-label">Date</label>
                <input
                  className="form-input"
                  type="text"
                  placeholder="MM/DD/YYYY"
                  value={editTx.date}
                  onChange={(e) => setEditTx({ ...editTx, date: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Amount (PHP)</label>
                <input
                  className="form-input"
                  type="text"
                  placeholder="0.00"
                  value={editTx.amount}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/,/g, '');
                    if (!/^\d*\.?\d*$/.test(raw)) return;
                    const formatted = raw.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
                    setEditTx({ ...editTx, amount: formatted });
                  }}
                />
              </div>
              <div className="form-group">
                <label className="form-label">From Account</label>
                <select
                  className="form-input"
                  value={editTx.sourceAccount}
                  onChange={(e) => setEditTx({ ...editTx, sourceAccount: e.target.value })}
                >
                  <option value="" disabled hidden>From where</option>
                  <option value="RCBC ATM">RCBC ATM</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">To Account</label>
                <select
                  className="form-input"
                  value={editTx.destinationAccount}
                  onChange={(e) => setEditTx({ ...editTx, destinationAccount: e.target.value })}
                >
                  <option value="" disabled hidden>To</option>
                  <option value="Personal">Personal</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Reference Number <span style={{ opacity: 0.5 }}>(optional)</span></label>
                <input
                  className="form-input"
                  type="text"
                  placeholder="e.g. 00012345"
                  value={editTx.referenceNumber === '-' ? '' : editTx.referenceNumber}
                  onChange={(e) => setEditTx({ ...editTx, referenceNumber: e.target.value })}
                />
              </div>
            </div>
            <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
              <button className="modal-cancel-button" onClick={() => setEditTx(null)}>
                Cancel
              </button>
              <button className="modal-apply-button" onClick={handleEditTransaction}>
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteId && (
        <div className="modal-overlay" onClick={() => setDeleteId(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Delete Transaction</h3>
            <p className="modal-placeholder">Are you sure you want to delete this transaction? This cannot be undone.</p>
            <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
              <button className="modal-cancel-button" onClick={() => setDeleteId(null)}>
                Cancel
              </button>
              <button className="modal-delete-button" onClick={confirmDelete}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reset Confirmation Modal */}
      {showResetModal && (
        <div className="modal-overlay" onClick={() => setShowResetModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <h3 className="modal-title">Clear All Transactions</h3>
            <p className="modal-placeholder">Are you sure you want to clear all transactions? This will remove all transactions until you update it again.</p>
            <div style={{ display: 'flex', gap: 12, marginTop: 8 }}>
              <button className="modal-cancel-button" onClick={() => setShowResetModal(false)}>
                Cancel
              </button>
              <button className="modal-delete-button" onClick={confirmReset}>
                Clear All
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;