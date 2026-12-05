// DRAFT: machine-drafted, needs native-speaker review before real use (docs/i18n/README.md).
import type { Seed } from "./domain";

/*
 * Stored text in chiShona and isiNdebele (round 4, L8; cause F). The demo's seed names, harvest
 * goals and step notes, and the brain's facts, are stored in English. They are shown in the
 * reader's language through `storedText`, keyed by the English: an exact line, or a line with a
 * place in it ("Budiriro sewer burst"). Text a pastor typed has no entry and is shown as written.
 *
 * Every screen gets the church through lib/use-church, which runs `localSeeds` over it, and the
 * facts through `toolboxFor(…, locale)`. test/r4-guards.test.ts fails when a demo name, goal or
 * note, or a facts line, has no entry here.
 */

type Local = { sn: string; nd: string };

/** Exact lines: the brain's facts and the demo's step notes. */
export const STORED_LINES: Record<string, Local> = {
  /* Facts (lib/facts.ts TOOLBOX) */
  "The Constitution, section 77, promises safe, clean, potable water.": {
    sn: "Bumbiro, chikamu 77, rinovimbisa mvura yakachengeteka, yakachena, inonwika.",
    nd: "UMthethosisekelo, isigaba 77, uthembisa amanzi aphephileyo, ahlanzekileyo, anathekayo.",
  },
  "The City of Harare treats and supplies municipal water.": {
    sn: "Kanzuru yeGuta reHarare inochenesa nekupa mvura yeguta.",
    nd: "IDolobho leHarare lihlanza njalo linike amanzi edolobho.",
  },
  "The Ministry of Health and Child Care is the office for whether drinking water is safe.": {
    sn: "Bazi rezveUtano nekuchengetwa kweVana ndiro hofisi inoona kuti mvura yekunwa yakachengeteka here.",
    nd: "UMnyango wezeMpilakahle lokunakekelwa kwaBantwana yilo ihovisi elikhangela ukuthi amanzi okunatha aphephile yini.",
  },
  "Harare needs about US$2.3–2.7 million a month for water-treatment chemicals.": {
    sn: "Harare inoda anenge US$2.3–2.7 miriyoni pamwedzi yemishonga yekuchenesa mvura.",
    nd: "IHarare idinga okungaba yi-US$2.3–2.7 yezigidi ngenyanga yamakhemikhali okuhlanza amanzi.",
  },
  "Councils are expected to carry wastewater away from homes and streets.": {
    sn: "Makanzuru anotarisirwa kubvisa mvura yetsvina pamisha nemumigwagwa.",
    nd: "Amakhansili kulindeleke ukuthi asuse amanzi angcolileyo emizini lemigwaqweni.",
  },
  "The City of Harare runs the sewers and the treatment works.": {
    sn: "Kanzuru yeGuta reHarare ndiyo inotungamira pombi dzetsvina nenzvimbo dzekuchenesa.",
    nd: "IDolobho leHarare liphethe amapayipi endle lezindawo zokuhlanza.",
  },
  "About 80 million litres a day of raw sewage has been reaching the Mukuvisi, for about 15 years.": {
    sn: "Anenge marita 80 miriyoni pazuva etsvina isina kucheneswa anga achisvika muMukuvisi, kwemakore anenge 15.",
    nd: "Okungaba ngamalitha ayizigidi ezingu-80 ngelanga endle engahlanzwanga abesefika eMukuvisi, okweminyaka engaba ngu-15.",
  },
  "A public hospital is expected to help people reach care in an emergency.": {
    sn: "Chipatara cheveruzhinji chinotarisirwa kubatsira vanhu kuwana rubatsiro panguva yenjodzi.",
    nd: "Isibhedlela sikahulumende kulindeleke ukuthi sincede abantu ukuthola usizo ngesikhathi sohlupho.",
  },
  "The City of Harare is responsible for the council ambulance service.": {
    sn: "Kanzuru yeGuta reHarare ndiyo ine basa rekupa amburenzi dzekanzuru.",
    nd: "IDolobho leHarare lilomlandu wenkonzo yama-ambulensi ekhansili.",
  },
  "Only 4 of 32 required council ambulances were working.": {
    sn: "Amburenzi 4 chete pa32 dzinodiwa dzekanzuru ndidzo dzaishanda.",
    nd: "Ama-ambulensi angu-4 kuphela kwangu-32 adingekayo ekhansili ayesebenza.",
  },
  "Public clinics are expected to stock essential primary-care medicines and to say when they cannot.": {
    sn: "Makiriniki everuzhinji anotarisirwa kuva nemishonga inokosha yekurapa kwekutanga uye kutaura kana asingakwanisi.",
    nd: "Amakliniki kahulumende kulindeleke ukuthi abe lemithi eqakathekileyo yokwelapha kokuqala njalo atshele nxa engelakho.",
  },
  "The nurse in charge and the district health office know what was ordered.": {
    sn: "Mukoti mukuru nehofisi yezveutano yedunhu vanoziva zvakaodhwa.",
    nd: "Umongikazi ophetheyo lehovisi lezempilakahle lesigaba bayakwazi okwa-odwayo.",
  },
  "NatPharm buys and distributes public medicines.": {
    sn: "NatPharm inotenga nekugovera mishonga yeveruzhinji.",
    nd: "INatPharm ithenga njalo isabalalise imithi kahulumende.",
  },
  "Essential medicine availability was about 50%.": {
    sn: "Mishonga inokosha yaiwanikwa painenge 50%.",
    nd: "Imithi eqakathekileyo yayitholakala ngokungaba ngu-50%.",
  },
  "NatPharm needed about US$47 million and had about US$6 million.": {
    sn: "NatPharm yaida anenge US$47 miriyoni asi yaiva neanenge US$6 miriyoni.",
    nd: "INatPharm yayidinga okungaba yi-US$47 yezigidi kodwa yayilokungaba yi-US$6 yezigidi.",
  },
  "Monavale Vlei is one of Zimbabwe’s seven Ramsar wetland sites.": {
    sn: "Monavale Vlei ndeimwe yenzvimbo nomwe dzemakura eRamsar muZimbabwe.",
    nd: "IMonavale Vlei ngenye yezindawo eziyisikhombisa zamaxhaphozi eRamsar eZimbabwe.",
  },
  "The Environmental Management Agency considers development on a wetland.": {
    sn: "Environmental Management Agency ndiyo inoongorora kuvakwa panzvimbo yemakura.",
    nd: "I-Environmental Management Agency iyacubungula ukwakhiwa exhaphozini.",
  },
  "The City of Harare decides local planning permission.": {
    sn: "Kanzuru yeGuta reHarare ndiyo inopa mvumo yekuronga kwenzvimbo.",
    nd: "IDolobho leHarare liyo elinquma imvumo yokuhlela kwendawo.",
  },
  "The Save Monavale Vlei Campaign appealed an EMA development approval.": {
    sn: "Save Monavale Vlei Campaign yakakwidza nyaya yemvumo yekuvaka yakapihwa neEMA.",
    nd: "I-Save Monavale Vlei Campaign yadlulisela phambili imvumo yokwakha eyanikwa yi-EMA.",
  },
  "Households can report a cut and ask which fault is known.": {
    sn: "Mhuri dzinokwanisa kumhan'ara kudimburwa kwemagetsi uye kubvunza kuti kuparara kupi kunozivikanwa.",
    nd: "Imizi ingabika ukuqunywa kukagesi njalo ibuze ukuthi yikuphi ukonakala okwaziwayo.",
  },
  "The power utility is the office for a line that is down.": {
    sn: "Kambani yemagetsi ndiyo hofisi yetambo yawira pasi.",
    nd: "Inkampani kagesi yilo ihovisi lentambo ewileyo.",
  },
  "Households can ask the City of Harare when refuse will be collected.": {
    sn: "Mhuri dzinokwanisa kubvunza Kanzuru yeGuta reHarare kuti marara achatorwa riini.",
    nd: "Imizi ingabuza iDolobho leHarare ukuthi izibi zizathathwa nini.",
  },
  "The City of Harare runs household refuse collection.": {
    sn: "Kanzuru yeGuta reHarare ndiyo inotora marara emisha.",
    nd: "IDolobho leHarare liphethe ukuthathwa kwezibi zemizi.",
  },
  "Residents can report a specific stretch that blocks the way to a clinic or school.": {
    sn: "Vagari vanokwanisa kumhan'ara chikamu chemugwagwa chinovhara nzira yekuenda kukiriniki kana kuchikoro.",
    nd: "Izakhamuzi zingabika ingxenye yomgwaqo evala indlela eya ekliniki kumbe esikolo.",
  },
  "The City of Harare maintains many neighbourhood roads.": {
    sn: "Kanzuru yeGuta reHarare ndiyo inochengetedza migwagwa mizhinji yemunharaunda.",
    nd: "IDolobho leHarare linakekela imigwaqo eminengi yezigaba.",
  },
  "Ask the office in charge what they are meant to provide.": {
    sn: "Bvunzai hofisi ine basa kuti inofanira kupa chii.",
    nd: "Buzani ihovisi eliphetheyo ukuthi kumele linike kuni.",
  },
  "Start with the local office that runs the service.": {
    sn: "Tangai nehofisi yepedyo inotungamira basa iri.",
    nd: "Qalani ngehovisi eliseduze eliphethe lumsebenzi.",
  },

  /* Demo step notes (the vendored history) */
  "They got a meeting or a sentence on paper. The harvest goal is not met. The problem is not fixed.": {
    sn: "Vakawana musangano kana mutsara pabepa. Chinangwa chekugadziriswa hachina kuzadzikiswa. Dambudziko harina kugadziriswa.",
    nd: "Bathola umhlangano kumbe umutsho ephepheni. Injongo yokulungiswa ayifinyelelwanga. Inkinga ayilungiswanga.",
  },
  "First voices heard, with their dates.": { sn: "Manzwi ekutanga anzwikwa, nemazuva awo.", nd: "Amazwi okuqala azwakele, losuku lwawo." },
  "The letter or the meeting did not move the fault. The seed stops short of harvest.": {
    sn: "Tsamba kana musangano hazvina kufambisa kugadziriswa. Mbeu inomira isati yasvika pakukohwa.",
    nd: "Incwadi kumbe umhlangano akuzange kuqhubekise ukulungiswa. Inhlanyelo ime ingakafiki ekuvuneni.",
  },
  "Notes were too thin, or people could not continue. Rested. Not a harvest.": {
    sn: "Zvinyorwa zvakanga zvishoma, kana vanhu vakatadza kuenderera. Zvazorora. Haisi goho.",
    nd: "Imibhalo yayimincane, kumbe abantu behluleka ukuqhubeka. Kuphumule. Akusikho ukuvuna.",
  },
  "No reply by the date asked. The pastor sent a follow-up letter and heard from more households.": {
    sn: "Hapana mhinduro pazuva rakakumbirwa. Mufundisi akatumira tsamba yechiyeuchidzo uye akanzwa kubva kumhuri dzakawanda.",
    nd: "Akulampendulo ngosuku olucelwayo. Umfundisi uthumele incwadi yesikhumbuzo njalo wezwa emizini eminengi.",
  },
  "People who raised it can see it.": { sn: "Vanhu vakazvitaura vanokwanisa kuzviona.", nd: "Abantu abakuphakamisayo bayakubona." },
  "Rested. The next push would have been noise. The file stayed.": {
    sn: "Zvazorora. Kusundidzira kunotevera kwaingava ruzha chete. Faira rakaramba riripo.",
    nd: "Kuphumule. Ukuqhubekela phambili okulandelayo kwakuzakuba ngumsindo nje. Ifayili yahlala ikhona.",
  },
};

