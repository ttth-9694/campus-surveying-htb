export interface BilingualString {
  readonly en: string;
  readonly vi: string;
}

export const UI_TEXT = {
  school: {
    en: "HO THI BI HIGH SCHOOL – MATHEMATICS DEPARTMENT",
    vi: "TRƯỜNG THPT HỒ THỊ BI – TỔ TOÁN",
  },
  activityBadge: {
    en: "Grade 10 Outdoor Math Activity",
    vi: "Tiết học trải nghiệm Toán 10 ngoài sân trường",
  },
  lessonTitle: {
    en: "Real-World Applications of Trigonometric Relations in Triangles",
    vi: "Ứng dụng thực tế của hệ thức lượng trong tam giác",
  },
  firebaseNotice: {
    title: {
      en: "Firebase Configuration Pending (Local Mode Active)",
      vi: "Chưa cấu hình Firebase (Đang chạy ở chế độ cục bộ)",
    },
    body: {
      en: "Copy .env.local.example to .env.local and fill in your Firebase Web App credentials to enable real-time Firestore sync. Quick password login for Stage 1 still works locally.",
      vi: "Hãy sao chép tệp .env.local.example thành .env.local và điền thông tin Firebase Web App để bật đồng bộ Firestore theo thời gian thực. Đăng nhập bằng mật khẩu ở Giai đoạn 1 vẫn hoạt động bình thường.",
    },
    missingLabel: {
      en: "Missing keys",
      vi: "Các biến chưa điền",
    },
  },
  login: {
    cardTitle: {
      en: "Quick Activity Sign-In",
      vi: "Đăng nhập nhanh vào tiết học",
    },
    stageBadge: {
      en: "Outdoor Math Lab",
      vi: "Thực hành Toán ngoài trời",
    },
    studentTab: {
      en: "Student Group",
      vi: "Đại diện Tổ",
    },
    teacherTab: {
      en: "Teacher",
      vi: "Giáo viên",
    },
    roomCode: {
      en: "Room Code",
      vi: "Mã phòng",
    },
    roomCodeHint: {
      en: "4–6 letters or numbers (auto-uppercase, e.g. HTB4)",
      vi: "4–6 chữ cái hoặc chữ số (tự động viết hoa, VD: HTB4)",
    },
    selectGroup: {
      en: "Select Your Group",
      vi: "Chọn Tổ thực hành",
    },
    systemSubtitle: {
      en: "Activity Reporting System",
      vi: "Hệ thống báo cáo hoạt động",
    },
    signInTitle: {
      en: "Sign In",
      vi: "Đăng nhập",
    },
    passwordLabel: {
      en: "Password",
      vi: "Mật khẩu",
    },
    passwordPlaceholder: {
      en: "Enter password...",
      vi: "Nhập mật khẩu...",
    },
    passwordHint: {
      en: "Enter your teacher or group password to sign in.",
      vi: "Nhập mật khẩu giáo viên hoặc mật khẩu tổ để đăng nhập.",
    },
    signInSubmit: {
      en: "Sign In",
      vi: "Đăng nhập",
    },
    showPassword: {
      en: "Show password",
      vi: "Hiện mật khẩu",
    },
    hidePassword: {
      en: "Hide password",
      vi: "Ẩn mật khẩu",
    },
    groupPin: {
      en: "Group Password",
      vi: "Mật khẩu tổ",
    },
    groupPinHint: {
      en: "4-digit password assigned to your group",
      vi: "Mật khẩu gồm 4 chữ số được giao cho tổ",
    },
    teacherPin: {
      en: "Teacher Password",
      vi: "Mật khẩu Giáo viên",
    },
    teacherPinHint: {
      en: "Enter the instructor access password",
      vi: "Nhập mật khẩu dành cho giáo viên",
    },
    generateCode: {
      en: "Generate",
      vi: "Tạo mã mới",
    },
    studentSubmit: {
      en: "Enter Activity Room",
      vi: "Vào phòng thực hành",
    },
    teacherSubmit: {
      en: "Open Teacher Dashboard",
      vi: "Mở bảng điều khiển Giáo viên",
    },
    showPin: {
      en: "Show password",
      vi: "Hiện mật khẩu",
    },
    hidePin: {
      en: "Hide password",
      vi: "Ẩn mật khẩu",
    },
    resumeBanner: {
      en: "Active session detected",
      vi: "Đang có phiên đăng nhập",
    },
    resumeAction: {
      en: "Resume",
      vi: "Tiếp tục",
    },
    projectLegendTitle: {
      en: "Assigned Surveying Projects",
      vi: "Các dự án đo đạc ngoài sân trường",
    },
  },
  errors: {
    emptyRoomCode: {
      en: "Please enter a Room Code.",
      vi: "Vui lòng nhập Mã phòng.",
    },
    invalidRoomCode: {
      en: "Room Code must contain 4 to 6 letters or numbers.",
      vi: "Mã phòng phải gồm từ 4 đến 6 chữ cái hoặc chữ số.",
    },
    missingGroup: {
      en: "Please select one of the 4 student groups.",
      vi: "Vui lòng chọn 1 trong 4 tổ thực hành.",
    },
    emptyPassword: {
      en: "Please enter your password.",
      vi: "Vui lòng nhập mật khẩu.",
    },
    wrongPassword: {
      en: "Incorrect password. Please check and try again.",
      vi: "Mật khẩu không đúng. Vui lòng kiểm tra và thử lại.",
    },
    invalidGroupPinFormat: {
      en: "Please enter the 4-digit Group password.",
      vi: "Vui lòng nhập đầy đủ mật khẩu tổ gồm 4 chữ số.",
    },
    wrongGroupPin: {
      en: "Incorrect Group password for the selected group. Please check and try again.",
      vi: "Mật khẩu không đúng với tổ đã chọn. Vui lòng kiểm tra và thử lại.",
    },
    emptyTeacherPin: {
      en: "Please enter the Teacher password.",
      vi: "Vui lòng nhập Mật khẩu Giáo viên.",
    },
    wrongTeacherPin: {
      en: "Incorrect Teacher password. Please try again.",
      vi: "Mật khẩu Giáo viên không đúng. Vui lòng thử lại.",
    },
  },
  common: {
    signOut: {
      en: "Sign Out",
      vi: "Đăng xuất",
    },
    roomCode: {
      en: "Room Code",
      vi: "Mã phòng",
    },
    role: {
      en: "Role",
      vi: "Vai trò",
    },
    group: {
      en: "Group",
      vi: "Tổ",
    },
    assignedProject: {
      en: "Assigned Project",
      vi: "Dự án được phân công",
    },
    verifyingSession: {
      en: "Verifying session...",
      vi: "Đang xác thực phiên đăng nhập...",
    },
    redirecting: {
      en: "Redirecting to sign-in...",
      vi: "Đang chuyển hướng về trang đăng nhập...",
    },
    copyCode: {
      en: "Copy",
      vi: "Sao chép",
    },
    copied: {
      en: "Copied",
      vi: "Đã chép",
    },
    signedInAt: {
      en: "Signed in at",
      vi: "Đăng nhập lúc",
    },
  },
  teacherPage: {
    title: {
      en: "Teacher Control Panel",
      vi: "Bảng điều khiển Giáo viên",
    },
    roleBadge: {
      en: "Teacher",
      vi: "Giáo viên",
    },
    placeholderTitle: {
      en: "Room Ready – Placeholder Route",
      vi: "Phòng đã sẵn sàng – Trang khung kiểm thử",
    },
    placeholderBody: {
      en: "Authentication and room routing are working. Real-time group monitoring, angle/distance verification, and solution comparison will be enabled in the next stages.",
      vi: "Luồng xác thực và điều hướng mã phòng đã hoạt động. Bảng theo dõi các tổ theo thời gian thực, kiểm tra số liệu đo và so sánh bài giải sẽ được bổ sung ở các giai đoạn tiếp theo.",
    },
    groupsOverview: {
      en: "Participating Student Groups",
      vi: "Danh sách 4 tổ thực hành",
    },
    waitingStatus: {
      en: "Standby (Stage 1)",
      vi: "Chờ đồng bộ (Giai đoạn 1)",
    },
  },
  studentPage: {
    title: {
      en: "Group Surveying Workspace",
      vi: "Không gian thực hành của Tổ",
    },
    roleBadge: {
      en: "Student Group",
      vi: "Đại diện Tổ",
    },
    placeholderTitle: {
      en: "Signed In Successfully – Placeholder Route",
      vi: "Đăng nhập thành công – Trang khung kiểm thử",
    },
    placeholderBody: {
      en: "Your group session is active. Field measurement inputs, triangle diagrams, and the MathLive bilingual equation editor will appear here in the next stages.",
      vi: "Phiên đăng nhập của tổ đã được lưu. Biểu mẫu nhập số liệu đo thực địa, hình minh họa tam giác và trình soạn thảo công thức MathLive sẽ xuất hiện tại đây ở các giai đoạn tiếp theo.",
    },
    sessionDetails: {
      en: "Current Session Information",
      vi: "Thông tin phiên đăng nhập hiện tại",
    },
  },
  connection: {
    connected: {
      en: "Live Sync",
      vi: "Đang đồng bộ",
    },
    reconnecting: {
      en: "Reconnecting...",
      vi: "Đang kết nối lại...",
    },
    connecting: {
      en: "Connecting...",
      vi: "Đang kết nối...",
    },
    unconfigured: {
      en: "Local Mode",
      vi: "Chế độ cục bộ",
    },
    error: {
      en: "Sync Error",
      vi: "Lỗi kết nối",
    },
  },
  timer: {
    label: {
      en: "Activity Timer",
      vi: "Đồng hồ đếm ngược",
    },
    running: {
      en: "Running",
      vi: "Đang chạy",
    },
    paused: {
      en: "Paused",
      vi: "Tạm dừng",
    },
    urgent: {
      en: "Under 1 min left",
      vi: "Sắp hết giờ",
    },
    timeUp: {
      en: "Time's Up",
      vi: "Hết giờ",
    },
    presets: {
      en: "Presets",
      vi: "Mốc nhanh",
    },
    start: {
      en: "Start",
      vi: "Bắt đầu",
    },
    pause: {
      en: "Pause",
      vi: "Tạm dừng",
    },
    addOneMin: {
      en: "+1 min",
      vi: "+1 phút",
    },
    reset: {
      en: "Reset",
      vi: "Đặt lại",
    },
  },
  sync: {
    online: {
      en: "Online",
      vi: "Trực tuyến",
    },
    offline: {
      en: "Offline",
      vi: "Ngoại tuyến",
    },
    progress: {
      en: "Progress",
      vi: "Tiến độ",
    },
    tab1Short: {
      en: "Data",
      vi: "Số liệu",
    },
    tab2Short: {
      en: "Diagram",
      vi: "Hình vẽ",
    },
    tab3Short: {
      en: "Solution",
      vi: "Lời giải",
    },
    statusIdle: {
      en: "Idle",
      vi: "Chưa bắt đầu",
    },
    statusWorking: {
      en: "Working",
      vi: "Đang làm",
    },
    statusCompleted: {
      en: "Completed",
      vi: "Hoàn thành",
    },
    statusSubmitted: {
      en: "Submitted",
      vi: "Đã nộp",
    },
    statusLocked: {
      en: "Locked",
      vi: "Đã khóa",
    },
    projectOpen: {
      en: "Open",
      vi: "Đang mở",
    },
    projectLocked: {
      en: "Locked",
      vi: "Đã khóa",
    },
    unlockProject: {
      en: "Unlock Project",
      vi: "Mở khóa dự án",
    },
    unlocking: {
      en: "Unlocking...",
      vi: "Đang mở khóa...",
    },
    submittedAt: {
      en: "Submitted at",
      vi: "Nộp lúc",
    },
    lockedByPeerHint: {
      en: "Locked automatically because the peer group finished first.",
      vi: "Tự động khóa vì tổ còn lại cùng dự án đã nộp trước.",
    },
    readOnlyBadge: {
      en: "Read-only",
      vi: "Chỉ xem",
    },
    firstSubmitted: {
      en: "1st Submitted",
      vi: "Nộp đầu tiên",
    },
    sessionControlTitle: {
      en: "Reporting Session",
      vi: "Phiên báo cáo",
    },
    sessionWaiting: {
      en: "Ready to Start",
      vi: "Sẵn sàng bắt đầu",
    },
    sessionRunning: {
      en: "In Progress",
      vi: "Đang diễn ra",
    },
    sessionStopped: {
      en: "Stopped",
      vi: "Đã dừng",
    },
    startBtn: {
      en: "START",
      vi: "BẮT ĐẦU",
    },
    stopBtn: {
      en: "STOP",
      vi: "DỪNG",
    },
    elapsedLabel: {
      en: "Elapsed",
      vi: "Thời gian",
    },
  },
  studentSync: {
    waitingRoomTitle: {
      en: "Waiting for Teacher to Open Session",
      vi: "Đang chờ Giáo viên mở phiên học",
    },
    waitingRoomBody: {
      en: "Session is not initialized yet. This page will sync automatically as soon as your teacher signs in.",
      vi: "Phiên học chưa được khởi tạo. Trang này sẽ tự động đồng bộ ngay khi giáo viên đăng nhập.",
    },
    waitingStartTitle: {
      en: "Waiting for teacher to start the session",
      vi: "Đang chờ giáo viên bấm BẮT ĐẦU (START)",
    },
    waitingStartBody: {
      en: "Editing and submitting are locked until your teacher clicks START on the Live Monitor.",
      vi: "Tính năng nhập số liệu, vẽ hình và nộp bài đang tạm khóa cho đến khi giáo viên bấm START.",
    },
    peerLockedBanner: {
      en: "The other group in your project has submitted. Editing is now locked (Read-only mode).",
      vi: "Tổ còn lại cùng dự án đã hoàn thành báo cáo. Chức năng chỉnh sửa đã khóa (Chế độ chỉ xem).",
    },
    sessionStoppedBanner: {
      en: "Reporting session stopped by teacher",
      vi: "Giáo viên đã dừng phiên báo cáo",
    },
    sessionStoppedHint: {
      en: "Your workspace is now locked in read-only mode.",
      vi: "Bài làm của tổ đã được khóa ở chế độ chỉ xem.",
    },
    submittedBanner: {
      en: "Report submitted! Editing is locked while waiting for the teacher.",
      vi: "Đã nộp báo cáo thành công! Chức năng chỉnh sửa đã khóa để chờ giáo viên.",
    },
    winnerLabel: {
      en: "Completed by",
      vi: "Tổ đã hoàn thành",
    },
    testSectionTitle: {
      en: "Stage 2 Real-Time Sync Test",
      vi: "Kiểm thử đồng bộ thời gian thực (Giai đoạn 2)",
    },
    testSectionBody: {
      en: "Use the button below to test atomic report submission, teacher winner highlight, and automatic peer locking. The full 3-step worksheet (Field Data, Drawing Board, and MathLive Equation Editor) will replace this area in Stages 3 & 4.",
      vi: "Nhấn nút bên dưới để kiểm thử nộp bài bằng Transaction, báo sáng ở màn hình Giáo viên và khóa tự động tổ còn lại. Bộ 3 bước đầy đủ (Số liệu, Vẽ hình và Công thức MathLive) sẽ thay thế khu vực này ở Giai đoạn 3 & 4.",
    },
    testSubmitBtn: {
      en: "Test Submit Report",
      vi: "Nộp thử báo cáo",
    },
    submittingBtn: {
      en: "Submitting...",
      vi: "Đang gửi báo cáo...",
    },
    submitSuccess: {
      en: "Report submitted successfully!",
      vi: "Đã nộp báo cáo thành công!",
    },
    submitConflict: {
      en: "Submission blocked: the other group in your project just submitted first.",
      vi: "Không thể nộp: tổ còn lại cùng dự án vừa nộp bài trước.",
    },
    submitStoppedError: {
      en: "Cannot submit because the reporting session has been stopped by the teacher.",
      vi: "Không thể nộp bài vì giáo viên đã dừng phiên báo cáo.",
    },
    submitNotStartedError: {
      en: "Cannot submit yet because the teacher has not started the reporting session.",
      vi: "Chưa thể nộp bài vì giáo viên chưa bấm bắt đầu phiên báo cáo.",
    },
    submitAlreadyDone: {
      en: "Your group has already submitted this report.",
      vi: "Tổ của bạn đã nộp báo cáo này rồi.",
    },
    submitNeedFirebase: {
      en: "Configure Firebase in .env.local to test real-time submission.",
      vi: "Hãy cấu hình Firebase trong .env.local để kiểm thử nộp bài thời gian thực.",
    },
    syncErrorTitle: {
      en: "Firestore Sync Error",
      vi: "Lỗi đồng bộ Firestore",
    },
  },
  saveStatus: {
    idle: {
      en: "Synced",
      vi: "Đã đồng bộ",
    },
    saving: {
      en: "Saving...",
      vi: "Đang lưu...",
    },
    saved: {
      en: "Saved",
      vi: "Đã lưu",
    },
    local: {
      en: "Local draft",
      vi: "Lưu tạm cục bộ",
    },
    locked: {
      en: "Locked",
      vi: "Đã khóa",
    },
    error: {
      en: "Save failed",
      vi: "Lỗi khi lưu",
    },
  },
  studentTabs: {
    tab1Title: {
      en: "Step 1: Empirical Field Data",
      vi: "Bước 1: Ghi chép số liệu",
    },
    tab2Title: {
      en: "Step 2: Geometric Diagram",
      vi: "Bước 2: Hình vẽ mô phỏng",
    },
    tab3Title: {
      en: "Step 3: Mathematical Solution",
      vi: "Bước 3: Trình bày lời giải",
    },
    step1Badge: {
      en: "Step 1",
      vi: "Bước 1",
    },
    step1Name: {
      en: "Empirical Field Data",
      vi: "Ghi chép số liệu",
    },
    step2Badge: {
      en: "Step 2",
      vi: "Bước 2",
    },
    step2Name: {
      en: "Geometric Diagram",
      vi: "Hình vẽ mô phỏng",
    },
    step3Badge: {
      en: "Step 3",
      vi: "Bước 3",
    },
    step3Name: {
      en: "Mathematical Solution",
      vi: "Trình bày lời giải",
    },
    stepsCompletedLabel: {
      en: "Steps completed",
      vi: "Số bước hoàn thành",
    },
    submitBtn: {
      en: "Submit Report",
      vi: "Nộp báo cáo",
    },
    prevStepBtn: {
      en: "Previous",
      vi: "Quay lại",
    },
    nextStepBtn: {
      en: "Next",
      vi: "Tiếp theo",
    },
  },
  tab1: {
    heading: {
      en: "Empirical Field Data Log",
      vi: "Bảng ghi chép số liệu đo thực tế",
    },
    subheading: {
      en: "Enter the measurements recorded at your two collinear observation stations.",
      vi: "Nhập đầy đủ các số liệu đo được tại hai vị trí đặt giác kế thẳng hàng ngoài sân trường.",
    },
    validComplete: {
      en: "Complete & valid",
      vi: "Đầy đủ & hợp lệ",
    },
    incompleteBadge: {
      en: "Incomplete",
      vi: "Chưa đủ số liệu",
    },
    h0Label: {
      en: "Vertical height from the ground to the center of the clinometer sighting tube",
      vi: "Chiều cao từ mặt đất đến tâm ống ngắm giác kế",
    },
    bcLabel: {
      en: "Horizontal baseline distance between the two collinear observation stations",
      vi: "Khoảng cách giữa hai điểm đặt giác kế thẳng hàng",
    },
    betaLabel: {
      en: "Angle of elevation measured at the farther station (C)",
      vi: "Góc nâng đo được tại điểm xa (C)",
    },
    alphaLabel: {
      en: "Angle of elevation measured at the nearer station (B)",
      vi: "Góc nâng đo được tại điểm gần (B)",
    },
    alphaNote: {
      en: "Note: α > β",
      vi: "Lưu ý: α > β",
    },
    noteLabel: {
      en: "Field observations (optional)",
      vi: "Ghi chú thực địa (gió, độ dốc sân...)",
    },
    notePlaceholder: {
      en: "e.g. Gentle wind, flat concrete yard...",
      vi: "VD: Gió nhẹ, mặt sân phẳng, đo lặp 2 lần...",
    },
    errPositiveLength: {
      en: "Value must be greater than 0 m.",
      vi: "Giá trị phải lớn hơn 0 m.",
    },
    errAngleRange: {
      en: "Angle must be strictly between 0° and 90°.",
      vi: "Góc nâng phải nằm trong khoảng (0°, 90°).",
    },
    errAlphaOrder: {
      en: "Nearer station angle α must be strictly greater than farther angle β (α > β).",
      vi: "Góc nâng tại điểm gần (α) phải lớn hơn góc nâng tại điểm xa (β) (α > β).",
    },
  },
  tab2: {
    heading: {
      en: "Step 2: Geometric Diagram",
      vi: "Bước 2: Hình vẽ mô phỏng",
    },
    subheading: {
      en: "Sketch the surveying model (points A, B, C, H, line segments, right angle, and elevation angles α, β).",
      vi: "Vẽ mô hình bài toán đo đạc (các điểm A, B, C, H, đoạn thẳng, góc vuông và góc nâng α, β).",
    },
    readyBadge: {
      en: "Complete (≥ 3 pts & 3 segs)",
      vi: "Đạt yêu cầu (≥ 3 điểm & 3 đoạn)",
    },
    needMoreBadge: {
      en: "Need ≥ 3 pts & 3 segs",
      vi: "Cần ≥ 3 điểm & 3 đoạn",
    },
    groundRef: {
      en: "Horizontal reference line",
      vi: "Đường mặt sân tham chiếu",
    },
    emptyReadOnly: {
      en: "No geometric diagram drawn yet.",
      vi: "Chưa có hình vẽ mô phỏng.",
    },
    snapLabel: {
      en: "Snap 20px",
      vi: "Bắt lưới 20px",
    },
    undo: {
      en: "Undo",
      vi: "Hoàn tác",
    },
    clear: {
      en: "Clear",
      vi: "Xóa bảng vẽ",
    },
    clearConfirmText: {
      en: "Clear the entire diagram? (You can still Undo.)",
      vi: "Xóa toàn bộ bảng vẽ? (Vẫn có thể nhấn Hoàn tác.)",
    },
    clearConfirmBtn: {
      en: "Confirm Clear",
      vi: "Xác nhận xóa",
    },
    cancel: {
      en: "Cancel",
      vi: "Hủy",
    },
    solid: {
      en: "Solid",
      vi: "Nét liền",
    },
    dashed: {
      en: "Dashed",
      vi: "Nét đứt",
    },
    tools: {
      select: {
        en: "Select / Move",
        vi: "Chọn / Di chuyển",
      },
      point: {
        en: "Point",
        vi: "Đặt điểm",
      },
      segment: {
        en: "Segment",
        vi: "Đoạn thẳng",
      },
      rightAngle: {
        en: "Right Angle",
        vi: "Góc vuông",
      },
      angleArc: {
        en: "Angle Arc",
        vi: "Cung góc",
      },
      label: {
        en: "Label",
        vi: "Gắn nhãn",
      },
      eraser: {
        en: "Eraser",
        vi: "Xóa",
      },
    },
    hints: {
      selectEmpty: {
        en: "Drag a point or label to move it. Click any object to rename, style, or delete.",
        vi: "Kéo điểm hoặc nhãn để di chuyển. Nhấp đối tượng để đổi tên, đổi kiểu nét hoặc xóa.",
      },
      selectActive: {
        en: "Edit the selected item below, drag to reposition, or press Delete.",
        vi: "Chỉnh sửa đối tượng đang chọn bên dưới, kéo để di chuyển hoặc xóa.",
      },
      point: {
        en: "Click on the canvas to place a new point.",
        vi: "Nhấp lên bảng vẽ để đặt điểm mới.",
      },
      segmentStep1: {
        en: "Step 1/2: Click the first point of the segment.",
        vi: "Bước 1/2: Chọn điểm thứ nhất của đoạn thẳng.",
      },
      segmentStep2: {
        en: "Step 2/2: Click the second point to connect (Esc to cancel).",
        vi: "Bước 2/2: Chọn điểm thứ hai để nối (nhấn Esc để hủy).",
      },
      rightAngleStep1: {
        en: "Step 1/3: Click a point on the first leg.",
        vi: "Bước 1/3: Chọn điểm trên cạnh góc vuông thứ nhất.",
      },
      rightAngleStep2: {
        en: "Step 2/3: Click the right-angle vertex.",
        vi: "Bước 2/3: Chọn đỉnh góc vuông.",
      },
      rightAngleStep3: {
        en: "Step 3/3: Click a point on the second leg.",
        vi: "Bước 3/3: Chọn điểm trên cạnh góc vuông thứ hai.",
      },
      angleArcStep1: {
        en: "Step 1/3: Click a point on the first ray.",
        vi: "Bước 1/3: Chọn điểm trên cạnh thứ nhất.",
      },
      angleArcStep2: {
        en: "Step 2/3: Click the angle vertex.",
        vi: "Bước 2/3: Chọn đỉnh góc.",
      },
      angleArcStep3: {
        en: "Step 3/3: Click a point on the second ray.",
        vi: "Bước 3/3: Chọn điểm trên cạnh thứ hai.",
      },
      angleArcPickLabel: {
        en: "Pick a quick angle label below or type a custom one.",
        vi: "Chọn nhanh nhãn góc bên dưới hoặc gõ nhãn tự do.",
      },
      labelStep1: {
        en: "Click anywhere on the canvas to place a text label.",
        vi: "Nhấp vào vị trí bất kỳ trên bảng vẽ để đặt nhãn chữ.",
      },
      labelPickText: {
        en: "Choose a quick suggestion or type your own label, then press Add.",
        vi: "Chọn gợi ý nhanh hoặc nhập chữ tự do rồi nhấn Gắn nhãn.",
      },
      eraser: {
        en: "Click any point, segment, angle marker, or label to remove it.",
        vi: "Nhấp trực tiếp vào điểm, đoạn thẳng, ký hiệu góc hoặc nhãn để xóa.",
      },
    },
    pickers: {
      addAngleBtn: {
        en: "Place Arc",
        vi: "Đặt cung góc",
      },
      addLabelBtn: {
        en: "Add Label",
        vi: "Gắn nhãn",
      },
      customPlaceholder: {
        en: "Custom label...",
        vi: "Nhập tự do...",
      },
      selectedPoint: {
        en: "Selected Point",
        vi: "Điểm đang chọn",
      },
      selectedSegment: {
        en: "Selected Segment",
        vi: "Đoạn thẳng đang chọn",
      },
      selectedAngleArc: {
        en: "Selected Angle Arc",
        vi: "Cung góc đang chọn",
      },
      selectedRightAngle: {
        en: "Selected Right Angle",
        vi: "Góc vuông đang chọn",
      },
      selectedLabel: {
        en: "Selected Label",
        vi: "Nhãn đang chọn",
      },
      deleteItem: {
        en: "Delete",
        vi: "Xóa",
      },
      nameField: {
        en: "Label",
        vi: "Nhãn",
      },
      nextPointName: {
        en: "Point Name (before placing)",
        vi: "Tên điểm sắp đặt",
      },
      renamePoint: {
        en: "Rename Point",
        vi: "Đổi tên điểm",
      },
      lineStyle: {
        en: "Style",
        vi: "Kiểu nét",
      },
    },
  },
  mathToolbar: {
    title: {
      en: "Formula Palette",
      vi: "Thanh công thức trực quan",
    },
    groupStructures: {
      en: "Structures",
      vi: "Cấu trúc",
    },
    groupTrigGeo: {
      en: "Trig & Geometry",
      vi: "Lượng giác & Hình học",
    },
    groupOperators: {
      en: "Operators & Units",
      vi: "Phép toán & Đơn vị",
    },
    hint: {
      en: "Click a formula box, then tap symbols above — use Arrow keys to move between fraction/root slots.",
      vi: "Nhấp vào ô công thức rồi chọn ký hiệu phía trên — dùng phím mũi tên để di chuyển giữa các ô phân số, căn.",
    },
    noFieldWarning: {
      en: "Click any formula box below first, then tap a symbol.",
      vi: "Hãy nhấp vào một ô công thức bên dưới trước rồi chọn ký hiệu.",
    },
    labels: {
      fraction: { en: "Fraction", vi: "Phân số" },
      square: { en: "Square", vi: "Bình phương" },
      sqrt: { en: "Square root", vi: "Căn bậc hai" },
      parens: { en: "Parentheses", vi: "Ngoặc đơn" },
      sin: { en: "Sine", vi: "Sin" },
      cos: { en: "Cosine", vi: "Côsin" },
      tan: { en: "Tangent", vi: "Tang" },
      angle: { en: "Angle", vi: "Ký hiệu góc" },
      degree: { en: "Degree", vi: "Độ" },
      alpha: { en: "Alpha", vi: "Góc alpha" },
      beta: { en: "Beta", vi: "Góc beta" },
      triangle: { en: "Triangle ABC", vi: "Tam giác ABC" },
      equals: { en: "Equals", vi: "Bằng" },
      approx: { en: "Approximately", vi: "Xấp xỉ" },
      implies: { en: "Implies", vi: "Suy ra" },
      multiply: { en: "Multiply", vi: "Nhân" },
      plus: { en: "Plus", vi: "Cộng" },
      minus: { en: "Minus", vi: "Trừ" },
      meters: { en: "Meters unit", vi: "Đơn vị mét" },
    },
  },
  tab3: {
    heading: {
      en: "Detailed Mathematical Solution",
      vi: "Trình bày lời giải chi tiết",
    },
    subheading: {
      en: "Present your group's step-by-step trigonometric calculation clearly below.",
      vi: "Trình bày từng bước tính toán theo hệ thức lượng trong tam giác.",
    },
    quickDataTitle: {
      en: "Recorded Data",
      vi: "Số liệu đã đo",
    },
    captionPlaceholder: {
      en: "Note (e.g. We have:)",
      vi: "Lời dẫn (VD: Ta có:)",
    },
    formulaPlaceholder: {
      en: "Click here and type or tap symbols above...",
      vi: "Nhấp vào đây để gõ hoặc chọn ký hiệu phía trên...",
    },
    emptyFormula: {
      en: "Empty formula",
      vi: "Chưa nhập công thức",
    },
    addLine: {
      en: "Add line",
      vi: "Thêm dòng",
    },
    deleteLine: {
      en: "Delete line",
      vi: "Xóa dòng",
    },
    step1Title: {
      en: "Step 1: Compute the interior angles of △ABC",
      vi: "Bước 1: Tính các góc trong △ABC",
    },
    step2Title: {
      en: "Step 2: Apply the Law of Sines in △ABC to determine side AB",
      vi: "Bước 2: Áp dụng định lí sin trong △ABC để tính cạnh AB",
    },
    step3Title: {
      en: "Step 3: Compute the vertical height from eye level to the apex (AH)",
      vi: "Bước 3: Tính chiều cao từ tâm giác kế đến đỉnh vật thể (AH)",
    },
    step4Title: {
      en: "Step 4: Compute the total actual height of the object (h = AH + h₀)",
      vi: "Bước 4: Tính chiều cao thực tế của vật thể (h = AH + h₀)",
    },
    conclusionTitle: {
      en: "Conclusion",
      vi: "Kết luận",
    },
    conclusionFlagpole: {
      en: "The actual height of the school flagpole is approximately",
      vi: "Vậy chiều cao thực tế của cột cờ trường khoảng",
    },
    conclusionBuilding: {
      en: "The actual height of Building BC is approximately",
      vi: "Vậy chiều cao thực tế của Tòa nhà BC khoảng",
    },
    finalHeightError: {
      en: "Please enter a positive height value in meters (greater than 0).",
      vi: "Vui lòng nhập chiều cao cuối cùng lớn hơn 0 (đơn vị mét).",
    },
  },
  submitModal: {
    title: {
      en: "Confirm Report Submission",
      vi: "Xác nhận nộp báo cáo",
    },
    body: {
      en: "Are you sure you want to submit your group's report now?",
      vi: "Bạn có chắc chắn muốn nộp bài báo cáo của tổ ngay bây giờ không?",
    },
    lockWarning: {
      en: "Once submitted, your group's report will be locked in read-only mode. Other groups may continue until the teacher clicks STOP.",
      vi: "Sau khi nộp thành công, bài báo cáo của tổ bạn sẽ chuyển sang chế độ chỉ xem. Các tổ khác vẫn có thể tiếp tục cho đến khi giáo viên bấm STOP.",
    },
    incompleteWarning: {
      en: "Some steps are not marked complete yet. You can still submit now or go back to finish.",
      vi: "Một số bước vẫn chưa đánh dấu hoàn thiện. Tổ vẫn có thể nộp ngay hoặc quay lại bổ sung.",
    },
    incompleteStepBadge: {
      en: "Incomplete",
      vi: "Chưa hoàn thành",
    },
    confirmBtn: {
      en: "Confirm Submit",
      vi: "Xác nhận nộp bài",
    },
    cancelBtn: {
      en: "Keep Editing",
      vi: "Quay lại chỉnh sửa",
    },
  },
  teacherModes: {
    monitor: {
      en: "1. Live Monitor",
      vi: "1. Theo dõi trực tiếp",
    },
    presentation: {
      en: "2. Presentation & Critique",
      vi: "2. Trình chiếu & Phản biện",
    },
    summary: {
      en: "3. Lesson Summary",
      vi: "3. Tổng kết bài học",
    },
    roomInfoBtn: {
      en: "Room Info",
      vi: "Thông tin phòng",
    },
    fullscreenEnter: {
      en: "Fullscreen",
      vi: "Toàn màn hình",
    },
    fullscreenExit: {
      en: "Exit Fullscreen",
      vi: "Thoát toàn màn hình",
    },
    presentGroupBtn: {
      en: "Present",
      vi: "Trình chiếu",
    },
    measuredHeightLabel: {
      en: "Measured Height",
      vi: "Chiều cao đo được",
    },
    resetRoomBtn: {
      en: "Reset",
      vi: "Đặt lại",
    },
    resetRoomSuccess: {
      en: "Room data cleared and session reset.",
      vi: "Đã xóa dữ liệu thử nghiệm và đặt lại phiên học.",
    },
    totalTimeLabel: {
      en: "Total Time",
      vi: "Tổng thời gian",
    },
    submittedCountLabel: {
      en: "Submitted",
      vi: "Đã nộp",
    },
  },
  presentation: {
    heading: {
      en: "Activity 5 · Presentation, Critique & Error Comparison",
      vi: "Hoạt động 5 · Trình chiếu, Phản biện & Đối chiếu sai số",
    },
    singleMode: {
      en: "Single Group",
      vi: "Xem 1 tổ",
    },
    compareMode: {
      en: "Compare Project",
      vi: "So sánh 2 tổ cùng dự án",
    },
    compareFlagpole: {
      en: "School Flagpole (Group 1 vs. Group 2)",
      vi: "Cột cờ sân trường (Tổ 1 vs Tổ 2)",
    },
    compareBuilding: {
      en: "Building BC (Group 3 vs. Group 4)",
      vi: "Tòa nhà BC (Tổ 3 vs Tổ 4)",
    },
    leftColHeading: {
      en: "Field Measurements & Geometric Model",
      vi: "Số liệu đo đạc & Hình vẽ mô phỏng",
    },
    rightColHeading: {
      en: "Step 3 · Mathematical Solution",
      vi: "Bước 3 · Lời giải Toán học",
    },
    fieldTableHeading: {
      en: "Step 1 · Empirical Field Data",
      vi: "Bước 1 · Số liệu đo thực địa",
    },
    diagramHeading: {
      en: "Step 2 · Geometric Diagram",
      vi: "Bước 2 · Hình vẽ mô phỏng",
    },
    step2And3Badge: {
      en: "Step 2 & 3",
      vi: "Bước 2 & 3",
    },
    step2And3Name: {
      en: "Diagram & Solution",
      vi: "Hình vẽ & Lời giải",
    },
    step2And3Heading: {
      en: "Step 2 & 3 · Geometric Diagram & Mathematical Solution",
      vi: "Bước 2 & 3 · Hình vẽ mô phỏng & Lời giải Toán học",
    },
    noDiagramYet: {
      en: "No geometric drawing recorded yet.",
      vi: "Chưa có hình vẽ mô phỏng nào được ghi nhận.",
    },
    noFormulaYet: {
      en: "No equations entered yet.",
      vi: "Chưa có công thức nào được nhập.",
    },
    conclusionLabel: {
      en: "Conclusion",
      vi: "Kết luận",
    },
    notEntered: {
      en: "Not recorded",
      vi: "Chưa nhập",
    },
    differenceBannerLabel: {
      en: "Between-Group Difference",
      vi: "Độ chênh lệch giữa 2 tổ",
    },
    differenceMissing: {
      en: "Waiting for both groups to enter final heights",
      vi: "Cần cả 2 tổ nhập kết luận chiều cao để tính độ lệch",
    },
    referenceCardTitle: {
      en: "Official Reference Heights & Error Analysis",
      vi: "Số liệu chuẩn của Trường & Bảng đối chiếu sai số",
    },
    setupToggleOpen: {
      en: "Edit Official Reference",
      vi: "Nhập / sửa số liệu chuẩn",
    },
    setupToggleClose: {
      en: "Hide Setup",
      vi: "Ẩn khung nhập",
    },
    maskLabel: {
      en: "Hide values while typing",
      vi: "Che số khi nhập",
    },
    flagpoleRefLabel: {
      en: "Official Flagpole Height (m)",
      vi: "Chiều cao chuẩn Cột cờ (m)",
    },
    buildingRefLabel: {
      en: "Official Building BC Height (m)",
      vi: "Chiều cao chuẩn Tòa nhà BC (m)",
    },
    saveReferenceBtn: {
      en: "Save Reference",
      vi: "Lưu số liệu chuẩn",
    },
    savingReferenceBtn: {
      en: "Saving...",
      vi: "Đang lưu...",
    },
    savedBadge: {
      en: "Saved",
      vi: "Đã lưu",
    },
    revealBtnShow: {
      en: "Reveal Official Heights",
      vi: "Công bố số liệu chuẩn",
    },
    revealBtnHide: {
      en: "Hide Official Heights",
      vi: "Ẩn số liệu chuẩn",
    },
    hiddenBannerTitle: {
      en: "Official heights remain hidden during student presentations.",
      vi: "Số liệu chuẩn đang được giữ bí mật trong lúc học sinh trình bày và phản biện.",
    },
    hiddenBannerSub: {
      en: "Click 'Reveal Official Heights' above once groups finish defending their solutions to compare errors.",
      vi: "Nhấn 'Công bố số liệu chuẩn' ở trên sau khi các tổ bảo vệ xong lời giải để đối chiếu sai số.",
    },
    errorTableCols: {
      group: { en: "Group", vi: "Tổ" },
      object: { en: "Target Object", vi: "Đối tượng đo" },
      measured: { en: "h (measured)", vi: "h đo" },
      official: { en: "h (official)", vi: "h chuẩn" },
      absError: { en: "Absolute Error", vi: "Sai số tuyệt đối" },
      relError: { en: "Relative Error %", vi: "Sai số tương đối %" },
    },
    errorTierGood: {
      en: "Excellent (< 5%)",
      vi: "Rất chính xác (< 5%)",
    },
    errorTierFair: {
      en: "Moderate (5–10%)",
      vi: "Trung bình (5–10%)",
    },
    errorTierHigh: {
      en: "Needs Review (> 10%)",
      vi: "Cần xem lại (> 10%)",
    },
    critiqueToggleShow: {
      en: "Guiding Critique Questions (4)",
      vi: "Câu hỏi gợi ý phản biện (4 câu)",
    },
    critiqueQuestions: [
      {
        en: "1. Why might the two groups measuring the same object obtain different values for BC, α, or β?",
        vi: "1. Vì sao hai tổ cùng đo một đối tượng nhưng kết quả đo BC, α, β lại khác nhau?",
      },
      {
        en: "2. How does a 1° error in clinometer sighting affect the final height over a 15–20 m baseline?",
        vi: "2. Sai số 1° khi ngắm giác kế ảnh hưởng thế nào đến chiều cao khi khoảng cách đứng ngắm là 15–20 m?",
      },
      {
        en: "3. Why must we add eye height h₀ at Step 4 instead of taking AD as the full height?",
        vi: "3. Vì sao ở Bước 4 phải cộng thêm tầm mắt h₀ mà không lấy ngay AD làm chiều cao toàn phần?",
      },
      {
        en: "4. Which group selected a cleaner baseline position on the schoolyard, and how did that reduce measurement error?",
        vi: "4. Tổ nào chọn vị trí đặt cọc C và B hợp lý hơn trên sân trường để giảm sai số phép đo?",
      },
    ],
  },
  summary: {
    speakerBadge: {
      en: "Activity 6 · Mathematics Speaker Synthesis",
      vi: "Hoạt động 6 · Diễn giả Toán học tổng kết bài học",
    },
    slideTitle: {
      en: "From Schoolyard Measurements to Trigonometric Proofs",
      vi: "Từ thực địa sân trường đến chứng minh Hệ thức lượng",
    },
    slideSubtitle: {
      en: "Grade 10 Outdoor Surveying Synthesis · 4-Step Indirect Height Workflow",
      vi: "Tổng kết tiết học thực hành Toán 10 · Quy trình 4 bước đo chiều cao gián tiếp",
    },
    flowHeading: {
      en: "4-Step Indirect Surveying Workflow",
      vi: "Sơ đồ quy trình 4 bước đo gián tiếp chiều cao",
    },
    steps: [
      {
        badge: "01",
        title: {
          en: "Field Data Collection",
          vi: "Thu thập số liệu thực địa",
        },
        desc: {
          en: "Measure baseline BC, eye height h₀, and elevation angles α, β using tape and clinometer.",
          vi: "Đo đoạn đáy BC, tầm mắt h₀ và hai góc nâng α, β bằng thước dây và giác kế.",
        },
      },
      {
        badge: "02",
        title: {
          en: "Geometric Modeling",
          vi: "Mô hình hóa hình học",
        },
        desc: {
          en: "Translate real objects into triangle △ABC (BC known, angle A = α - β) and right triangle △ADB.",
          vi: "Quy vật thể về tam giác △ABC (biết BC, góc A = α - β) và tam giác vuông △ADB.",
        },
      },
      {
        badge: "03",
        title: {
          en: "Solving the Triangle",
          vi: "Giải tam giác bằng hệ thức lượng",
        },
        desc: {
          en: "Apply the Law of Sines to find AB, then solve AD = AB · sin(α) in △ADB.",
          vi: "Áp dụng Định lý Sin tìm AB, sau đó tính AD = AB · sin(α) trong △ADB.",
        },
      },
      {
        badge: "04",
        title: {
          en: "Conclusion & Error Analysis",
          vi: "Kết luận & Phân tích sai số",
        },
        desc: {
          en: "Compute total height H = AD + h₀ and evaluate absolute and relative measurement errors.",
          vi: "Tính chiều cao toàn phần H = AD + h₀ và đánh giá sai số tuyệt đối, tương đối.",
        },
      },
    ],
    coreQuoteLabel: {
      en: "Core Message",
      vi: "Thông điệp cốt lõi",
    },
    coreQuoteEn:
      "Mathematics does not exist only on paper — trigonometric relations are the key to measuring the real world.",
    coreQuoteVi:
      "Toán học không chỉ nằm trên trang giấy — hệ thức lượng là chìa khóa để đo đạc thế giới thực.",
    homeworkBadge: {
      en: "Homework Mission · Next Challenge",
      vi: "Nhiệm vụ về nhà · Thử thách tiếp theo",
    },
    homeworkTitle: {
      en: "Law of Cosines Obstacle Measurement Infographic",
      vi: "Thiết kế Infographic đo khoảng cách vượt vật cản bằng Định lý Côsin",
    },
    homeworkDesc: {
      en: "Design a 1-page visual poster showing how to measure the distance AB across a campus pond or building obstacle by choosing an auxiliary station C and measuring AC, BC, and ∠ACB.",
      vi: "Thiết kế 1 trang poster trực quan trình bày cách đo khoảng cách AB bị ngăn cách bởi hồ nước hoặc dãy nhà bằng cách chọn điểm phụ C và đo AC, BC cùng góc xen giữa ∠ACB.",
    },
    homeworkDeliverable: {
      en: "Deliverable: Visual Infographic Poster (diagram + Law of Cosines formula + realistic sample numbers)",
      vi: "Sản phẩm: Poster Infographic (hình vẽ mô phỏng + công thức Định lý Côsin + bộ số liệu minh họa)",
    },
  },
  networkBanner: {
    title: {
      en: "Reconnecting... Your work is kept locally",
      vi: "Đang kết nối lại... Dữ liệu vẫn được giữ trên máy",
    },
    pendingHint: {
      en: "Unsynced changes will upload automatically once the signal returns.",
      vi: "Các thay đổi tạm sẽ tự động đồng bộ ngay khi có mạng trở lại.",
    },
    restoredBadge: {
      en: "Local backup restored",
      vi: "Đã khôi phục bản nháp trên máy",
    },
  },
  resetRoomModal: {
    title: {
      en: "Reset Room Data?",
      vi: "Xóa toàn bộ dữ liệu thử nghiệm?",
    },
    subtitle: {
      en: "Reset this room back to a blank state before starting the real lesson.",
      vi: "Đưa phòng học về trạng thái trắng tinh trước khi bước vào tiết dạy thật.",
    },
    roomLabel: {
      en: "Target Room",
      vi: "Phòng áp dụng",
    },
    warningItems: [
      {
        en: "Clear Step 1 field data, Step 2 diagrams, and Step 3 solutions for all 4 groups (Group 1–4).",
        vi: "Xóa toàn bộ số liệu Bước 1, hình vẽ Bước 2 và lời giải Bước 3 của cả 4 tổ (Tổ 1–4).",
      },
      {
        en: "Reopen reporting session and clear 1st Submitted highlights for both projects.",
        vi: "Mở lại phiên báo cáo và xóa đánh dấu Nộp đầu tiên ở cả 2 dự án.",
      },
      {
        en: "Reset the session clock (START/STOP) and clear/hide official reference heights.",
        vi: "Đặt lại đồng hồ phiên (START/STOP) và xóa/ẩn chiều cao chuẩn.",
      },
    ],
    irreversible: {
      en: "This action cannot be undone.",
      vi: "Thao tác này không thể hoàn tác.",
    },
    cancelBtn: {
      en: "Cancel",
      vi: "Hủy bỏ",
    },
    confirmBtn: {
      en: "Reset Room Data",
      vi: "Xóa dữ liệu thử nghiệm",
    },
    resettingBtn: {
      en: "Resetting...",
      vi: "Đang đặt lại...",
    },
  },
} as const;
