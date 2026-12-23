// 每日一题小样用到的新图标（和 src/ai/page.js 的 ICON、ART 一个画法：16×16 的线条小图标、30×28 的场景小图，朱红只点一处）。
// 打包时（daily/build-daily.mjs）合进页面的 ICON、ART。以后每日一题天天换场景，可以攒一个图标库让出题的 AI 从里面挑。
const S = (body) => `<svg viewBox="0 0 16 16" width="13" height="13" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
// “不是”的那面：原图变淡，再画一道斜线（和找反例里的 bookx、norope、nomedal 一样）
const X = (body) => S(`<g opacity=".45">${body}</g><path d="M2.4 13.6 L13.6 2.4"/>`);

const phone = '<rect x="4.8" y="1.8" width="6.4" height="12.4" rx="1.4"/><path d="M7.2 11.8 H8.8"/>';
const bun = '<path d="M2.2 12.2 Q2.6 5.6 8 5.2 Q13.4 5.6 13.8 12.2 Z"/><path d="M6.4 5.5 Q8 3 9.6 5.5 M5.4 8.6 Q8 10 10.6 8.6"/>';
const cup = '<path d="M4.2 5.4 H11.8 L10.9 14.2 H5.1 Z M3.4 5.4 H12.6 M9.2 5.4 L10.4 1.8 H12.2"/>';
const mail = '<rect x="2" y="3.6" width="12" height="9" rx="1.2"/><path d="M2.6 4.4 L8 8.8 L13.4 4.4"/>';
const train = '<rect x="3.4" y="1.6" width="9.2" height="10.6" rx="2.2"/><path d="M3.4 7 H12.6 M5.8 14.6 L6.8 12.2 M10.2 14.6 L9.2 12.2"/><circle cx="6" cy="9.6" r=".6" fill="currentColor"/><circle cx="10" cy="9.6" r=".6" fill="currentColor"/>';
const cart = '<path d="M1.4 2.4 H3.4 L5.2 10.2 H12.4 L13.8 4.6 H4"/><circle cx="6.2" cy="13.2" r="1.2"/><circle cx="11.4" cy="13.2" r="1.2"/>';
const rice = '<path d="M4 4.4 Q8 2.6 12 4.4 L13 14 H3 Z"/><path d="M8 7.6 Q9.6 9.4 8 11.4 Q6.4 9.4 8 7.6 Z"/>';

export const DAILY_ICON = {
  ring: S(`${phone}<path d="M13.2 5.4 Q14.6 8 13.2 10.6 M2.8 5.4 Q1.4 8 2.8 10.6"/>`), // 手机响了
  mute: S(phone),                                                                     // 没响
  box: S('<path d="M2.8 6.4 H13.2 V14 H2.8 Z M1.8 3.4 H14.2 V6.4 H1.8 Z M6.4 9 H9.6"/>'), // 被没收（收进老师的箱子）
  bun: S(bun), bunx: X(bun),
  cup: S(cup), cupx: X(cup),
  mail: S(mail), mailx: X(mail),
  party: S('<path d="M2.4 14 L5.6 5.4 L10.6 10.4 Z"/><path d="M8.6 4.4 L9.6 2.2 M11.2 6 L13.6 5.2 M11.6 8.8 L13.8 9.4"/>'), // 来了（礼花）
  train: S(train), trainx: X(train),
  clockok: S('<circle cx="8" cy="8" r="6"/><path d="M5.3 8.2 L7.2 10.1 L10.8 6.2"/>'), // 没迟到
  cart: S(cart), cartx: X(cart),
  rice: S(rice), ricex: X(rice),
};

const A = (body) => `<svg viewBox="0 0 30 28" width="30" height="28" aria-hidden="true" style="margin-bottom:16px">${body}</svg>`;
const K = 'stroke="#1E1E1E"', W = 'fill="#FFFFFF"', R = 'fill="#D23F24"';
export const DAILY_ART = {
  phone: A(`<rect x="9" y="3" width="12" height="22" rx="2.6" ${W} ${K} stroke-width="2"/><path d="M13 21.4 H17" ${K} stroke-width="1.8" stroke-linecap="round"/>`
    + `<path d="M24.6 9 Q27 14 24.6 19 M5.4 9 Q3 14 5.4 19" fill="none" ${K} stroke-width="1.8" stroke-linecap="round"/><circle cx="20.6" cy="4.4" r="3" ${R} ${K} stroke-width="1.6"/>`),
  bun: A(`<path d="M2 24 Q2.6 13 11.5 12.4 Q20.4 13 21 24 Z" ${W} ${K} stroke-width="2" stroke-linejoin="round"/><path d="M9 12.8 Q11.5 8.8 14 12.8 M7 17.6 Q11.5 19.6 16 17.6" fill="none" ${K} stroke-width="1.8" stroke-linecap="round"/>`
    + `<path d="M19.6 10.4 H28 L27 25 H20.6 Z" ${W} ${K} stroke-width="2" stroke-linejoin="round"/><path d="M25 10.4 L26.6 4.2 H28.6" fill="none" stroke="#D23F24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`),
  party: A(`<rect x="3" y="8.4" width="24" height="16" rx="2" ${W} ${K} stroke-width="2"/><path d="M3.8 9.4 L15 17.8 L26.2 9.4" fill="none" ${K} stroke-width="2" stroke-linejoin="round"/>`
    + `<circle cx="15" cy="17.8" r="2.8" ${R} ${K} stroke-width="1.6"/><path d="M8 2.6 L9 5.6 M15 1.6 V4.6 M22 2.6 L21 5.6" ${K} stroke-width="1.8" stroke-linecap="round"/>`),
  train: A(`<rect x="6" y="4" width="18" height="17.4" rx="4" ${W} ${K} stroke-width="2"/><path d="M6 12 H24" ${K} stroke-width="1.8"/><rect x="9.4" y="6.6" width="11.2" height="3.4" rx="1" fill="none" ${K} stroke-width="1.6"/>`
    + `<circle cx="10.4" cy="16.4" r="1.6" ${W} ${K} stroke-width="1.5"/><circle cx="19.6" cy="16.4" r="1.6" ${W} ${K} stroke-width="1.5"/><circle cx="15" cy="2.6" r="2.2" ${R} ${K} stroke-width="1.5"/>`
    + `<path d="M9.6 21.4 L7.4 26.4 M20.4 21.4 L22.6 26.4 M4 26.6 H26" fill="none" ${K} stroke-width="2" stroke-linecap="round"/>`),
  cart: A(`<path d="M12 8.6 Q16.6 6 21.2 8.6 L21.6 16.6 H11.6 Z" ${R} ${K} stroke-width="1.6" stroke-linejoin="round"/>`
    + `<path d="M2 4 H6 L9 19 H24 L26.6 8 H7.4" fill="none" ${K} stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`
    + `<circle cx="11" cy="24" r="2.2" ${W} ${K} stroke-width="2"/><circle cx="21.6" cy="24" r="2.2" ${W} ${K} stroke-width="2"/>`),
};

