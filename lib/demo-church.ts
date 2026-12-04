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
  roads: [
    "The pothole by the shops can swallow a wheel.",
    "A car cannot reach the clinic when it rains.",
    "Kombi drivers refuse the street after dark.",
    "We carried someone around the broken stretch.",
    "The hole has been open since the last rains.",
  ],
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
  let n = 0;
  for (const [topicId, lines] of Object.entries(LINES)) {
    lines.forEach((text, index) => {
      n += 1;
      rows.push({
        id: `v-${topicId}-${index + 1}`,
        text,
        topicId,
        photo: index % 5 === 0 ? PHOTOS[topicId] : undefined,
        createdAt: now - (n % 18) * DAY - index * 3600000,
        seedId: topicId === "water" && index < 8 ? "seed-water" : topicId === "power" && index < 2 ? "seed-borehole" : undefined,
      });
    });
  }
  return rows.sort((a, b) => b.createdAt - a.createdAt);
}

function helpers(now: number): Seed["helpers"] {
  const names = ["Mai Rudo", "Tendai", "Chipo", "Farai", "Nyasha", "Tatenda", "Blessing", "Uncle Joe", "Tariro"];
  return names.map((nickname, index) => ({
    id: `h-${index + 1}`,
    nickname,
    kind: "help" as const,
    createdAt: now - (index + 1) * 3600000,
  }));
}

function lessons(now: number): Lesson[] {
  const rows: Array<[string, Lesson["outcome"], string]> = [
    ["community-meeting", "worked", "A short meeting ended with a list and two people ready to go."],
    ["community-meeting", "worked", "People recognised the problem without naming a neighbour."],
    ["community-meeting", "worked", "The room stayed small and chose one ask."],
    ["community-meeting", "partly", "People came, and left without a date."],
  ];
  return rows.map(([tacticId, outcome, summary], index) => ({
    id: `lesson-${index + 1}`,
    tacticId,
    seedId: "seed-borehole",
    outcome,
    note: summary,
    summary,
    createdAt: now - (40 - index * 8) * DAY,
  }));
}

export function buildDemoChurch(now = Date.now()): Church {
  const seeds: Seed[] = [
    {
      id: "seed-water",
      topicId: "water",
      name: "Clean water for our homes",
      summary: "Homes are receiving dirty, untreated water.",
      stage: "sprout",
      need: "hands",
      action: {
        tacticId: "community-meeting",
        text: "First meeting, Thursday 6pm, church hall",
        draft: "You’re invited to Hills Community Church, Thursday 6pm, church hall. We are talking about the water in our homes.",
      },
      helpers: helpers(now),
      createdAt: now - 12 * DAY,
    },
    {
      id: "seed-borehole",
      topicId: "power",
      name: "Lights back on the main road",
      summary: "The corner went dark for a month. The lights came back.",
      stage: "harvest",
      need: "hands",
      helpers: [],
      createdAt: now - 80 * DAY,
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
