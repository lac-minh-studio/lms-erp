/// <reference types="vite/client" />

// Biến môi trường của app. Mẫu đầy đủ ở .env.example.
interface ImportMetaEnv {
  /** mock (mặc định) hoặc firebase. */
  readonly VITE_AUTH_MODE?: 'mock' | 'firebase'
  /** local (mặc định) hoặc firestore. */
  readonly VITE_DATA_SOURCE?: 'local' | 'firestore'
  /** Phase đang bàn giao. Phase 1 ẩn các màn hình của Phase 2. */
  readonly VITE_PHASE?: string
  readonly VITE_FIREBASE_API_KEY?: string
  readonly VITE_FIREBASE_AUTH_DOMAIN?: string
  readonly VITE_FIREBASE_PROJECT_ID?: string
  readonly VITE_FIREBASE_STORAGE_BUCKET?: string
  readonly VITE_FIREBASE_MESSAGING_SENDER_ID?: string
  readonly VITE_FIREBASE_APP_ID?: string
  /** true: nối Firebase Emulator trên máy thay vì project thật. */
  readonly VITE_FIREBASE_EMULATOR?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
