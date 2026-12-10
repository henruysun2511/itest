"use client";

import { Modal, Typography } from "antd";

type Props = {
    open: boolean;
    purpose: "exam" | "avatar";
    onAccept: () => void;
    onDecline: () => void;
};

export default function BiometricConsentModal({ open, purpose, onAccept, onDecline }: Props) {
    const exam = purpose === "exam";
    return (
        <Modal
            open={open}
            title="Thông báo xử lý dữ liệu sinh trắc học"
            okText="Đồng ý"
            cancelText="Không đồng ý"
            onOk={onAccept}
            onCancel={onDecline}
            maskClosable={false}
            width={640}
        >
            <Typography.Paragraph>
                <strong>Loại dữ liệu:</strong> {exam
                    ? "Ảnh khuôn mặt từ camera và đặc trưng khuôn mặt (embedding) dùng để đối chiếu với hồ sơ."
                    : "Ảnh đại diện bạn chọn và đặc trưng khuôn mặt (embedding) được trích xuất từ ảnh."}
            </Typography.Paragraph>
            <Typography.Paragraph>
                <strong>Mục đích:</strong> {exam
                    ? "Xác minh danh tính và giám sát thí sinh trong ca thi có yêu cầu camera."
                    : "Cập nhật ảnh hồ sơ và dữ liệu tham chiếu để xác minh danh tính khi thi."}
            </Typography.Paragraph>
            <Typography.Paragraph>
                <strong>Thời hạn lưu trữ:</strong> Ảnh giám sát trong hàng đợi được cấu hình xóa khi tác vụ hoàn tất hoặc thất bại.
                Ảnh hồ sơ và embedding được lưu trong hệ thống; hiện chưa xác định thời hạn tự động xóa hoặc thời hạn lưu ảnh cũ.
                Hãy liên hệ đơn vị quản lý hệ thống để biết chính sách lưu trữ áp dụng trước khi đồng ý.
            </Typography.Paragraph>
            <Typography.Paragraph>
                <strong>Quyền truy cập:</strong> Dữ liệu được dùng bởi dịch vụ xác minh khuôn mặt và các thành phần hệ thống phục vụ xác thực;
                chỉ người có thẩm quyền được phép truy cập dữ liệu sinh trắc học.
                Ảnh đại diện có thể được hiển thị trong hồ sơ và giao diện nghiệp vụ.
            </Typography.Paragraph>
            <Typography.Paragraph>
                Bạn có thể không đồng ý. {exam
                    ? "Camera sẽ không được mở và bạn không thể hoàn tất bước xác minh bắt buộc."
                    : "Trình chọn ảnh sẽ không mở và ảnh hiện tại không thay đổi."}
            </Typography.Paragraph>
        </Modal>
    );
}
