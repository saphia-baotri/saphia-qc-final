# Bàn giao audit độc lập SAPHIA QC

## 1. Nhiệm vụ và mốc kiểm tra

Audit toàn bộ SAPHIA QC theo hai trục **giao diện và trải nghiệm sử dụng** và **logic nghiệp vụ, tính toàn vẹn dữ liệu**. Rà từ màn hình đến API, dữ liệu lưu và đầu ra báo cáo. Với mỗi kết luận, ghi rõ nguồn dùng để xác định kết quả kỳ vọng và bằng chứng cho kết quả thực tế.

| Hạng mục | Mốc bàn giao |
| --- | --- |
| Kho mã | [saphia-baotri/saphia-qc-final](https://github.com/saphia-baotri/saphia-qc-final) |
| Mốc audit | [`1619e0c2c4aeb85d0514d5c24f4eaecdae28e938`](https://github.com/saphia-baotri/saphia-qc-final/commit/1619e0c2c4aeb85d0514d5c24f4eaecdae28e938) trên `main` |
| Production tham chiếu | [saphia-qc.pages.dev](https://saphia-qc.pages.dev), bản Pages tại thời điểm bàn giao mang mã `f17c908b` |
| Phạm vi sản phẩm | NVL đầu vào, Công đoạn sản xuất và May gia công. Màn hình chọn phân hệ gom NVL và Công đoạn dưới **QC Sản xuất** |
| Tình trạng đã xác nhận | Mốc audit vượt qua 8 bộ kiểm thử hiện có khi có bản GAS đối chiếu. Production đã có cột `MayKeHoach.slDieuChinh`; tại thời điểm migration, 35 dòng kế hoạch hiện có được giữ nguyên và nhận giá trị mặc định `0` |
| Thay đổi đang nghiên cứu | Gộp lịch sử điểm khi đổi tên xưởng nằm ngoài commit trên. Dùng clone sạch để audit bản đang phát hành |

`README.md` là hướng dẫn chạy ứng dụng. `TIEN-DO.md` ghi các mốc lịch sử. Trước khi dùng một số liệu hoặc mô tả cũ làm tiêu chí audit, đối chiếu lại với commit đã ghim và yêu cầu nghiệp vụ được duyệt.

## 2. Dựng dự án audit sạch

Yêu cầu theo repository là Node.js 22 trở lên và npm. Ghi lại phiên bản Node.js, npm, Wrangler và trình duyệt dùng để tái hiện kết quả. Tạo thư mục audit riêng và bắt đầu tại commit đã ghim.

```sh
git clone https://github.com/saphia-baotri/saphia-qc-final.git saphia-qc-audit
cd saphia-qc-audit
git switch --detach 1619e0c2c4aeb85d0514d5c24f4eaecdae28e938
git status --short
npm ci
npm run db:init
npm run dev
```

Mở `http://localhost:8788`. `db:init` áp schema và nạp dữ liệu mẫu vào D1 local cho kiểm tra UI. Dùng tài khoản fixture từ `seed-test.sql` và các bộ kiểm thử theo ba cấp. Đi qua bước đổi PIN mặc định khi ứng dụng yêu cầu. Chỉ dùng danh tính và dữ liệu mẫu trong môi trường này.

### Kiểm thử tự động

`npm test` tự dựng D1 sạch trong `.wrangler-test/`, nạp fixture và tự khởi động Pages local. Dữ liệu của bộ kiểm thử tách khỏi dữ liệu dùng với `npm run dev`. Trình chạy tự chọn cổng còn trống; bộ kiểm thử nhận địa chỉ qua `QC_BASE_URL`.

| Bộ kiểm thử | Nội dung dùng làm mốc |
| --- | --- |
| `test/test-all.js` | Tệp tĩnh, shim, hợp đồng RPC, đăng nhập, phiên, đổi PIN và khởi động |
| `test/test-phase2.js` | NVL/Công đoạn, ca sản xuất, Số Lot BTP, mở chốt, gộp PO, đổi tên máy/người và thùng rác |
| `test/test-concurrent-lot.js` | Cấp Số Lot khi lưu đồng thời |
| `test/test-phase3.js` | Phiếu May, lỗi, kế hoạch, lưu và đọc lại sản lượng điều chỉnh, gộp cách viết và xóa phiếu |
| `test/test-phase4.js` | Tài liệu theo khúc và hồ sơ chứng nhận |
| `test/thu-may-chu-d1.mjs` | Luồng nghiệp vụ xuyên phân hệ, nguyên văn dữ liệu, đồng bộ danh mục và dữ liệu cá nhân |
| `test/thu-so-lot-btp.mjs` | Sổ BTP, dữ liệu lịch sử, khóa ngày/ca/nhóm và lưu hàng loạt |
| `test/thu-ma-tran-quyen.mjs` | Cấp quyền, phiên và hành vi RPC đối chiếu với GAS |

Ma trận quyền cần một bản GAS được phép đọc, có `HeThong_XacThuc.js` và các tệp JavaScript cùng phiên bản. Khi có bản tham chiếu, đặt đường dẫn thư mục rồi chạy lại bộ đầy đủ.

```powershell
$env:QC_GAS_DIR = 'C:/duong-dan/ban-gas-tham-chieu'
npm test
```

Khi chưa có GAS, vẫn chạy được các bộ khác với bộ lọc dưới đây. Ghi ma trận GAS là **thiếu nguồn đối chiếu** trong báo cáo. Bộ này trả mã lỗi khi thiếu nguồn.

```sh
node test/chay-tat-ca.mjs test-all phase2 concurrent phase3 phase4 thu-may-chu thu-so-lot
```

### Ranh giới dữ liệu và môi trường

- Thực hiện đăng nhập thử, ghi và xóa phiếu, gộp mã, kiểm tra đồng thời, upload, reset và migration trên local hoặc staging độc lập với dữ liệu tổng hợp hoặc đã ẩn danh.
- Quan sát production ở chế độ chỉ đọc trong phạm vi được cấp phép. Chú ý `khoiDong` sau xác thực có bước dọn bảng cũ và cập nhật dữ liệu khi thiếu dấu mốc. Đối chiếu schema cũ trên bản sao cô lập trước khi mở ứng dụng bằng tài khoản thử.
- `wrangler.toml` trong Git là cấu hình mô phỏng. Xác minh binding `DB` và `MEDIA` của môi trường đang thử trước khi chạy. Các ca kiểm tra thông thường chỉ cần D1/R2 local. Việc ghi vào production hoặc thay đổi triển khai cần yêu cầu riêng.
- Dùng mã hồ sơ giả và che PIN, token, dữ liệu cá nhân, tên khách hàng/xưởng thật, ảnh và nội dung tài liệu trong bằng chứng. Bàn giao HAR, trace hoặc ảnh chụp đã lọc dữ liệu.

## 3. Bản đồ mã nguồn và dữ liệu

```text
public/index.html → shim-gas.js → public/assets/app.js
                              ↘ /api/rpc → functions/api/rpc.js
                                             → src/handlers → D1
                                             → src/io/media.js → D1 + R2
public/assets/qc-modernizer.js + hai tệp CSS → bố cục và tương tác bổ sung
```

| Thành phần | Điểm đọc chính | Cần lần theo |
| --- | --- | --- |
| Giao diện | `public/index.html`, `public/assets/app.js` | Entry React được phục vụ trực tiếp, portal, các mảng tab `Zc`, `tC`, `nC`, form, báo cáo, xuất Excel và in |
| Giao diện thích ứng | `public/assets/qc-responsive.css`, `saphia-industrial.css`, `qc-modernizer.js` | CSS màn hình/in, cuộn tab, tiêu đề, bảng cuộn và cài đặt hợp nhất. Trong bundle, tìm `QcHeaderRow`, `QcInspectionDate` |
| Giao tiếp | `public/shim-gas.js`, `functions/api/rpc.js` | Shim giữ cách gọi `google.script.run`. RPC nhận `{fn,args}`, trả `{v:…}` hoặc lỗi `{__nem,thongDiep}`. Một lỗi nghiệp vụ có thể nằm trong `v` dù HTTP là 200 |
| Tài khoản và phiên | `src/handlers/taiKhoan.js`, `src/io/auth.js`, `src/core/quyen.js`, `src/core/pin.js` | Quy tắc đổi PIN, thời hạn và thu hồi phiên, quyền theo RPC và theo khóa KV, khác biệt giữa nút hiển thị và quyền thực thi |
| NVL/Công đoạn | `src/handlers/nvl.js`, `src/core/soLotBtp.js`, `src/core/chuanHoa/` | `BaoCao`, `SoLotBTP`, chuẩn hóa danh mục, lưu phiếu, số lô, truy xuất dữ liệu theo PO, nhật ký đổi tên và mở chốt |
| May gia công | `src/handlers/may.js`, `src/core/chamDiemMay.js`, `QcDanhGia` trong bundle | `MayBaoCao`, `MayLoi`, `MayKeHoach`, kỳ kiểm, AQL, chấm điểm xưởng, tổng hợp theo PO/kỳ |
| Tài liệu và chứng nhận | `src/handlers/taiLieu.js`, `src/handlers/hoSo.js`, `src/io/media.js` | `TaiLieu`, `HoSo`, `TapTin`; chỉ mục D1, nội dung R2, đường đọc dữ liệu cũ từ `KhoKV` và liên kết tệp với hồ sơ |
| Công cụ vận hành | `schema.sql`, `migrations/`, `scripts/`, `functions/api/kiem-tra.js`, `functions/api/admin/nhap-anh.js` | Schema, di trú, đối chiếu số lượng, ảnh nhập và chẩn đoán. Rà cấu hình và luồng sử dụng trên fixture |

### Điểm dễ đọc sai

- `khoiDong` trả cả dữ liệu QC Sản xuất và May. Khi rà lỗi hiển thị sau lưu, theo dõi cả dữ liệu trả về, dữ liệu đang giữ trên trình duyệt và kết quả sau tải lại.
- `app.js` là bundle lớn. Tìm theo tên RPC, nhãn giao diện hoặc tên hàm ổn định và ghi thêm trích đoạn hoặc số dòng ở commit ghim. Một số script xây bundle tham chiếu bản GAS và đường dẫn máy tạo. Dùng bundle đã lưu để chạy audit trước.
- Kiểm tra riêng **Hồ sơ theo PO** và **Báo cáo tổng hợp** ở QC Sản xuất. **Báo cáo & Truy xuất PO** là tên tab của May. Lấy cấu trúc tab từ bản hiện hành khi đối chiếu tài liệu cũ.
- Nhóm BTP được xác định theo cấu hình nhóm. Số Lot có khóa dãy theo mã nhóm, ngày làm việc và ca. So sánh chuỗi hiển thị với bản ghi sổ trước khi kết luận hai phiếu mất hoặc trùng số.
- Cấp `0` là Trưởng phòng QC, `1` là Tổ trưởng QC và `2` là Nhân viên QC. Lấy quyền chính xác từ `BANG_QUYEN_` và các kiểm tra theo khóa, chủ sở hữu hoặc trạng thái trong handler. Cùng một màn hình có thể có nhiều quyền thao tác.
- Chấm điểm xưởng theo kỳ được lưu trong `CaiDat` với họ khóa `qc-may-score:`. Kiểm tra riêng logic lưu điểm, kết quả tự tính dự kiến và hiển thị xếp hạng; dùng quy định nghiệp vụ đúng phiên bản để đánh giá ngưỡng.

## 4. Kế hoạch kiểm tra giao diện

Chạy toàn bộ luồng chính ở ít nhất một viewport điện thoại và một viewport PC. Rà thêm luồng nhập liệu, in và cuộn tab trên thiết bị thật. Dùng WebKit mô phỏng để tăng độ phủ và ghi rõ trong bằng chứng nơi đã dùng Safari iPhone thật.

| Nhóm kiểm tra | Bằng chứng cần lấy |
| --- | --- |
| Thiết bị và bố cục | Safari iPhone thật, chiều rộng 320–430 px; Android Chrome nếu có; Edge/Chrome máy tính ở 1280–1440 px. Kiểm tra portrait, landscape, vùng an toàn, thanh địa chỉ hiện/thu gọn và zoom chữ |
| Tiêu đề và điều hướng | Tên tài khoản và hàng **Phân hệ – Cập nhật – Đăng xuất** nằm trên tab, không phủ form; **Phân hệ** mở màn chọn phân hệ. Vuốt menu sang cả hai chiều và dùng mũi tên đến hai đầu. Kiểm tra tab dài, tab đang chọn và đổi phân hệ. Trang chỉ có điều hướng chính phía trên |
| Nhập phiếu | **Ngày kiểm tra** hiện `DD/MM/YYYY` trên một dòng ở iPhone và mở bộ chọn ngày; kiểm tra nhập số với bàn phím bật, chọn QC, chọn ca, dropdown dài, thêm/xóa lỗi và nhiều mặt hàng. Ô đang nhập và nút tác vụ cần nhìn thấy và chạm được |
| Bảng, hồ sơ và bộ lọc | Vuốt bảng độc lập với cuộn dọc trang; kiểm tra tiêu đề/cột cố định, dữ liệu dài, trạng thái rỗng, nhiều dòng, tải lại và phản hồi khi bộ lọc không có kết quả |
| Trạng thái và khả năng sử dụng | Chờ tải, lỗi có thể thử lại, mạng ngắt lúc lưu, gửi lặp, thao tác bị chặn, phản hồi lưu thành công. Kiểm tra luồng bàn phím, thứ tự focus, tên truy cập của nút, độ tương phản và thông báo form |
| Đầu ra | Xem trước in A4, ngắt trang, tiêu đề cột lặp, ảnh và tiếng Việt. Đối chiếu PDF/XLSX với màn hình ở cùng điều kiện lọc. Kiểm tra file in dài, cột cuối, tổng dòng và số thập phân |

## 5. Kế hoạch kiểm tra logic theo nghiệp vụ

Đối với mỗi dòng, tạo bộ dữ liệu nhỏ có kết quả tính tay. So sánh **dữ liệu nhập → phản hồi API → bản ghi lưu → hiển thị sau tải lại → báo cáo hoặc tệp xuất**. Thêm mẫu biên, trường bỏ trống, dữ liệu trùng và dữ liệu lịch sử phù hợp cho từng luồng.

| Phạm vi | Tình huống và tiêu chí kiểm |
| --- | --- |
| Tài khoản, phiên và quyền | Đăng nhập/đăng xuất, đổi PIN ban đầu, hết hạn/thu hồi phiên, đổi vai trò, ba cấp quyền và quyền với dữ liệu cá nhân. Đối chiếu các thao tác trên UI với mã phản hồi và trạng thái dữ liệu sau khi hệ thống từ chối |
| NVL đầu vào | Tạo phiếu một/nhiều mặt hàng, nhà cung cấp, mã hàng, chỉ tiêu và tiêu chuẩn áp dụng, lấy mẫu, kết quả, lỗi/ảnh, lưu tạm và mở lại. Kiểm tra dữ liệu về cùng PO và trường hợp các mặt hàng có chỉ tiêu khác nhau |
| Công đoạn sản xuất | Nhóm/công đoạn, ca, QC, máy và người đứng máy, chuẩn hóa cách viết, tiêu chuẩn kiểm và dữ liệu thiếu. Đối chiếu nhóm chưa gán AQL và nhóm đã gán AQL theo quy định được duyệt |
| Số Lot BTP | Hai ca Ngày/Đêm, ranh giới ngày làm việc, lô mới và lô lịch sử, số tự cấp `N/x` và `Đ/x`, lưu lại cùng phiếu, khóa đổi ngày/ca/nhóm sau cấp số, đối chiếu sổ và hai phiên lưu đồng thời trên local |
| Vòng đời phiếu | Phiếu mới/tạm/chốt, quyền sửa và mở chốt, thùng rác và xóa hẳn, lưu hàng loạt, cập nhật sau tải lại. Kiểm tra nhật ký, dữ liệu liên quan và trạng thái khi một bước thất bại |
| Hồ sơ theo PO | Một PO có nhiều mặt hàng/công đoạn, PO khác cách viết, PO chưa chuẩn hóa và phiếu thiếu dữ liệu. Đối chiếu truy ngược từ hồ sơ về tập phiếu, ảnh, ngày, trạng thái và số lượng. Kiểm tra gộp PO và báo cáo sau gộp |
| Báo cáo QC Sản xuất | Bộ lọc thời gian, công đoạn, người, máy, nhóm, PO và mẫu thực nhập. Đối chiếu tỷ lệ FAIL/Đạt, số phiếu, mẫu kiểm quy định và mẫu thực nhập, phân nhóm, drill-down, dòng tổng và dữ liệu xuất |
| Phiếu May và AQL | Đơn vị gia công, QC, PO, SL giao, kỳ, lỗi nghiêm trọng/nặng/nhẹ, số mẫu, chế độ AQL tiêu chuẩn/siết/nội bộ và kết quả thủ công. Test ngay dưới, đúng và vượt ngưỡng. Kiểm tra điều kiện gộp lỗi và cỡ mẫu theo tài liệu nghiệp vụ được duyệt |
| Đăng ký sản lượng May | Đọc/lưu `slDangKy` và `slDieuChinh`. Kiểm tra âm/dương/0, bản cũ thiếu trường lấy 0, sửa dòng, tải lại, tổng sản lượng đăng ký sau điều chỉnh; đối chiếu báo cáo và Excel. Kiểm tra hai phiên sửa kế hoạch vì `mayLuuKeHoach` ghi lại danh sách kế hoạch |
| Báo cáo và xếp hạng May | Báo cáo theo PO, kỳ và xưởng; ca kiểm sát ranh giới kỳ theo quy định duyệt. Đối chiếu xếp hạng, tỷ lệ lỗi, sản lượng và điều kiện lọc khi một PO có nhiều phiếu hoặc dữ liệu lịch sử |
| Chấm điểm xưởng | Tỷ lệ lỗi, số lần trả hàng, tái diễn, CAPA, tuân thủ và điều kiện loại trừ; kiểm tra ngưỡng điểm, kỳ và dữ liệu thiếu. Đối chiếu điểm dự kiến với điểm đã lưu. Rà tác động của đổi tên xưởng lên lịch sử điểm trong đúng baseline |
| Tài liệu và hồ sơ chứng nhận | Tải lên theo khúc, tải xuống, xem trước, retry khi đứt quãng, xóa, quyền chủ sở hữu/quản lý, trùng tài liệu, ảnh/logo, liên kết hồ sơ và tệp. Kiểm tra đọc dữ liệu cũ và mới bằng fixture D1/R2 |
| Cài đặt chung | Chỉ tiêu, tiêu chuẩn, mã nhóm, AQL, mẫu in, NVL/NCC, nhân sự/ca, công đoạn, quyền, ngưỡng đánh giá và logo. Kiểm tra hiệu lực sau cập nhật, đồng bộ giữa hai phân hệ, trường hợp thiếu cấu hình và người dùng khác đang mở trang |
| Migration và tương thích dữ liệu | So schema mới với bản D1 cũ trên bản sao. Thử migration `0001` một lần trên schema cũ và đối chiếu các dòng kế hoạch trước/sau. Cơ sở dữ liệu tạo mới từ `schema.sql` đã có cột. Rà quá trình mở ứng dụng với dữ liệu cũ qua `tuDongDonDepBangCuV2_` trên bản sao |
| Hiệu năng và nhất quán | Đo khởi động khi ít/nhiều phiếu, tìm PO dài, mở danh sách, in/xuất nhiều dòng và upload. Đo với bộ dữ liệu tổng hợp có kích thước ghi rõ. Kiểm tra lưu lại sau gián đoạn, ghi đè giữa phiên, trạng thái cache và thời điểm thấy dữ liệu mới |

### Mẫu đối chiếu có sẵn

- **Kế hoạch May**: sản lượng đăng ký `8000`, điều chỉnh `-200`, tổng `7800`. Sau khi mở lại, hai trường phải vẫn lần lượt là `8000` và `-200`. Khi nâng cấp dữ liệu cũ, trường điều chỉnh của dòng hiện có nhận `0`.
- **Số Lot BTP**: lấy các fixture từ `test/thu-so-lot-btp.mjs` và `test/test-concurrent-lot.js`; bổ sung mẫu qua màn hình, cùng khóa dãy và khác khóa dãy. Đối chiếu kết quả với sổ và phiếu.
- **Hồi quy iPhone**: mở phiếu May, đưa focus vào trường số để bật bàn phím, cuộn form rồi trở về thanh tab. Kiểm tra vị trí tiêu đề, vùng thao tác và sự vắng mặt của thanh điều hướng trùng ở đáy. Chuyển sang QC Sản xuất và cuộn tới **Hồ sơ theo PO**.
- **Đối chiếu báo cáo**: tạo một PO với hai nhóm có số mẫu khác nhau, có ít nhất một phiếu FAIL. So sánh tổng tử số và mẫu số giữa màn hình, chi tiết, PDF và bảng tính trước khi đánh giá công thức.

## 6. Nguồn nghiệp vụ và công cụ có thể bổ sung

| Nguồn hoặc công cụ | Cách sử dụng |
| --- | --- |
| Bản GAS lưu trữ, nếu được cung cấp | Đặt ngoài kho ứng dụng, đọc ở chế độ tham chiếu. Dùng `QC_GAS_DIR` để đối chiếu ma trận quyền và lần theo hành vi lịch sử. Ghi revision/date và kiểm tra khác biệt V2 có chủ đích |
| Kho nghiệp vụ hoặc tài liệu nội bộ được duyệt | Xin tài liệu về bảng AQL, định nghĩa ca/ngày làm việc, quy tắc Số Lot, kỳ đánh giá, cách tính thưởng/xếp hạng May, phiếu mẫu và quy trình hồ sơ/chứng nhận. Ghi phiên bản, ngày hiệu lực và người phụ trách xác nhận tiêu chí |
| Dữ liệu có thể tái hiện | Xin bộ ví dụ đầu vào/đầu ra đã ẩn danh gồm PO, phiếu, bảng kỳ, sổ Lot, PDF và Excel. Lưu mẫu của audit ở dự án audit riêng |
| Kho kiểm thử riêng | Có thể dùng Playwright cho Chromium/WebKit, axe-core cho khả năng truy cập, công cụ so PDF hoặc đọc XLSX. Cài phụ thuộc ở kho audit nếu cần. Dùng Safari trên iPhone thật cho ca lỗi bàn phím, cuộn và bố cục đặc thù |

Ưu tiên quy định nghiệp vụ đang hiệu lực khi xác định kết quả kỳ vọng. Dùng fixture và code để mô tả kết quả hiện tại. Nếu tài liệu, baseline GAS và hành vi V2 khác nhau, ghi rõ ba nguồn và đánh dấu **cần xác nhận nghiệp vụ**. Không lấy kết quả đang hiển thị làm đáp án duy nhất cho phép tính cần kiểm.

### Dùng Skydive để thao tác liên tục trên laptop

Skydive có thể bấm, nhập và chuyển màn hình trong một phiên kiểm thử có người theo dõi. Trên Windows, mở ứng dụng ChatGPT desktop, chọn **Skydive** ở cuối thanh bên và làm theo hướng dẫn thiết lập. Nếu chưa thấy mục này, kiểm tra bản cập nhật và tài khoản hoặc workspace đang dùng. [Hướng dẫn Skydive của OpenAI](https://help.openai.com/en/articles/20001745-using-skydive-on-mac-and-windows)

Chạy `npm run dev` trong clone audit, mở `http://localhost:8788` và đăng nhập bằng tài khoản thử. Giao mỗi phiên một nhóm ca, giới hạn thời gian hoặc số ca, và cho Skydive tiêu chí đạt cụ thể. Khi gặp lỗi, chụp bằng chứng trước khi thử lại. Dùng Playwright để lặp các ca đã ổn định và lưu trace. Dùng `npm test` hoặc ca kiểm tra API/D1 riêng để kiểm số liệu lưu, phân quyền và đồng thời.

Mẫu yêu cầu cho phiên đầu:

> Chỉ thao tác trong tab SAPHIA QC tại `http://localhost:8788`, dùng dữ liệu mẫu có tiền tố `AUDIT-`. Trong tối đa 20 phút, vào **QC May → Đăng ký sản lượng**, tạo một dòng thử có sản lượng đăng ký 8000 và SL điều chỉnh -200. Lưu, tải lại và mở lại dòng. Kiểm tra hai trường vẫn là 8000 và -200; nếu màn hình có tổng tương ứng, đối chiếu với 7800. Tiếp theo vào **QC Sản xuất**, mở **Hồ sơ theo PO** và kiểm tra có thể chuyển về **Tạo phiếu kiểm**. Với mỗi ca, ghi bước đã làm, kết quả kỳ vọng, kết quả thấy trên màn hình và ảnh lỗi nếu có. Nếu nút hoặc dữ liệu khác mô tả, ghi **Chưa xác minh** kèm lý do. Dừng khi hết ca, hết thời gian, hoặc khi trang chuyển khỏi địa chỉ local.

Phiên Skydive trên Windows bao phủ thao tác trình duyệt PC. Chạy thêm các ca cuộn tab, bàn phím số và chọn ngày trên Safari iPhone thật theo mục 4.

## 7. Sản phẩm auditor cần bàn giao

1. **Tóm tắt điều hành** gồm phạm vi đã kiểm, phiên bản, môi trường, mức sẵn sàng và các phát hiện có thể ảnh hưởng vận hành.
2. **Ma trận độ phủ** gồm chức năng, vai trò, thiết bị/trình duyệt, nguồn quy định, dữ liệu thử và kết quả. Dùng trạng thái **Đạt**, **Không đạt**, **Chưa kiểm**, **Thiếu dữ liệu/quy định**.
3. **Danh sách phát hiện** có mã, mức độ, chức năng, phiên bản, vai trò, bước tái hiện trên fixture, kỳ vọng, thực tế, tác động, bằng chứng và điểm mã nguồn. Phân biệt phát hiện đã tái hiện với giả thuyết cần kiểm.
4. **Bộ bằng chứng** gồm lệnh và kết quả kiểm thử, ảnh/trace đã lọc, dữ liệu thử và các tệp đầu ra có thể đối chiếu. Ghi rõ kiểm thử trên thiết bị thật hay mô phỏng.
5. **Ưu tiên xử lý và tiêu chí nghiệm thu lại**. Xếp chặn vận hành, sai lệch tổng hợp hoặc mất dữ liệu/quyền sai lên trước lỗi hiển thị nhẹ. Mỗi đề xuất có tình huống cần chạy lại và tiêu chí chấp nhận.

Mẫu một phát hiện:

| Trường | Nội dung |
| --- | --- |
| Mã, mức độ, trạng thái | `QC-AUD-xxx`, nghiêm trọng/cao/trung bình/thấp, đã tái hiện/cần xác minh |
| Môi trường | Commit, local/staging, thiết bị, hệ điều hành, trình duyệt, vai trò |
| Dữ liệu và bước thực hiện | Fixture đã ẩn danh, các bước tối thiểu, kết quả khi lặp lại |
| Kỳ vọng và nguồn | Quy định có phiên bản, hành vi đã duyệt hoặc tiêu chí bàn giao |
| Thực tế và tác động | Màn hình, mã lỗi, giá trị API hoặc dữ liệu lưu, tác động lên người dùng/báo cáo |
| Bằng chứng và tiêu chí sửa | Ảnh, log đã lọc, tệp/dòng, kiểm thử hoặc điều kiện nghiệm thu lại |

**Điểm bắt đầu cho auditor:** ghim commit, dựng local sạch, chạy bộ kiểm thử, lập danh mục màn hình theo từng vai trò, rồi kiểm một luồng hoàn chỉnh từ tạo phiếu đến báo cáo ở mỗi phân hệ. Sau đó mở rộng sang ca biên, thiết bị thật và kiểm tra dữ liệu lịch sử.
