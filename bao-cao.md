# Báo cáo cấu trúc dự án `campus-surveying-app`

> Ứng dụng web phục vụ **tiết học trải nghiệm Toán 10 ngoài sân trường** (*Ứng dụng thực tế của hệ thức lượng trong tam giác*) của Trường THPT Hồ Thị Bi, hỗ trợ đồng bộ thời gian thực qua Cloud Firestore và song ngữ EN/VI/BI.

---

## 1. Tổng quan & Tech Stack

- **Framework & Runtime:** Next.js `16.5.0` (App Router, Turbopack), React `19.3.1`, React DOM `19.3.1`
- **Ngôn ngữ:** TypeScript `^5` (`strict: true`, path alias `@/*` trỏ về `./src/*`, target `ES2017`)
- **CSS / UI:** Tailwind CSS `4.3.3` qua `@tailwindcss/turbopack` (không dùng thư viện UI bên ngoài; icon SVG tự định nghĩa trong `src/components/ProjectIcons.tsx`)
- **Hiển thị & soạn thảo công thức Toán:**
  - `katex` `^0.19.1` (kèm `katex/dist/katex.min.css` import tại `src/app/layout.tsx`) để render công thức tĩnh / trình chiếu và xem trước read-only
  - `mathlive` `^0.111.4` (`<math-field>`) làm trình soạn thảo công thức tương tác cho học sinh (tắt virtual keyboard/popover mặc định, dùng `MathToolbar` tự xây)
- **Backend / Đồng bộ dữ liệu:** `firebase` `^13.4.0` (Cloud Firestore `onSnapshot` & `runTransaction`)
- **Biểu đồ / Hình học / Hiệu ứng:** Không cài thư viện biểu đồ hoặc animation ngoài; dùng **SVG thuần** (`GeometryViewer`, `Tab2GeometryCanvas`, sơ đồ trong `SummaryView`, họa tiết nền trong `SurveyingBackdropDecor`) và **CSS `@keyframes`** thuần trong `src/app/globals.css` (có `@media (prefers-reduced-motion: reduce)`)
- **Lệnh `scripts` trong `package.json`:**

| Lệnh | Thực thi | Ghi chú |
| --- | --- | --- |
| `npm run dev` | `next dev` | Chạy môi trường phát triển |
| `npm run build` | `next build` | Build production |
| `npm run start` | `next start` | Khởi chạy bản build production |
| `npm run lint` | `eslint` | Kiểm tra lint (`eslint` `^10` + `eslint-config-next` `16.5.0`) |

> Lưu ý: Chưa khai báo script `typecheck` riêng trong `package.json` (có thể chạy `tsc --noEmit` nếu cần kiểm tra kiểu thủ công).

---

## 2. Cây thư mục & Bản đồ file

> Đã bỏ qua `node_modules`, `.git`, `dist`, `.next`, `build`.

### File cấu hình & gốc dự án
- `package.json` — Khai báo dependencies (`next`, `react`, `firebase`, `katex`, `mathlive`) và scripts (`dev`, `build`, `start`, `lint`).
- `package-lock.json` — Khóa phiên bản npm packages.
- `next.config.ts` — Bật `cacheComponents: true`, `partialPrefetching: true` và rule Turbopack `@tailwindcss/turbopack` cho `*.css`.
- `tsconfig.json` — Cấu hình TypeScript strict, alias `@/* -> ./src/*`, JSX `react-jsx`.
- `eslint.config.mjs` — ESLint Flat Config kế thừa `core-web-vitals` và `typescript`.
- `.env.local.example` / `.env.local` — Mẫu và biến môi trường Firebase Web App + `NEXT_PUBLIC_TEACHER_PIN`.
- `AGENTS.md` — Quy tắc Next.js agent (do `next dev` quản lý).
- `README.md` — Tài liệu khởi tạo mặc định của `create-next-app`.
- `.gitignore`, `next-env.d.ts`, `tsconfig.tsbuildinfo` — File cấu hình Git và type/cache biên dịch tự sinh.
- `.agents/skills/deploy/SKILL.md` — Skill hỗ trợ quy trình commit/push/deploy Vercel.

