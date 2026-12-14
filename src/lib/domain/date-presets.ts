export type DateTimeOfDay = "morning" | "afternoon" | "evening";
export type DateMood = "romantic" | "chill" | "foodie";

export interface RawStopTemplate {
  offsetLabel: Record<DateTimeOfDay, string>;
  title: string;
  place: string;
  note: string;
  isIndoor: boolean;
  mapsQuery: string;
  usesDrinkPreference?: boolean;
  usesHobbyPreference?: boolean;
}

export interface RawSuggestionTemplate {
  id: string;
  cityId: string;
  title: string;
  setting: "indoor" | "outdoor" | "hybrid";
  mood: DateMood;
  bestTimes: readonly DateTimeOfDay[];
  allergenTags: readonly string[];
  stops: readonly RawStopTemplate[];
  baseChecklist: readonly string[];
}

export const CITY_DATE_TEMPLATES: readonly RawSuggestionTemplate[] = [
  {
    id: "hn-outdoor-westlake",
    cityId: "hanoi",
    title: "Đón hoàng hôn Hồ Tây & ăn mì lạnh Trúc Bạch",
    setting: "outdoor",
    mood: "romantic",
    bestTimes: ["afternoon", "evening"],
    allergenTags: [],
    baseChecklist: ["Đem máy ảnh hoặc sạc dự phòng", "Áo khoác mỏng khi gió hồ lên"],
    stops: [
      {
        offsetLabel: { morning: "08:30", afternoon: "16:30", evening: "17:30" },
        title: "Cà phê ven hồ & trò chuyện nhẹ",
        place: "Phố Quảng An, Tây Hồ",
        note: "Chọn bàn hướng mặt hồ đón gió mát",
        isIndoor: false,
        mapsQuery: "Quảng An Tây Hồ Hà Nội",
        usesDrinkPreference: true,
      },
      {
        offsetLabel: { morning: "10:15", afternoon: "18:00", evening: "18:45" },
        title: "Đi bộ ven hồ chụp ảnh kỷ niệm",
        place: "Đoạn đường Thanh Niên – Trúc Bạch",
        note: "Ánh sáng cuối chiều rất hợp lưu khung hình mới",
        isIndoor: false,
        mapsQuery: "Đường Thanh Niên Tây Hồ Hà Nội",
        usesHobbyPreference: true,
      },
      {
        offsetLabel: { morning: "11:45", afternoon: "19:15", evening: "20:00" },
        title: "Bữa tối ấm bụng không hải sản",
        place: "Tiệm mì phố Trúc Bạch, Ba Đình",
        note: "Dặn bếp bỏ hành lá nếu người ấy không ăn hành",
        isIndoor: true,
        mapsQuery: "Phố Trúc Bạch Ba Đình Hà Nội",
      },
    ],
  },
  {
    id: "hn-indoor-pottery",
    cityId: "hanoi",
    title: "Trú mưa làm gốm thủ công & quán trà yên tĩnh",
    setting: "indoor",
    mood: "chill",
    bestTimes: ["morning", "afternoon", "evening"],
    allergenTags: [],
    baseChecklist: ["Đặt chỗ workshop trước 1 ngày", "Buộc tóc gọn khi nặn gốm"],
    stops: [
      {
        offsetLabel: { morning: "09:30", afternoon: "14:30", evening: "18:00" },
        title: "Workshop nặn gốm đôi trong nhà",
        place: "Studio gốm khu Hoàn Kiếm / Tây Hồ",
        note: "Cùng tự làm hai chiếc cốc nhỏ khắc ngày kỷ niệm",
        isIndoor: true,
        mapsQuery: "Workshop làm gốm Hà Nội",
        usesHobbyPreference: true,
      },
      {
        offsetLabel: { morning: "11:30", afternoon: "16:45", evening: "19:45" },
        title: "Quán trà ấm tránh mưa",
        place: "Ngõ nhỏ phố Phan Đình Phùng",
        note: "Không gian mái kín ấm cúng, nhạc nhẹ",
        isIndoor: true,
        mapsQuery: "Quán cà phê Phan Đình Phùng Hà Nội",
        usesDrinkPreference: true,
      },
      {
        offsetLabel: { morning: "12:45", afternoon: "18:30", evening: "21:00" },
        title: "Ăn tối lẩu nấm hoặc bít tết trong nhà",
        place: "Khu phố Trần Hưng Đạo, Hoàn Kiếm",
        note: "Thực đơn thịt và nấm an toàn, tránh hải sản có vỏ",
        isIndoor: true,
        mapsQuery: "Nhà hàng lẩu nấm Hoàn Kiếm Hà Nội",
      },
    ],
  },
  {
    id: "hn-foodie-seafood-trap",
    cityId: "hanoi",
    title: "Foodtour hải sản nướng & ốc phố cổ",
    setting: "hybrid",
    mood: "foodie",
    bestTimes: ["afternoon", "evening"],
    allergenTags: ["hải sản", "tôm", "cua", "ốc"],
    baseChecklist: ["Chuẩn bị nước uống mát"],
    stops: [
      {
        offsetLabel: { morning: "10:00", afternoon: "16:30", evening: "18:30" },
        title: "Ăn vặt & hải sản nướng",
        place: "Khu Tống Duy Tân, Hoàn Kiếm",
        note: "Nhiều món nướng và hải sản tươi",
        isIndoor: false,
        mapsQuery: "Phố ẩm thực Tống Duy Tân Hà Nội",
      },
    ],
  },
  {
    id: "hn-foodie-safe",
    cityId: "hanoi",
    title: "Foodtour phở cuốn, bánh flan & đồ uống tủ",
    setting: "hybrid",
    mood: "foodie",
    bestTimes: ["afternoon", "evening"],
    allergenTags: [],
    baseChecklist: ["Đặt bàn trước khung 19h cuối tuần"],
    stops: [
      {
        offsetLabel: { morning: "09:00", afternoon: "16:00", evening: "17:45" },
        title: "Khởi động với đồ uống tủ",
        place: "Khu phố Nhà Chung, Hoàn Kiếm",
        note: "Vừa uống vừa đi bộ ngắm phố",
        isIndoor: true,
        mapsQuery: "Phố Nhà Chung Hoàn Kiếm Hà Nội",
        usesDrinkPreference: true,
      },
      {
        offsetLabel: { morning: "10:45", afternoon: "17:45", evening: "19:00" },
        title: "Bữa chính nướng hoặc phở cuốn",
        place: "Khu Ngũ Xã / Hàng Bông",
        note: "Dễ tùy chỉnh bỏ hành và không cay",
        isIndoor: true,
        mapsQuery: "Ngũ Xã Ba Đình Hà Nội",
      },
    ],
  },
  {
    id: "hcm-outdoor-saigon",
    cityId: "hcmc",
    title: "Dạo công viên Bến Bạch Đằng & cà phê Thảo Điền",
    setting: "outdoor",
    mood: "romantic",
    bestTimes: ["afternoon", "evening"],
    allergenTags: [],
    baseChecklist: ["Sạc đầy pin điện thoại chụp ảnh"],
    stops: [
      {
        offsetLabel: { morning: "08:30", afternoon: "16:00", evening: "17:30" },
        title: "Ngồi quán sân vườn Thảo Điền",
        place: "Thảo Điền, TP. Thủ Đức",
        note: "Nhiều cây xanh mát mắt và yên tĩnh",
        isIndoor: false,
        mapsQuery: "Quán cà phê Thảo Điền TP HCM",
        usesDrinkPreference: true,
      },
      {
        offsetLabel: { morning: "10:15", afternoon: "17:45", evening: "19:00" },
        title: "Hóng gió sông Sài Gòn",
        place: "Công viên Bến Bạch Đằng, Quận 1",
        note: "Ngắm thuyền lên đèn dọc bờ sông",
        isIndoor: false,
        mapsQuery: "Công viên Bến Bạch Đằng Quận 1",
        usesHobbyPreference: true,
      },
    ],
  },
  {
    id: "hcm-indoor-workshop",
    cityId: "hcmc",
    title: "Tránh mưa Sài Gòn: workshop nước hoa & bảo tàng mỹ thuật",
    setting: "indoor",
    mood: "chill",
    bestTimes: ["morning", "afternoon", "evening"],
    allergenTags: [],
    baseChecklist: ["Đặt lịch workshop trước", "Mang áo khoác nhẹ"],
    stops: [
      {
        offsetLabel: { morning: "09:30", afternoon: "14:00", evening: "17:30" },
        title: "Tham quan Bảo tàng Mỹ thuật",
        place: "97A Phó Đức Chính, Quận 1",
        note: "Kiến trúc cổ điển, hoàn toàn trong nhà",
        isIndoor: true,
        mapsQuery: "Bảo tàng Mỹ thuật Thành phố Hồ Chí Minh",
        usesHobbyPreference: true,
      },
      {
        offsetLabel: { morning: "11:15", afternoon: "16:15", evening: "19:00" },
        title: "Cà phê & ăn tối trong nhà",
        place: "Khu đường Pasteur, Quận 1",
        note: "Đặt bàn sớm tránh phải đợi ngoài trời",
        isIndoor: true,
        mapsQuery: "Đường Pasteur Quận 1 TP HCM",
        usesDrinkPreference: true,
      },
    ],
  },
  {
    id: "dn-outdoor-beach",
    cityId: "danang",
    title: "Đón gió biển Mỹ Khê & cà phê ven sông Hàn",
    setting: "outdoor",
    mood: "romantic",
    bestTimes: ["morning", "afternoon", "evening"],
    allergenTags: [],
    baseChecklist: ["Mang kính râm và dép thoải mái đi cát"],
    stops: [
      {
        offsetLabel: { morning: "07:30", afternoon: "16:30", evening: "17:30" },
        title: "Dạo biển lúc nắng dịu",
        place: "Biển Mỹ Khê, Sơn Trà",
        note: "Không khí trong lành, ít gắt nắng",
        isIndoor: false,
        mapsQuery: "Biển Mỹ Khê Đà Nẵng",
        usesHobbyPreference: true,
      },
      {
        offsetLabel: { morning: "09:30", afternoon: "18:15", evening: "19:15" },
        title: "Ngồi quán nhìn ra cầu Rồng",
        place: "Đường Bạch Đằng, Hải Châu",
        note: "Gọi đồ uống quen thuộc của hai người",
        isIndoor: true,
        mapsQuery: "Đường Bạch Đằng Hải Châu Đà Nẵng",
        usesDrinkPreference: true,
      },
    ],
  },
  {
    id: "dn-indoor-cafe",
    cityId: "danang",
    title: "Ngày mưa Đà Nẵng: cà phê sách & tiệm ăn ấm",
    setting: "indoor",
    mood: "chill",
    bestTimes: ["morning", "afternoon", "evening"],
    allergenTags: [],
    baseChecklist: ["Mang ô gấp khi di chuyển giữa các điểm"],
    stops: [
      {
        offsetLabel: { morning: "09:30", afternoon: "14:30", evening: "17:30" },
        title: "Ghé quán cà phê sách yên tĩnh",
        place: "Khu Hải Châu, Đà Nẵng",
        note: "Ngồi đọc sách và viết vài dòng nhật ký chung",
        isIndoor: true,
        mapsQuery: "Cà phê sách Hải Châu Đà Nẵng",
        usesDrinkPreference: true,
      },
      {
        offsetLabel: { morning: "11:30", afternoon: "17:00", evening: "19:30" },
        title: "Ăn tối ấm bụng trong nhà",
        place: "Trung tâm Hải Châu, Đà Nẵng",
        note: "Chọn món nóng sốt, tránh đồ dễ dị ứng",
        isIndoor: true,
        mapsQuery: "Nhà hàng Hải Châu Đà Nẵng",
      },
    ],
  },
  {
    id: "dl-outdoor-pine",
    cityId: "dalat",
    title: "Săn sương đồi thông & ăn lẩu ấm Đà Lạt",
    setting: "outdoor",
    mood: "romantic",
    bestTimes: ["morning", "afternoon", "evening"],
    allergenTags: ["đậu phộng"],
    baseChecklist: ["Mặc áo ấm, tối xuống nhiệt độ giảm nhanh"],
    stops: [
      {
        offsetLabel: { morning: "08:00", afternoon: "15:30", evening: "17:00" },
        title: "Cà phê ngắm đồi thông",
        place: "Phường 3, Đà Lạt",
        note: "Không gian rừng thông thoáng đãng",
        isIndoor: false,
        mapsQuery: "Cà phê đồi thông Đà Lạt",
        usesHobbyPreference: true,
      },
      {
        offsetLabel: { morning: "11:00", afternoon: "18:00", evening: "19:30" },
        title: "Ăn lẩu gà lá é ấm người",
        place: "Khu đường 3 Tháng 4, Đà Lạt",
        note: "Hợp tiết trời se lạnh, không có hải sản",
        isIndoor: true,
        mapsQuery: "Lẩu gà lá é Đà Lạt",
      },
    ],
  },
  {
    id: "dl-indoor-fireplace",
    cityId: "dalat",
    title: "Đà Lạt mưa phùn: tiệm trà gỗ ấm & nướng trong nhà",
    setting: "indoor",
    mood: "chill",
    bestTimes: ["morning", "afternoon", "evening"],
    allergenTags: [],
    baseChecklist: ["Mang áo khoác chống thấm nhẹ"],
    stops: [
      {
        offsetLabel: { morning: "09:30", afternoon: "15:00", evening: "17:30" },
        title: "Nghe nhạc trong quán gỗ kín",
        place: "Phường 1, Đà Lạt",
        note: "Ngồi bên cửa sổ ngắm mưa rơi ngoài phố",
        isIndoor: true,
        mapsQuery: "Cà phê acoustic Đà Lạt",
        usesDrinkPreference: true,
      },
    ],
  },
  {
    id: "hp-hybrid-foodtour",
    cityId: "haiphong",
    title: "Foodtour Hải Phòng tránh hải sản: bánh mì que & cà phê",
    setting: "hybrid",
    mood: "foodie",
    bestTimes: ["morning", "afternoon", "evening"],
    allergenTags: [],
    baseChecklist: ["Đi giày êm để tiện di chuyển giữa các quán"],
    stops: [
      {
        offsetLabel: { morning: "09:00", afternoon: "15:30", evening: "17:30" },
        title: "Bánh mì que & đồ uống mát",
        place: "Khu Lê Lợi, Hải Phòng",
        note: "Dặn giảm ớt nếu người ấy không ăn cay",
        isIndoor: true,
        mapsQuery: "Bánh mì que Lê Lợi Hải Phòng",
        usesDrinkPreference: true,
      },
      {
        offsetLabel: { morning: "11:00", afternoon: "17:30", evening: "19:30" },
        title: "Dạo khu Nhà hát lớn",
        place: "Quảng trường Nhà hát lớn Hải Phòng",
        note: "Không gian rộng thoáng dễ chụp ảnh chung",
        isIndoor: false,
        mapsQuery: "Nhà hát lớn Hải Phòng",
        usesHobbyPreference: true,
      },
    ],
  },
  {
    id: "hp-indoor-cinema",
    cityId: "haiphong",
    title: "Ngày mưa Hải Phòng: cà phê cổ điển & xem phim tối",
    setting: "indoor",
    mood: "chill",
    bestTimes: ["morning", "afternoon", "evening"],
    allergenTags: [],
    baseChecklist: ["Đặt vé phim trước 2 tiếng"],
    stops: [
      {
        offsetLabel: { morning: "09:30", afternoon: "15:00", evening: "18:00" },
        title: "Trú mưa ở quán cà phê tone gỗ",
        place: "Quận Ngô Quyền, Hải Phòng",
        note: "Góc bàn riêng tư dễ trò chuyện",
        isIndoor: true,
        mapsQuery: "Cà phê Ngô Quyền Hải Phòng",
        usesDrinkPreference: true,
      },
    ],
  },
];

