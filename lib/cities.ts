/**
 * Sri Lanka's towns, grouped by the 25 districts. One source of truth for the
 * onboarding/settings picker, the /explore filter and the shop pages.
 *
 * Shops store the stable `key` (e.g. "kandy"): filters are an indexed equality
 * match, and every page shows the name in its own language. Keep the data as
 * compact tuples: this file ships to the two dashboard forms (~5 KB gzipped);
 * public pages only use it on the server.
 *
 * Format: [key, English, Sinhala]. Keys are URL-safe slugs and never change.
 */

export type DistrictKey = (typeof DISTRICTS)[number]["key"];
export type Lang = "en" | "si";

type CityTuple = readonly [key: string, en: string, si: string];

export const DISTRICTS = [
  { key: "colombo", en: "Colombo", si: "කොළඹ" },
  { key: "gampaha", en: "Gampaha", si: "ගම්පහ" },
  { key: "kalutara", en: "Kalutara", si: "කළුතර" },
  { key: "kandy", en: "Kandy", si: "මහනුවර" },
  { key: "matale", en: "Matale", si: "මාතලේ" },
  { key: "nuwara-eliya", en: "Nuwara Eliya", si: "නුවරඑළිය" },
  { key: "galle", en: "Galle", si: "ගාල්ල" },
  { key: "matara", en: "Matara", si: "මාතර" },
  { key: "hambantota", en: "Hambantota", si: "හම්බන්තොට" },
  { key: "jaffna", en: "Jaffna", si: "යාපනය" },
  { key: "kilinochchi", en: "Kilinochchi", si: "කිලිනොච්චිය" },
  { key: "mannar", en: "Mannar", si: "මන්නාරම" },
  { key: "vavuniya", en: "Vavuniya", si: "වවුනියාව" },
  { key: "mullaitivu", en: "Mullaitivu", si: "මුලතිව්" },
  { key: "batticaloa", en: "Batticaloa", si: "මඩකලපුව" },
  { key: "ampara", en: "Ampara", si: "අම්පාර" },
  { key: "trincomalee", en: "Trincomalee", si: "ත්‍රිකුණාමලය" },
  { key: "kurunegala", en: "Kurunegala", si: "කුරුණෑගල" },
  { key: "puttalam", en: "Puttalam", si: "පුත්තලම" },
  { key: "anuradhapura", en: "Anuradhapura", si: "අනුරාධපුරය" },
  { key: "polonnaruwa", en: "Polonnaruwa", si: "පොළොන්නරුව" },
  { key: "badulla", en: "Badulla", si: "බදුල්ල" },
  { key: "monaragala", en: "Monaragala", si: "මොනරාගල" },
  { key: "ratnapura", en: "Ratnapura", si: "රත්නපුර" },
  { key: "kegalle", en: "Kegalle", si: "කෑගල්ල" },
] as const;