### `public/` (Tài nguyên tĩnh)
- `public/anh-bia-1.png` — Ảnh bìa toàn cảnh trường dùng làm nền trang chủ `/`.
- `public/anh-bia.jpg` — Ảnh bìa dự phòng/cũ trong thư mục `public/`.
- `public/logo.jpg` — Logo trường hiển thị ở trang chủ và header giáo viên.
- `public/file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg` — Asset SVG mặc định từ template Next.js.

### `src/app/` (Routes & style toàn cục)
- `src/app/layout.tsx` — RootLayout bọc `ThemeProvider` và `LanguageProvider`, nạp `katex.min.css` và `globals.css`.
- `src/app/globals.css` — Định nghĩa theme CSS variables (`warm`, `classic`), font inline, `.bg-survey-grid`, style `<math-field>`, `.katex` và bộ `@keyframes` SVG/modal.
- `src/app/page.tsx` — Trang bìa & modal đăng nhập 2 cột (phân luồng Giáo viên / Tổ 1–4 bằng mã PIN), hỗ trợ khôi phục phiên hiện tại.
- `src/app/teacher/page.tsx` — Không gian giáo viên gồm 3 chế độ: `monitor` (theo dõi), `presentation` (trình chiếu), `summary` (tổng kết).
- `src/app/student/[groupId]/page.tsx` — Không gian thực hành 3 bước của từng tổ (`group1`–`group4`), đồng bộ draft cục bộ và Firestore.
- `src/app/favicon.ico` — Icon trình duyệt.

### `src/components/` (Component dùng chung)
- `src/components/BilingualText.tsx` — Render văn bản song ngữ `en` / `vi` / `bi` ở chế độ `block` hoặc `inline`, kèm `tone` màu.
- `src/components/GeometryViewer.tsx` — Engine vẽ hình học SVG read-only + hàm tiện ích toán học (`computeRightAngleCorners`, `computeAngleArcData`, `computeSegmentLabelPos`, `formatDynamicDiagramLabel`, `autoCrop`, `valueOnly`).
- `src/components/MathInputField.tsx` — Wrapper lazy-load `mathlive` (`<math-field>`) khi chỉnh sửa và fallback KaTeX HTML khi `readOnly`.
- `src/components/LatexDisplay.tsx` — Component render LaTeX an toàn bằng KaTeX, tự làm sạch token `\placeholder` từ MathLive.
- `src/components/LanguageSwitcher.tsx` — Cụm nút chuyển đổi chế độ ngôn ngữ `EN | VI | BI`.
- `src/components/ThemeSwitcher.tsx` — Cụm nút chuyển đổi giao diện màu `warm` / `classic`.
- `src/components/ConnectionBadge.tsx` — Huy hiệu trạng thái kết nối Firestore (`connected`, `reconnecting`, `connecting`, `unconfigured`, `error`).
- `src/components/NetworkStatusBanner.tsx` — Banner cảnh báo mất mạng và thông báo còn bản nháp cục bộ.
- `src/components/FirebaseConfigNotice.tsx` — Thông báo thiếu biến `.env.local` (chỉ hiện khi `!isFirebaseConfigured`).
- `src/components/ProjectIcons.tsx` — Bộ SVG icon dùng chung toàn app.
- `src/components/SurveyingBackdropDecor.tsx` — Họa tiết SVG động 4 góc (`SurveyingBackdropDecor`, `LeftCardCornerWatermark`, `SurveyingForegroundOverlay`) trên trang chủ.