/** Lines with a place in them: `{p}` is the suburb, kept as written. */
const PLACE_LINES: { en: RegExp; sn: string; nd: string }[] = [
  /* Demo seed names */
  { en: /^(.+) clinic road$/, sn: "Mugwagwa wekiriniki ku{p}", nd: "Umgwaqo wekliniki e{p}" },
  { en: /^(.+) tap days$/, sn: "Mazuva emvura yepombi ku{p}", nd: "Insuku zamanzi empompini e{p}" },
  { en: /^(.+) learner sent home$/, sn: "Mudzidzi akadzoserwa kumba ku{p}", nd: "Umfundi obuyiselwe ekhaya e{p}" },
  { en: /^(.+) refuse day$/, sn: "Zuva rekutorwa kwemarara ku{p}", nd: "Usuku lokuthathwa kwezibi e{p}" },
  { en: /^(.+) clinic shelf$/, sn: "Mishonga pasherufu yekiriniki ku{p}", nd: "Imithi eshelufini yekliniki e{p}" },
  { en: /^(.+) feeder faults$/, sn: "Kuparara kwetambo yemagetsi ku{p}", nd: "Ukonakala kwentambo kagesi e{p}" },
  { en: /^(.+) sewer burst$/, sn: "Pombi yetsvina yakaputika ku{p}", nd: "Ipayipi lendle eliqhekezekileyo e{p}" },
  { en: /^(.+) clinic transfer$/, sn: "Kuendeswa kubva kukiriniki ku{p}", nd: "Ukuthuthwa kusuka ekliniki e{p}" },
  /* Demo harvest goals */
  {
    en: /^The named road in (.+) is repaired and still passable after one rain\.$/,
    sn: "Mugwagwa wataurwa ku{p} wagadziriswa uye uchiri kufambika mushure memvura imwe.",
    nd: "Umgwaqo okhulunywayo e{p} ulungisiwe njalo usahambeka ngemva kwezulu elilodwa.",
  },
  {
    en: /^The (.+) taps run clear on the published days and keep doing so\. That street is not dry\.$/,
    sn: "Pombi dzeku{p} dzinobuda mvura yakachena pamazuva akaziviswa uye zvichienderera. Mugwagwa iwoyo hausi wakaoma.",
    nd: "Ompompi be{p} baphuma amanzi ahlanzekileyo ngensuku ezimenyezelweyo njalo kuqhubeke. Lowo mgwaqo awomanga.",
  },
  {
    en: /^The learner in (.+) is back in class for the rest of the term and is not sent home over the levy\.$/,
    sn: "Mudzidzi ku{p} adzokera mukirasi kwenguva yasara yetemu uye haadzoserwi kumba nekuda kwemari yechikoro.",
    nd: "Umfundi e{p} usebuyele ekilasini isikhathi esiseleyo setemu njalo kabuyiselwa ekhaya ngenxa yemali yesikolo.",
  },
  {
    en: /^The paid collection day in (.+) happens every week and the corner pile is gone\.$/,
    sn: "Zuva rekutora marara rakabhadharwa ku{p} rinoitika vhiki yega yega uye murwi wepakona wabviswa.",
    nd: "Usuku lokuthatha izibi olubhadalelweyo e{p} lwenzakala iviki ngeviki njalo inqwaba esekhoneni isisusiwe.",
  },
  {
    en: /^The named essential medicine is on the shelf at the (.+) clinic and is still there on a second check\.$/,
    sn: "Mushonga unokosha wataurwa uri pasherufu pakiriniki yeku{p} uye uchiripo pakuongorora kwechipiri.",
    nd: "Umuthi oqakathekileyo okhulunywayo useshelufini ekliniki e{p} njalo usekhona ekuhloleni kwesibili.",
  },
  {
    en: /^The (.+) feeder is repaired\. Those houses stay on through the evening\.$/,
    sn: "Tambo yemagetsi yeku{p} yagadziriswa. Dzimba idzodzo dzinoramba dziine magetsi manheru ese.",
    nd: "Intambo kagesi e{p} ilungisiwe. Leyo mizi ihlala ilogesi kusihlwa konke.",
  },
  {
    en: /^The broken sewer line in (.+) is repaired and stays dry for two weeks, including after rain\.$/,
    sn: "Pombi yetsvina yakaputika ku{p} yagadziriswa uye inoramba yakaoma kwemavhiki maviri, kunyange mushure memvura.",
    nd: "Ipayipi lendle elidabukileyo e{p} lilungisiwe njalo lihlala lomile okweviki ezimbili, langemva kwezulu.",
  },
  {
    en: /^A council ambulance can take a patient from the (.+) clinic\. Families are not left to find a kombi\.$/,
    sn: "Amburenzi yekanzuru inokwanisa kutakura murwere kubva kukiriniki yeku{p}. Mhuri hadzisiyiwe dzichitsvaga kombi.",
    nd: "I-ambulensi yekhansili iyakwazi ukuthatha isiguli ekliniki e{p}. Imuli azitshiywa zidinga ikhombi.",
  },
  /* Demo step notes with a place */
  {
    en: /^Neighbours checked (.+)\. The harvest goal is met\. The problem is fixed, not only promised\.$/,
    sn: "Vavakidzani vakaongorora ku{p}. Chinangwa chekugadziriswa chazadzikiswa. Dambudziko ragadziriswa, kwete kungovimbiswa chete.",
    nd: "Omakhelwane bahlola e{p}. Injongo yokulungiswa ifinyelelwe. Inkinga ilungisiwe, hatshi ukuthenjiswa kuphela.",
  },
];