/** Towns per district (the district's main town first, then alphabetical). */
const TOWNS: Record<DistrictKey, readonly CityTuple[]> = {
  colombo: [
    ["colombo", "Colombo", "කොළඹ"],
    ["angoda", "Angoda", "අංගොඩ"],
    ["athurugiriya", "Athurugiriya", "අතුරුගිරිය"],
    ["avissawella", "Avissawella", "අවිස්සාවේල්ල"],
    ["battaramulla", "Battaramulla", "බත්තරමුල්ල"],
    ["boralesgamuwa", "Boralesgamuwa", "බොරලැස්ගමුව"],
    ["dehiwala", "Dehiwala", "දෙහිවල"],
    ["hanwella", "Hanwella", "හංවැල්ල"],
    ["homagama", "Homagama", "හෝමාගම"],
    ["kaduwela", "Kaduwela", "කඩුවෙල"],
    ["kesbewa", "Kesbewa", "කැස්බෑව"],
    ["kohuwala", "Kohuwala", "කොහුවල"],
    ["kolonnawa", "Kolonnawa", "කොලොන්නාව"],
    ["kottawa", "Kottawa", "කොට්ටාව"],
    ["kotte", "Sri Jayawardenepura Kotte", "ශ්‍රී ජයවර්ධනපුර කෝට්ටේ"],
    ["maharagama", "Maharagama", "මහරගම"],
    ["malabe", "Malabe", "මාලබේ"],
    ["moratuwa", "Moratuwa", "මොරටුව"],
    ["mount-lavinia", "Mount Lavinia", "ගල්කිස්ස"],
    ["nawala", "Nawala", "නාවල"],
    ["nugegoda", "Nugegoda", "නුගේගොඩ"],
    ["padukka", "Padukka", "පාදුක්ක"],
    ["pannipitiya", "Pannipitiya", "පන්නිපිටිය"],
    ["piliyandala", "Piliyandala", "පිළියන්දල"],
    ["rajagiriya", "Rajagiriya", "රාජගිරිය"],
    ["ratmalana", "Ratmalana", "රත්මලාන"],
    ["talawatugoda", "Talawatugoda", "තලවතුගොඩ"],
    ["wellampitiya", "Wellampitiya", "වැල්ලම්පිටිය"],
  ],
  gampaha: [
    ["gampaha", "Gampaha", "ගම්පහ"],
    ["attanagalla", "Attanagalla", "අත්තනගල්ල"],
    ["biyagama", "Biyagama", "බියගම"],
    ["delgoda", "Delgoda", "දෙල්ගොඩ"],
    ["divulapitiya", "Divulapitiya", "දිවුලපිටිය"],
    ["dompe", "Dompe", "දොම්පේ"],
    ["ganemulla", "Ganemulla", "ගණේමුල්ල"],
    ["ja-ela", "Ja-Ela", "ජා-ඇල"],
    ["kadawatha", "Kadawatha", "කඩවත"],
    ["kandana", "Kandana", "කඳාන"],
    ["katunayake", "Katunayake", "කටුනායක"],
    ["kelaniya", "Kelaniya", "කැලණිය"],
    ["kiribathgoda", "Kiribathgoda", "කිරිබත්ගොඩ"],
    ["kirindiwela", "Kirindiwela", "කිරිඳිවැල"],
    ["minuwangoda", "Minuwangoda", "මිනුවන්ගොඩ"],
    ["mirigama", "Mirigama", "මීරිගම"],
    ["negombo", "Negombo", "මීගමුව"],
    ["nittambuwa", "Nittambuwa", "නිට්ටඹුව"],
    ["ragama", "Ragama", "රාගම"],
    ["seeduwa", "Seeduwa", "සීදූව"],
    ["veyangoda", "Veyangoda", "වේයන්ගොඩ"],
    ["wattala", "Wattala", "වත්තල"],
    ["yakkala", "Yakkala", "යක්කල"],
  ],
  kalutara: [
    ["kalutara", "Kalutara", "කළුතර"],
    ["agalawatta", "Agalawatta", "අගලවත්ත"],
    ["aluthgama", "Aluthgama", "අළුත්ගම"],
    ["bandaragama", "Bandaragama", "බණ්ඩාරගම"],
    ["beruwala", "Beruwala", "බේරුවල"],
    ["bulathsinhala", "Bulathsinhala", "බුලත්සිංහල"],
    ["horana", "Horana", "හොරණ"],
    ["ingiriya", "Ingiriya", "ඉංගිරිය"],
    ["matugama", "Matugama", "මතුගම"],
    ["millaniya", "Millaniya", "මිල්ලනිය"],
    ["panadura", "Panadura", "පානදුර"],
    ["wadduwa", "Wadduwa", "වාද්දුව"],
  ],
  kandy: [
    ["kandy", "Kandy", "මහනුවර"],
    ["akurana", "Akurana", "අකුරණ"],
    ["digana", "Digana", "දිගන"],
    ["gampola", "Gampola", "ගම්පොල"],
    ["galagedara", "Galagedara", "ගලගෙදර"],
    ["gelioya", "Gelioya", "ගෙලිඔය"],
    ["hatharaliyadda", "Hatharaliyadda", "හතරලියද්ද"],
    ["kadugannawa", "Kadugannawa", "කඩුගන්නාව"],
    ["katugastota", "Katugastota", "කටුගස්තොට"],
    ["kundasale", "Kundasale", "කුණ්ඩසාලේ"],
    ["nawalapitiya", "Nawalapitiya", "නාවලපිටිය"],
    ["peradeniya", "Peradeniya", "පේරාදෙණිය"],
    ["pilimathalawa", "Pilimathalawa", "පිළිමතලාව"],
    ["pujapitiya", "Pujapitiya", "පූජාපිටිය"],
    ["teldeniya", "Teldeniya", "තෙල්දෙණිය"],
    ["wattegama", "Wattegama", "වත්තේගම"],
  ],
  matale: [
    ["matale", "Matale", "මාතලේ"],
    ["dambulla", "Dambulla", "දඹුල්ල"],
    ["galewela", "Galewela", "ගලේවෙල"],
    ["naula", "Naula", "නාඋල"],
    ["palapathwela", "Palapathwela", "පලාපත්වෙල"],
    ["rattota", "Rattota", "රත්තොට"],
    ["sigiriya", "Sigiriya", "සීගිරිය"],
    ["ukuwela", "Ukuwela", "උකුවෙල"],
  ],
  "nuwara-eliya": [
    ["nuwara-eliya", "Nuwara Eliya", "නුවරඑළිය"],
    ["ginigathhena", "Ginigathhena", "ගිනිගත්හේන"],
    ["hanguranketha", "Hanguranketha", "හඟුරන්කෙත"],
    ["hatton", "Hatton", "හැටන්"],
    ["kotagala", "Kotagala", "කොටගල"],
    ["maskeliya", "Maskeliya", "මස්කෙළිය"],
    ["pundaluoya", "Pundaluoya", "පුණ්ඩලුඔය"],
    ["ragala", "Ragala", "රාගල"],
    ["talawakele", "Talawakele", "තලවාකැලේ"],
    ["walapane", "Walapane", "වලපනේ"],
  ],
  galle: [
    ["galle", "Galle", "ගාල්ල"],
    ["ahangama", "Ahangama", "අහංගම"],
    ["ambalangoda", "Ambalangoda", "අම්බලන්ගොඩ"],
    ["baddegama", "Baddegama", "බද්දේගම"],
    ["balapitiya", "Balapitiya", "බලපිටිය"],
    ["batapola", "Batapola", "බටපොල"],
    ["bentota", "Bentota", "බෙන්තොට"],
    ["elpitiya", "Elpitiya", "ඇල්පිටිය"],
    ["habaraduwa", "Habaraduwa", "හබරාදුව"],
    ["hikkaduwa", "Hikkaduwa", "හික්කඩුව"],
    ["imaduwa", "Imaduwa", "ඉමදුව"],
    ["karapitiya", "Karapitiya", "කරාපිටිය"],
    ["koggala", "Koggala", "කොග්ගල"],
    ["neluwa", "Neluwa", "නෙළුව"],
    ["udugama", "Udugama", "උඩුගම"],
    ["unawatuna", "Unawatuna", "උණවටුන"],
    ["yakkalamulla", "Yakkalamulla", "යක්කලමුල්ල"],
  ],
  matara: [
    ["matara", "Matara", "මාතර"],
    ["akuressa", "Akuressa", "අකුරැස්ස"],
    ["deniyaya", "Deniyaya", "දෙනියාය"],
    ["devinuwara", "Devinuwara", "දෙවිනුවර"],
    ["dikwella", "Dikwella", "දික්වැල්ල"],
    ["hakmana", "Hakmana", "හක්මණ"],
    ["kamburupitiya", "Kamburupitiya", "කඹුරුපිටිය"],
    ["kotapola", "Kotapola", "කොටපොල"],
    ["mirissa", "Mirissa", "මිරිස්ස"],
    ["morawaka", "Morawaka", "මොරවක"],
    ["weligama", "Weligama", "වැලිගම"],
  ],
  hambantota: [
    ["hambantota", "Hambantota", "හම්බන්තොට"],
    ["ambalantota", "Ambalantota", "අම්බලන්තොට"],
    ["angunakolapelessa", "Angunakolapelessa", "අඟුණකොළපැලැස්ස"],
    ["beliatta", "Beliatta", "බෙලිඅත්ත"],
    ["middeniya", "Middeniya", "මිද්දෙණිය"],
    ["sooriyawewa", "Sooriyawewa", "සූරියවැව"],
    ["tangalle", "Tangalle", "තංගල්ල"],
    ["tissamaharama", "Tissamaharama", "තිස්සමහාරාමය"],
    ["walasmulla", "Walasmulla", "වලස්මුල්ල"],
    ["weeraketiya", "Weeraketiya", "වීරකැටිය"],
  ],
  jaffna: [
    ["jaffna", "Jaffna", "යාපනය"],
    ["chavakachcheri", "Chavakachcheri", "චාවකච්චේරි"],
    ["chunnakam", "Chunnakam", "චුන්නාකම්"],
    ["kayts", "Kayts", "කයිට්ස්"],
    ["kodikamam", "Kodikamam", "කොඩිකාමම්"],
    ["kopay", "Kopay", "කෝපායි"],
    ["manipay", "Manipay", "මානිප්පායි"],
    ["nallur", "Nallur", "නල්ලූර්"],
    ["nelliady", "Nelliady", "නෙල්ලියඩි"],
    ["point-pedro", "Point Pedro", "පේදුරුතුඩුව"],
    ["tellippalai", "Tellippalai", "තෙල්ලිප්පලෛ"],
    ["velanai", "Velanai", "වේලණෛ"],
  ],
  kilinochchi: [
    ["kilinochchi", "Kilinochchi", "කිලිනොච්චිය"],
    ["pallai", "Pallai", "පලෛ"],
    ["paranthan", "Paranthan", "පරන්තන්"],
    ["poonakary", "Poonakary", "පූනකරි"],
  ],
  mannar: [
    ["mannar", "Mannar", "මන්නාරම"],
    ["madhu", "Madhu", "මඩු"],
    ["murunkan", "Murunkan", "මුරුන්කන්"],
    ["nanattan", "Nanattan", "නානාට්ටාන්"],
    ["pesalai", "Pesalai", "පේසාලෛ"],
  ],
  vavuniya: [
    ["vavuniya", "Vavuniya", "වවුනියාව"],
    ["cheddikulam", "Cheddikulam", "චෙට්ටිකුලම්"],
    ["nedunkeni", "Nedunkeni", "නෙඩුන්කේණි"],
    ["omanthai", "Omanthai", "ඕමන්තෛ"],
  ],
  mullaitivu: [
    ["mullaitivu", "Mullaitivu", "මුලතිව්"],
    ["mankulam", "Mankulam", "මාන්කුලම්"],
    ["oddusuddan", "Oddusuddan", "ඔඩ්ඩුසුඩාන්"],
    ["puthukkudiyiruppu", "Puthukkudiyiruppu", "පුතුක්කුඩියිරුප්පු"],
  ],
  batticaloa: [
    ["batticaloa", "Batticaloa", "මඩකලපුව"],
    ["chenkalady", "Chenkalady", "චෙන්කලඩි"],
    ["eravur", "Eravur", "ඒරාවූර්"],
    ["kaluwanchikudy", "Kaluwanchikudy", "කළුවාංචිකුඩි"],
    ["kattankudy", "Kattankudy", "කාත්තාන්කුඩි"],
    ["oddamavadi", "Oddamavadi", "ඔට්ටමාවඩි"],
    ["valaichchenai", "Valaichchenai", "වාළච්චේනෛ"],
  ],
  ampara: [
    ["ampara", "Ampara", "අම්පාර"],
    ["akkaraipattu", "Akkaraipattu", "අක්කරපත්තුව"],
    ["dehiattakandiya", "Dehiattakandiya", "දෙහිඅත්තකණ්ඩිය"],
    ["kalmunai", "Kalmunai", "කල්මුණේ"],
    ["mahaoya", "Mahaoya", "මහඔය"],
    ["nintavur", "Nintavur", "නින්දවූර්"],
    ["pottuvil", "Pottuvil", "පොතුවිල්"],
    ["sainthamaruthu", "Sainthamaruthu", "සායින්දමරුදු"],
    ["sammanthurai", "Sammanthurai", "සම්මාන්තුරේ"],
    ["uhana", "Uhana", "උහන"],
  ],
  trincomalee: [
    ["trincomalee", "Trincomalee", "ත්‍රිකුණාමලය"],
    ["kantale", "Kantale", "කන්තලේ"],
    ["kinniya", "Kinniya", "කින්නියා"],
    ["kuchchaveli", "Kuchchaveli", "කුච්චවේලි"],
    ["muttur", "Muttur", "මූතූර්"],
    ["nilaveli", "Nilaveli", "නිලාවැලි"],
    ["seruwila", "Seruwila", "සේරුවිල"],
  ],
  kurunegala: [
    ["kurunegala", "Kurunegala", "කුරුණෑගල"],
    ["alawwa", "Alawwa", "අලව්ව"],
    ["bingiriya", "Bingiriya", "බිංගිරිය"],
    ["galgamuwa", "Galgamuwa", "ගල්ගමුව"],
    ["giriulla", "Giriulla", "ගිරිඋල්ල"],
    ["hettipola", "Hettipola", "හෙට්ටිපොල"],
    ["ibbagamuwa", "Ibbagamuwa", "ඉබ්බාගමුව"],
    ["kuliyapitiya", "Kuliyapitiya", "කුලියාපිටිය"],
    ["mawathagama", "Mawathagama", "මාවතගම"],
    ["melsiripura", "Melsiripura", "මැල්සිරිපුර"],
    ["narammala", "Narammala", "නාරම්මල"],
    ["nikaweratiya", "Nikaweratiya", "නිකවැරටිය"],
    ["pannala", "Pannala", "පන්නල"],
    ["polgahawela", "Polgahawela", "පොල්ගහවෙල"],
    ["wariyapola", "Wariyapola", "වාරියපොල"],
  ],
  puttalam: [
    ["puttalam", "Puttalam", "පුත්තලම"],
    ["anamaduwa", "Anamaduwa", "ආණමඩුව"],
    ["chilaw", "Chilaw", "හලාවත"],
    ["dankotuwa", "Dankotuwa", "දංකොටුව"],
    ["kalpitiya", "Kalpitiya", "කල්පිටිය"],
    ["madampe", "Madampe", "මාදම්පේ"],
    ["marawila", "Marawila", "මාරවිල"],
    ["nattandiya", "Nattandiya", "නාත්තන්ඩිය"],
    ["wennappuwa", "Wennappuwa", "වෙන්නප්පුව"],
  ],
  anuradhapura: [
    ["anuradhapura", "Anuradhapura", "අනුරාධපුරය"],
    ["eppawala", "Eppawala", "එප්පාවල"],
    ["galenbindunuwewa", "Galenbindunuwewa", "ගලෙන්බිඳුණුවැව"],
    ["galnewa", "Galnewa", "ගල්නෑව"],
    ["horowpothana", "Horowpothana", "හොරොව්පොතාන"],
    ["kahatagasdigiliya", "Kahatagasdigiliya", "කහටගස්දිගිලිය"],
    ["kebithigollewa", "Kebithigollewa", "කැබිතිගොල්ලෑව"],
    ["kekirawa", "Kekirawa", "කැකිරාව"],
    ["medawachchiya", "Medawachchiya", "මැදවච්චිය"],
    ["mihintale", "Mihintale", "මිහින්තලේ"],
    ["nochchiyagama", "Nochchiyagama", "නොච්චියාගම"],
    ["talawa", "Talawa", "තලාව"],
    ["tambuttegama", "Tambuttegama", "තඹුත්තේගම"],
  ],
  polonnaruwa: [
    ["polonnaruwa", "Polonnaruwa", "පොළොන්නරුව"],
    ["aralaganwila", "Aralaganwila", "අරලගංවිල"],
    ["bakamuna", "Bakamuna", "බකමූණ"],
    ["hingurakgoda", "Hingurakgoda", "හිඟුරක්ගොඩ"],
    ["kaduruwela", "Kaduruwela", "කදුරුවෙල"],
    ["manampitiya", "Manampitiya", "මනම්පිටිය"],
    ["medirigiriya", "Medirigiriya", "මැදිරිගිරිය"],
    ["welikanda", "Welikanda", "වැලිකන්ද"],
  ],
  badulla: [
    ["badulla", "Badulla", "බදුල්ල"],
    ["bandarawela", "Bandarawela", "බණ්ඩාරවෙල"],
    ["diyatalawa", "Diyatalawa", "දියතලාව"],
    ["ella", "Ella", "ඇල්ල"],
    ["haldummulla", "Haldummulla", "හල්දුම්මුල්ල"],
    ["hali-ela", "Hali-Ela", "හාලිඇල"],
    ["haputale", "Haputale", "හපුතලේ"],
    ["mahiyanganaya", "Mahiyanganaya", "මහියංගනය"],
    ["passara", "Passara", "පස්සර"],
    ["welimada", "Welimada", "වැලිමඩ"],
  ],
  monaragala: [
    ["monaragala", "Monaragala", "මොනරාගල"],
    ["bibile", "Bibile", "බිබිල"],
    ["buttala", "Buttala", "බුත්තල"],
    ["kataragama", "Kataragama", "කතරගම"],
    ["medagama", "Medagama", "මැදගම"],
    ["siyambalanduwa", "Siyambalanduwa", "සියඹලාණ්ඩුව"],
    ["thanamalwila", "Thanamalwila", "තණමල්විල"],
    ["wellawaya", "Wellawaya", "වැල්ලවාය"],
  ],
  ratnapura: [
    ["ratnapura", "Ratnapura", "රත්නපුර"],
    ["balangoda", "Balangoda", "බලන්ගොඩ"],
    ["eheliyagoda", "Eheliyagoda", "ඇහැලියගොඩ"],
    ["embilipitiya", "Embilipitiya", "ඇඹිලිපිටිය"],
    ["godakawela", "Godakawela", "ගොඩකවෙල"],
    ["kahawatta", "Kahawatta", "කහවත්ත"],
    ["kalawana", "Kalawana", "කලවාන"],
    ["kuruwita", "Kuruwita", "කුරුවිට"],
    ["pelmadulla", "Pelmadulla", "පැල්මඩුල්ල"],
    ["rakwana", "Rakwana", "රක්වාන"],
  ],
  kegalle: [
    ["kegalle", "Kegalle", "කෑගල්ල"],
    ["aranayaka", "Aranayaka", "අරණායක"],
    ["dehiowita", "Dehiowita", "දෙහිඕවිට"],
    ["deraniyagala", "Deraniyagala", "දැරණියගල"],
    ["galigamuwa", "Galigamuwa", "ගලිගමුව"],
    ["kitulgala", "Kitulgala", "කිතුල්ගල"],
    ["mawanella", "Mawanella", "මාවනැල්ල"],
    ["rambukkana", "Rambukkana", "රඹුක්කන"],
    ["ruwanwella", "Ruwanwella", "රුවන්වැල්ල"],
    ["warakapola", "Warakapola", "වරකාපොල"],
    ["yatiyantota", "Yatiyantota", "යටියන්තොට"],
  ],
};