### `src/components/student/` (Component phía học sinh)
- `src/components/student/Tab1FieldData.tsx` — Biểu mẫu nhập số liệu thực địa (`h0`, `bc`, `beta`, `alpha`, `note`), validate không chặn, tự lưu debounce 500 ms.
- `src/components/student/Tab2GeometryCanvas.tsx` — Canvas vẽ hình học SVG tương tác (`select`, `point`, `segment`, `rightAngle`, `angleArc`, `label`, `eraser`, kéo thả, snap lưới, undo tối đa 30 bước).
- `src/components/student/Tab3Solution.tsx` — Soạn lời giải 4 bước bằng `MathInputField`, nhập chiều cao cuối `finalHeightMeters`, debounce lưu Firestore.
- `src/components/student/MathToolbar.tsx` — Thanh công cụ chèn nhanh ký hiệu Toán (`\frac`, `^2`, `\sqrt`, `\sin`, `\cos`, `\tan`, `\angle`, `^\circ`, `\alpha`, `\beta`, `\triangle ABC`, `=`, `\approx`, `\Rightarrow`...).
- `src/components/student/SubmitConfirmModal.tsx` — Modal xác nhận nộp báo cáo kèm checklist hoàn thành 3 bước và cảnh báo khóa chỉnh sửa.

### `src/components/teacher/` (Component phía giáo viên)
- `src/components/teacher/PresentationView.tsx` — Giao diện trình chiếu (`single` 2 slide + 4 bước lời giải, hoặc `compare` song song 2 tổ), bảng đối chiếu chiều cao chuẩn & sai số, 4 câu hỏi phản biện gập/mở.
- `src/components/teacher/SummaryView.tsx` — Slide tổng kết gồm quy trình 4 bước (flowchart + SVG mô hình + công thức KaTeX), thông điệp cốt lõi và nhiệm vụ về nhà (Định lý Cô-sin).
- `src/components/teacher/ResetRoomModal.tsx` — Modal xác nhận đặt lại toàn bộ dữ liệu phòng học.

### `src/contexts/`, `src/hooks/`, `src/lib/`, `src/types/`
- `src/contexts/LanguageContext.tsx` — Context lưu `lang` (`en`/`vi`/`bi`) vào `localStorage` (`surveying_lang_mode`), cung cấp hàm `t(en, vi)`.
- `src/contexts/ThemeContext.tsx` — Context lưu `theme` (`warm`/`classic`) vào `localStorage` (`surveying_theme_mode`), gán `data-theme` lên `<html>`.
- `src/hooks/useSessionSync.ts` — Các hook `useOnlineStatus`, `useSessionElapsed`, `useTeacherSession`, `useStudentGroupSession` (heartbeat presence 30 s, timeout stale 90 s).
- `src/lib/constants.ts` — Cấu hình 2 dự án (`flagpole`, `building`), 4 tổ (`group1`–`group4`) kèm mã PIN mặc định, hằng số timer/presence, `DEFAULT_ROOM_CODE = "MAIN"`, `getTeacherPin()`.
- `src/lib/firebase.ts` — Khởi tạo `firebaseApp`, `db` (Firestore) và kiểm tra `missingFirebaseKeys`.
- `src/lib/session.ts` — Lưu/đọc/xóa phiên đăng nhập trong `sessionStorage` (`htb_math10_session_v1`) qua `useSyncExternalStore`.
- `src/lib/draftStorage.ts` — Lưu/khôi phục/xóa bản nháp cục bộ của từng tổ trong `localStorage` (`htb_math10_draft_v1:<ROOM>:<GROUP>`).
- `src/lib/sessionService.ts` — Lớp truy xuất Firestore: `ensureSessionExists`, `subscribeSession`, `subscribeGroups`, `subscribeGroup`, `updateGroupTab1/2/3`, `submitGroupReport`, `startReportingSession`, `stopReportingSession`, `updateReferenceHeights`, `setRevealReference`, `resetRoomData`, `computeGroupProgress`.
- `src/lib/i18n.ts` — Từ điển tập trung `UI_TEXT` chứa toàn bộ chuỗi song ngữ EN/VI.
- `src/types/surveying.ts` — TypeScript types cho `SessionDoc`, `GroupDoc`, `Tab1FieldData`, `Tab2DrawingData`, `Tab3SolutionData`, kết quả sync/submit.
- `src/types/mathlive.d.ts` — Khai báo JSX IntrinsicElements cho custom element `<math-field>`.

