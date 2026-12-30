# SAPHIA QC trên Cloudflare

Ứng dụng kiểm soát chất lượng cho ba phân hệ **Nguyên vật liệu, Công đoạn sản xuất và May gia công**. Giao diện chạy trên Cloudflare Pages, các API chạy qua Pages Functions và sử dụng D1. Phần lưu trữ tệp hỗ trợ R2 tùy môi trường.

Mã nguồn được đồng bộ từ commit `5671139` ngày 19/11/2026. Xem [tiến độ và trạng thái nghiệm thu](TIEN-DO.md).

| Thành phần | Vị trí |
| --- | --- |
| Bundle giao diện, shim và tài nguyên Pages | `public/` |
| Điểm vào API và bộ định tuyến RPC | `functions/` |
| Xử lý nghiệp vụ và thao tác lưu trữ | `src/` |
| Schema D1 và dữ liệu mẫu cho máy cục bộ | `schema.sql`, `seed-test.sql` |
| Kiểm thử và công cụ di trú | `test/`, `scripts/` |

## Chạy cục bộ

Cài Node.js 22 trở lên, rồi chạy từ thư mục gốc.

```sh
npm ci
npm run db:init
npm run dev
```

Mở `http://localhost:8788`. Lệnh `npm test` tự dựng D1 thử nghiệm trong `.wrangler-test/`. Các bài kiểm thử đối chiếu hành vi GAS cũ cần thêm mã GAS và biến `QC_GAS_DIR`.

Frontend dùng trực tiếp bundle `public/assets/app.js`. Công cụ `scripts/build-v2-frontend.mjs` dùng bản GAS @63 và đường dẫn của máy tạo bundle. Có thể chạy bản đã lưu trong `public/` ngay sau khi cài và khởi tạo D1.

Với cơ sở dữ liệu đã tạo bằng schema cũ, chạy lệnh sau một lần để bổ sung cột sản lượng điều chỉnh trước khi cập nhật ứng dụng. Với D1 trên Cloudflare, dùng `--remote` thay cho `--local`. Cơ sở dữ liệu tạo mới từ `schema.sql` đã có cột này.

```sh
npx wrangler d1 execute saphia-qc-db --local --file=migrations/0001_may_ke_hoach_sl_dieu_chinh.sql
```

## Cấu hình Cloudflare

`wrangler.toml` khai báo D1 `DB` và R2 `MEDIA` dành cho mô phỏng local. Trước khi triển khai, điền ID D1 và tên bucket R2 phù hợp với môi trường đích. Đặt các biến bí mật cho API nhập tệp hoặc chẩn đoán trực tiếp trong Cloudflare khi cần. `seed-test.sql` chỉ dùng cho D1 cục bộ.