// ---------- 2026-12-23 第 2 批（D19–D43）用到的图标 ----------
// 先画“是”的那面（B 里一样一个），“不是”的那面用 X() 自动画（原图变淡加一道斜线）。
// 场景小图（ART）直接把图标放大画在场景卡片上，再用朱红点一处（RED 里写，坐标和图标一样是 16×16）。
const B = {
  flower: '<circle cx="8" cy="8" r="1.7"/><circle cx="8" cy="3.9" r="2"/><circle cx="11.9" cy="6.7" r="2"/><circle cx="10.4" cy="11.3" r="2"/><circle cx="5.6" cy="11.3" r="2"/><circle cx="4.1" cy="6.7" r="2"/>',
  umbrella: '<path d="M1.8 8.2 A6.2 6.2 0 0 1 14.2 8.2 Z M8 8.2 V12.6 A1.6 1.6 0 0 1 4.8 12.6 M8 1.6 V2"/>',
  swim: '<circle cx="11.8" cy="4.4" r="1.7"/><path d="M2.6 8.6 L7 6.4 L9.8 8.8"/><path d="M1.4 12.2 Q3 10.8 4.6 12.2 T7.8 12.2 T11 12.2 T14.2 12.2"/>',
  wave: '<path d="M1.4 5.4 Q3 4 4.6 5.4 T7.8 5.4 T11 5.4 T14.2 5.4 M1.4 9 Q3 7.6 4.6 9 T7.8 9 T11 9 T14.2 9 M1.4 12.6 Q3 11.2 4.6 12.6 T7.8 12.6 T11 12.6 T14.2 12.6"/>',
  stand: '<circle cx="8" cy="3.2" r="1.8"/><path d="M8 5.4 V10.2 M4.8 7.4 H11.2 M8 10.2 L5.8 14.6 M8 10.2 L10.2 14.6"/>',
  chair: '<path d="M4.8 1.8 V14.2 M4.8 8.8 H11.6 V14.2 M4.8 4.6 H8"/>',
  hat: '<path d="M4.4 10.2 Q4.4 4.2 8 4.2 Q11.6 4.2 11.6 10.2 M1.6 10.6 Q8 13.8 14.4 10.6 Z"/>',
  scarf: '<path d="M1.8 2.6 Q8 7.6 14.2 2.6"/><circle cx="8" cy="6.2" r="1.5"/><path d="M7 7.4 L4.4 13.8 L7.6 12.4 Z M9 7.4 L11.6 13.8 L8.4 12.4 Z"/>',
  hundred: '<path d="M2.4 6 L4 4.6 V11.4"/><ellipse cx="7.6" cy="8" rx="1.9" ry="3.4"/><ellipse cx="12.2" cy="8" rx="1.9" ry="3.4"/><path d="M1.8 14 H14.2"/>',
  gift: '<path d="M2.6 6.6 H13.4 V14.2 H2.6 Z M1.8 4.2 H14.2 V6.6 H1.8 Z M8 4.2 V14.2 M8 4.2 Q4.6 0.8 4.4 3.2 Q4.8 4.2 8 4.2 Q11.4 0.8 11.6 3.2 Q11.2 4.2 8 4.2"/>',
  mic: '<rect x="5.8" y="1.6" width="4.4" height="7.4" rx="2.2"/><path d="M3.6 7.2 Q3.6 11.4 8 11.4 Q12.4 11.4 12.4 7.2 M8 11.4 V14.4 M5.6 14.4 H10.4"/>',
  note: '<path d="M6.2 12.2 V3 L13.2 1.6 V10.6"/><circle cx="4.4" cy="12.2" r="1.8"/><circle cx="11.4" cy="10.6" r="1.8"/>',
  piano: '<path d="M1.8 3.4 H14.2 V12.6 H1.8 Z M5 8.6 V12.6 M8 3.4 V12.6 M11 8.6 V12.6"/><path d="M5 3.4 V8.6 M11 3.4 V8.6" stroke-width="2.6" stroke-linecap="butt"/>',
  flag: '<path d="M3.6 14.6 V1.8 M3.6 2.4 H12.8 L10.6 5.4 L12.8 8.4 H3.6"/>',
  pencil: '<path d="M2.4 13.6 L3.2 10.4 L11 2.6 L13.4 5 L5.6 12.8 Z M9.6 4 L12 6.4"/>',
  ticket: '<path d="M1.8 4.4 H14.2 V6.6 A1.4 1.4 0 0 0 14.2 9.4 V11.6 H1.8 V9.4 A1.4 1.4 0 0 0 1.8 6.6 Z M10.4 4.4 V5.4 M10.4 7.4 V8.6 M10.4 10.6 V11.6"/>',
  door: '<path d="M3.8 14.4 V1.8 H12.2 V14.4 M1.8 14.4 H14.2"/><circle cx="10" cy="8.4" r=".8" fill="currentColor"/>',
  apple: '<path d="M8 4.8 C5 3.2 2.2 5.2 2.6 8.6 C3 12 5.4 14.6 8 13.4 C10.6 14.6 13 12 13.4 8.6 C13.8 5.2 11 3.2 8 4.8 Z M8 4.8 Q7.8 2.6 9.4 1.6"/>',
  cookie: '<circle cx="8" cy="8" r="6"/><circle cx="6" cy="6.2" r=".8" fill="currentColor"/><circle cx="10.2" cy="7" r=".8" fill="currentColor"/><circle cx="7.4" cy="10.6" r=".8" fill="currentColor"/>',
  card: '<rect x="1.8" y="3.4" width="12.4" height="9.2" rx="1.4"/><path d="M1.8 6.6 H14.2 M4.2 10 H7.6"/>',
  tag: '<path d="M8.4 1.8 H14.2 V7.6 L7.6 14.2 L1.8 8.4 Z"/><circle cx="11.2" cy="4.8" r="1"/>',
  school: '<path d="M1.6 14.2 H14.4 M3 14.2 V7.2 L8 4 L13 7.2 V14.2 M6.6 14.2 V10.6 H9.4 V14.2 M8 4 V1.4 H10.6"/>',
  form: '<rect x="3" y="2.8" width="10" height="11.6" rx="1"/><path d="M6 1.6 H10 V3.8 H6 Z M5.4 7.2 H10.6 M5.4 9.8 H10.6 M5.4 12.2 H8.4"/>',
  bib: '<rect x="2.6" y="3.6" width="10.8" height="9.4" rx="1"/><path d="M6.8 6.8 L8.4 5.8 V11"/><circle cx="4.4" cy="5.4" r=".5" fill="currentColor"/><circle cx="11.6" cy="5.4" r=".5" fill="currentColor"/>',
  mountain: '<path d="M1.4 13.8 L6.2 5.2 L9 9.8 L10.8 7.2 L14.6 13.8 Z"/><path d="M6.2 5.2 V1.8 H8.8"/>',
  camera: '<rect x="1.8" y="4.6" width="12.4" height="8.8" rx="1.4"/><circle cx="8" cy="9" r="2.4"/><path d="M5.6 4.6 L6.6 2.8 H9.4 L10.4 4.6"/>',
  bottle: '<path d="M6.2 1.8 H9.8 M6.6 1.8 V4 Q4.2 5 4.2 7.4 V13 Q4.2 14.4 5.6 14.4 H10.4 Q11.8 14.4 11.8 13 V7.4 Q11.8 5 9.4 4 V1.8 M4.2 8.6 H11.8"/>',
  say: '<path d="M2.2 3 H13.8 V10.6 H7.4 L4.4 13.4 V10.6 H2.2 Z"/>',
  broom: '<path d="M13.2 1.8 L8.6 8.2 M5.6 6.8 L10.6 10.2 L8.4 14.4 Q4.4 13.8 1.8 11.2 Z M4.4 12.2 L6.6 9.2 M6.6 13.6 L8.4 10.6"/>',
  cola: '<rect x="4.4" y="2.4" width="7.2" height="11.8" rx="1.6"/><path d="M4.4 5.2 H11.6 M4.4 11.4 H11.6 M7 1.2 H9"/>',
  chips: '<path d="M3.4 1.8 H12.6 L11.8 4 Q12.6 8 11.8 12 L12.6 14.2 H3.4 L4.2 12 Q3.4 8 4.2 4 Z"/><path d="M5.8 8.6 Q8 5.8 10.2 8.6 Q8 10.6 5.8 8.6 Z"/>',
  film: '<rect x="3" y="1.8" width="10" height="12.4" rx="1"/><path d="M5.6 1.8 V14.2 M10.4 1.8 V14.2 M3 5 H5.6 M3 8 H5.6 M3 11 H5.6 M10.4 5 H13 M10.4 8 H13 M10.4 11 H13"/>',
  raincoat: '<path d="M8 1.6 Q5 1.6 4.6 4.8 L3.4 14 H12.6 L11.4 4.8 Q11 1.6 8 1.6 Z M8 6.2 V14 M5.4 4.8 Q8 7 10.6 4.8 M4.6 6 L1.8 10.8 M11.4 6 L14.2 10.8"/>',
  calendar: '<rect x="2" y="3" width="12" height="11.2" rx="1.2"/><path d="M2 6.6 H14 M5.2 1.6 V4.2 M10.8 1.6 V4.2 M8 8.6 V10.8 M8 12.6 V12.7"/>',
  coin: '<circle cx="8" cy="8" r="6"/><path d="M5.6 4.8 L8 7.8 L10.4 4.8 M8 7.8 V11.6 M5.8 8.4 H10.2 M5.8 10.2 H10.2"/>',
  baton: '<path d="M3.4 14 L14 3.4 L12.6 2 L2 12.6 Z M5.6 9.6 L7 11 M9 6.2 L10.4 7.6"/>',
  shoe: '<path d="M1.8 12 V5.8 H5.4 Q6.2 8.6 9.2 8.8 L13 9.6 Q14.4 10 14.4 12 Z M1.8 14.2 H14.4 M5.6 6.4 H7"/>',
  map: '<path d="M1.8 3.4 L5.8 2 L10.2 3.4 L14.2 2 V12.6 L10.2 14 L5.8 12.6 L1.8 14 Z M5.8 2 V12.6 M10.2 3.4 V14"/>',
  panda: '<circle cx="8" cy="9" r="5.4"/><circle cx="3.6" cy="4.2" r="1.9"/><circle cx="12.4" cy="4.2" r="1.9"/><ellipse cx="5.9" cy="8.6" rx="1.1" ry="1.5" fill="currentColor"/><ellipse cx="10.1" cy="8.6" rx="1.1" ry="1.5" fill="currentColor"/><path d="M7.2 11.8 Q8 12.4 8.8 11.8"/>',
  star: '<path d="M8 1.8 L9.8 5.8 L14.2 6.2 L10.9 9.1 L11.9 13.4 L8 11.1 L4.1 13.4 L5.1 9.1 L1.8 6.2 L6.2 5.8 Z"/>',
  clock: '<circle cx="8" cy="8" r="6"/><path d="M8 4.4 V8 L10.6 9.6"/>',
  sick: '<path d="M6.6 9.2 V3 A1.4 1.4 0 0 1 9.4 3 V9.2 A2.9 2.9 0 1 1 6.6 9.2 Z M8 10 V5.4"/><circle cx="8" cy="11.4" r="1.3" fill="currentColor"/>',
  book: '<path d="M3.4 1.8 H12.6 V14.2 H3.4 Z M5.4 1.8 V14.2"/><path d="M6.9 8 L8.6 9.8 L11.2 6.2"/>',
};
// 只要“是”那面的（另一面用别的图：淋湿/没淋湿是 rain/fine，请假/来上学是 home/school ……）
const ONLY_ON = ['school', 'stand', 'clock', 'sick', 'book'];
for (const [k, body] of Object.entries(B)) {
  if (!DAILY_ICON[k] && !['clock', 'sick', 'book', 'say', 'umbrella'].includes(k)) DAILY_ICON[k] = S(body);
  if (!ONLY_ON.includes(k)) DAILY_ICON[k + 'x'] = X(body);
}
DAILY_ICON.seat = S(B.chair); // 在座位上

