import { AuthProvider } from '../features/phase1/auth/AuthProvider'
import { StoreProvider } from '../store/StoreProvider'
import { Shell } from './layout/Shell'

// Thứ tự bọc: Auth (ai đang đăng nhập) rồi tới Store (dữ liệu của người đó).
export default function App() {
  return (
    <AuthProvider>
      <StoreProvider>
        <Shell />
      </StoreProvider>
    </AuthProvider>
  )
}
