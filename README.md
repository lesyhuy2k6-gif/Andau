# ĂnĐâu

**[Mở ĂnĐâu trên điện thoại hoặc máy tính](https://andauhuyoi.vercel.app/)** · [Bản GitHub Pages](https://lesyhuy2k6-gif.github.io/Andau/)

Không cần cài đặt hay đăng nhập để dùng liên kết trên. Để mở trên Windows và sửa mã, xem [Chạy từ GitHub Desktop](#windows).

Web tiếng Việt bằng React, Vite và Leaflet. Dữ liệu lưu sẵn gồm 953 quán gợi ý và 310 điểm đến thuộc 36 khu vực du lịch. Mỗi tỉnh, thành trong [danh sách 34 đơn vị cấp tỉnh](https://xaydungchinhsach.chinhphu.vn/chi-tiet-34-don-vi-hanh-chinh-cap-tinh-tu-12-6-2025-119250612141845533.htm) có ít nhất một khu vực. Hội An và Vũng Tàu có danh sách riêng. Phạm vi dữ liệu tập trung quanh các điểm đến, còn hạn chế ở vùng xa.

## Lần đầu sử dụng

[Mở thẳng Hỏi AI](https://andauhuyoi.vercel.app/#hoi-ai) · [Gửi bạn bè hướng dẫn chọn món](https://andauhuyoi.vercel.app/#huong-dan)

Trên web công khai, bấm **Chép link hướng dẫn** ở cuối bảng hướng dẫn. Link này không chứa vị trí, tùy chọn hay nội dung trò chuyện. Có thể dùng hai đuôi `#hoi-ai` và `#huong-dan` trên cả GitHub Pages.

ĂnĐâu giúp bạn chọn món, so sánh quán và hẹn gặp nhau. Khi đã chọn được quán, bạn có thể gọi hoặc mở chỉ đường. Web chưa nhận đặt món hay giao hàng.

1. Chọn **Hỏi AI chọn món** ở lời chào, hoặc **Hỏi AI** khi đang xem danh sách. Nếu đã biết tên món, gõ thẳng vào **Ăn gì?** và bấm **Tìm kiếm**.
2. Chọn **Vị trí của tôi** để xin quyền định vị, hoặc chọn một mốc, tìm địa điểm hay ghim bản đồ. Chọn bán kính từ **500 m** đến **20 km**, rồi bấm **Tiếp tục**. Mốc trên trang Khám phá chỉ là một lựa chọn. Khoảng cách tính theo đường thẳng.
3. Chạm **Ăn trưa**, **Dưới 50k**, **Không cay** rồi **Xem gợi ý**, hoặc viết câu của riêng bạn. Giá mặc định cho cả nhóm. Chọn thêm **2 người** để xem tổng quỹ, nhấn **Đổi sang 50k mỗi người** để tính cho từng phần. Nếu gõ “ba người, 60k/người”, bạn sẽ thấy tổng quỹ 180k trước khi gửi. Thử **So sánh giá** khi có nhiều quán.
4. Chạm tên nơi hoặc bán kính phía trên chat để thay đổi. Nếu đã có kết quả, bấm **Tìm quanh đây** để tìm lại với tiêu chí cũ. Đóng rồi mở lại trợ lý trên cùng trang để tiếp tục. **Trò chuyện mới** hỏi lại từ đầu.

**Xem hướng dẫn** mở các lối tắt như **Mỗi người ở một nơi** để so đường đi, **Muốn ăn rồi đi cà phê** để ghép bữa theo quỹ chung và **Đang cầm thực đơn** để tính tiền. Có thể bỏ qua lời chào bằng nút × và mở lại **Cách dùng ĂnĐâu** dưới tiêu đề. Trình duyệt lưu trạng thái đã xem lời chào. Lựa chọn vị trí, bán kính và hội thoại của trợ lý chỉ dùng trong trang hiện tại.

## ĂnĐâu 11

<a id="windows"></a>

### Chạy từ GitHub Desktop trên Windows

1. Cài [Node.js LTS](https://nodejs.org/) phiên bản 22.12 trở lên, gồm cả npm. Nếu vừa cài, mở lại GitHub Desktop để nhận đường dẫn mới.
2. Trong GitHub Desktop, chọn kho **Andau**, nhánh **main**. Nhấn **Fetch origin** rồi **Pull origin** nếu nút này xuất hiện.
3. Chọn **Repository → Show in Explorer**. Nhấp đúp **`Mo-AnDau.cmd`** trong thư mục chứa `package.json`. Windows có thể ẩn đuôi `.cmd`.
4. Lần đầu cần Internet để tải thư viện. Giữ cửa sổ lệnh mở. Trình duyệt sẽ tự mở, thường ở <http://127.0.0.1:5173/>. Nếu cổng đã có ứng dụng khác dùng, mở đúng đường dẫn sau chữ **Local**.
5. Mở thư mục dự án trong VS Code. Khi lưu thay đổi trong `src`, Vite cập nhật trang đang mở. Nhấn **Ctrl+C** trong cửa sổ lệnh để dừng.

Những lần sau chỉ cần mở lại `Mo-AnDau.cmd`. Tệp kiểm tra `package-lock.json` để cài lại thư viện khi có thay đổi. Nếu muốn tự chạy lệnh, mở Command Prompt trong thư mục dự án rồi chạy `npm ci` và `npm run dev -- --host 127.0.0.1 --open`.

**Chỉ muốn xem trên máy?** Nhấp đúp `AnDau.html` để mở bản đã đóng gói, dùng được cả khi mất mạng. Chạy `npm run html` để tạo lại bản này sau khi sửa mã. Tệp `index.html` là đầu vào của Vite.

**Bản máy chủ đã biên dịch.** Nếu thư mục giải nén đã có `worker-build/server/index.js`, chạy `node start.mjs`. Với mã tải từ GitHub, chạy `npm ci`, `npm run package` rồi `npm start`.

### Cập nhật ĂnĐâu trên Vercel

Website chính là <https://andauhuyoi.vercel.app/>. Dự án đã kết nối với nhánh `main`. Sau khi thử trên máy, chọn **Commit to main → Push origin** trong GitHub Desktop. Vercel tự dựng và phát hành bản mới. Nếu trình duyệt vẫn hiện bản cũ, tải lại trang. Nếu đã lưu ngoại tuyến, mở **Cá nhân → Đã lưu bản ngoại tuyến → Kiểm tra bản mới** rồi tải lại.

**Nếu tạo dự án Vercel riêng**

1. Mở [trang nhập kho Andau vào Vercel](https://vercel.com/new/import?s=https%3A%2F%2Fgithub.com%2Flesyhuy2k6-gif%2FAndau&project-name=andauhuyoi). Chọn **Continue with GitHub** hoặc **Log In** nếu đã có tài khoản. Với dự án cá nhân phi thương mại, có thể dùng gói **Hobby**.
2. Chọn đúng kho `lesyhuy2k6-gif/Andau`, nhánh `main`. Nếu GitHub hỏi quyền, chỉ chọn kho này. Đặt **Project Name** là `andauhuyoi` và giữ **Root Directory** là `./`, nơi có `vercel.json`.
3. Nhấn **Deploy**. Khi trạng thái là **Ready**, mở **Domains** và sao chép địa chỉ chính thức mà Vercel cấp. Chọn tên khác cho bản riêng vì tên `andauhuyoi` đã dùng cho website chính. Có thể mở thử trên điện thoại dùng 4G để kiểm tra quyền truy cập công khai.

Vercel dùng cấu hình trong `vercel.json` để chạy `npm run build:pages` và phục vụ thư mục `pages-dist` tại `/`. Có thể kiểm tra trên máy với `npm run test:vercel` khi đã có Chromium và đặt `CHROME_PATH` nếu cần. Bản tĩnh có cùng tính năng và giới hạn với GitHub Pages bên dưới. Dữ liệu lưu trên từng tên miền được quản lý riêng.

### Web công khai trên GitHub Pages

- **Link chia sẻ** là <https://lesyhuy2k6-gif.github.io/Andau/>. Trang chạy độc lập với máy của bạn. Nhánh `main` lưu mã nguồn. Nhánh `gh-pages` chỉ lưu bản web tĩnh.
- **Các tính năng dùng được** gồm tìm quán, bản đồ, trợ lý cục bộ, gợi ý theo gu, hẹn nhóm, lập lịch, nhập thực đơn dạng chữ và chia tiền. Bản đồ trực tuyến cần Internet.
- **Giới hạn** của Pages là không chạy các API máy chủ. Muốn cập nhật tin và địa danh trực tuyến, chạy bản Node.js. Chat OpenAI, đọc ảnh thực đơn và tra Google Places còn cần khóa tương ứng ở máy chủ. Không đưa khóa vào mã nguồn hoặc tệp công khai.
- **Khi chuyển từ tên miền cũ**, vào **Đã lưu → Sao lưu & nhập sổ tay** trên trang cũ để xuất dữ liệu, rồi nhập trên trang mới bằng cùng chức năng. Dữ liệu lưu trong trình duyệt không tự chuyển giữa hai địa chỉ. Xem giới hạn sao lưu bên dưới.

**Cập nhật web sau khi sửa mã.** Chạy `npm run build:pages` để tạo `pages-dist/`. Có thể kiểm tra bản này với `npm run test:pages` nếu đã cài Chromium. Chỉ đưa **nội dung bên trong** `pages-dist/`, gồm cả `.nojekyll`, vào thư mục gốc của nhánh `gh-pages`. Khi nhánh này được cập nhật, GitHub xuất bản lại trang. Đẩy riêng `main` cập nhật Vercel và giữ nguyên bản GitHub Pages.

### Những việc nên thử

Trong **Hỏi AI**, nhập “món gì có cá á”. Trợ lý gợi ý bún cá, cá kho tộ và cháo cá lóc nếu khẩu vị cho phép. Hỏi tiếp “món thứ hai có gì?” rồi “ăn ở đâu?” để tìm đúng cá kho tộ quanh mốc đang chọn. Muốn đổi cách nấu, thử “món hấp thôi”. Nút **Trò chuyện mới** giúp bắt đầu lại.

Bạn cũng có thể thử “Tôi muốn ăn món gì đó hải sản”. Bạn có thể chọn **Tìm quán** bên cạnh tên món để tra trong khu vực và bán kính đã chọn, hỏi tiếp “Món thứ hai có gì?”, “Không ăn tôm” hoặc chọn **Gợi ý món khác**. Chọn **Tìm quán hải sản** để tra địa chỉ quanh mốc hiện tại.

Thử hỏi “Tôi muốn ăn món nào có nước nhưng không phải hải sản”. Trợ lý sẽ giữ điều kiện tránh hải sản khi bạn hỏi “Quán khác” hoặc đổi bán kính. Nếu chưa xác nhận được quán phù hợp, trợ lý sẽ báo rõ. Thẻ **Chỉ để gọi hỏi** là thông tin liên hệ, chưa xác nhận quán bán món. Chỉ thẻ kết quả có địa điểm cụ thể mới có nút bản đồ. Nút này mở ghim tham khảo hoặc mã địa điểm đã đối chiếu.

Bạn có thể đổi ý ngay trong cuộc trò chuyện. Ví dụ, sau khi chọn món nước dưới 50k và tránh hải sản, hãy hỏi “Thế món nào đó có cua?”. Chọn **Chỉ ăn cua** hoặc nói “Có thể là hải sản nhưng mà là cua”. Trợ lý giữ mức tiền, bán kính và món nước, đồng thời loại các món có thêm hải sản khác theo thành phần đã ghi. Chọn **Vẫn tránh hải sản** nếu bạn muốn giữ lựa chọn ban đầu. Khẩu vị đã lưu và thông tin dị ứng vẫn được ưu tiên.

Các gợi ý món ăn dựa trên cách chế biến thường gặp. Hãy kiểm tra thực đơn, giá và thành phần với quán, đặc biệt khi có dị ứng.

1. **Hẹn ở giữa** trên trang chủ. Chọn từ hai đến bốn mốc và phương tiện. Thử người thứ nhất đi xe máy từ Bảo tàng Hà Tĩnh, người thứ hai đi bộ từ Sân vận động Hà Tĩnh. Chế độ Công bằng giảm thời gian của người đi lâu nhất. Chế độ Tổng thời gian ưu tiên tổng số phút thấp nhất. Giá thấp so theo giá cao nhất một phần. Có thể giới hạn thời gian, giá, mục đích và tình trạng trong giờ mở cửa. Tính trên toàn khu vực theo khẩu vị hiện tại, không giới hạn ở bán kính trang chủ.
2. Chọn một trong ba quán để xem các tuyến, dự trù và sơ đồ. Mở **Bình chọn trên máy này** rồi chuyền điện thoại cho nhóm. Mỗi người một phiếu, có thể sửa hoặc bỏ chọn. Khi bằng phiếu, nhóm tự quyết. Đổi thành viên, đổi danh sách quán hoặc đóng công cụ sẽ đặt lại phiếu. Không có đồng bộ giữa điện thoại. Phiếu và mốc bạn bè không lưu vào sổ tay. Liên kết Maps cá nhân gửi mốc tương ứng và quán cho Google. Lời rủ không kèm các mốc xuất phát.
3. Mở chi tiết một quán → **Chấm sao & ghi chú**. Lưu nhận xét riêng hoặc chạm sao lần nữa để bỏ. **Quán tương tự** tìm quán khác gần mốc bạn đang khám phá. **Gợi ý theo gu** học từ lượt lưu, check-in và đánh giá trên máy. Đổi giới hạn giá, loại quán hoặc bán kính ngay trong cửa sổ.
4. **Đã lưu** có danh sách yêu thích, 20 quán xem gần nhất, sổ tay và check-in. Tìm không dấu theo địa chỉ, món, quán hoặc ghi chú. Có thể tắt lịch sử và xóa lượt xem trong thẻ Đã xem. Mục **Sao lưu & nhập sổ tay** xuất JSON chứa quán lưu, check-in, dấu hộ chiếu, số sao và ghi chú. Xem trước rồi gộp khi chuyển máy. Nếu trùng mã quán, giữ ghi chú trên máy. Các mã bị gỡ khỏi danh mục sẽ được bỏ qua. Tệp có văn bản riêng tư, không mã hóa. Chỉ nhập tệp của bạn. Bản sao không gồm lịch sử xem, thiết lập khẩu vị, hội thoại, lịch trình hay sổ chi tiêu.
5. **Hỏi AI → Đọc thực đơn** hoặc **Cá nhân → Gọi món**. Dùng mẫu hoặc dán tối đa 60 món, mỗi dòng một tên và đơn giá rõ ràng (ví dụ “Cơm gà 40.000đ”). Dòng mơ hồ, nhiều mức giá hoặc trùng sẽ được báo để kiểm tra. Đổi loại từng dòng giữa Món ăn, Đồ uống và Chọn tay. Nhập quỹ nhóm, số người, chọn **Đa dạng** hoặc **Rẻ nhất**. Nút gợi ý đặt lại số lượng và chọn mỗi người một phần, có thể thêm một đồ uống. Tự chỉnh phần, chép phiếu hoặc tải tệp. Tổng chia tới đồng, chưa gồm phụ phí. Đóng cửa sổ sẽ xóa phiên gọi món.

### Giới hạn và dữ liệu

- Điểm hẹn dùng khoảng cách đường thẳng với vận tốc 4, 22 và 25 km/h cho đi bộ, xe máy và ô tô. Không biết đường cấm, cầu, thời gian chờ và giao thông. Chọn địa điểm công cộng gần từng người. Mở Maps để kiểm tra đường thực và đúng chi nhánh. Quán chưa có giờ vẫn xuất hiện nếu không bật lọc giờ.
- Bộ gợi ý dùng độ tương đồng cosine trên tên món, loại bữa, thành phần, tầm giá và tiện ích có trọng số theo tần suất trong danh mục. Ba quán có tín hiệu tích cực gần nhất được ưu tiên. Điểm 4–5 tăng ưu tiên, 3 trung lập, 1–2 loại chính quán đó khỏi mục theo gu và ghép bữa, đồng thời hạ điểm các món tương tự. Không dùng nội dung nhận xét hoặc lượt xem để tính gu. Điểm cá nhân không phải đánh giá công khai.
- Công cụ gọi món chỉ dò từ khóa trong tên. Khi lọc chay, chỉ tự chọn mục có chữ “chay”. Món không có cảnh báo vẫn có thể chứa chất gây dị ứng. Xác nhận nguyên liệu và lây nhiễm chéo với quán trước khi ăn.
- **Ảnh thực đơn** chỉ hiện khi máy chủ có `OPENAI_API_KEY` và trình duyệt hỗ trợ. Chọn ảnh JPG, PNG, WebP tối đa 12 MB. Trình duyệt mã hóa lại JPEG (cạnh dài tối đa 1.600 px, tối đa 1,5 MB). Chỉ khi bấm gửi ảnh, máy chủ chuyển ảnh đến OpenAI Responses API với `store: false`. Thao tác có thể phát sinh phí. Chỉ dùng ảnh thực đơn không chứa người hoặc dữ liệu riêng tư. Không thêm ảnh vào lịch sử chat, sổ tay hoặc bộ nhớ ngoại tuyến. Mô hình trả tối đa 40 dòng để người dùng kiểm tra. Có thể sai tên, giá hoặc bỏ sót. Luôn so với bản gốc. Các kiểm thử dùng mô phỏng, không gọi API trả phí.
- **Cá nhân → Dùng khi mất mạng** dành cho bản web đã biên dịch trên HTTPS hoặc localhost, kể cả GitHub Pages, khi trình duyệt hỗ trợ Service Worker. Cần Internet cho lần lưu đầu. Trình duyệt chỉ tải tài nguyên tĩnh trong bản dựng, không lưu phản hồi API hay bản đồ bên thứ ba vào bộ nhớ này. Để gỡ bản lưu hoặc kiểm tra phiên bản mới, mở lại mục này. Đường dẫn xem thử riêng tư Cloud tắt tính năng đó. Bản HTML đã hoạt động ngoại tuyến. Ghi chú và lượt lưu phụ thuộc trình duyệt, tên miền và đường dẫn tệp, nên sao lưu trước khi đổi bản.

### Kiểm thử

Cài bằng `npm ci`. Cần Chromium, mặc định ở `/usr/bin/chromium`. Đặt `CHROME_PATH` nếu trình duyệt ở nơi khác. Chạy `npm run test:v11` để tạo lại HTML, Worker, kiểm thử nghiệp vụ, giao diện, đọc ảnh mô phỏng và lưu ngoại tuyến. Dùng `npm run test:all` để chạy thêm các luồng cũ. Các kiểm thử không cần khóa API.

## Nhập nhanh và chia sẻ

Vào **Ghép bữa theo gu → Nhập nhanh bằng một câu** và thử “4 người, 100k/người, gần nhất, cà phê có wifi” hoặc “hai người 250.000đ, không cà phê, chưa ghé”. Nhấn **Áp dụng** rồi kiểm tra số người, quỹ nhóm và các điều kiện đã nhận diện. Bộ phân tích chạy tại máy theo mẫu tiếng Việt, chưa hiểu mọi yêu cầu. Cần có số người và đúng một mức tiền. Mặc định là quỹ cả nhóm. Có thể dùng k, nghìn, triệu hoặc số đồng tròn nghìn. Bộ lọc không thay thế việc xác nhận dị ứng với quán.

Bấm từng địa chỉ để tra Maps hoặc **Mở Maps** để đi từ mốc của mình. **Xem lời rủ** cho xem trước nội dung gồm địa chỉ, dự trù, liên kết từng quán và tuyến giữa hai quán. Dùng **Chép lời rủ**, **Tải lời rủ** hoặc **Chia sẻ** (nếu trình duyệt hỗ trợ). Các đường dẫn Maps cần có mạng và không đảm bảo trùng đúng chi nhánh.

Khi chia sẻ lịch trên tệp HTML, localhost hoặc bản xem thử Cloud, ứng dụng tạo văn bản kèm đường dẫn Maps. Bỏ chọn **Kèm đường dẫn Google Maps** để chép bản ngắn. Tệp .txt luôn kèm đường dẫn. Trên trang HTTPS được triển khai riêng, có thể chuyển giữa liên kết lịch của trang đó và văn bản. Liên kết lịch cần người nhận có quyền truy cập trang.

Kiểm tra thêm bằng `node test-share.mjs` và `node test-portable.mjs`.

## Ghép bữa theo gu và hỏi nhanh

Ở trang chủ, mở **Ghép bữa theo gu**. Thử Bảo tàng Hà Tĩnh, 3 km, 2 người và quỹ 250 (250.000 đồng cho cả nhóm). Giá dự trù dùng mức cao nhất của mỗi phần, không gồm chi phí di chuyển và phụ phí. **Giữ** một điểm rồi **Đổi gợi ý** để đổi điểm còn lại. **Chưa ghé** dùng lịch sử check-in. **Chép lời rủ** bỏ điểm xuất phát khỏi liên kết, còn **Mở Maps** gửi cả điểm xuất phát tới Google Maps.

**Hợp gu** dùng độ tương đồng cosine với tối đa ba quán có tín hiệu tích cực cùng loại (ăn hoặc cà phê), dựa trên món, nhóm món, nguyên liệu, tiện ích và khoảng giá. Điểm xếp hạng còn tính giá và tổng khoảng cách đường thẳng. Mở lại hộp ghép bữa để cập nhật theo các lượt lưu mới. Không gửi hồ sơ này lên máy chủ. Giờ mở cửa được xét ở thời điểm tìm kiếm, quán thiếu giờ vẫn có thể xuất hiện. Hãy xác nhận thực đơn, giờ và dị ứng trực tiếp với quán.

Trong **Hỏi AI**, thử “Đặc sản gần đây”, chọn **So sánh giá** khi có nhiều kết quả hoặc **Soạn lời hỏi quán** cho quán đầu danh sách. Hai câu trả lời này dùng quy tắc cục bộ và dữ liệu sẵn có. Ứng dụng không tự gửi tin.

Kiểm thử bằng `node test-ranking.mjs` và `node test-pair.mjs` sau khi chạy `npm ci` và `npm run html`. Đặt CHROME_PATH nếu Chromium nằm ngoài /usr/bin/chromium.


## Chọn giúp tôi

Nhấn **Chọn giúp tôi** trên trang chủ hoặc **Chọn giúp** ở thanh dưới điện thoại. Chọn mục đích, người đi cùng và mức tối đa mỗi người. Mặc định là Bất ngờ, Một mình, Thoải mái. Với Bạn bè hoặc Gia đình, chỉnh số người nếu cần. Giá cao nhất của một phần phải nằm trong ngân sách. Tính tiền theo một phần mỗi người, chưa gồm phụ phí. Ứng dụng giữ khẩu vị, bán kính và bộ lọc đang áp dụng, bỏ các quán đã biết là ngoài giờ, ưu tiên các món khác nhau rồi đề xuất tối đa 3 quán. Xem thêm khi còn quán khác.

Thử **Ăn vặt → Bạn bè → 30k** tại Bảo tàng Hà Tĩnh, bán kính 3 km. **Đang mở cửa** và **Ăn đêm** yêu cầu có dữ liệu giờ, tính theo giờ Việt Nam. **Gần tôi** lọc trong phạm vi 1 km từ GPS hoặc mốc đã chọn. **Đang hot** dựa trên tên món được nhắc trong tiêu đề trong 120 ngày, không đo lượt đến quán.

## Hộ chiếu ẩm thực

Chọn **Check-in quán này** trong chi tiết. Dùng ảnh đại diện hoặc mục **Cá nhân** để xem bản đồ đã ghé, đánh dấu các món đã thử ở Hà Tĩnh và chia sẻ tổng số món cùng huy hiệu. Có bốn mốc 1, 5, 15 và 30 món. Check-in tại Hà Tĩnh tự cộng dấu cho tên món khớp trong thử thách. Nhấn lại tại quán để hoàn tác. Các dấu, lượt ghé và món đã lưu chỉ nằm trong trình duyệt trên thiết bị. Chế độ riêng tư hoặc thay đổi đường dẫn tệp có thể làm mất tiến độ. Đánh dấu điểm trên Lịch trình độc lập với check-in hộ chiếu.

## Thử một hành trình

1. Mở `AnDau.html` để dùng bản ngoại tuyến. Để chạy cả API từ mã nguồn, dùng [hướng dẫn chạy trên máy](#windows).
2. Chọn **Đi đâu?** rồi tìm Vincom Plaza Hà Tĩnh, ghim trên bản đồ hoặc cấp quyền định vị. Chọn bán kính và món cần tránh trong **Khẩu vị**. Bật **Chỉ quán khớp hai nguồn** nếu muốn ưu tiên độ tin cậy. Một số khu vực chưa có quán đạt tiêu chí này.
3. Mở **Lịch trình**, chọn ngày đi, buổi hoặc 1–3 ngày, số người, phương tiện và ngân sách ăn uống mỗi người mỗi ngày. Đổi hoặc bỏ qua điểm dừng, đánh dấu đã ghé, lưu trên thiết bị hoặc tải tệp văn bản. Tổng tiền không gồm vé và phương tiện. Giờ, khoảng cách đường thẳng và thời gian di chuyển là ước tính. Kiểm tra lộ trình thực tế trong Maps.
4. **Mở Maps** tra tên quán, địa chỉ nếu có và khu vực. Kiểm tra chi nhánh khớp trên bản đồ trước khi đi. Các tuyến nhiều điểm dùng tên địa điểm, tối đa ba điểm trung gian mỗi chặng. Ghim thủ công và GPS dùng tọa độ. Gửi tuyến qua Maps hoặc chia sẻ tệp hành trình có thể tiết lộ điểm xuất phát.

**Thời gian rảnh** đặt giờ bắt đầu và kết thúc mỗi ngày, thay thế các giờ chỉnh tay. Xếp lịch tự động tính cả thời gian di chuyển đến từng điểm, 45 phút ăn uống hoặc 90 phút tham quan. Xếp hạng dựa trên khoảng cách tới điểm ngay trước và khả năng nối chặng sau, ưu tiên khẩu vị, ngân sách, món địa phương và quán đã lưu. Đây là tuyến ước tính theo đường thẳng, không tính giao thông hay lượt quay lại.

## Độ tin cậy của địa điểm và bài viết

- Bản 8 rà soát 1.181 hồ sơ OpenStreetMap. Trong danh sách gợi ý, 202 quán có tên và vị trí tương đồng giữa OpenStreetMap và Overture Maps trong phạm vi 80 m. Với 583 quán, đã so tọa độ với đường cùng tên, chênh lệch tối đa 95 m. Hai nhóm có thể trùng nhau. Khoảng cách đến đường không xác nhận đúng số nhà. Bật **Chỉ quán khớp hai nguồn** trong **Khẩu vị** để thu hẹp kết quả.
- Danh sách xét duyệt trong `src/audit.json` gắn mã quán với tên gốc. Bản này ẩn hồ sơ thiếu địa chỉ, nguồn OpenStreetMap đơn lẻ trước 2024 và nhiều trường hợp sai đường hoặc trùng dữ liệu. Một số mốc như [Bảo tàng Hà Tĩnh](https://baotang.hatinh.gov.vn/) có tọa độ gần đúng. Hồ sơ [Bồng Lam Hải](https://www.openstreetmap.org/node/5372029209) và [Bánh Mướt Bà Huệ](https://www.openstreetmap.org/node/5372182984) từ 2018 thiếu căn cứ xác nhận chi nhánh nên đã được loại khỏi gợi ý. Việc loại khỏi danh sách không khẳng định quán đã đóng cửa.
- 865 quán có số công khai và 102 quán có lịch đọc được. Chưa gọi kiểm tra các số. Giờ theo lịch có thể khác thực tế, nhất là ngày lễ. Ngày trên hồ sơ là ngày dữ liệu nguồn được cập nhật. Ảnh mặc định là minh họa. Tên, loại quán, giá và nguyên liệu ước tính chưa đủ xác nhận thực đơn hôm nay.
- Thử **Hỏi AI** với “tìm món ăn có mực gần chợ Hà Tĩnh”. Trong phạm vi 3 km, ứng dụng chưa có xác nhận về món. Có thể gọi hỏi Nhà Hàng Đại Hương Biển ở 140 Hàm Nghi. Ứng dụng tách liên hệ này khỏi kết quả khớp món. Nếu hỏi thêm “xin số của quán”, trợ lý giữ đúng địa chỉ vừa nhắc. Nhập “quán này đã đóng cửa rồi” hoặc chọn **Báo sai thông tin** rồi chọn quán hoặc lý do để ẩn. Khôi phục trong **Khẩu vị → Hiện lại**. Thay đổi lưu trên trình duyệt, không sửa dữ liệu của mọi người.
- Khi có khóa máy chủ `GOOGLE_PLACES_API_KEY` đã bật Places API (New), bản Node.js và Worker hỗ trợ **Đối chiếu Google Maps** trong chi tiết. Chỉ chấp nhận một kết quả duy nhất khớp tên, đường, số nhà nếu có và tọa độ trong 80 m. Kết quả báo đóng cửa được tách khỏi kết quả hoạt động. Chỉ dùng ảnh, giờ, đánh giá, chỗ đỗ xe, số điện thoại và Place ID tạm thời khi có kết quả hoạt động phù hợp. Google có thể tính phí, hãy đặt giới hạn sử dụng và giữ khóa trong kho bí mật của máy chủ. Bản HTML và bản web chưa cấu hình khóa dùng dữ liệu lưu sẵn. Kiểm thử tích hợp dùng phản hồi mô phỏng.
- Chạy `node export-links.mjs` để tạo bảng CSV gồm 1.286 địa điểm, trong đó có 953 quán gợi ý, 23 hồ sơ chỉ để tra cứu liên hệ và 310 điểm đến. `node test-links.mjs` kiểm tra cú pháp, truy vấn và trình tự các chặng trên dữ liệu cục bộ. Chưa kiểm tra trực tiếp mọi kết quả do Google Maps trả về. Hãy đối chiếu tên và số nhà khi mở bản đồ.
- **Bài viết** cho chọn 30, 60, 90 hoặc 120 ngày. Ứng dụng ẩn mục quá hạn, thiếu ngày hoặc có ngày tương lai. Bản đóng gói có 328 tiêu đề dự phòng còn hạn ngày 01/01/2027. Số mục còn hiệu lực giảm theo thời gian. Ngày do nguồn cung cấp có thể khác ngày đăng gốc. Với mục tự thêm, ngày do người dùng nhập.
- `/api/discover` đọc RSS của Google Tin tức, Tuổi Trẻ và Thanh Niên. Khi không có đường dẫn gốc đáng tin cậy, dùng **Tìm lại qua Google** theo tiêu đề, khu vực, tên miền và mốc thời gian hoặc **Chép từ khóa**. Kết quả bên ngoài do công cụ tìm kiếm quyết định. Facebook và TikTok có thể yêu cầu đăng nhập hoặc gỡ bài. Bài tham khảo không xác nhận quán ở trong bán kính.
- `/api/nearby` gửi tâm làm tròn đến 0,01 độ để tìm địa danh trên Wikipedia. Ô bản đồ trực tuyến phụ thuộc mạng và [điều khoản của OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/). Có sơ đồ dự phòng cho 36 khu trung tâm. Khẩu vị, bài lưu, quán yêu thích và lịch đã lưu nằm trong bộ nhớ trình duyệt. Lịch đã lưu có thể chứa tọa độ GPS.

## Ăn dọc đường

Ở trang Khám phá, chọn **Ăn dọc đường**. Thử tuyến Bảo tàng Hà Tĩnh đến Sân vận động Hà Tĩnh. Có thể chọn mốc, GPS, ghim hoặc quán đã lưu làm điểm đầu và điểm cuối, sau đó đảo chiều. Nếu chọn hai khu vực khác nhau thì chỉ xét quán ở hai khu vực này. Trong cùng khu vực, tìm quanh đường nối hai điểm, độc lập với bán kính của trang Khám phá.

**Vòng thêm** dùng khoảng cách từ điểm đầu qua quán đến điểm cuối trừ khoảng cách giữa hai điểm. Tất cả đều đo theo đường thẳng. Thời gian lấy độ dài hai đoạn chia cho tốc độ ước tính, chưa tính thời gian dừng, sông, chướng ngại và đường một chiều. Xác nhận địa chỉ, quãng đường và phương tiện trên Google Maps trước khi đi.

Chọn loại quán hoặc đã lưu, lọc khẩu vị, giá mỗi người và quãng đường đi vòng. Bộ lọc giá xét mức cao nhất của khoảng dự kiến. Bấm **Xem tuyến** để xem sơ đồ và **Kiểm tra quán** để tra đúng tên chi nhánh.

## Đổi giờ, chia sẻ và xuất lịch

- **Đổi điểm** tìm theo tên, món hoặc đường và xếp theo quãng đường vòng giữa điểm trước và điểm sau. Các điểm còn lại được giữ khi đổi một điểm trong cùng lịch.
- **Chỉnh giờ** áp dụng cho các khung trong ngày đang chọn. Mỗi khung ăn uống dành 45 phút, tham quan 90 phút, kể cả khung chưa có điểm. Chừa thêm thời gian di chuyển. Khi đổi buổi, số ngày hoặc bật tắt cà phê, ứng dụng dùng lại giờ gợi ý.
- **Chia sẻ lịch** tạo liên kết chỉ xem khi chạy trên máy chủ HTTPS công khai. Người có liên kết biết khu vực, ngày giờ, phương tiện, điểm dừng và mốc xuất phát nếu là điểm tham quan có sẵn. Không kèm GPS, ghim riêng, khẩu vị, tên thành viên hoặc chi tiêu. Liên kết không tự cập nhật sau khi sửa lịch, không thể thu hồi từng bản đã gửi. Khi mở HTML hoặc chạy HTTP cục bộ, dùng **Chép nội dung** để gửi qua tin nhắn hoặc **Tải lịch gửi nhóm (.txt)** để kèm đường dẫn Maps. Bản HTTPS công khai dùng địa chỉ trang hiện tại.
- Trong phần tổng kết dưới sơ đồ, bấm **Xuất lịch .ics** và tùy chọn nhắc trước 15 phút. Nhập tệp vào ứng dụng lịch hỗ trợ iCalendar. Giờ được quy đổi từ UTC+7, ứng dụng nhận có thể hiển thị theo múi giờ thiết bị. Sự kiện có liên kết tìm điểm dừng trên Maps. Nhập tệp nhiều lần có thể gây trùng. Kiểm tra nhắc giờ sau khi nhập.

## Sổ chi tiêu

Trong Lịch trình, chọn số người, mở **Sổ chi tiêu** và lưu lịch nếu được hỏi. Nhấn số người trong sổ để đổi tên hoặc thêm thành viên, tối đa 12 người. Danh sách trong sổ độc lập với số khách dùng để lên ngân sách. Gõ số tiền bằng đồng, chọn người trả và đánh dấu những ai cùng chia. Có thể chọn tên một điểm dừng để ghi nhanh. Chạm vào khoản đã ghi để sửa, dùng biểu tượng thùng rác để xóa.

**Tổng hợp** hiển thị các nhóm chi phí, số đã trả và phần của từng người. **Chia tiền** gợi ý các khoản hoàn trả, không thực hiện chuyển tiền. Phần lẻ dưới một đồng được xử lý bằng cách chia các đồng dư cho những người đầu theo thứ tự trong nhóm được chọn. Chỉ các khoản ăn uống được so với ngân sách dự kiến. Sổ tự lưu trên thiết bị theo từng lịch. Dùng **Cập nhật lịch** để giữ thay đổi lịch trình. Khi xóa lịch trình, sổ đi kèm cũng bị xóa. Tệp **Tải bảng chia tiền** có tên và chi tiết hóa đơn. Chỉ gửi cho người cần xem.

## Trợ lý món ăn và tự nấu

Mở **Hỏi AI**, chọn vị trí và bán kính. Bạn có thể hỏi nhiều câu liên tiếp mà không phải nhập lại từ đầu.

| Bạn hỏi | Kết quả mong đợi |
| --- | --- |
| Món gì có cá á? | Gợi ý món cá. |
| Có cả thịt lợn và thịt bò thì sao? | Chuyển sang các món dùng cả hai loại thịt, như bún bò giò heo. |
| Món thứ hai nấu thế nào cho 4 người? | Xem công thức nếu món có hướng dẫn. Đổi số người bằng dấu trừ và cộng. |
| Thay bò bằng gà | Giữ thịt heo và tìm món có thêm gà. |
| Tách thành hai món | Chọn món riêng cho mỗi nguyên liệu. **Gộp chung** hiện khi có thể ghép vào cùng một món. |
| Bò hoặc heo đều được | Gợi ý lựa chọn từ từng nhóm. |
| Nhà có trứng và cà chua, nấu gì trong 15 phút? | Lọc công thức theo thời gian và nguyên liệu. |

**Học khẩu vị trong chat.** Bấm **Thích** hoặc **Không hợp**, sau đó bấm **Gợi ý theo gu vừa chọn** để xem món khác. Bấm lại một lựa chọn để bỏ. Mô hình hồi quy logistic nhỏ trong `src/mealMatch.js` học từ các lựa chọn hiện tại dựa trên nguyên liệu và cách chế biến. Trợ lý lọc điều kiện ăn kiêng trước khi xếp hạng. Phiếu chọn chỉ nằm trong bộ nhớ của trang. Nhấn **Trò chuyện mới** hoặc tải lại để xóa. Sổ tay và tùy chọn khẩu vị đã lưu được quản lý riêng.

**Nấu ở nhà.** Danh mục có 124 gợi ý, trong đó 15 món có công thức định lượng trong `src/kitchen.js`. Bấm **Cách nấu**, chọn 1–12 người, tích thứ đã có và chép những nguyên liệu còn thiếu. Đổi số người sẽ tính lại lượng cần mua và bỏ các dấu tích để bạn kiểm tra lại. Thời gian là ước tính cho hai phần. Kiểm tra nhãn gia vị nếu có dị ứng. Công thức tại nhà và khả năng một quán bán món đó là hai thông tin riêng.

**Hỏi theo giá thực đơn.** Vào **Hỏi AI → Đọc thực đơn**, dán mỗi dòng một món kèm giá, chẳng hạn `Bún bò 45k` và `Trà tắc 12k`. Chọn **Đọc giá → Hỏi theo thực đơn này**. Hỏi “2 người 120k kèm nước” sẽ được 114.000đ. Nhắn “bỏ nước” để tính lại còn 90.000đ. Có thể đổi số người hoặc quỹ cho mỗi người. Trợ lý bỏ qua dòng thiếu giá, dò thành phần theo tên món, báo số tiền thiếu nếu vượt quỹ. Các yêu cầu trong cửa sổ này tách riêng với chat. Phiếu chỉ đổi khi bạn bấm **Áp dụng vào phiếu**.

**Kiểm thử.** Chạy `npm run test:start` với Chromium để kiểm tra lời chào, từ chối GPS, đổi mốc, bán kính và câu hỏi ghép. Chạy `node test-menu-advice.mjs` để kiểm tra giá và ngân sách. Chạy `node test-meal-match.mjs` để thử các cặp nguyên liệu, điều kiện ăn kiêng, công thức và học khẩu vị. Chạy `npm run html` rồi `node test-kitchen-ui.mjs` với Chromium để thử trên bốn độ rộng màn hình. Bài thử `npm run test:vercel` và `npm run test:pages` kiểm tra thêm khi trình duyệt mất mạng.

[Xem sáu hướng phát triển trợ lý và các tình huống kiểm thử](docs/huong-phat-trien-ai.md)

## Hỏi AI và tìm cà phê

Với **Hỏi AI**, thử “Có 100k, đi 2 người, ăn tối gần Vincom Hà Tĩnh, không ăn cay, có chỗ để xe”. Ngân sách mặc định cho cả nhóm, trừ khi nói rõ “mỗi người”. Yêu cầu về chỗ đỗ xe cần thông tin từ Google đã tra trong phiên. Nếu thiếu, nhắn “Không cần chỗ để xe” để giữ các điều kiện khác. Nhóm nhiều người và truy vấn có chỗ đỗ xe dùng bộ lọc cục bộ ngay cả khi đã bật OpenAI.

Nhấn **Hỏi AI**. Ví dụ, gửi “Ăn trưa gần sân vận động Hà Tĩnh dưới 50k”, rồi “không ăn tôm” và “món thứ hai có gì?”. **Cà phê gần quán** dùng quán đầu tiên trong câu trả lời gần nhất làm mốc, sau đó đề xuất lộ trình đi bộ qua quán ăn tới quán cà phê trên Google Maps. Muốn đi từ quán thứ hai, hỏi “món thứ hai” trước. Trợ lý dùng cùng vị trí, bán kính và khẩu vị với web. Điều kiện nhập trong chat chỉ áp dụng trong chat. Nút mũi tên vòng tròn xóa cuộc hội thoại, giữ vị trí và khẩu vị đã lưu. Tối đa 30 lượt được giữ trong bộ nhớ trang, tải lại để xóa.

Ở trang Khám phá, chọn **Cà phê chill** để xem từng quán. Lọc Wi-Fi, ngoài trời hoặc máy lạnh theo các thẻ được ghi nhận trên OpenStreetMap. Khi thiếu thẻ, quán sẽ không hiện trong bộ lọc đó. Nên kiểm tra với quán về độ yên tĩnh, chỗ ngồi và giờ mở cửa. Có thể ghim điểm, dùng vị trí hiện tại, chuyển bản đồ, lưu quán, xem số điện thoại hoặc mở chỉ đường.

Trợ lý trên Vercel và GitHub Pages chạy ngay trong trình duyệt. `src/vietnamese.js` xử lý dấu tiếng Việt và cách viết tắt. `src/dialogue.js` giữ món đã chọn, vị trí và các điều kiện qua nhiều lượt. `src/dishCatalog.js` tách nguyên liệu chính khỏi các thành phần có thể gây dị ứng. Ví dụ, món có thể dùng nước mắm không tự động được xếp vào nhóm món cá. Chạy `node test-vietnamese.mjs` để kiểm tra hội thoại sau khi sửa dữ liệu.

Với ngân sách trong chat, giá cao nhất của khoảng ước tính phải nằm trong mức đã nêu. Bộ lọc giá chi tiết sử dụng giá khởi điểm. Lọc nhanh Dưới 50k sử dụng cận trên của khoảng giá. Giá, nguyên liệu và món là gợi ý theo nhóm món. Thực đơn từng quán chưa được xác nhận. Không dựa vào chat để xác định món an toàn khi dị ứng.

Nút micro hoạt động nếu trình duyệt hỗ trợ nhận giọng nói tiếng Việt. Bấm để nói, kiểm tra văn bản rồi gửi. Nút loa dùng giọng đọc của thiết bị. Trình duyệt có thể dùng dịch vụ bên ngoài để nhận giọng nói, cần Internet hoặc quyền micro. Có thể gõ câu hỏi khi không có các nút này.

## Tùy chọn dùng OpenAI

Bản HTML luôn dùng trợ lý cục bộ. Với bản chạy bằng Node.js, máy chủ đọc biến môi trường `OPENAI_API_KEY`. Nếu đã có khóa API, lưu trong biến môi trường riêng trên máy và chạy lại `node start.mjs`. Trên PowerShell, có thể nhập ẩn trong phiên làm việc bằng lệnh sau.

```powershell
$env:OPENAI_API_KEY = [System.Net.NetworkCredential]::new('', (Read-Host -AsSecureString 'OpenAI API key')).Password
node start.mjs
```

Khi kết thúc, dùng `Remove-Item Env:OPENAI_API_KEY` trong phiên này. Không thêm khóa vào HTML, mã nguồn, ZIP, biến VITE_* hay tin nhắn. Trên máy chủ Worker, cấu hình cùng tên biến qua kho bí mật máy chủ. Hạn chế truy cập và đặt giới hạn chi phí trước khi chia sẻ dịch vụ.

Trong hội thoại tìm quán khi bật OpenAI, mô hình chỉ chọn một thẻ có sẵn và loại thông tin cần trả lời. Ứng dụng lấy dữ liệu từ thẻ đó để tránh phát sinh tên quán, số điện thoại hay giá do mô hình tự viết. Tuyến `/api/chat` sử dụng Responses API với gpt-4.1-mini và store=false. Yêu cầu gửi câu hỏi, tối đa ba lượt hội thoại gần đây, bộ lọc và thông tin các gợi ý, có thể gồm tên địa điểm. Chat không tự gửi tọa độ GPS. Dịch vụ tính phí theo tài khoản API. Nếu thiếu khóa hoặc dịch vụ không trả lời, bộ gợi ý trên thiết bị vẫn hoạt động. Kiểm thử máy chủ dùng phản hồi mô phỏng, không cần khóa.

## Phát triển trên máy

Dùng Node.js 22.12 trở lên và npm. Trong thư mục dự án, chạy lần lượt các lệnh sau.

```sh
npm ci
npm run dev
```

Mở địa chỉ mà Vite in ra. Trình duyệt yêu cầu HTTPS hoặc localhost để cấp quyền định vị. Có thể chọn một điểm trong danh sách hoặc ghim trực tiếp trên bản đồ.

Dùng `npm run build` để tạo thư mục `dist`. Cần có máy chủ hỗ trợ các tuyến API bên dưới để cập nhật dữ liệu trực tuyến. Lệnh `npm run preview` cho phép kiểm tra bản đã biên dịch trên máy.

## Đóng gói và kiểm tra

- Dùng `npm run test:accuracy` để kiểm tra dữ liệu, điều kiện hội thoại, phản hồi sai địa chỉ, ẩn và khôi phục trên các màn hình rộng 320, 390 và 1366 px. Cần cài Chromium và đặt CHROME_PATH nếu khác vị trí mặc định.

- `node test-group.mjs` kiểm tra các tuyến dọc đường, liên kết chia sẻ, giờ sự kiện, dữ liệu riêng và phép chia hóa đơn. `npm run test:group` chạy thêm hai bài kiểm tra giao diện bằng Playwright trên bản HTML đã tạo.

- `npm run package` tạo tài nguyên trong `dist` và Worker ESM trong `worker-build/server/index.js`, rồi chạy kiểm tra máy chủ, hội thoại, bản đồ và lịch trình. Sau khi sửa mã, chạy lại lệnh này trước khi dùng `node start.mjs`.
- `npm run html` tạo lại bản ngoại tuyến. Dùng `node test-local.mjs`, `node test-chat.mjs` và `npm run test:travel` với Chromium. Biến `CHROME_PATH` chỉ đến tệp trình duyệt. Trên Linux có thể chạy thêm `BASE_URL=http://127.0.0.1:5173 npm test` và `BASE_URL=http://127.0.0.1:5173 node test-trip.mjs` khi máy chủ đang chạy.
- `src/regions.json` và `src/data.js` chứa địa điểm và mã đã lưu. Giữ nguyên thứ tự các mục hiện có khi cập nhật. Cập nhật danh sách loại trừ và hồ sơ trong `src/audit.json` khi xét duyệt địa chỉ. Khi bổ sung khu vực, cập nhật cả discover.mjs, src/travel.js, sơ đồ dự phòng và bài kiểm thử.

## Ghi công

Dữ liệu địa lý và sơ đồ đường phố từ [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) theo [ODbL](https://opendatacommons.org/licenses/odbl/1-0/). Dữ liệu Places từ [Overture Maps Foundation](https://overturemaps.org/attribution/), bản 2026-12-16, các mục sử dụng theo [CDLA Permissive 2.0](public/licenses/CDLA-Permissive-2.0.txt). Biểu tượng từ [Twemoji](https://github.com/twitter/twemoji) của Twitter và cộng tác viên theo [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Phông chữ Be Vietnam Pro và Nunito đóng gói qua Fontsource. Ảnh món ăn và cảnh quan là minh họa tạo bằng AI.
