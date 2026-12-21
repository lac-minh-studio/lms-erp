import { getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, type Functions } from 'firebase/functions'

// Khởi tạo Firebase SDK một lần, chỉ khi bật chế độ firebase hoặc firestore.

type Services = { app: FirebaseApp; auth: Auth; db: Firestore; functions: Functions }
let cached: Services | null = null

const env = import.meta.env

// Config lấy từ .env.local. Chạy Emulator chỉ cần projectId bắt đầu bằng demo-.
export const firebaseConfig = {
  apiKey: env.VITE_FIREBASE_API_KEY || 'demo-key',
  authDomain: env.VITE_FIREBASE_AUTH_DOMAIN || undefined,
  projectId: env.VITE_FIREBASE_PROJECT_ID || 'demo-trello-clone',
  storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET || undefined,
  messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID || undefined,
  appId: env.VITE_FIREBASE_APP_ID || undefined,
}

export function firebase(): Services {
  if (cached) return cached
  const app = getApps()[0] ?? initializeApp(firebaseConfig)
  const auth = getAuth(app)
  const db = getFirestore(app)
  // Cùng vùng với Cloud Functions trong backend/functions.
  const functions = getFunctions(app, 'asia-southeast1')
  // Chạy local thì nối Emulator thay vì project thật.
  if (env.VITE_FIREBASE_EMULATOR === 'true') {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true })
    connectFirestoreEmulator(db, '127.0.0.1', 8080)
    connectFunctionsEmulator(functions, '127.0.0.1', 5001)
  }
  cached = { app, auth, db, functions }
  return cached
}