---

## 3. Luồng thuyết trình & Tính năng hiện có

### Các trang & chế độ hiển thị chính
- **Trang chủ (`/`)**: Ảnh bìa toàn cảnh trường, thanh tiêu đề trên nền gradient navy, nút **Sign In** mở modal 2 cột (tổng quan 2 dự án + form nhập mật khẩu). Tự nhận diện role Giáo viên hoặc Tổ 1–4.
- **Không gian giáo viên (`/teacher`)** — thanh điều hướng 3 chế độ:
  1. **Monitor (`monitor`)**: Điều khiển `START` / `STOP` phiên báo cáo kèm đồng hồ đếm thời gian; lưới 2 cột theo dõi 2 dự án (`School Flagpole` – Tổ 1 & 2, `Building BC` – Tổ 3 & 4), trạng thái Online/Offline, tiến độ 3 bước (0–100%), huy hiệu tổ nộp đầu tiên, nút nhảy nhanh sang trình chiếu.
  2. **Presentation (`presentation`)**: Có 2 chế độ con:
     - `single`: Chọn 1 trong 4 tổ. Gồm **2 slide**: *Slide 1* (thẻ số liệu thực địa cỡ lớn máy chiếu) và *Slide 2* (chia đôi 50/50: trái là hình học SVG `autoCrop`, phải là lời giải từng bước 1 → 4; ở bước 4 ô kết luận **bị làm mờ cho đến khi giáo viên bấm để hiện**).
     - `compare`: So sánh song song 2 tổ trong cùng dự án (hiển thị độ chênh lệch tuyệt đối `|h1 − h2|`, bảng số liệu, sơ đồ, toàn bộ lời giải).
     - Phần bổ trợ phía dưới: Form nhập **chiều cao chuẩn** (có tùy chọn ẩn ký tự `maskInputs` kiểu password), nút **Hiện/Ẩn bảng sai số** (phân mức màu <5%, 5–10%, >10%) và mục gập/mở **4 câu hỏi phản biện**.
  3. **Summary (`summary`)**: Slide tổng kết gồm flowchart 4 bước giải toán thực tế (kèm SVG mẫu và công thức KaTeX), trích dẫn thông điệp cốt lõi và bài tập về nhà (Định lý Cô-sin).
- **Không gian học sinh (`/student/[groupId]`)**:
  - Header hiển thị tổ, dự án, trạng thái đồng bộ, nút **Nộp báo cáo**, **Đăng xuất**.
  - Thanh tiến độ tích hợp 3 bước giữ cả 3 panel luôn mounted (chỉ ẩn/hiện bằng CSS `hidden`/`block`) để bảo toàn trạng thái MathLive và bản nháp:
    - **Bước 1 (`Tab1FieldDataForm`)**: Nhập `h₀`, `BC`, `β`, `α`, ghi chú. Kiểm tra điều kiện hợp lệ (dương, `0 < β < α < 90°`) để tính % hoàn thành.
    - **Bước 2 (`Tab2GeometryCanvas`)**: Vẽ mô hình hình học tương tác với công cụ điểm, đoạn thẳng (liền/nét đứt), góc vuông, cung góc, nhãn chữ, tẩy, kéo thả, lưới snap, undo.
    - **Bước 3 (`Tab3SolutionForm` + `MathToolbar`)**: Nhập nhiều dòng lời giải cho 4 bước (Góc → Định lý Sin → Chiều cao từ mắt → Tổng chiều cao) + ô kết luận cuối.

