const firebaseConfig = {
  apiKey: "AIzaSyCUtuzrVWnaTOmJkjRCfLAavG9nXWxi7sM",
  authDomain: "fossil-arcade.firebaseapp.com",
  projectId: "fossil-arcade",
  storageBucket: "fossil-arcade.firebasestorage.app",
  messagingSenderId: "770145197414",
  appId: "1:770145197414:web:2da5ce206d9dd7eab4fca7"
};
// Cloud save (Google / Facebook sign-in) uses this project. The web API key is public by design; access is limited by Firestore rules.
window.FOSSIL_FIREBASE = firebaseConfig;
