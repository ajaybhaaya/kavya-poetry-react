# 🪶 Kavya Poetry Sanctuary (React + Firebase Auth & Cloud Firestore)

**Live Demo:** [https://kavya-kunj-iota.vercel.app/](https://kavya-kunj-iota.vercel.app/)

A responsive, modern React application built for poetry lovers and literary communities, integrated with **Firebase Authentication** and **Cloud Firestore**, complete with a dedicated **Poem Submission Form** and a comprehensive **Admin Moderation Panel**.

---

## 🌟 Key Features

### 1. 🔐 User Authentication (Firebase Auth)
- **Sign Up**: New poets can register with their Name, Pen Name / Bio, Email, and Password.
- **Log In & Log Out**: Secure session management.
- **Account Status Enforcement**: Accounts marked as `terminated` by the admin are barred from logging in or submitting content.
- **Quick Demo Switcher**: Instant 1-click test credentials for **Admin** (`admin@kavya.art`) and **Poet** (`ajay@kavya.art`).

### 2. ✍️ Dedicated Poem Submission Form
- **Fields**:
  - Poem Title
  - Language selector (Hindi, English, Urdu, Sanskrit, Bengali, Marathi, etc.)
  - Theme tag pills (Prem/Love, Viraha/Separation, Prakriti/Nature, Darshan/Philosophy, Bhakti/Devotion, Deshbhakti/Patriotism, etc.)
  - Dedicated multi-line Stanzas / Verses textarea
- **Live Metrics**: Real-time stanza count, word count, and character count counters.
- **Instant Firestore Sync**: Submitted poems immediately appear in the poetry feed and admin records.

### 3. 🛡️ Comprehensive Admin Dashboard
- **Admin Metric Cards**:
  - Registered Poets Count
  - Active Submissions Count
  - Terminated Accounts Count
  - Active Administrators Count
- **Registered Users Management**:
  - Detailed list of all users: Name, Pen Name, Email, Role, Status, and Join Date.
  - **Terminate Account Action**: Instantly revokes account privileges, switches status to `terminated`, and blocks poem submission.
  - **Restore Account Action**: Re-activates terminated accounts.
- **Poetry Submissions Moderation**:
  - Table of all submitted poems: Title, Author, Language, Theme, Date, and Verse preview.
  - **🗑️ Delete Poem Action**: Admin can permanently purge any submission from Firestore with a single click.

### 4. 📖 Poetry Sanctuary Showcase Feed
- Browse published poems with responsive grid cards.
- Search poems by title, author, or content keyword.
- Filter by theme tags (All, Love, Nature, Philosophy, etc.).
- Modal Reader view for reading complete poems in an elegant typography view.

---

## 🚀 How to Run

### Method 1: Instant Browser Launch (Zero-Configuration)
No Node.js or npm installation required:
1. Navigate to:
   ```
   <project-folder>\kavya-poetry-react\
   ```
2. Double-click **`index.html`** or right-click and select **Open with Chrome / Edge**.
3. The React 18 application loads immediately in your browser with built-in Babel and modular Firebase SDK.

### Method 2: Standard Vite + React Development (with Node.js)
If you have Node.js installed on your machine:
```bash
cd kavya-poetry-react
npm install
npm run dev
```

---

## 🔗 Connecting Your Firebase Account (`https://firebase.google.com/`)

1. Visit [Firebase Console](https://console.firebase.google.com/) and sign in with your Google account.
2. Click **Add Project** (e.g., `kavya-poetry-hub`).
3. Set up **Authentication**:
   - Go to **Build > Authentication** > Click **Get Started**.
   - Under **Sign-in method**, enable **Email/Password**.
4. Set up **Cloud Firestore**:
   - Go to **Build > Firestore Database** > Click **Create Database**.
   - Choose a location and select **Start in test mode** (allows read/write during setup).
5. Register a **Web App**:
   - In Project Overview, click the **Web icon (`</>`)**.
   - Give it an App nickname (e.g., `kavya-react-web`).
   - Copy your `firebaseConfig` object:
     ```javascript
     const firebaseConfig = {
       apiKey: "YOUR_API_KEY",
       authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
       projectId: "YOUR_PROJECT_ID",
       storageBucket: "YOUR_PROJECT_ID.appspot.com",
       messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
       appId: "YOUR_APP_ID"
     };
     ```
6. Paste the configuration into the app:
   - Click the **⚙️ Firebase Config** button in the top navigation bar of the application.
   - Paste the values into the fields and click **Save & Connect**.
   - *Alternatively, update `src/firebase.js` with your config.*

> **Note**: If you don't enter Firebase keys immediately, the application seamlessly runs in **Smart Local Simulator Mode**, populated with sample poets and poetry so you can test all admin moderation, poem submission, and account termination functions right away!

---

## 📁 Project Structure

```
kavya-poetry-react/
├── index.html          # Complete standalone React 18 app (instant browser runnable)
├── package.json        # NPM dependencies for Vite + React 18 + Firebase v10
├── vite.config.js      # Vite build configuration
├── README.md           # Documentation & Firebase setup guide
└── src/
    ├── main.jsx        # React root entry point
    ├── App.jsx         # Full React application & component tree
    ├── firebase.js     # Firebase modular SDK initialization & helper functions
    └── index.css       # Butterscotch & Heritage aesthetic styling tokens
```