### Điều hướng & phím tắt
- **Trong `PresentationView` (chế độ `single`)**: Phím `ArrowLeft` / `ArrowRight` chuyển tuần tự: `Slide 1 (Số liệu)` ↔ `Slide 2 – Bước 1` ↔ `Bước 2` ↔ `Bước 3` ↔ `Bước 4`. (Bỏ qua khi focus đang nằm trong `INPUT`/`TEXTAREA`/`SELECT`/contentEditable.) Trên màn hình nhỏ (`md:hidden`) có thanh nút Prev/Next.
- **Modal (`HomePage`, `SubmitConfirmModal`, `ResetRoomModal`)**: Đóng bằng phím `Escape` hoặc click ra ngoài backdrop.
- **Trang học sinh**: Chuyển tab trực tiếp trên thanh 3 bước hoặc dùng thanh điều hướng `Previous` / `Next` / `Submit` ở cuối trang.

### Nơi lưu trữ dữ liệu & nội dung bài Toán
- **Không có backend API route (`src/app/api/`) hay file JSON/MD bài học rời.**
- **Văn bản giao diện & nội dung sư phạm** (tiêu đề bài học, câu hỏi phản biện, nội dung slide tổng kết, nhãn bước giải): hard-code tập trung trong **`src/lib/i18n.ts`** (`UI_TEXT`), một số công thức KaTeX mẫu nằm trực tiếp trong `src/components/teacher/SummaryView.tsx`.
- **Cấu hình dự án, tổ, PIN mặc định**: `src/lib/constants.ts`.
- **Dữ liệu động của lớp học**: lưu trên **Cloud Firestore** theo cấu trúc `sessions/{roomCode}` (mặc định `MAIN`) và subcollection `groups/{group1..group4}`.
- **Dữ liệu phía trình duyệt**: phiên đăng nhập trong `sessionStorage` (`htb_math10_session_v1`), bản nháp offline của học sinh trong `localStorage` (`htb_math10_draft_v1:...`), tùy chọn ngôn ngữ/theme trong `localStorage`.

---

## 4. Hệ thống giao diện (UI/UX)

- **Bảng màu (2 theme qua CSS variables `[data-theme]` trong `src/app/globals.css`):**

| Token / Vai trò | Theme `warm` (mặc định: Đỏ gạch – Vàng mật ong) | Theme `classic` (Xanh ngọc – Xanh chàm) |
| --- | --- | --- |
| Nền trang `--page-bg` | `#F7F5F0` | `#F8FAFC` |
| Nền thẻ `--card-bg` | `#FFFFFF` | `#FFFFFF` |
| Chữ chính `--text` / phụ `--muted` | `#1C1917` / `#57534E` | `#0F172A` / `#475569` |
| Viền `--border` / `--border-strong` | `#E5E0D5` / `#D0C8B8` | `#E2E8F0` / `#CBD5E1` |
| Dự án 1 – Cột cờ `--flagpole` | `#B91C1C` (nền nhạt `#FEF2F2`) | `#059669` (nền nhạt `#ECFDF5`) |
| Dự án 2 – Tòa nhà BC `--building` | `#B45309` (nền nhạt `#FFFBEB`) | `#4F46E5` (nền nhạt `#EEF2FF`) |
| Trạng thái đồng bộ `--sync` | `#15803D` (nền nhạt `#F0FDF4`) | `#10B981` (nền nhạt `#ECFDF5`) |

- **Font chữ:** Khai báo trong `@theme inline` (`globals.css`):
  - Sans: `"Inter", "Segoe UI", system-ui, -apple-system, ...` (không gọi `next/font/google`).
  - Mono: `ui-monospace, "Cascadia Code", "Segoe UI Mono", ...` (dùng cho số đo, đồng hồ, mã phòng, % tiến độ).
  - Nền lưới trắc địa `.bg-survey-grid` (`28px × 28px`).
- **Layout chuẩn & responsive:**
  - Học sinh & Giáo viên chế độ `monitor`: khung tối đa `max-w-7xl` / `max-w-6xl`, responsive 1 cột trên mobile → 2–3 cột trên tablet/desktop.
  - Giáo viên chế độ `presentation` & `summary`: mở rộng **full-width** (`max-w-none`, stage tối thiểu `min-h-[calc(100vh-150px)]`) tối ưu cho **máy chiếu**.
  - Cỡ chữ trình chiếu lớn ở `PresentationView` (`text-2xl` đến `xl:text-4xl` cho số liệu, `md:text-3xl` cho dòng công thức bước giải).
  - Hỗ trợ chế độ `prefers-reduced-motion: reduce` tắt toàn bộ animation phát sáng/SVG.
