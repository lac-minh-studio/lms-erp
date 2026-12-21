import { initializeApp } from 'firebase-admin/app'
import { FieldValue, Timestamp, getFirestore } from 'firebase-admin/firestore'
import { setGlobalOptions } from 'firebase-functions/v2'

// Khởi tạo Admin SDK một lần. Trên Emulator, SDK tự đọc FIRESTORE_EMULATOR_HOST.
initializeApp()

export const db = getFirestore()
db.settings({ ignoreUndefinedProperties: true })
export { FieldValue, Timestamp }

export const REGION = 'asia-southeast1'
setGlobalOptions({ region: REGION, maxInstances: 10 })

export const now = () => Timestamp.now()
export const afterMs = (ms: number) => Timestamp.fromMillis(Date.now() + ms)