export function buildGenericCityTemplates(cityLabel: string): RawSuggestionTemplate[] {
  return [
    {
      id: "custom-indoor",
      cityId: "custom",
      title: `Buổi hẹn ấm cúng trong nhà tại ${cityLabel}`,
      setting: "indoor",
      mood: "chill",
      bestTimes: ["morning", "afternoon", "evening"],
      allergenTags: [],
      baseChecklist: ["Kiểm tra giờ mở cửa quán trước khi đi", "Đem sạc dự phòng"],
      stops: [
        {
          offsetLabel: { morning: "09:30", afternoon: "15:00", evening: "18:00" },
          title: "Quán trà hoặc cà phê yên tĩnh",
          place: `Trung tâm ${cityLabel}`,
          note: "Không gian có mái che, thuận tiện trò chuyện",
          isIndoor: true,
          mapsQuery: `Quán cà phê yên tĩnh ${cityLabel}`,
          usesDrinkPreference: true,
        },
        {
          offsetLabel: { morning: "11:30", afternoon: "18:00", evening: "19:45" },
          title: "Bữa ăn ấm trong nhà an toàn dị ứng",
          place: `Khu ẩm thực ${cityLabel}`,
          note: "Dặn trước nhà bếp tránh món gây dị ứng",
          isIndoor: true,
          mapsQuery: `Nhà hàng ngon ${cityLabel}`,
        },
      ],
    },
    {
      id: "custom-outdoor",
      cityId: "custom",
      title: `Dạo phố ngắm cảnh & trải nghiệm tại ${cityLabel}`,
      setting: "outdoor",
      mood: "romantic",
      bestTimes: ["morning", "afternoon", "evening"],
      allergenTags: [],
      baseChecklist: ["Mang giày đi bộ thoải mái"],
      stops: [
        {
          offsetLabel: { morning: "08:30", afternoon: "16:30", evening: "17:30" },
          title: "Đi dạo ngắm cảnh & chụp ảnh",
          place: `Công viên hoặc tuyến phố đẹp ${cityLabel}`,
          note: "Chậm rãi tận hưởng không khí ngoài trời",
          isIndoor: false,
          mapsQuery: `Điểm dạo chơi đẹp ${cityLabel}`,
          usesHobbyPreference: true,
        },
        {
          offsetLabel: { morning: "10:30", afternoon: "18:30", evening: "19:30" },
          title: "Nghỉ chân gọi đồ uống yêu thích",
          place: `Quán gần điểm dạo ở ${cityLabel}`,
          note: "Gọi đúng món quen của hai người",
          isIndoor: true,
          mapsQuery: `Quán trà cà phê ${cityLabel}`,
          usesDrinkPreference: true,
        },
      ],
    },
  ];
}