- **Component dùng chung chính:** `BilingualText`, `LanguageSwitcher`, `ThemeSwitcher`, `ConnectionBadge`, `NetworkStatusBanner`, `FirebaseConfigNotice`, `GeometryViewer`, `MathInputField`, `LatexDisplay`, `ProjectIcons`.

---

## 5. Hiện trạng & Lưu ý kỹ thuật

- **TODO / Debug còn sót:** Không có comment `TODO`, `FIXME`, `HACK`, `XXX` hay `console.log` trong mã nguồn `src/` (tìm kiếm sạch toàn bộ file TS/TSX).
- **Mức độ hoàn thiện:** Các luồng chính (đăng nhập PIN, đồng bộ Firestore thời gian thực, offline draft + auto-flush khi có mạng lại, vẽ SVG tương tác, soạn thảo MathLive + KaTeX, trình chiếu/so sánh/tổng kết, reset phòng) đã cài đặt đầy đủ.
- **Điểm dễ vỡ / cần cẩn thận khi chỉnh sửa:**
  - **Không có script `typecheck` & chưa có file `firestore.rules` / test tự động** trong repo; khi sửa schema trong `src/types/surveying.ts` cần đồng bộ cả `normalize*` / `sanitize*` trong `src/lib/sessionService.ts` và validator trong `src/lib/draftStorage.ts`.
  - **File rất lớn, logic tập trung:** `src/components/student/Tab2GeometryCanvas.tsx` (2.228 dòng), `src/components/teacher/PresentationView.tsx` (1.682 dòng), `src/lib/i18n.ts` (1.372 dòng), `src/app/student/[groupId]/page.tsx` (1.138 dòng), `src/components/GeometryViewer.tsx` (1.095 dòng), `src/lib/sessionService.ts` (1.035 dòng) — nên tách chỉnh sửa cẩn thận theo từng vùng để tránh hồi quy state.
  - **Khởi tạo MathLive:** `src/components/MathInputField.tsx` tắt `fontsDirectory`/`soundsDirectory` và dựa vào biến CSS `--ML__static-fonts: true` trong `globals.css`. Cần giữ cơ chế keep-mounted các tab học sinh để không mất focus/instance `<math-field>`.
  - **Ràng buộc phòng & xác thực phía client:** `DEFAULT_ROOM_CODE` đang cố định là `"MAIN"`; xác thực PIN giáo viên/nhóm (`DEFAULT_TEACHER_PIN = "2026"`, PIN tổ `"1111"`–`"4444"`) kiểm tra trực tiếp trên client và lưu `sessionStorage`. Phù hợp cho tiết học nội bộ nhưng không phải cơ chế bảo mật server-side.
  - **Cấu hình môi trường & Next.js:** `next.config.ts` bật `cacheComponents: true`, `partialPrefetching: true` và loader `@tailwindcss/turbopack`; các trang dynamic dùng `Suspense` bọc nội dung client. Thiếu bất kỳ biến `NEXT_PUBLIC_FIREBASE_*` nào trong `.env.local` sẽ chuyển app sang chế độ cục bộ (`FirebaseConfigNotice` hiển thị).
  - **Tài nguyên tồn đọng nhỏ:** `public/anh-bia.jpg` và các SVG mặc định (`file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, `window.svg`) không được tham chiếu trực tiếp trong `src/app/page.tsx` (trang chủ dùng `/anh-bia-1.png` và `/logo.jpg`).
  - **Chế độ offline không có Firebase:** `PresentationView` có state local fallback (`localRefHeights`, `localReveal`), nhưng khi không cấu hình Firebase thì học sinh không thể gửi báo cáo (nút `Submit` bị vô hiệu hóa khi `!canSync`).
