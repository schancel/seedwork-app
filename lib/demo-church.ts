import type { Church, Lesson, Seed, Voice } from "./domain";
import { TOPICS } from "./topics";

const DAY = 86400000;

const LINES: Record<string, string[]> = {
  water: [
    "The tap in Glen View ran brown again this morning.",
    "We boil the water and it still tastes of soil.",
    "My children drank from the tap and were up all night.",
    "The bucket we stored yesterday has a film on top.",
    "Highfield has had dirty water for three weeks.",
    "I bought bottled water for the baby and skipped a meal.",
    "The nurse said not to drink it, but the tap is all we have.",
    "Warren Park water smells of metal.",
    "We let it stand in a drum and the mud settles.",
    "Epworth neighbours are sharing one clearer drum.",
    "I am afraid to cook sadza with this water.",
    "The clinic told us the water is not treated.",
    "Budiriro taps coughed out sand.",
    "An elder on our street only drinks if it is boiled twice.",
    "We have no chlorine tablets left.",
    "The water looks clear today and I still do not trust it.",
    "Kuwadzana children were sent home from school with stomach pain.",
    "I kept a jug so someone can see the colour.",
    "Mabvuku has had the same brown water since the rains.",
    "We queue at a house whose tank is also running low.",
    "They say the treatment chemicals are short, and our taps show it.",
    "Please count how many homes on this road are boiling water.",
  ],
  sewage: [
    "Sewage is running down the lane behind the shops.",
    "The smell reaches the house by midday.",
    "Children step over it on the way to school.",
    "The river by the ground is grey and slow.",
    "A burst pipe has been open since Monday.",
    "We closed the window and it still comes in.",
    "The drain in Glen Norah overflowed into the yard.",
    "I saw waste in the stream where boys fish.",
    "The truck came, looked, and left.",
    "Our street floods with dirty water when it rains.",
    "The smell is worst at the corner near the church.",
    "An old man slipped where the sewage crosses the path.",
    "We have stopped letting the children play outside.",
    "The Mukuvisi side of the suburb smells of waste.",
    "I can show you the exact manhole.",
    "This has been the same every rainy season.",
  ],
  ambulance: [
    "We called for an ambulance and none came.",
    "My uncle was taken in a neighbour’s car.",
    "The hospital said the ambulance is not on the road.",
    "A night emergency means we find our own transport.",
    "The clinic told us to arrange a lift.",
    "We waited two hours and then hired a car we cannot afford.",
    "There is no ambulance at the local hospital this week.",
    "A woman in labour left in a kombi.",
    "They asked which suburb and then said the vehicle is down.",
    "I keep taxi money aside because I do not expect an ambulance.",
    "The last time we called, they said only a few are working.",
    "Night emergencies on our road start on foot to the main street.",
    "The hospital gate told us to come by ourselves.",
    "How does a house without a car get there?",
  ],
  medicine: [
    "The clinic had no pain tablets for my child.",
    "Blood pressure medicine has been missing for weeks.",
    "They wrote a note and sent us to a pharmacy.",
    "The cupboard behind the counter was empty.",
    "Antibiotics were finished before noon.",
    "I left with advice and nothing in my hand.",
    "The nurse was kind and could not fill the gap.",
    "Diabetes tablets are not there again.",
    "We were told to come back after a delivery with no date.",
    "Iron tablets for pregnancy are out.",
    "Four of us from one street were turned away for the same drug.",
    "The pharmacy price is more than the week’s food.",
    "The missing list was written on a paper at the counter.",
    "An elder is splitting tablets to make them last.",
    "The clinic is open. The medicine is not.",
    "Please do not blame the nurses. The stock is not there.",
  ],
  wetlands: [
    "The vlei where we used to see birds is being marked for houses.",
    "People say the wetland was sold.",
    "Water gathers there when it rains, and they are filling it.",
    "Monavale is not the only vlei under pressure.",
    "We heard a development was approved and then appealed.",
    "If the wetland goes, the floods come into the houses.",
    "Children knew that ground as open green.",
    "Trucks brought soil onto the vlei last week.",
    "I do not understand how a protected wetland can be built on.",
    "The frogs are gone from the corner we walked.",
    "Neighbours are asking who gave permission.",
    "Please keep this as a place that holds water.",
  ],
  power: [
    "The power has been off since yesterday afternoon.",
    "We could not keep the food and it turned.",
    "The clinic and the homes on this line go dark together.",
    "The cut came during the children’s study time.",
    "We have had three long cuts this week.",
  ],
  refuse: [
    "The refuse has not been collected for two weeks.",
    "Bags are piled at the corner and the dogs have opened them.",
    "The lane behind the flats smells of rubbish.",
    "Children walk past the heap on the way to school.",
    "We burned some of it and the smoke filled the house.",
    "The collection truck skipped our street again.",
    "A dump is growing beside the shops.",
    "Please ask when the refuse round will come back.",
  ],
  roads: [
    "The pothole by the shops can swallow a wheel.",
    "A car cannot reach the clinic when it rains.",
    "Kombi drivers refuse the street after dark.",
    "We carried someone around the broken stretch.",
    "The hole has been open since the last rains.",
  ],
};