export type City = { key: string; en: string; si: string; district: DistrictKey };

/** Flat list, district order then as listed (used by the pickers). */
export const CITIES: readonly City[] = DISTRICTS.flatMap((d) => TOWNS[d.key].map(([key, en, si]) => ({ key, en, si, district: d.key })));

const BY_KEY = new Map(CITIES.map((c) => [c.key, c]));
/** lower-cased English and Sinhala names → key (for legacy free-text values and lenient lookups). */
const BY_NAME = new Map<string, string>();
for (const c of CITIES) {
  BY_NAME.set(c.en.toLowerCase(), c.key);
  BY_NAME.set(c.si, c.key);
}

export const isCityKey = (v: unknown): v is string => typeof v === "string" && BY_KEY.has(v);
export const cityByKey = (key: string | null | undefined) => (key ? BY_KEY.get(key) : undefined);

/** Display name in the page's language; "" when the key is unknown. */
export function cityName(key: string | null | undefined, lang: Lang = "en") {
  const c = cityByKey(key);
  return c ? c[lang] : "";
}

export function districtName(key: DistrictKey | string, lang: Lang = "en") {
  return DISTRICTS.find((d) => d.key === key)?.[lang] ?? "";
}

/** Best-effort key for a free-text town name ("Kandy", " kandy ", "මහනුවර") — used to migrate old shops. */
export function findCityKey(text: string | null | undefined): string | undefined {
  if (!text) return undefined;
  const t = text.trim();
  if (!t) return undefined;
  if (BY_KEY.has(t.toLowerCase())) return t.toLowerCase();
  return BY_NAME.get(t.toLowerCase()) ?? BY_NAME.get(t);
}

/** Towns grouped for a <select>: [{ district, cities }] in the page's language. */
export function cityGroups(lang: Lang = "en") {
  return DISTRICTS.map((d) => ({
    key: d.key,
    label: d[lang],
    cities: TOWNS[d.key].map(([key, en, si]) => ({ key, label: lang === "si" ? si : en })),
  }));
}
