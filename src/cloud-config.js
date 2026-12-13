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

// Android: the OAuth "Web client ID" from Firebase → Authentication → Google → Web SDK configuration (public).
window.FOSSIL_GOOGLE_WEB_CLIENT_ID = "770145197414-g5ur1v57hek6n485urjhkd4onh05asg5.apps.googleusercontent.com";
// Sign-in buttons to show. Add 'facebook' after turning on Facebook in Firebase (see README → Cloud save),
// and for Android also set FOSSIL_FACEBOOK_APP_ID and FOSSIL_FACEBOOK_CLIENT_TOKEN.
window.FOSSIL_PROVIDERS = ['google'];