const TAKE: Record<string, number> = {
  water: 8,
  sewage: 8,
  ambulance: 8,
  medicine: 12,
  wetlands: 7,
  power: 4,
  refuse: 8,
  roads: 5,
};

/** Weeks ago for each kept voice, so medicine clears 10 voices and 5 weeks. */
const WEEKS: Record<string, number[]> = {
  water: [10, 8, 6, 4, 3, 2, 1, 0],
  sewage: [12, 9, 7, 5, 4, 2, 1, 0],
  ambulance: [11, 8, 6, 4, 3, 2, 1, 0],
  medicine: [12, 11, 9, 8, 6, 6, 4, 3, 2, 2, 1, 0],
  wetlands: [9, 7, 5, 4, 2, 2, 0],
  power: [8, 5, 2, 0],
  refuse: [6, 5, 4, 3, 2, 1, 1, 0],
  roads: [8, 6, 3, 1, 0],
};

const WHERE: Record<string, string> = {
  water: "Glen View tap",
  sewage: "Lane behind the shops",
  ambulance: "Local hospital gate",
  medicine: "Clinic counter",
  wetlands: "The vlei edge",
  refuse: "Corner heap",
};

const PHOTOS: Record<string, string> = {
  water: "/demo/water.svg",
  sewage: "/demo/sewage.svg",
  ambulance: "/demo/ambulance.svg",
  medicine: "/demo/clinic.svg",
  wetlands: "/demo/wetland.svg",
};

function voices(now: number): Voice[] {
  const rows: Voice[] = [];
  for (const [topicId, lines] of Object.entries(LINES)) {
    const keep = TAKE[topicId] ?? lines.length;
    const weeks = WEEKS[topicId] ?? [];
    lines.slice(0, keep).forEach((text, index) => {
      const weeksAgo = weeks[index] ?? index;
      rows.push({
        id: `v-${topicId}-${index + 1}`,
        text,
        topicId,
        photo: index % 4 === 0 ? PHOTOS[topicId] : undefined,
        where: index % 4 === 0 ? WHERE[topicId] : undefined,
        when: index % 4 === 0 ? `${weeksAgo} weeks ago` : undefined,
        createdAt: now - weeksAgo * 7 * DAY - index * 3600000,
      });
    });
  }
  return rows.sort((a, b) => b.createdAt - a.createdAt);
}

function entry(id: string, at: number, kind: Seed["history"][number]["kind"], text: string, outcome?: Lesson["outcome"]): Seed["history"][number] {
  return { id, at, kind, text, outcome };
}

function lessons(now: number): Lesson[] {
  return [
    { id: "lesson-1", tacticId: "community-meeting", seedId: "seed-sewage", outcome: "worked", note: "The walk named three open manholes.", summary: "A walk ended with a list.", createdAt: now - 40 * DAY },
    { id: "lesson-2", tacticId: "ward-meeting-request", seedId: "seed-sewage", outcome: "partly", note: "The office took the page and gave no date.", summary: "The office received the page.", createdAt: now - 20 * DAY },
    { id: "lesson-3", tacticId: "record-the-dates", seedId: "seed-ambulance", outcome: "worked", note: "Four calls, no ambulance.", summary: "The calls were written down.", createdAt: now - 14 * DAY },
    { id: "lesson-4", tacticId: "written-request", seedId: "seed-clinic", outcome: "worked", note: "Iron tablets came back.", summary: "The letter was followed by a restock.", createdAt: now - 50 * DAY },
  ];
}

