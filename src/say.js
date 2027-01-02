// The text WhatsApp opens with. One writer for every button: the calculator, the finder, the booking summary and the sticky bar.
// m comes ready from src/prices.mjs (numbers are never worked out here), the rest is what the visitor chose: preferred days, a free hour, a training goal. It never asks for something that is already said
const DAY = { ka: ['ორშაბათი', 'სამშაბათი', 'ოთხშაბათი', 'ხუთშაბათი', 'პარასკევი', 'შაბათი', 'კვირა'], en: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'] };
const ON = ['ორშაბათს', 'სამშაბათს', 'ოთხშაბათს', 'ხუთშაბათს', 'პარასკევს', 'შაბათს', 'კვირას'], WE = { 2: 'ორნი', 3: 'სამნი', 4: 'ოთხნი' }, TWO = { 2: 'two', 3: 'three', 4: 'four' };
export const dayName = (d, ka) => DAY[ka ? 'ka' : 'en'][d - 1];
// "a", "a or b", "a, b or c"
export const list = (l, ka) => l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} ${ka ? 'ან' : 'or'} ${l.at(-1)}`;
const about = (x, ka) => x.replace('≈', ka ? 'დაახლოებით ' : 'about ');
export const compose = (m, { days = [], slot = '', goal = '' } = {}) => {
  const ka = m.ka, L = (a, b) => ka ? a : b, one = days.length === 1, d = days.map(x => dayName(x, ka)), P = m.players;
  const hello = L('გამარჯობა, გივიკო! 👋', 'Hi Giviko! 👋'), wish = goal && `🎯 ${L('მინდა ვივარჯიშო', 'I want to work on')}: ${goal}`, when = { day: L(`დღისით, ${m.hour}-მდე`, `daytime, before ${m.hour}`), eve: L(`საღამოს, ${m.hour}-ის შემდეგ`, `evening, after ${m.hour}`) }[m.when], sun = m.when === 'eve' ? '🌙' : '☀️';
  const put = (open, lines, ask) => [hello, '', open, '', ...lines.filter(Boolean), '', ask].join('\n');
  const dates = days.length > 0 && `📅 ${list(d, ka)}`;
  if (m.month === 'kids') return put(L('ბავშვისთვის პადელის გაკვეთილები მაინტერესებს.', "I'm interested in padel lessons for a child."), [
    `👥 ${L(`ჯგუფის ზომა: ${m.size} ბავშვი`, `Group size: ${m.size} children`)}`, `🎾 ${L(`თვეში ${m.lessons} გაკვეთილი`, `${m.lessons} lessons a month`)}`, dates, `💰 ${L(`${m.total} თვეში, ერთ ბავშვზე`, `${m.total} a month, per child`)}`, wish],
  L('გაქვთ თავისუფალი ადგილი და როგორია განრიგი?', 'Do you have a place, and what is the schedule?'));
  if (m.month) return put(L('ჯგუფში შემოერთება მინდა.', "I'd like to join a group."), [
    `🎾 ${L(`თვიური აბონემენტი, ${m.lessons} ვარჯიში`, `Monthly subscription, ${m.lessons} sessions`)}`, m.often && `🔁 ${L(`კვირაში ${m.often}-ჯერ`, m.often === 2 ? 'Twice a week' : `${m.often} times a week`)}`, dates, `💰 ${L(`${m.total} თვეში, ერთ ადამიანზე`, `${m.total} a month, per person`)}`, wish],
  days.length ? L('გაქვს ამ დღეებში თავისუფალი ადგილი?', 'Do you have a place on these days?').replace(one ? 'ამ დღეებში' : '\0', 'ამ დღეს').replace(one ? 'these days' : '\0', 'this day') : L('გაქვს თავისუფალი ადგილი და რომელ დღეებში ვარჯიშობს ჯგუფი?', 'Do you have a place, and on which days does the group train?'));
  const pack = m.lessons > 1, n = L(`${m.lessons} გაკვეთილი`, `${m.lessons} ${pack ? 'lessons' : 'lesson'}`);
  const open = P === 1 ? pack ? L(`ინდივიდუალური ვარჯიში მაინტერესებს, ${m.lessons}-გაკვეთილიანი პაკეტით.`, `I'm interested in individual training, the ${m.lessons}-lesson package.`) : L('ინდივიდუალური ვარჯიში მაინტერესებს.', "I'm interested in an individual lesson.")
    : `${L(`${WE[P] || P + ' მოთამაშე'} ვართ და`, `There are ${TWO[P] || P} of us and we'd like`)} ${pack ? L(`${m.lessons}-გაკვეთილიანი პაკეტი გვინდა.`, `the ${m.lessons}-lesson package.`) : L('ერთი გაკვეთილი გვინდა.', 'one lesson.')}`;
  // one day and a time of day read best on one line
  const time = slot ? [slot] : one && when && P > 1 ? [`📅 ${ka ? ON[days[0] - 1] : d[0]}, ${when}`] : [dates, when && `${sun} ${ka ? when : when[0].toUpperCase() + when.slice(1)}`];
  const lines = [P === 1 ? `🎾 ${n}` : `👥 ${L(`${P} მოთამაშე`, `${P} players`)}`, ...time, `💰 ${P > 1 ? L('ჯამში ', '') : ''}${m.total}${P > 1 ? L('', ' in total') : ''}`, m.each && `🎾 ${about(m.each, ka)} ${pack ? P > 1 ? L('თითო გაკვეთილი ადამიანზე', 'a lesson per person') : L('თითო გაკვეთილი', 'a lesson') : L('ადამიანზე', 'per person')}`, wish];
  const ask = slot ? L('ეს დრო ისევ თავისუფალია?', 'Is this time still free?') + (pack ? ' ' + L(`დანარჩენი ${m.lessons - 1} გაკვეთილის დღეებს ერთად შევათანხმებთ.`, `We can agree on the other ${m.lessons - 1} lessons together.`) : '')
    : !days.length ? L('რომელ დღეებსა და საათებში გაქვს თავისუფალი დრო?', 'Which days and times do you have free?')
    : one && pack ? P > 1 ? L(`შეგვიძლია ${ON[days[0] - 1]} დავიწყოთ?`, `Could we start on ${d[0]}?`) : L(`შემიძლია ${ON[days[0] - 1]} დავიწყო?`, `Could I start on ${d[0]}?`)
    : one ? L('რომელ საათზე გცალია?', 'What time are you free?') : L('რომელ დღეს და რომელ საათზე გცალია?', 'Which day and time suit you?');
  return put(open, lines, ask);
};
