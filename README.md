# Tắm Heo Nông Trại

Game web 3D: đi lại trong nông trại, bắt heo trong chuồng bùn, dắt tới sân tắm, xoay heo và xịt nước cho sạch mọi góc.

- **Nhiệm vụ theo chương:** chương 1 tắm sạch 1.000.000 chú heo, xong thì sang nông trại mới đông heo hơn và trả nhiều tiền hơn.
- **Cửa hàng:** dây dắt nhiều heo, vòi phun to hơn, lượng nước mạnh hơn, xà phòng (tăng tiền mỗi con).
- **Máy rửa tự động:** máy đầu tiên 1.000 xu, người dắt heo 1.500 xu, mua tối đa 8 máy, đặt ở khu máy rửa (vòng vàng). Dắt heo tới để máy tắm, máy đầu tiên 30 giây/con, nâng cấp để nhanh hơn. Thuê người làm để họ tự dắt heo vào máy. Máy chạy cả khi tắt game (tối đa 8 giờ).
- **Tài khoản:** tên + mật khẩu bất kỳ, có nút ghi nhớ. Trên Cloudflare Pages (có KV) tiến độ lưu trên máy chủ, đăng nhập ở máy nào cũng chơi tiếp được; nếu chưa có KV thì lưu trong trình duyệt.
- Máy tính và điện thoại (màn hình ngang, có nút toàn màn hình / thoát toàn màn hình).

## Điều khiển

| | Máy tính | Điện thoại |
|---|---|---|
| Đi lại | W A S D / phím mũi tên, hoặc giữ chuột lên mặt đất | Chạm và kéo ở nửa trái màn hình |
| Xịt nước | Giữ chuột trái | Giữ bàn ngắm bên phải, kéo ngón tay để di chuyển tâm ngắm |
| Xoay heo | Kéo chuột phải, phím mũi tên, hoặc bảng "Xoay heo" | Bảng nút "Xoay heo" bên trái |

## Cấu trúc

- `index.html`, `three.min.js`, `icon.svg`, `manifest.webmanifest`: game (file tĩnh, không cần build).
- `functions/api/[[route]].js`: Cloudflare Pages Function cho tài khoản (`/api/login`, `/api/data`, `/api/session`, `/api/health`).

## Bật lưu tài khoản trên Cloudflare (KV)

1. Cloudflare → **Storage & Databases → KV** → **Create** namespace tên `tam-heo-accounts`.
2. **Workers & Pages** → project `tam-heo-nong-trai` → **Settings → Bindings → Add → KV namespace**: Variable name `GAME_KV`, chọn `tam-heo-accounts` → Save.
3. **Deployments** → bản mới nhất → **Retry deployment** (hoặc đợi lần push kế tiếp).

Kiểm tra: mở `https://<tên-project>.pages.dev/api/health` thấy `{"ok":true}` là xong.

Gói KV miễn phí cho 1.000 lần ghi mỗi ngày; game chỉ đẩy tiến độ lên máy chủ khoảng 90 giây một lần và khi đóng trang.
