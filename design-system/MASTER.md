# Design System — VietStay (Hotel Booking, Nhóm 16)

Tạo bằng skill **ui-ux-pro-max** (`search.py --design-system`), có điều chỉnh cho tiếng Việt.

## 1. Trang khách du lịch
Query: `"hotel booking travel hospitality" --design-system --motion 5`

| Vai trò | Màu | Tailwind token |
|---|---|---|
| Primary (navy) | `#1E3A8A` | `brand` / `brand-700` |
| Secondary | `#3B82F6` | `brand-500` |
| Accent / CTA (gold) | `#A16207` | `gold` / `gold-600` |
| Background | `#F8FAFC` | `surface` |
| Muted | `#E9EEF5` | `muted` |
| Muted text | `#475569` | `slate-600` |
| Destructive | `#DC2626` | `red-600` |

- **Pattern:** Hero + Social proof (testimonials) + CTA.
- **Style:** Liquid Glass (chỉ dùng nhẹ cho header và ô tìm kiếm).
- **Motion:** Stagger list 300–450ms, easing `back.out(1.4)` cho card; không dùng overshoot trên bảng dữ liệu.
- **Anti-pattern cần tránh:** ảnh xấu/vỡ, quy trình đặt phòng phức tạp.

## 2. Bảng điều khiển (Chủ khách sạn / Admin)
Query: `"admin dashboard data table" --design-system --density 7`

- **Pattern:** App Shell (Sidebar + Bảng dữ liệu có bộ lọc + Detail panel/modal).
- **Màu:** sidebar tối `#0F172A` (`ink`), badge trạng thái theo ngữ nghĩa, viền 1px rõ.
- **Ưu tiên:** quét nhanh, điều hướng bàn phím, mật độ dữ liệu.

## 3. Typography
Skill đề xuất *Playfair Display SC + Karla* (hospitality) và *Fira Code + Fira Sans* (dashboard).
**Điều chỉnh:** Karla và Fira Code không có bộ dấu tiếng Việt, nên đổi sang:
- Heading: **Playfair Display** (có hỗ trợ tiếng Việt)
- Body / UI: **Be Vietnam Pro**

## 4. Checklist trước khi bàn giao (theo skill)
- [x] Không dùng emoji làm icon, dùng SVG (lucide-react)
- [x] `cursor-pointer` cho mọi phần tử bấm được
- [x] Hover có transition 150–300ms
- [x] Độ tương phản chữ ≥ 4.5:1
- [x] Focus ring hiển thị khi điều hướng bằng bàn phím
- [x] Tôn trọng `prefers-reduced-motion`
- [x] Responsive 375 / 768 / 1024 / 1440px
- [x] Label hiển thị cho mọi ô nhập, lỗi hiện ngay dưới ô
- [x] Ảnh lazy-load, có ảnh dự phòng khi ảnh lỗi
