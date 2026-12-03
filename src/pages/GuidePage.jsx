import React from "react";
import { Link } from "react-router-dom";
import PageShell from "../components/common/PageShell.jsx";

export const guideSections = [
  {
    id: "dang-nhap",
    title: "Đăng nhập và tài khoản",
    path: "/profile",
    action: "Đổi mật khẩu",
    steps: [
      "Đăng nhập bằng tài khoản trung tâm cấp cho em.",
      "Bấm \"Đổi mật khẩu\" ở thanh trên cùng để đặt mật khẩu mới.",
      "Bấm \"Đăng xuất\" khi dùng máy chung. Nếu phiên đăng nhập hết hạn, hệ thống tự đưa em về trang đăng nhập.",
    ],
  },
  {
    id: "tong-quan",
    title: "Trang chủ và thông báo",
    path: "/",
    action: "Về trang chủ",
    steps: [
      "Trang chủ hiển thị tổng quan học tập, lịch học sắp tới và thông báo mới.",
      "Số trong mục \"Thông báo\" ở thanh trên cùng là số thông báo chưa đọc.",
      "Bấm vào thông báo để đánh dấu đã đọc, bấm \"Xem tất cả thông báo\" để xem toàn bộ.",
    ],
  },
  {
    id: "khoa-hoc",
    title: "Khóa học và lớp học",
    path: "/courses",
    action: "Mở Khóa học",
    steps: [
      "Vào mục \"Khóa học\" ở thanh dưới cùng để xem các lớp em đang học.",
      "Bấm \"Xem lớp\" để mở bài học, bài tập, quiz, tài liệu, thảo luận và tiến độ của riêng lớp đó.",
    ],
  },
  {
    id: "hoc-bai",
    title: "Học bài",
    path: "/lessons",
    action: "Mở Học bài",
    steps: [
      "Mục \"Học bài\" gồm giáo án giáo viên chia sẻ cho lớp và các bài e-learning được giao.",
      "Mở giáo án để xem slide và làm các hoạt động; câu trả lời được gửi cho giáo viên.",
      "Bài e-learning em có thể tự học theo tốc độ của mình.",
      "\"Thư viện bài giảng\" ở thanh trên cùng chứa học liệu dùng chung cho lớp của em.",
    ],
  },
  {
    id: "bai-tap",
    title: "Làm và nộp bài tập",
    path: "/homework",
    action: "Mở Bài tập",
    steps: [
      "Vào mục \"Bài tập\", chú ý hạn nộp ghi trên từng bài.",
      "Nhập bài làm và/hoặc chọn tệp đính kèm (tối đa 10 tệp mỗi bài). Bấm \"Gỡ tệp\" nếu chọn nhầm.",
      "Bấm \"Gửi bài cho giáo viên\". Muốn sửa thì nộp lại bằng nút \"Nộp lại bài\".",
      "Nếu bài nộp bị thay đổi ở máy khác, hệ thống giữ bản nháp và hỏi em muốn dùng bản nào.",
    ],
  },
  {
    id: "quiz",
    title: "Làm quiz",
    path: "/quiz",
    action: "Mở Quiz",
    steps: [
      "Vào trang Quiz, bấm \"Bắt đầu / tiếp tục\" để làm bài.",
      "Đồng hồ đếm ngược hiển thị thời gian còn lại. Mỗi đáp án em chọn được lưu ngay.",
      "Bấm \"Nộp bài\" khi làm xong. Kết quả và điểm hiển thị dưới từng quiz.",
    ],
  },
  {
    id: "lop-online",
    title: "Vào lớp học online",
    path: "/online",
    action: "Mở Lớp online",
    steps: [
      "Vào trang Lớp online để xem các buổi học trực tuyến của em.",
      "Khi buổi học bắt đầu, bấm \"Tham gia\" để vào lớp.",
      "Cho phép trình duyệt dùng micro và camera khi được hỏi. Em xem được bảng trắng; chỉ viết lên bảng khi giáo viên cho phép.",
    ],
  },
  {
    id: "ket-qua",
    title: "Tài liệu, tiến độ và thành tích",
    path: "/achievements",
    action: "Mở Thành tích",
    steps: [
      "\"Tài liệu\": tải tài liệu giáo viên chia sẻ.",
      "\"Tiến độ & kết quả\": xem điểm các bài kiểm tra.",
      "\"Chứng chỉ\": xem và tải chứng chỉ đã được cấp.",
      "\"Thành tích\": số bài học hoàn thành, lượt quiz đã nộp và điểm trung bình.",
    ],
  },
];

const tips = [
  "Dùng trình duyệt Chrome, Edge hoặc Safari bản mới để học ổn định nhất.",
  "Dữ liệu tự cập nhật khi giáo viên thay đổi, em không cần tải lại trang.",
  "Nếu gặp lỗi, hãy đọc thông báo màu đỏ trên màn hình rồi thử lại; nếu vẫn lỗi, báo giáo viên hoặc trung tâm.",
];

export default function GuidePage() {
  return (
    <PageShell
      title="Hướng dẫn sử dụng"
      subtitle="Các bước cơ bản để học, làm bài và vào lớp online trên LMS Di-Ichi."
    >
      <nav
        aria-label="Mục lục hướng dẫn"
        className="flex flex-wrap gap-2 rounded-3xl bg-white p-4 shadow-sm"
      >
        {guideSections.map((section, index) => (
          <a
            key={section.id}
            href={`#${section.id}`}
            className="rounded-full bg-orange-50 px-4 py-2 text-sm font-bold text-orange-700 hover:bg-orange-100"
          >
            {index + 1}. {section.title}
          </a>
        ))}
      </nav>

      <div className="grid gap-4 md:grid-cols-2">
        {guideSections.map((section, index) => (
          <section
            key={section.id}
            id={section.id}
            aria-labelledby={`${section.id}-title`}
            className="scroll-mt-24 rounded-3xl border border-orange-100 bg-white p-5 shadow-sm"
          >
            <h3
              id={`${section.id}-title`}
              className="flex items-center gap-3 text-xl font-black text-slate-900"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-orange-100 text-base text-orange-700">
                {index + 1}
              </span>
              {section.title}
            </h3>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-slate-600">
              {section.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <Link
              to={section.path}
              className="mt-4 inline-block rounded-2xl bg-[#F97316] px-4 py-2 text-sm font-black text-white hover:bg-orange-600"
            >
              {section.action} →
            </Link>
          </section>
        ))}
      </div>

      <section
        aria-labelledby="meo-title"
        className="rounded-3xl bg-orange-50 p-5"
      >
        <h3 id="meo-title" className="text-xl font-black text-slate-900">
          Mẹo nhỏ
        </h3>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-slate-600">
          {tips.map((tip) => (
            <li key={tip}>{tip}</li>
          ))}
        </ul>
      </section>
    </PageShell>
  );
}
