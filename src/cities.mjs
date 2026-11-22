/**
 * Built-in major city longitude & IANA timezone lookup table (MIT).
 * Focused on Japan, Taiwan, East/Southeast Asia, Europe, North America, and Oceania.
 * Callers can always pass explicit `timeZone` + `longitude` for any location on Earth.
 */

export const CITIES = [
  // Japan
  { name: '東京', aliases: ['Tokyo', '東京', '東京都', 'とうきょう'], country: 'JP', iana: 'Asia/Tokyo', longitude: 139.6917 },
  { name: '大阪', aliases: ['Osaka', '大阪', '大阪市', 'おおさか'], country: 'JP', iana: 'Asia/Tokyo', longitude: 135.5023 },
  { name: '京都', aliases: ['Kyoto', '京都', '京都市', 'きょうと'], country: 'JP', iana: 'Asia/Tokyo', longitude: 135.7681 },
  { name: '札幌', aliases: ['Sapporo', '札幌', '札幌市', 'さっぽろ'], country: 'JP', iana: 'Asia/Tokyo', longitude: 141.3464 },
  { name: '福岡', aliases: ['Fukuoka', '福岡', '福岡市', 'ふくおか'], country: 'JP', iana: 'Asia/Tokyo', longitude: 130.4017 },
  { name: '名古屋', aliases: ['Nagoya', '名古屋', '名古屋市'], country: 'JP', iana: 'Asia/Tokyo', longitude: 136.9066 },
  { name: '横浜', aliases: ['Yokohama', '横浜', '横浜市'], country: 'JP', iana: 'Asia/Tokyo', longitude: 139.638 },
  { name: '那覇', aliases: ['Naha', 'Okinawa', '那覇', '沖縄'], country: 'JP', iana: 'Asia/Tokyo', longitude: 127.6792 },
  // Taiwan
  { name: '台北市', aliases: ['Taipei', '台北', '台北市', '臺北', '臺北市'], country: 'TW', iana: 'Asia/Taipei', longitude: 121.5654 },
  { name: '新北市', aliases: ['New Taipei', '新北', '新北市'], country: 'TW', iana: 'Asia/Taipei', longitude: 121.4628 },
  { name: '桃園市', aliases: ['Taoyuan', '桃園', '桃園市', '桃园'], country: 'TW', iana: 'Asia/Taipei', longitude: 121.3009 },
  { name: '台中市', aliases: ['Taichung', '台中', '台中市', '臺中', '臺中市'], country: 'TW', iana: 'Asia/Taipei', longitude: 120.6736 },
  { name: '台南市', aliases: ['Tainan', '台南', '台南市', '臺南', '臺南市'], country: 'TW', iana: 'Asia/Taipei', longitude: 120.2133 },
  { name: '高雄市', aliases: ['Kaohsiung', '高雄', '高雄市'], country: 'TW', iana: 'Asia/Taipei', longitude: 120.3014 },
  // HK / MO / SG / MY / KR / CN
  { name: '香港', aliases: ['Hong Kong', 'HK', '香港'], country: 'HK', iana: 'Asia/Hong_Kong', longitude: 114.1694 },
  { name: '澳門', aliases: ['Macau', 'Macao', '澳門', '澳门'], country: 'MO', iana: 'Asia/Macau', longitude: 113.5439 },
  { name: '新加坡', aliases: ['Singapore', '新加坡'], country: 'SG', iana: 'Asia/Singapore', longitude: 103.8198 },
  { name: '吉隆坡', aliases: ['Kuala Lumpur', 'KL', '吉隆坡'], country: 'MY', iana: 'Asia/Kuala_Lumpur', longitude: 101.6869 },
  { name: '首爾', aliases: ['Seoul', '首爾', '首尔', 'ソウル'], country: 'KR', iana: 'Asia/Seoul', longitude: 126.978 },
  { name: '北京市', aliases: ['Beijing', '北京', '北京市'], country: 'CN', iana: 'Asia/Shanghai', longitude: 116.4074 },
  { name: '上海市', aliases: ['Shanghai', '上海', '上海市'], country: 'CN', iana: 'Asia/Shanghai', longitude: 121.4737 },
  { name: '廣州市', aliases: ['Guangzhou', '廣州', '广州', '廣州市', '广州市'], country: 'CN', iana: 'Asia/Shanghai', longitude: 113.2644 },
  { name: '深圳市', aliases: ['Shenzhen', '深圳', '深圳市'], country: 'CN', iana: 'Asia/Shanghai', longitude: 114.0579 },
  { name: '成都市', aliases: ['Chengdu', '成都', '成都市'], country: 'CN', iana: 'Asia/Shanghai', longitude: 104.0665 },
  { name: '杭州市', aliases: ['Hangzhou', '杭州', '杭州市'], country: 'CN', iana: 'Asia/Shanghai', longitude: 120.1551 },
  // Global
  { name: '倫敦', aliases: ['London', '倫敦', '伦敦', 'ロンドン'], country: 'GB', iana: 'Europe/London', longitude: -0.1276 },
  { name: '紐約', aliases: ['New York', 'NYC', '紐約', '纽约', 'ニューヨーク'], country: 'US', iana: 'America/New_York', longitude: -74.006 },
  { name: '洛杉磯', aliases: ['Los Angeles', 'LA', '洛杉磯', '洛杉矶'], country: 'US', iana: 'America/Los_Angeles', longitude: -118.2437 },
  { name: '舊金山', aliases: ['San Francisco', 'SF', '舊金山', '旧金山'], country: 'US', iana: 'America/Los_Angeles', longitude: -122.4194 },
  { name: '雪梨', aliases: ['Sydney', '雪梨', '悉尼', 'シドニー'], country: 'AU', iana: 'Australia/Sydney', longitude: 151.2093 },
  { name: '多倫多', aliases: ['Toronto', '多倫多', '多伦多'], country: 'CA', iana: 'America/Toronto', longitude: -79.3832 },
  { name: '溫哥華', aliases: ['Vancouver', '溫哥華', '温哥华'], country: 'CA', iana: 'America/Vancouver', longitude: -123.1207 },
];

export function resolveCity(query) {
  if (!query || typeof query !== 'string') return null;
  const normalized = query.trim().toLowerCase();
  if (!normalized) return null;
  return (
    CITIES.find(
      (c) =>
        c.name.toLowerCase() === normalized ||
        c.aliases.some((alias) => alias.toLowerCase() === normalized),
    ) ??
    CITIES.find((c) => c.aliases.some((alias) => alias.toLowerCase().startsWith(normalized))) ??
    null
  );
}
