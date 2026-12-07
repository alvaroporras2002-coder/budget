const config = {
  apiKey: 'AIzaSyCy504PU-1-mHBCClUdyjajJK4gMM2Xd_A',
  authDomain: 'moni-77dcb.firebaseapp.com',
  projectId: 'moni-77dcb',
  appId: '1:943556919453:web:d0a7434c0322c81395d474'
};

export async function connectFirebaseAccess() {
  const [{ initializeApp }, authSdk] = await Promise.all([
    import('https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js'),
    import('https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js')
  ]);
  const auth = authSdk.getAuth(initializeApp(config));
  auth.languageCode = 'es';
  await auth.authStateReady();
  return {
    currentUser: () => auth.currentUser,
    watchSession: listener => authSdk.onAuthStateChanged(auth, listener),
    async register(email, password, name) {
      const { user } = await authSdk.createUserWithEmailAndPassword(auth, email, password);
      try { await authSdk.updateProfile(user, { displayName: name }); }
      catch { /* La cuenta ya existe. El nombre se conserva en el perfil local. */ }
      return user;
    },
    async signIn(email, password) {
      const { user } = await authSdk.signInWithEmailAndPassword(auth, email, password);
      return user;
    },
    async google() {
      const result = await authSdk.signInWithPopup(auth, new authSdk.GoogleAuthProvider());
      return { user: result.user, isNewUser: authSdk.getAdditionalUserInfo(result)?.isNewUser === true };
    },
    resetPassword: email => authSdk.sendPasswordResetEmail(auth, email),
    deleteAccount: () => authSdk.deleteUser(auth.currentUser),
    signOut: () => authSdk.signOut(auth)
  };
}
