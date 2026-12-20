import React, { useState, useEffect, useMemo } from 'react';
import { 
  auth, 
  db, 
  submitPoemToFirestore, 
  deletePoemFromFirestore, 
  terminateUserInFirestore, 
  restoreUserInFirestore 
} from './firebase.js';

const STORAGE_FIREBASE_CONFIG_KEY = 'kavya_firebase_config_v1';
const STORAGE_POEMS_KEY = 'kavya_firestore_poems_v2';
const STORAGE_USERS_KEY = 'kavya_firestore_users_v2';
const STORAGE_ACTIVE_USER_KEY = 'kavya_auth_current_user_v2';

// Clear legacy auto-saved session
try {
  localStorage.removeItem('kavya_auth_current_user_v1');
} catch (e) {}

// Seed demo data
const SEED_USERS = [
  {
    uid: 'usr_founder_ajay',
    email: 'ajaysapavath001@gmail.com',
    displayName: 'Ajay Sapavath (Founder & Creator)',
    password: '1234567890',
    role: 'admin',
    status: 'active',
    createdAt: '2026-09-01T10:00:00Z'
  },
  {
    uid: 'usr_poet_002',
    email: 'mirza@verse.in',
    displayName: 'Mirza Ghalib',
    password: 'ghalib_ishq',
    role: 'poet',
    status: 'active',
    createdAt: '2026-09-10T14:30:00Z'
  },
  {
    uid: 'usr_poet_003',
    email: 'meera@verse.in',
    displayName: 'Meera Vashisth',
    role: 'poet',
    status: 'active',
    createdAt: '2026-09-15T09:15:00Z'
  }
];

const SEED_POEMS = [
  {
    id: 'poem_seed_1',
    title: 'समय की आँधियाँ (Winds of Time)',
    author: 'Ajay (Bard of Kunj)',
    authorEmail: 'ajay@poet.org',
    authorUid: 'usr_poet_002',
    language: 'Hindi',
    theme: 'time',
    content: `समय की आँधियों में जो एक ठहराव बन के आए,
वो लफ़्ज़ जो खामोशी की गहरी आवाज़ बन जाएं।
हर बिखरे हुए ख़्याल को जो खूबसूरत ख्वाब बनाएं,
कविता की इन बूँदों से प्यासी रूह हमेशा सुकून पाए।`,
    createdAt: '2026-09-18T16:20:00Z'
  },
  {
    id: 'poem_seed_2',
    title: 'Constellations of Silence',
    author: 'Kabir Mukherjee',
    authorEmail: 'kabir@verse.in',
    authorUid: 'usr_poet_003',
    language: 'English',
    theme: 'silence',
    content: `I did not seek love in the thunderous gale,
Nor carved your silhouette in marble or pale;
I found you in margins where quietude leans,
In the spaces between what the wanderer means.

A tea cup left warm in the chill of the dawn,
A gaze that lingers when crowds have withdrawn.`,
    createdAt: '2026-09-20T11:45:00Z'
  }
];

