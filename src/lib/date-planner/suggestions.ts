import { resolveCityPreset, type WeatherVerdict } from "@/lib/date-planner/weather";

export type DateTimeOfDay = "morning" | "afternoon" | "evening";
export type DateMood = "romantic" | "chill" | "foodie";

export interface HandbookContext {
  allergies: readonly string[];
  dislikes: readonly string[];
  favoriteFoods: readonly string[];
  favoriteDrinks: readonly string[];
  hobbies: readonly string[];
}

export interface ItineraryStop {
  time: string;
  title: string;
  place: string;
  note: string;
  isIndoor: boolean;
  mapsUrl: string;
}

export interface DateSuggestion {
  id: string;
  title: string;
  setting: "indoor" | "outdoor" | "hybrid";
  cityLabel: string;
  mood: DateMood;
  weatherFitNote: string;
  avoidedAllergies: string[];
  matchedPreferences: string[];
  checklist: string[];
  itinerary: ItineraryStop[];
}

interface RawStopTemplate {
  offsetLabel: Record<DateTimeOfDay, string>;
  title: string;
  place: string;
  note: string;
  isIndoor: boolean;
  mapsQuery: string;
  usesDrinkPreference?: boolean;
  usesHobbyPreference?: boolean;
}

interface RawSuggestionTemplate {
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

function mapsSearchUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

const TEMPLATES: readonly RawSuggestionTemplate[] = [
  // HANOI
  {
    id: "hn-outdoor-westlake",
    cityId: "hanoi",
    title: "Đón hoàng hôn Hồ Tây & ăn mì lạnh Trúc Bạch",
    setting: "outdoor",
    mood: "romantic",
    bestTimes: ["afternoon", "evening"],
    allergenTags: [],
    baseChecklist: ["Đem máy ảnh film hoặc sạc dự phòng", "Áo khoác mỏng khi gió hồ lên"],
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
        note: "Ánh sáng giờ vàng rất hợp lưu khung hình mới",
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
    title: "Trú mưa làm gốm thủ công & trú ẩn quán trà yên tĩnh",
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
        note: "Không gian mái kín ấm cúng, nhạc acoustic nhẹ",
        isIndoor: true,
        mapsQuery: "Quán cà phê Phan Đình Phùng Hà Nội",
        usesDrinkPreference: true,
      },
      {
        offsetLabel: { morning: "12:45", afternoon: "18:30", evening: "21:00" },
        title: "Ăn tối lẩu nấm hoặc bít tết trong nhà",
        place: "Khu phố Trần Hưng Đạo, Hoàn Kiếm",
        note: "Thực đơn thịt & nấm an toàn, tránh hải sản có vỏ",
        isIndoor: true,
        mapsQuery: "Nhà hàng lẩu nấm Hoàn Kiếm Hà Nội",
      },
    ],
  },
  {
    id: "hn-indoor-gallery",
    cityId: "hanoi",
    title: "Triển lãm nghệ thuật, phố sách & tiệm bánh ngọt",
    setting: "indoor",
    mood: "romantic",
    bestTimes: ["morning", "afternoon", "evening"],
    allergenTags: [],
    baseChecklist: ["Kiểm tra giờ mở cửa triển lãm trước khi đi"],
    stops: [
      {
        offsetLabel: { morning: "09:30", afternoon: "14:00", evening: "17:30" },
        title: "Xem triển lãm tranh / ảnh đương đại",
        place: "Trung tâm nghệ thuật VCCA / Phố Hàng Bài",
        note: "Đi chậm, chia sẻ cảm nhận về từng bức ảnh",
        isIndoor: true,
        mapsQuery: "Triển lãm nghệ thuật Hàng Bài Hà Nội",
        usesHobbyPreference: true,
      },
      {
        offsetLabel: { morning: "11:00", afternoon: "16:00", evening: "19:00" },
        title: "Tiệm trà & bánh ngọt không đậu phộng",
        place: "Phố Lý Thường Kiệt, Hoàn Kiếm",
        note: "Hỏi trước thành phần hạt trong bánh trước khi gọi",
        isIndoor: true,
        mapsQuery: "Tiệm trà bánh Lý Thường Kiệt Hà Nội",
        usesDrinkPreference: true,
      },
      {
        offsetLabel: { morning: "12:30", afternoon: "18:15", evening: "20:30" },
        title: "Bữa tối ấm nhẹ hoặc xem phim rạp nhỏ",
        place: "Rạp chiếu phim khu Bà Triệu",
        note: "Chọn hàng ghế giữa yên tĩnh",
        isIndoor: true,
        mapsQuery: "Rạp chiếu phim Bà Triệu Hà Nội",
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
    baseChecklist: ["Chuẩn bị sẵn nước uống mát"],
    stops: [
      {
        offsetLabel: { morning: "10:00", afternoon: "16:30", evening: "18:30" },
        title: "Ăn vặt & hải sản nướng",
        place: "Khu Tống Duy Tân, Hoàn Kiếm",
        note: "Nhiều món nướng cay và hải sản tươi",
        isIndoor: false,
        mapsQuery: "Phố ẩm thực Tống Duy Tân Hà Nội",
      },
    ],
  },
  {
    id: "hn-foodie-safe",
    cityId: "hanoi",
    title: "Foodtour bò nướng ngói, bánh flan & trà sữa",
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
      {
        offsetLabel: { morning: "12:00", afternoon: "19:30", evening: "20:45" },
        title: "Tráng miệng bánh flan & dạo phố đêm",
        place: "Hàng Than, Ba Đình",
        note: "Kết thúc ngọt ngào nhẹ bụng",
        isIndoor: true,
        mapsQuery: "Hàng Than Ba Đình Hà Nội",
      },
    ],
  },

  // TP.HCM
  {
    id: "hcm-outdoor-saigon",
    cityId: "hcmc",
    title: "Dạo công viên Bến Bạch Đằng & cà phê Thảo Điền",
    setting: "outdoor",
    mood: "romantic",
    bestTimes: ["afternoon", "evening"],
    allergenTags: [],
    baseChecklist: ["Sạc đầy pin điện thoại chụp ảnh", "Mang khăn giấy & nước suối"],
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
      {
        offsetLabel: { morning: "11:45", afternoon: "19:15", evening: "20:15" },
        title: "Ăn tối quán ấm khu Quận 3",
        place: "Phường Võ Thị Sáu, Quận 3",
        note: "Gọi món theo gu của cả hai",
        isIndoor: true,
        mapsQuery: "Quận 3 TP HCM",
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
    baseChecklist: ["Đặt lịch workshop trước", "Mang áo khoác nhẹ vì điều hòa lạnh"],
    stops: [
      {
        offsetLabel: { morning: "09:30", afternoon: "14:00", evening: "17:30" },
        title: "Tham quan Bảo tàng Mỹ thuật",
        place: "97A Phó Đức Chính, Quận 1",
        note: "Kiến trúc cổ điển đẹp, hoàn toàn trong nhà",
        isIndoor: true,
        mapsQuery: "Bảo tàng Mỹ thuật Thành phố Hồ Chí Minh",
        usesHobbyPreference: true,
      },
      {
        offsetLabel: { morning: "11:15", afternoon: "16:15", evening: "19:00" },
        title: "Tự pha chế mùi hương / nến thơm đôi",
        place: "Studio khu Quận 1 / Quận 3",
        note: "Mỗi người làm một lọ nhỏ tặng cho nhau",
        isIndoor: true,
        mapsQuery: "Workshop nến thơm Quận 1 TP HCM",
      },
      {
        offsetLabel: { morning: "12:45", afternoon: "18:30", evening: "20:30" },
        title: "Cà phê & ăn tối trong nhà",
        place: "Khu đường Lê Lợi / Pasteur, Quận 1",
        note: "Đặt bàn sớm tránh phải đợi ngoài trời",
        isIndoor: true,
        mapsQuery: "Đường Pasteur Quận 1 TP HCM",
        usesDrinkPreference: true,
      },
    ],
  },

  // DA NANG
  {
    id: "dn-outdoor-beach",
    cityId: "danang",
    title: "Đón gió biển Mỹ Khê & cà phê ven sông Hàn",
    setting: "outdoor",
    mood: "romantic",
    bestTimes: ["morning", "afternoon", "evening"],
    allergenTags: [],
    baseChecklist: ["Mang kính râm / dép thoải mái đi cát"],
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
    title: "Ngày mưa Đà Nẵng: bảo tàng điêu khắc & tiệm ăn ấm",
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

  // DA LAT
  {
    id: "dl-outdoor-pine",
    cityId: "dalat",
    title: "Săn sương đồi thông & uống sữa đậu nành nóng Đà Lạt",
    setting: "outdoor",
    mood: "romantic",
    bestTimes: ["morning", "afternoon", "evening"],
    allergenTags: ["đậu phộng"],
    baseChecklist: ["Mặc áo ấm, khăn choàng cổ vì tối xuống nhiệt độ giảm nhanh"],
    stops: [
      {
        offsetLabel: { morning: "08:00", afternoon: "15:30", evening: "17:00" },
        title: "Cà phê ngắm đồi thông",
        place: "Phường 3 / Đường Đống Đa, Đà Lạt",
        note: "View rừng thông thoáng, chụp ảnh cực thơ",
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
    title: "Đà Lạt mưa phùn: tiệm trà gỗ ấm & nướng ngói trong nhà",
    setting: "indoor",
    mood: "chill",
    bestTimes: ["morning", "afternoon", "evening"],
    allergenTags: [],
    baseChecklist: ["Mang áo khoác chống thấm nhẹ"],
    stops: [
      {
        offsetLabel: { morning: "09:30", afternoon: "15:00", evening: "17:30" },
        title: "Nghe nhạc acoustic trong quán gỗ kín",
        place: "Phường 1, Đà Lạt",
        note: "Ngồi bên cửa sổ ngắm mưa rơi ngoài phố",
        isIndoor: true,
        mapsQuery: "Cà phê acoustic Đà Lạt",
        usesDrinkPreference: true,
      },
      {
        offsetLabel: { morning: "12:00", afternoon: "18:00", evening: "19:30" },
        title: "Bữa tối ấm áp không gió lùa",
        place: "Trung tâm Phường 1, Đà Lạt",
        note: "Ưu tiên món nước nóng hoặc nướng tại bàn",
        isIndoor: true,
        mapsQuery: "Quán ăn ấm Phường 1 Đà Lạt",
      },
    ],
  },

  // HAI PHONG
  {
    id: "hp-hybrid-foodtour",
    cityId: "haiphong",
    title: "Foodtour Hải Phòng tránh hải sản: bánh mì que, dừa dầm & cà phê",
    setting: "hybrid",
    mood: "foodie",
    bestTimes: ["morning", "afternoon", "evening"],
    allergenTags: [],
    baseChecklist: ["Đi giày êm để tiện di chuyển các quán gần nhau"],
    stops: [
      {
        offsetLabel: { morning: "09:00", afternoon: "15:30", evening: "17:30" },
        title: "Bánh mì que & đồ uống mát",
        place: "Khu Lê Lợi / Đinh Tiên Hoàng, Hải Phòng",
        note: "Nhớ dặn giảm ớt nếu không ăn cay",
        isIndoor: true,
        mapsQuery: "Bánh mì que Lê Lợi Hải Phòng",
        usesDrinkPreference: true,
      },
      {
        offsetLabel: { morning: "11:00", afternoon: "17:30", evening: "19:30" },
        title: "Cà phê & dạo khu Nhà hát lớn",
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
      {
        offsetLabel: { morning: "11:30", afternoon: "17:30", evening: "20:00" },
        title: "Xem phim & ăn tối trong trung tâm thương mại",
        place: "Khu Lê Hồng Phong, Hải Phòng",
        note: "Di chuyển hoàn toàn có mái che, không lo ướt mưa",
        isIndoor: true,
        mapsQuery: "Aeon Mall Hải Phòng Lê Chân",
      },
    ],
  },
];

function hasAllergyConflict(
  allergenTags: readonly string[],
  allergies: readonly string[]
): boolean {
  if (allergenTags.length === 0 || allergies.length === 0) return false;
  const normalizedAllergies = allergies.map((a) => a.toLowerCase());
  return allergenTags.some((tag) =>
    normalizedAllergies.some((allergy) => allergy.includes(tag.toLowerCase()))
  );
}

function buildWeatherFitNote(
  setting: "indoor" | "outdoor" | "hybrid",
  verdict: WeatherVerdict
): string {
  if (verdict === "bad") {
    return "Phù hợp ngày thời tiết xấu: toàn bộ điểm dừng ưu tiên trong nhà, có mái che.";
  }
  if (verdict === "mixed") {
    return setting === "indoor"
      ? "Phương án trong nhà an toàn khi trời hơi thất thường."
      : "Kết hợp trong nhà & điểm gần nhau, dễ trú mưa nếu trời chuyển bất chợt.";
  }
  if (verdict === "good") {
    return setting === "outdoor"
      ? "Thời tiết đẹp rất lý tưởng cho cung đường dạo phố & chụp ảnh."
      : "Trời đẹp, kết hợp không gian thoáng và nghỉ chân trong nhà dễ chịu.";
  }
  return "Lịch trình cân bằng giữa không gian trải nghiệm và quán nghỉ chân.";
}

export function generateDateSuggestions(params: {
  cityId: string;
  timeOfDay: DateTimeOfDay;
  mood: DateMood;
  weatherVerdict: WeatherVerdict;
  handbook: HandbookContext;
}): DateSuggestion[] {
  const { cityId, timeOfDay, mood, weatherVerdict, handbook } = params;
  const preset = resolveCityPreset(cityId);
  const resolvedCityId = preset?.id ?? "hanoi";
  const cityLabel = preset?.label ?? cityId;

  const cityTemplates = TEMPLATES.filter((t) => t.cityId === resolvedCityId);
  const safeTemplates = cityTemplates.filter(
    (t) => !hasAllergyConflict(t.allergenTags, handbook.allergies)
  );

  const weatherFiltered =
    weatherVerdict === "bad"
      ? safeTemplates.filter((t) => t.setting === "indoor")
      : safeTemplates;

  const pool =
    weatherFiltered.length > 0 ? weatherFiltered : safeTemplates;

  const scored = [...pool].sort((a, b) => {
    const score = (tpl: RawSuggestionTemplate) => {
      let s = 0;
      if (tpl.mood === mood) s += 4;
      if (tpl.bestTimes.includes(timeOfDay)) s += 2;
      if (weatherVerdict === "bad" && tpl.setting === "indoor") s += 10;
      if (weatherVerdict === "mixed" && tpl.setting !== "outdoor") s += 5;
      if (weatherVerdict === "good" && tpl.setting !== "indoor") s += 3;
      return s;
    };
    return score(b) - score(a);
  });

  const primaryDrink = handbook.favoriteDrinks[0];
  const primaryHobby = handbook.hobbies[0];

  return scored.slice(0, 3).map((tpl) => {
    const matchedPreferences: string[] = [];

    const itinerary: ItineraryStop[] = tpl.stops.map((stop) => {
      let note = stop.note;
      if (stop.usesDrinkPreference && primaryDrink) {
        note = `${stop.note} · Gọi đúng gu: ${primaryDrink}`;
        if (!matchedPreferences.includes(primaryDrink)) {
          matchedPreferences.push(primaryDrink);
        }
      }
      if (stop.usesHobbyPreference && primaryHobby) {
        note = `${stop.note} · Hợp sở thích: ${primaryHobby}`;
        if (!matchedPreferences.includes(primaryHobby)) {
          matchedPreferences.push(primaryHobby);
        }
      }

      return {
        time: stop.offsetLabel[timeOfDay],
        title: stop.title,
        place: stop.place,
        note,
        isIndoor: stop.isIndoor,
        mapsUrl: mapsSearchUrl(stop.mapsQuery),
      };
    });

    const checklist = [...tpl.baseChecklist];
    if (weatherVerdict === "bad" || weatherVerdict === "mixed") {
      checklist.unshift("Mang ô gấp & áo mưa gọn");
    }

    return {
      id: tpl.id,
      title: tpl.title,
      setting: tpl.setting,
      cityLabel,
      mood: tpl.mood,
      weatherFitNote: buildWeatherFitNote(tpl.setting, weatherVerdict),
      avoidedAllergies: [...handbook.allergies],
      matchedPreferences,
      checklist,
      itinerary,
    };
  });
}