// 场景小图：图标放大 1.55 倍画在 30×28 里，线条和别的场景小图一样粗（2），RED 是那一处朱红（同样的 16×16 坐标）
const RF = 'fill="#D23F24" stroke="#1E1E1E" stroke-width="1.1"';
const RED = {
  flower: `<circle cx="8" cy="8" r="1.7" ${RF}/>`,
  umbrella: `<path d="M1.8 8.2 A6.2 6.2 0 0 1 14.2 8.2 Z" ${RF}/>`,
  swim: `<circle cx="11.8" cy="4.4" r="1.7" ${RF}/>`,
  clock: `<circle cx="8" cy="8" r="1" ${RF}/><path d="M3.2 1.8 L1.6 3.4 M12.8 1.8 L14.4 3.4" stroke="#D23F24" stroke-width="1.4" fill="none"/>`,
  camera: `<circle cx="8" cy="9" r="2.4" ${RF}/>`,
  hundred: '<path d="M1.8 14 H14.2" stroke="#D23F24" stroke-width="1.6" fill="none"/>',
  gift: `<path d="M7.2 6.6 H8.8 V14.2 H7.2 Z" ${RF}/>`,
  note: `<circle cx="4.4" cy="12.2" r="1.8" ${RF}/><circle cx="11.4" cy="10.6" r="1.8" ${RF}/>`,
  pencil: `<path d="M2.4 13.6 L3.2 10.4 L5.6 12.8 Z" ${RF}/>`,
  ticket: `<path d="M10.4 4.4 H14.2 V6.6 A1.4 1.4 0 0 0 14.2 9.4 V11.6 H10.4 Z" ${RF}/>`,
  apple: `<path d="M8 4.8 C5 3.2 2.2 5.2 2.6 8.6 C3 12 5.4 14.6 8 13.4 C10.6 14.6 13 12 13.4 8.6 C13.8 5.2 11 3.2 8 4.8 Z" ${RF}/>`,
  cup: `<path d="M9.2 5.4 L10.4 1.8 H12.2" stroke="#D23F24" stroke-width="1.6" fill="none"/>`,
  sick: `<circle cx="8" cy="11.4" r="2" ${RF}/>`,
  bib: '<path d="M6.8 6.8 L8.4 5.8 V11" stroke="#D23F24" stroke-width="1.6" fill="none"/>',
  mountain: `<path d="M6.2 1.8 H8.8 V3.6 H6.2 Z" ${RF}/>`,
  bottle: `<path d="M6.2 1.2 H9.8 V2.6 H6.2 Z" ${RF}/>`,
  flag: `<path d="M3.6 2.4 H12.8 L10.6 5.4 L12.8 8.4 H3.6 Z" ${RF}/>`,
  mail: `<circle cx="8" cy="8.4" r="1.4" ${RF}/>`,
  cola: `<path d="M4.4 5.2 H11.6 V11.4 H4.4 Z" ${RF}/>`,
  film: `<circle cx="8" cy="8" r="1.6" ${RF}/>`,
  book: `<path d="M9.4 1.8 H11.2 V5.4 L10.3 4.6 L9.4 5.4 Z" ${RF}/>`,
  calendar: `<path d="M2 3 H14 V6.6 H2 Z" ${RF}/>`,
  baton: `<path d="M9 6.2 L10.4 7.6 L7 11 L5.6 9.6 Z" ${RF}/>`,
  map: `<path d="M12.2 5.2 Q12.2 3.2 10.4 3.2 Q8.6 3.2 8.6 5.2 Q8.6 6.6 10.4 9 Q12.2 6.6 12.2 5.2 Z" ${RF}/>`,
  star: `<path d="M8 1.8 L9.8 5.8 L14.2 6.2 L10.9 9.1 L11.9 13.4 L8 11.1 L4.1 13.4 L5.1 9.1 L1.8 6.2 L6.2 5.8 Z" ${RF}/>`,
};
const CUP = '<path d="M4.2 5.4 H11.8 L10.9 14.2 H5.1 Z M3.4 5.4 H12.6"/>';
const MAIL = '<rect x="2" y="3.6" width="12" height="9" rx="1.2"/><path d="M2.6 4.4 L8 8.8 L13.4 4.4"/>';
const big = (body, red = '') => A(`<g transform="translate(2.6 1.6) scale(1.55)"><g fill="none" ${K} stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round">${body}</g>${red}</g>`);
for (const k of Object.keys(RED)) {
  const body = k === 'cup' ? CUP : k === 'mail' ? MAIL : B[k];
  if (!body) throw new Error(`场景小图 ${k} 没有图标`);
  if (!DAILY_ART[k]) DAILY_ART[k] = big(body, RED[k]);
}