/** "· 2nd round" after a seed name, the demo's second push on the same work. */
const ROUND = /^(.+) · 2nd round$/;
const ROUND_LOCAL: Local = { sn: " · kechipiri", nd: " · okwesibili" };

/** Stored English in the reader's language when it is known; otherwise as written. */
export function storedText(text: string, locale: string): string {
  if (locale !== "sn" && locale !== "nd") return text;
  const exact = STORED_LINES[text.trim()];
  if (exact) return exact[locale];
  const round = ROUND.exec(text);
  if (round) {
    const head = storedText(round[1], locale);
    return head === round[1] ? text : `${head}${ROUND_LOCAL[locale]}`;
  }
  for (const line of PLACE_LINES) {
    const match = line.en.exec(text.trim());
    if (match) return line[locale].replace("{p}", match[1]);
  }
  return text;
}

/** True when `storedText` has this line in both languages. */
export function hasStoredText(text: string): boolean {
  return storedText(text, "sn") !== text && storedText(text, "nd") !== text;
}

type LocalSeed = Pick<Seed, "name"> & Partial<Pick<Seed, "winLine" | "story" | "fallowNote" | "goal" | "milestones">>;

/** A seed's stored text in the reader's language: name, goal, story, rest note and step notes. */
export function localSeed<S extends LocalSeed>(seed: S, locale: string): S {
  if (locale !== "sn" && locale !== "nd") return seed;
  const text = (value: string | undefined) => (value ? storedText(value, locale) : value);
  return {
    ...seed,
    name: storedText(seed.name, locale),
    ...(seed.winLine !== undefined ? { winLine: text(seed.winLine) } : {}),
    ...(seed.story ? { story: text(seed.story) } : {}),
    ...(seed.fallowNote ? { fallowNote: text(seed.fallowNote) } : {}),
    ...(seed.goal ? { goal: { ...seed.goal, line: text(seed.goal.line) ?? seed.goal.line } } : {}),
    ...(seed.milestones ? { milestones: seed.milestones.map((item) => (item.note ? { ...item, note: text(item.note) } : item)) } : {}),
  };
}

/** Every seed in a church or a neighbour view, in the reader's language. lib/use-church runs this for every screen. */
export function localSeeds<D extends { seeds: readonly object[] }>(doc: D, locale: string): D {
  if (locale !== "sn" && locale !== "nd") return doc;
  return { ...doc, seeds: doc.seeds.map((seed) => localSeed(seed as LocalSeed, locale)) };
}
