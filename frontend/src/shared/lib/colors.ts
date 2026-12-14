// Màu nhận diện cho bảng và workspace. Chỉ tô chấm, viền và dải đầu, không đổ nền cả trang.
export const palette: { id: string; label: string; hex: string }[] = [
  { id: 'slate', label: 'Xám', hex: '#6b7280' },
  { id: 'indigo', label: 'Chàm', hex: '#4a5bd4' },
  { id: 'teal', label: 'Xanh ngọc', hex: '#0f766e' },
  { id: 'moss', label: 'Xanh rêu', hex: '#4d7c2f' },
  { id: 'amber', label: 'Hổ phách', hex: '#b45309' },
  { id: 'plum', label: 'Tím mận', hex: '#7c3f8f' },
]

export const colorHex = (id: string) => palette.find((c) => c.id === id)?.hex ?? palette[0].hex