export function buildDemoChurch(now = Date.now()): Church {
  const seeds: Seed[] = [
    {
      id: "seed-sewage",
      topicId: "sewage",
      name: "The Mukuvisi line",
      summary: "Sewage is reaching the streets and the river.",
      winLine: "Council fixes the Mukuvisi sewage line.",
      stage: "plant",
      need: "hands",
      action: {
        tacticId: "ward-meeting-request",
        text: "Take the manhole list to the ward office.",
        draft: "Hills Community Church is taking a short list of open manholes to the ward office.",
      },
      helpers: [
        { id: "h1", nickname: "Mai Rudo", kind: "help", createdAt: now - 30 * DAY },
        { id: "h2", nickname: "Farai", kind: "help", createdAt: now - 20 * DAY },
        { id: "h3", nickname: "Chipo", kind: "help", createdAt: now - 10 * DAY },
      ],
      history: [
        entry("hs1", now - 70 * DAY, "planted", "Planted. Harvest looks like: Council fixes the Mukuvisi sewage line."),
        entry("hs2", now - 40 * DAY, "step", "Walked the worst lane and listed three manholes.", "worked"),
        entry("hs3", now - 20 * DAY, "step", "The ward office took the page and named no date.", "partly"),
      ],
      createdAt: now - 70 * DAY,
    },
    {
      id: "seed-ambulance",
      topicId: "ambulance",
      name: "A car when we call",
      summary: "Night emergencies are leaving in neighbours’ cars.",
      winLine: "A working ambulance answers this suburb.",
      stage: "sprout",
      need: "hands",
      action: {
        tacticId: "record-the-dates",
        text: "Write down each call that went unanswered.",
        draft: "If you called for an ambulance and none came, tell Pastor Tendai the date.",
      },
      helpers: [
        { id: "ha1", nickname: "Tendai", kind: "help", createdAt: now - 18 * DAY },
        { id: "ha2", nickname: "Nyasha", kind: "help", createdAt: now - 9 * DAY },
      ],
      history: [
        entry("ha-p", now - 45 * DAY, "planted", "Planted. Harvest looks like: a working ambulance answers this suburb."),
        entry("ha-s", now - 14 * DAY, "step", "Four unanswered calls were written down.", "worked"),
      ],
      createdAt: now - 45 * DAY,
    },
    {
      id: "seed-water",
      topicId: "water",
      name: "Clean water for our homes",
      summary: "Dirty, untreated water is reaching the taps.",
      winLine: "Taps run clear for a full month.",
      stage: "seed",
      need: "voice",
      helpers: [{ id: "hw1", nickname: "Tariro", kind: "help", createdAt: now - 6 * DAY }],
      history: [entry("hw-p", now - 10 * DAY, "planted", "Planted. Harvest looks like: taps run clear for a full month.")],
      createdAt: now - 10 * DAY,
    },
    {
      id: "seed-roads",
      topicId: "roads",
      name: "The road to the clinic",
      summary: "The broken stretch is waiting out the rains.",
      winLine: "A car can reach the clinic after rain.",
      stage: "sprout",
      need: "hands",
      fallowUntil: now + 14 * DAY,
      fallowNote: "Waiting for the rains to pass.",
      helpers: [],
      history: [
        entry("hr-p", now - 30 * DAY, "planted", "Planted."),
        entry("hr-f", now - 2 * DAY, "fallow", "Resting until the rains pass."),
      ],
      createdAt: now - 30 * DAY,
    },
    {
      id: "seed-borehole",
      topicId: "water",
      name: "The corner borehole",
      summary: "The pump failed and the queue moved to a dirty tap.",
      winLine: "The borehole pump works again.",
      stage: "harvest",
      need: "hands",
      story: "A small delegation visited the office. The pump was repaired the next week.",
      helpers: [],
      history: [
        entry("hb-p", now - 100 * DAY, "planted", "Planted."),
        entry("hb-s", now - 80 * DAY, "step", "Three people visited the office with the dates.", "worked"),
        entry("hb-h", now - 70 * DAY, "harvest", "The borehole pump was repaired after the delegation."),
      ],
      createdAt: now - 100 * DAY,
    },
    {
      id: "seed-clinic",
      topicId: "medicine",
      name: "Iron tablets at the clinic",
      summary: "A letter named what the cupboard was missing.",
      winLine: "The named medicines are back on the shelf.",
      stage: "harvest",
      need: "hands",
      story: "A letter named three missing medicines. The clinic restocked iron tablets.",
      helpers: [],
      history: [
        entry("hc-p", now - 90 * DAY, "planted", "Planted."),
        entry("hc-s", now - 60 * DAY, "step", "The letter was handed to the nurse in charge.", "worked"),
        entry("hc-h", now - 50 * DAY, "harvest", "Iron tablets were back after the letter."),
      ],
      createdAt: now - 90 * DAY,
    },
  ];
  return {
    id: "hills",
    name: "Hills Community Church",
    pastorName: "Pastor Tendai",
    suburb: "a high-density suburb of Harare",
    pubkey: "",
    demo: true,
    topics: TOPICS,
    voices: voices(now),
    seeds,
    lessons: lessons(now),
  };
}

export function voiceTotal(): number {
  return Object.values(LINES).reduce((sum, lines) => sum + lines.length, 0);
}