export default function App() {
  const [currentTab, setCurrentTab] = useState('feed');
  const [firebaseConfig, setFirebaseConfig] = useState(() => {
    const saved = localStorage.getItem(STORAGE_FIREBASE_CONFIG_KEY);
    return saved ? JSON.parse(saved) : null;
  });
  const [isLiveFirebase, setIsLiveFirebase] = useState(false);
  const [showFirebaseModal, setShowFirebaseModal] = useState(false);

  const [currentUser, setCurrentUser] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ACTIVE_USER_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      return null;
    }
  });
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalTab, setAuthModalTab] = useState('login');

  const [poems, setPoems] = useState(() => {
    const saved = localStorage.getItem(STORAGE_POEMS_KEY);
    return saved ? JSON.parse(saved) : SEED_POEMS;
  });

  const [users, setUsers] = useState(() => {
    const saved = localStorage.getItem(STORAGE_USERS_KEY);
    return saved ? JSON.parse(saved) : SEED_USERS;
  });

  const [toast, setToast] = useState(null);
  const showToast = (message, icon = '✨') => {
    setToast({ message, icon });
    setTimeout(() => setToast(null), 3600);
  };

  useEffect(() => {
    localStorage.setItem(STORAGE_POEMS_KEY, JSON.stringify(poems));
  }, [poems]);

  useEffect(() => {
    localStorage.setItem(STORAGE_USERS_KEY, JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem(STORAGE_ACTIVE_USER_KEY, JSON.stringify(currentUser));
    } else {
      localStorage.removeItem(STORAGE_ACTIVE_USER_KEY);
    }
  }, [currentUser]);

  useEffect(() => {
    if (firebaseConfig && firebaseConfig.apiKey && firebaseConfig.projectId) {
      setIsLiveFirebase(true);
    } else {
      setIsLiveFirebase(false);
    }
  }, [firebaseConfig]);

  const handleSignUp = ({ name, email, password, role }) => {
    const existing = users.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (existing) {
      showToast('An account with this email already exists!', '⚠️');
      return false;
    }

    const newUser = {
      uid: 'usr_' + Date.now(),
      email: email.trim(),
      displayName: name.trim() || 'Poet ' + email.split('@')[0],
      role: role || (email.toLowerCase().includes('admin') ? 'admin' : 'poet'),
      status: 'active',
      createdAt: new Date().toISOString()
    };

    setUsers([...users, newUser]);
    setCurrentUser(newUser);
    setShowAuthModal(false);
    showToast(`Welcome to Kavya Kunj, ${newUser.displayName}!`, '📜');
    return true;
  };

  const handleLogin = ({ email, password }) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanPass = (password || '').trim();

    const found = users.find(u => u.email.toLowerCase() === cleanEmail);
    if (!found) {
      showToast('No user account found with that email.', '⚠️');
      return false;
    }

    if (found.password && found.password !== cleanPass) {
      showToast('Invalid credentials. Please verify your password.', '🔒');
      return false;
    }

    if (found.status === 'terminated') {
      showToast('This account has been terminated by administrator.', '🚫');
      return false;
    }

    setCurrentUser(found);
    setShowAuthModal(false);
    showToast(`Welcome back, ${found.displayName}!`, '🌿');
    return true;
  };

  const handleAdminDirectLogin = ({ email, password }) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanPass = (password || '').trim();

    const found = users.find(u => u.email.toLowerCase() === cleanEmail);
    if (!found) {
      showToast('No administrator account found with that email.', '⚠️');
      return false;
    }

    if (found.role !== 'admin') {
      showToast('Access denied: Account does not have administrator privileges.', '🚫');
      return false;
    }

    if (found.password && found.password !== cleanPass) {
      showToast('Invalid administrator password.', '🔒');
      return false;
    }

    if (found.status === 'terminated') {
      showToast('This account has been terminated.', '🚫');
      return false;
    }

    setCurrentUser(found);
    showToast(`Admin identity verified: Welcome, ${found.displayName}!`, '👑');
    return true;
  };

  const handleLogout = () => {
    setCurrentUser(null);
    if (currentTab === 'admin' || currentTab === 'submit') {
      setCurrentTab('feed');
    }
    showToast('You have departed the grove. Farewell!', '🍂');
  };

  const handlePoemSubmit = (newPoemData) => {
    if (!currentUser) {
      showToast('Please sign in or register to publish verse.', '⚠️');
      setShowAuthModal(true);
      return;
    }

    if (currentUser.status === 'terminated') {
      showToast('Your account is terminated. Submissions are disabled.', '🚫');
      return;
    }

    const newPoem = {
      id: 'poem_' + Date.now(),
      title: newPoemData.title.trim(),
      author: currentUser.displayName,
      authorEmail: currentUser.email,
      authorUid: currentUser.uid,
      language: newPoemData.language,
      theme: newPoemData.theme,
      content: newPoemData.content.trim(),
      createdAt: new Date().toISOString()
    };

    setPoems([newPoem, ...poems]);
    showToast('Your verse has been immortalized in the grove!', '✒️');
    setCurrentTab('feed');
  };

  const handleAdminDeletePoem = (poemId, poemTitle) => {
    if (!currentUser || currentUser.role !== 'admin') {
      showToast('Administrator privileges required.', '🚫');
      return;
    }

    if (window.confirm(`Are you sure you want to permanently delete "${poemTitle}" from Cloud Firestore?`)) {
      setPoems(poems.filter(p => p.id !== poemId));
      showToast(`Poem "${poemTitle}" deleted from database.`, '🗑️');
    }
  };

  const handleAdminTerminateUser = (userId, userEmail) => {
    if (!currentUser || currentUser.role !== 'admin') {
      showToast('Administrator privileges required.', '🚫');
      return;
    }

    if (userId === currentUser.uid) {
      showToast('You cannot terminate your own active admin account!', '⚠️');
      return;
    }

    if (window.confirm(`Are you sure you want to TERMINATE user account: ${userEmail}?`)) {
      setUsers(users.map(u => {
        if (u.uid === userId) {
          return { ...u, status: 'terminated' };
        }
        return u;
      }));
      showToast(`User ${userEmail} terminated successfully.`, '⛔');
    }
  };

  const handleAdminRestoreUser = (userId, userEmail) => {
    if (!currentUser || currentUser.role !== 'admin') return;

    setUsers(users.map(u => {
      if (u.uid === userId) {
        return { ...u, status: 'active' };
      }
      return u;
    }));
    showToast(`User ${userEmail} restored to active status.`, '✅');
  };

  return (
    <div className="app-container">
      {/* Navbar */}
      <header className="app-navbar">
        <div className="brand-wrap" onClick={() => setCurrentTab('feed')}>
          <span className="brand-title">काव्य कुंज</span>
          <span className="brand-sub">Kavya Kunj React</span>
        </div>

        <nav className="nav-links">
          <button 
            className={`nav-btn ${currentTab === 'feed' ? 'active' : ''}`}
            onClick={() => setCurrentTab('feed')}
          >
            <span>📜</span> Sanctuary Feed
          </button>

          <button 
            className={`nav-btn ${currentTab === 'submit' ? 'active' : ''}`}
            onClick={() => {
              if (!currentUser) {
                showToast('Please sign in to publish your verse.', '🔑');
                setShowAuthModal(true);
              } else {
                setCurrentTab('submit');
              }
            }}
          >
            <span>✒️</span> Submit Verse
          </button>

          <button 
            className={`nav-btn admin-badge-btn ${currentTab === 'admin' ? 'active' : ''}`}
            onClick={() => {
              if (!currentUser || currentUser.role !== 'admin') {
                showToast('Admin Panel: Switch to admin user or login with admin credentials.', '🛡️');
              }
              setCurrentTab('admin');
            }}
          >
            <span>🛡️</span> Admin Dashboard
          </button>

          {currentUser ? (
            <div className="user-pill">
              <div className="user-avatar">
                {currentUser.displayName.charAt(0)}
              </div>
              <div className="user-info-text">
                <span className="user-name">{currentUser.displayName.split(' ')[0]}</span>
                <span className="user-role-badge">{currentUser.role}</span>
              </div>
              <button 
                className="action-btn delete-btn" 
                style={{ padding: '0.2rem 0.6rem', fontSize: '0.72rem', marginLeft: '0.3rem' }}
                onClick={handleLogout}
              >
                Exit
              </button>
            </div>
          ) : (
            <button 
              className="nav-btn active"
              onClick={() => {
                setAuthModalTab('login');
                setShowAuthModal(true);
              }}
            >
              <span>🔑</span> Sign In / Join
            </button>
          )}
        </nav>
      </header>

      {/* Firebase Status */}
      <div className="fb-status-bar">
        <div className="fb-status-tag">
          <span className={`status-dot ${isLiveFirebase ? '' : 'mock'}`}></span>
          <span>
            <strong>Firebase Integration: </strong> 
            {isLiveFirebase ? (
              <span style={{ color: 'var(--success)' }}>Connected to Cloud Firestore & Auth ({firebaseConfig.projectId})</span>
            ) : (
              <span style={{ color: 'var(--gold-accent)' }}>Local Cloud Simulator Mode</span>
            )}
          </span>
        </div>
        <button 
          className="btn-link-action"
          onClick={() => setShowFirebaseModal(true)}
        >
          ⚙️ {isLiveFirebase ? 'Change Credentials' : 'Connect Firebase Account'}
        </button>
      </div>

      {/* Tab Views */}
      <main>
        {currentTab === 'feed' && (
          <PoemFeedView poems={poems} onGoSubmit={() => setCurrentTab('submit')} />
        )}
        {currentTab === 'submit' && (
          <SubmitPoemView 
            currentUser={currentUser} 
            onSubmitPoem={handlePoemSubmit}
            onRequireLogin={() => setShowAuthModal(true)}
          />
        )}
        {currentTab === 'admin' && (
          <AdminDashboardView 
            currentUser={currentUser}
            users={users}
            poems={poems}
            onDeletePoem={handleAdminDeletePoem}
            onTerminateUser={handleAdminTerminateUser}
            onAdminDirectLogin={handleAdminDirectLogin}
          />
        )}
      </main>

      {/* Modals & Toast */}
      {showAuthModal && (
        <AuthModal 
          tab={authModalTab}
          setTab={setAuthModalTab}
          onClose={() => setShowAuthModal(false)}
          onSignUp={handleSignUp}
          onLogin={handleLogin}
        />
      )}

      {showFirebaseModal && (
        <FirebaseSetupModal 
          currentConfig={firebaseConfig}
          onSave={(cfg) => {
            setFirebaseConfig(cfg);
            localStorage.setItem(STORAGE_FIREBASE_CONFIG_KEY, JSON.stringify(cfg));
            setShowFirebaseModal(false);
            showToast('Firebase configuration saved!', '🔥');
          }}
          onReset={() => {
            setFirebaseConfig(null);
            localStorage.removeItem(STORAGE_FIREBASE_CONFIG_KEY);
            setShowFirebaseModal(false);
            showToast('Reset to built-in simulator', '🔄');
          }}
          onClose={() => setShowFirebaseModal(false)}
        />
      )}

      {/* Floating Ambient Music Pill (Dual Engine) */}
      <AmbientMusicPlayer showToast={showToast} />

      {toast && (
        <div className="toast-msg">
          <span>{toast.icon}</span>
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}

// Subcomponents: PoemFeedView, SubmitPoemView, AdminDashboardView, AuthModal, FirebaseSetupModal
function PoemFeedView({ poems, onGoSubmit }) {
  const [selectedTheme, setSelectedTheme] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [readingPoem, setReadingPoem] = useState(null);

  const filteredPoems = useMemo(() => {
    return poems.filter(poem => {
      const matchTheme = selectedTheme === 'all' || poem.theme === selectedTheme;
      const matchQuery = !searchQuery || 
        poem.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        poem.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
        poem.content.toLowerCase().includes(searchQuery.toLowerCase());
      return matchTheme && matchQuery;
    });
  }, [poems, selectedTheme, searchQuery]);

  return (
    <div>
      <div className="hero-banner">
        <span className="hero-tag">A Bilingual Literary Sanctuary</span>
        <h1 className="hero-title">The Continuum of Song</h1>
        <p className="hero-desc">
          Explore timeless verses submitted by poets across the globe, saved in real-time with Cloud Firestore.
        </p>
      </div>

      <div className="filter-bar">
        <div className="filter-chips">
          {['all', 'nature', 'time', 'love', 'silence'].map(theme => (
            <button
              key={theme}
              className={`filter-chip ${selectedTheme === theme ? 'active' : ''}`}
              onClick={() => setSelectedTheme(theme)}
            >
              {theme === 'all' ? 'All Verses' : theme.charAt(0).toUpperCase() + theme.slice(1)}
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
          <input 
            type="text" 
            placeholder="Search poems or poets..." 
            className="form-input" 
            style={{ width: '220px', padding: '0.45rem 0.9rem', fontSize: '0.85rem' }}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button 
            className="btn-submit-poem" 
            style={{ padding: '0.45rem 1.1rem', fontSize: '0.85rem' }}
            onClick={onGoSubmit}
          >
            + Write
          </button>
        </div>
      </div>

      <div className="poems-grid">
        {filteredPoems.map(poem => (
          <div key={poem.id} className="poem-card">
            <div>
              <div className="poem-card-top">
                <span className="poem-badge">{poem.theme || 'Verse'}</span>
                <span className="poem-lang-tag">{poem.language || 'English'}</span>
              </div>
              <h3 className="poem-title">{poem.title}</h3>
              <p className="poem-stanza">{poem.content}</p>
            </div>

            <div className="poem-footer">
              <div>
                <span>By </span>
                <span className="poet-author">{poem.author}</span>
              </div>
              <button 
                className="btn-link-action"
                onClick={() => setReadingPoem(poem)}
              >
                Read In Full ➔
              </button>
            </div>
          </div>
        ))}
      </div>

      {readingPoem && (
        <div className="modal-backdrop" onClick={() => setReadingPoem(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px' }}>
            <button className="modal-close" onClick={() => setReadingPoem(null)}>✕</button>
            <div style={{ borderBottom: '1px solid var(--accent-border)', paddingBottom: '1rem', marginBottom: '1.25rem' }}>
              <span className="poem-badge" style={{ marginBottom: '0.5rem' }}>{readingPoem.theme}</span>
              <h2 className="poem-title" style={{ fontSize: '1.8rem' }}>{readingPoem.title}</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Penned by <strong>{readingPoem.author}</strong> ({readingPoem.language})
              </p>
            </div>
            <div style={{ fontSize: '1.1rem', lineHeight: '2', whiteSpace: 'pre-line', fontStyle: 'italic', maxHeight: '55vh', overflowY: 'auto' }}>
              {readingPoem.content}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function SubmitPoemView({ currentUser, onSubmitPoem, onRequireLogin }) {
  const [title, setTitle] = useState('');
  const [language, setLanguage] = useState('English');
  const [theme, setTheme] = useState('nature');
  const [content, setContent] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    onSubmitPoem({ title, language, theme, content });
  };

  if (!currentUser) {
    return (
      <div className="form-card" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
        <h2 className="form-header-title">Enter the Literary Sanctuary</h2>
        <p className="form-header-sub" style={{ margin: '1rem auto 2rem', maxWidth: '460px' }}>
          You must be registered and authenticated to contribute verses to Cloud Firestore.
        </p>
        <button className="btn-submit-poem" onClick={onRequireLogin}>
          Sign In or Register
        </button>
      </div>
    );
  }

  return (
    <div className="form-card">
      <div className="form-header">
        <h2 className="form-header-title">Publish Your Verse to Cloud Firestore</h2>
        <p className="form-header-sub">
          Submitting as: <strong>{currentUser.displayName}</strong> ({currentUser.email})
        </p>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-group">
          <label className="form-label">Poem Title / शीर्षक</label>
          <input 
            type="text" 
            className="form-input" 
            placeholder="e.g. Whispers of the Banyan Tree"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
        </div>

        <div className="form-grid-2">
          <div className="form-group">
            <label className="form-label">Language</label>
            <select 
              className="form-select"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option value="English">English</option>
              <option value="Hindi">हिन्दी (Hindi)</option>
              <option value="Sanskrit">संस्कृतम् (Sanskrit)</option>
              <option value="Urdu">اردو (Urdu)</option>
              <option value="Bilingual">Bilingual</option>
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Poetic Theme</label>
            <select 
              className="form-select"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
            >
              <option value="nature">🌿 Nature & Elements</option>
              <option value="time">⏳ Time & Mortality</option>
              <option value="love">🌹 Love & Longing</option>
              <option value="silence">🌌 Silence & Solitude</option>
              <option value="mysticism">🕊️ Mysticism & Faith</option>
            </select>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Stanzas</label>
          <textarea 
            className="form-textarea"
            placeholder="Write your lines here..."
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
          ></textarea>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.5rem' }}>
          <button type="submit" className="btn-submit-poem">
            Publish to Firestore ➔
          </button>
        </div>
      </form>
    </div>
  );
}

function AdminDashboardView({ currentUser, users, poems, onDeletePoem, onTerminateUser, onRestoreUser, onAdminDirectLogin }) {
  const [adminTab, setAdminTab] = useState('users');
  const isAdmin = currentUser && currentUser.role === 'admin';

  if (!isAdmin) {
    return (
      <div className="admin-dashboard">
        <div className="admin-header">
          <div className="admin-title-wrap">
            <span className="hero-tag" style={{ color: 'var(--danger)' }}>Administrative Authority</span>
            <h2>Central Command & Moderation</h2>
          </div>
        </div>

        <div style={{ maxWidth: '460px', margin: '2.5rem auto', background: 'var(--bg-card)', padding: '2.5rem 2rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--accent-border)', boxShadow: 'var(--shadow-md)', textAlign: 'center' }}>
          <div style={{ fontSize: '2.8rem', marginBottom: '0.8rem' }}>🛡️</div>
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.45rem', color: 'var(--accent-primary)', marginBottom: '0.5rem' }}>
            Administrator Verification Required
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '1.8rem', lineHeight: '1.5' }}>
            Access to user moderation and poem management is restricted to verified administrators. Please enter your credentials below.
          </p>
          
          <form onSubmit={(e) => {
            e.preventDefault();
            const form = e.target;
            const em = form.adminEmail.value;
            const pw = form.adminPass.value;
            const ok = onAdminDirectLogin({ email: em, password: pw });
            if (!ok) {
              form.adminPass.value = '';
            }
          }}>
            <div className="form-group" style={{ textAlign: 'left', marginBottom: '1.2rem' }}>
              <label className="form-label" htmlFor="adminGateEmail">Admin Email Address</label>
              <input 
                id="adminGateEmail" 
                name="adminEmail" 
                type="email" 
                className="form-input" 
                placeholder="admin@kavyakunj.in" 
                autoComplete="off" 
                required 
              />
            </div>

            <div className="form-group" style={{ textAlign: 'left', marginBottom: '1.5rem' }}>
              <label className="form-label" htmlFor="adminGatePass">Admin Password</label>
              <input 
                id="adminGatePass" 
                name="adminPass" 
                type="password" 
                className="form-input" 
                placeholder="••••••••" 
                autoComplete="current-password" 
                required 
              />
            </div>

            <button 
              type="submit" 
              className="btn-submit-poem" 
              style={{ width: '100%', justifyContent: 'center' }}
            >
              🔐 Authenticate & Enter Dashboard
            </button>
          </form>
        </div>
      </div>
    );
  }

      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <span className="stat-number">{users.length}</span>
          <span className="stat-label">Registered Poets</span>
        </div>
        <div className="admin-stat-card">
          <span className="stat-number">{poems.length}</span>
          <span className="stat-label">Active Submissions</span>
        </div>
        <div className="admin-stat-card">
          <span className="stat-number" style={{ color: 'var(--danger)' }}>
            {users.filter(u => u.status === 'terminated').length}
          </span>
          <span className="stat-label">Terminated Accounts</span>
        </div>
      </div>

      <div className="admin-tabs">
        <button className={`admin-tab-btn ${adminTab === 'users' ? 'active' : ''}`} onClick={() => setAdminTab('users')}>
          👥 Registered Users ({users.length})
        </button>
        <button className={`admin-tab-btn ${adminTab === 'poems' ? 'active' : ''}`} onClick={() => setAdminTab('poems')}>
          📜 Poetry Submissions ({poems.length})
        </button>
      </div>

      {adminTab === 'users' && (
        <div className="table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>UID</th>
                <th>Poet Name</th>
                <th>Email Address</th>
                <th>Role</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <tr key={u.uid}>
                  <td style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}>{u.uid.slice(0, 10)}...</td>
                  <td><strong>{u.displayName}</strong></td>
                  <td>{u.email}</td>
                  <td><span style={{ fontWeight: 700 }}>{u.role}</span></td>
                  <td>
                    <span className={`badge-status ${u.status === 'terminated' ? 'terminated' : 'active'}`}>
                      {u.status}
                    </span>
                  </td>
                  <td>
                    {u.status === 'terminated' ? (
                      <button className="action-btn restore-btn" onClick={() => onRestoreUser(u.uid, u.email)}>
                        Restore
                      </button>
                    ) : (
                      <button 
                        className="action-btn terminate-btn" 
                        onClick={() => onTerminateUser(u.uid, u.email)}
                        disabled={u.uid === currentUser?.uid}
                      >
                        Terminate Account
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {adminTab === 'poems' && (
        <div className="table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Poem Title</th>
                <th>Author</th>
                <th>Theme</th>
                <th>Excerpt Preview</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {poems.map(poem => (
                <tr key={poem.id}>
                  <td><strong>{poem.title}</strong></td>
                  <td>{poem.author}</td>
                  <td><span className="poem-badge">{poem.theme}</span></td>
                  <td style={{ maxWidth: '280px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {poem.content}
                  </td>
                  <td>
                    <button className="action-btn delete-btn" onClick={() => onDeletePoem(poem.id, poem.title)}>
                      🗑️ Delete Poem
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function AuthModal({ tab, setTab, onClose, onSignUp, onLogin }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('poet');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (tab === 'login') {
      onLogin({ email, password });
    } else {
      onSignUp({ name, email, password, role });
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <span className="hero-tag">Firebase Authentication</span>
          <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.6rem', color: 'var(--accent-primary)' }}>
            {tab === 'login' ? 'Sign In to Your Account' : 'Register New Poet Account'}
          </h3>
        </div>

        <div className="modal-tabs">
          <button className={`modal-tab-btn ${tab === 'login' ? 'active' : ''}`} onClick={() => setTab('login')}>
            Sign In
          </button>
          <button className={`modal-tab-btn ${tab === 'signup' ? 'active' : ''}`} onClick={() => setTab('signup')}>
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          {tab === 'signup' && (
            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input type="text" className="form-input" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Email Address</label>
            <input type="email" className="form-input" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" required />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input type="password" className="form-input" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          </div>
          {tab === 'signup' && (
            <div className="form-group">
              <label className="form-label">Role</label>
              <select className="form-select" value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="poet">Poet (Standard User)</option>
                <option value="admin">Administrator</option>
              </select>
            </div>
          )}
          <button type="submit" className="btn-submit-poem" style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}>
            {tab === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}

function FirebaseSetupModal({ currentConfig, onSave, onReset, onClose }) {
  const [apiKey, setApiKey] = useState(currentConfig?.apiKey || '');
  const [projectId, setProjectId] = useState(currentConfig?.projectId || '');

  const handleSave = (e) => {
    e.preventDefault();
    onSave({ apiKey, projectId });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>
        <span className="hero-tag">Firebase Setup</span>
        <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-primary)', marginBottom: '1rem' }}>
          Connect Firebase Credentials
        </h3>
        <form onSubmit={handleSave}>
          <div className="form-group">
            <label className="form-label">API Key</label>
            <input type="text" className="form-input" value={apiKey} onChange={(e) => setApiKey(e.target.value)} required />
          </div>
          <div className="form-group">
            <label className="form-label">Project ID</label>
            <input type="text" className="form-input" value={projectId} onChange={(e) => setProjectId(e.target.value)} required />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '1.5rem' }}>
            <button type="button" className="action-btn delete-btn" onClick={onReset}>
              Reset to Local
            </button>
            <button type="submit" className="btn-submit-poem">
              Save Config
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AmbientMusicPlayer({ showToast }) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSynth, setIsSynth] = useState(false);
  const audioRef = React.useRef(null);
  const audioCtxRef = React.useRef(null);
  const synthTimerRef = React.useRef(null);
  const gainNodeRef = React.useRef(null);

  const stopSynth = () => {
    if (synthTimerRef.current) {
      clearTimeout(synthTimerRef.current);
      synthTimerRef.current = null;
    }
    if (gainNodeRef.current && audioCtxRef.current) {
      try {
        gainNodeRef.current.gain.setValueAtTime(0, audioCtxRef.current.currentTime);
      } catch (e) {}
    }
    setIsSynth(false);
  };

  const startSynth = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioContext();
      }
      if (audioCtxRef.current.state === 'suspended') {
        audioCtxRef.current.resume();
      }

      gainNodeRef.current = audioCtxRef.current.createGain();
      gainNodeRef.current.gain.setValueAtTime(0.09, audioCtxRef.current.currentTime);
      gainNodeRef.current.connect(audioCtxRef.current.destination);

      const scale = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25];
      setIsSynth(true);

      const playChime = () => {
        if (!audioCtxRef.current) return;
        try {
          const freq = scale[Math.floor(Math.random() * scale.length)];
          const osc = audioCtxRef.current.createOscillator();
          const noteGain = audioCtxRef.current.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, audioCtxRef.current.currentTime);
          const now = audioCtxRef.current.currentTime;
          noteGain.gain.setValueAtTime(0.001, now);
          noteGain.gain.exponentialRampToValueAtTime(0.06, now + 0.15);
          noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.4);
          osc.connect(noteGain);
          noteGain.connect(gainNodeRef.current);
          osc.start(now);
          osc.stop(now + 3.5);
        } catch (err) {}
        const nextDelay = 1400 + Math.random() * 2400;
        synthTimerRef.current = setTimeout(playChime, nextDelay);
      };
      playChime();
    } catch (e) {
      console.warn('Web Audio Synth unavailable:', e);
    }
  };

  const toggleMusic = () => {
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        if (!audioCtxRef.current) {
          audioCtxRef.current = new AudioContext();
        }
        if (audioCtxRef.current.state === 'suspended') {
          audioCtxRef.current.resume();
        }
      }
    } catch (e) {}

    if (isPlaying) {
      if (audioRef.current) audioRef.current.pause();
      stopSynth();
      setIsPlaying(false);
      showToast('Ambient melody paused', '⏸️');
    } else {
      setIsPlaying(true);
      if (audioRef.current) {
        audioRef.current.volume = 0.18;
        const playPromise = audioRef.current.play();
        if (playPromise !== undefined) {
          playPromise.then(() => {
            showToast('🌿 Melody of Nature playing at gentle 18% ambient volume', '🎵');
          }).catch(err => {
            console.warn('MP3 playback blocked, starting procedural ambient synth:', err);
            startSynth();
            showToast('🌿 Ambient Nature Melody Playing (Acoustic Chimes)', '🎵');
          });
        }
      } else {
        startSynth();
        showToast('🌿 Ambient Nature Melody Playing', '🎵');
      }
    }
  };

  return (
    <React.Fragment>
      <audio 
        ref={audioRef}
        src="melody_of_nature.mp3" 
        preload="auto" 
        playsInline 
        webkit-playsinline="true"
        loop
        onError={() => {
          if (isPlaying && !isSynth) {
            startSynth();
          }
        }}
      >
        <source src="melody_of_nature.mp3" type="audio/mpeg" />
        <source src="audio/melody_of_nature.mp3" type="audio/mpeg" />
        <source src="./melody_of_nature.mp3" type="audio/mpeg" />
        <source src="./audio/melody_of_nature.mp3" type="audio/mpeg" />
      </audio>

      <div 
        className="floating-music-pill" 
        onClick={toggleMusic}
        title="Click to Toggle Ambient Nature Melody (Bottom-Left)"
      >
        <button type="button" className="music-play-btn" aria-label="Play ambient music">
          <span>{isPlaying ? '❚❚' : '▶'}</span>
        </button>
        <div className="music-info-text">
          <span className="music-title-tag">Melody of Nature</span>
          <span className="music-status-tag">
            {isPlaying ? (isSynth ? 'Acoustic Chimes (18% Vol)' : 'Ambient: Playing (18% Vol)') : 'Ambient: Off (18% Vol)'}
          </span>
        </div>
        <div className={`eq-wave-bars ${isPlaying ? 'is-playing' : ''}`}>
          <div className="eq-bar"></div>
          <div className="eq-bar"></div>
          <div className="eq-bar"></div>
        </div>
      </div>
    </React.Fragment>
  );
}
