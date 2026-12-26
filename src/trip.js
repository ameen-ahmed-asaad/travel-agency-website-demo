// باقة حسب الطلب: نوع الرحلة ومستوى الفنادق (القيمة، العربي، الإنجليزي)
export const TRIP_KINDS = [
  ['honeymoon', 'شهر عسل', 'Honeymoon'],
  ['family', 'عائلة', 'Family'],
  ['friends', 'أصدقاء ومجموعات', 'Friends & groups'],
  ['solo', 'فرد', 'Solo'],
];
export const HOTEL_LEVELS = [
  ['3', '3 نجوم', '3 stars'],
  ['4', '4 نجوم', '4 stars'],
  ['5', '5 نجوم', '5 stars'],
  ['any', 'حسب الميزانية', 'By budget'],
];

// حجز الإقامة: فندق أو شقة، وعدد نجوم الفندق
export const STAY_TYPES = [
  ['hotel', 'فندق', 'Hotel'],
  ['apartment', 'شقة', 'Apartment'],
];
export const HOTEL_STARS = [
  ['3', '3 نجوم', '3 stars'],
  ['4', '4 نجوم', '4 stars'],
  ['5', '5 نجوم', '5 stars'],
  ['6', '6 نجوم', '6 stars'],
];

// طلب الطيران: نوع التذكرة، الدرجة، والوقت المفضل للرحلة
export const FLIGHT_TRIPS = [
  ['return', 'ذهاب وعودة', 'Return'],
  ['oneway', 'ذهاب فقط', 'One way'],
];
export const FLIGHT_CLASSES = [
  ['economy', 'سياحية', 'Economy'],
  ['business', 'رجال أعمال', 'Business'],
  ['first', 'الأولى', 'First'],
];
export const FLIGHT_TIMES = [
  ['any', 'أي وقت', 'Any time'],
  ['morning', 'الصباح', 'Morning'],
  ['afternoon', 'الظهر', 'Afternoon'],
  ['evening', 'المساء', 'Evening'],
  ['night', 'الليل', 'Night'],
];

const pick = (list, v) => list.find((x) => x[0] === v);
export const isFlightTrip = (v) => !!pick(FLIGHT_TRIPS, v);
export const isFlightClass = (v) => !!pick(FLIGHT_CLASSES, v);
export const isFlightTime = (v) => !!pick(FLIGHT_TIMES, v);

// وصف الطيران بالعربي للمكتب: "من مسقط، ذهاب وعودة، سياحية، الوقت المفضل: المساء"
export function flightLabel(r) {
  if (!r) return '';
  const tr = pick(FLIGHT_TRIPS, r.flight_trip);
  const cl = pick(FLIGHT_CLASSES, r.flight_class);
  const tm = pick(FLIGHT_TIMES, r.flight_time);
  return [r.flight_from ? `من ${r.flight_from}` : '', tr && tr[1], cl && `درجة ${cl[1]}`, tm && `الوقت المفضل: ${tm[1]}`].filter(Boolean).join('، ');
}

export const isTripKind = (v) => !!pick(TRIP_KINDS, v);
export const isHotelLevel = (v) => !!pick(HOTEL_LEVELS, v);
export const isStayType = (v) => !!pick(STAY_TYPES, v);
export const isHotelStars = (v) => !!pick(HOTEL_STARS, v);

// وصف الإقامة بالعربي للمكتب: "فندق 5 نجوم" أو "شقة"
export function stayLabel(r) {
  if (!r) return '';
  const s = pick(STAY_TYPES, r.stay_type);
  if (!s) return '';
  const h = s[0] === 'hotel' && pick(HOTEL_STARS, r.hotel_stars);
  const base = h ? `${s[1]} ${h[1]}` : s[1];
  const n = Number(r.hotel_rooms) || 0;
  return n ? `${base}، ${n === 1 ? 'غرفة واحدة' : n === 2 ? 'غرفتين' : `${n} غرف`}` : base;
}

// وصف قصير بالعربي للمكتب: "شهر عسل، 8 أيام، فنادق 5 نجوم، الميزانية: ..."
export function tripLabel(r) {
  if (!r) return '';
  const parts = [];
  const k = pick(TRIP_KINDS, r.trip_kind);
  if (k) parts.push(k[1]);
  const d = Number(r.trip_days) || 0;
  if (d) parts.push(d === 1 ? 'يوم واحد' : d === 2 ? 'يومين' : d <= 10 ? `${d} أيام` : `${d} يوماً`);
  const h = pick(HOTEL_LEVELS, r.hotel_level);
  if (h) parts.push(h[0] === 'any' ? 'الفنادق حسب الميزانية' : `فنادق ${h[1]}`);
  if (r.budget) parts.push(`الميزانية: ${r.budget}`);
  return parts.join('، ');
}
