import type { ChurchBucket, Lesson, Post, ProblemNode } from "./types";
import { uid } from "./format";

type Seed = {
  text: string;
  hoursAgo: number;
  nodeId: string;
  nickname: string;
  isPrivate?: boolean;
  photoCaption?: string;
  publicExcerpt?: boolean;
  author?: "pastor" | "congregant";
};

const SEEDS: Seed[] = [
  {
    text: "The sister at Glen View Clinic said there is no paracetamol. My child has had a fever since Monday.",
    hoursAgo: 5,
    nodeId: "clinic-medicines",
    nickname: "A mother",
    photoCaption: "The afternoon queue outside Glen View Clinic",
    publicExcerpt: true,
  },
  {
    text: "I queued from 5am. They had no antibiotics. I was told to buy them in town. I do not have the money.",
    hoursAgo: 8,
    nodeId: "clinic-medicines",
    nickname: "A father",
  },
  {
    text: "Blood pressure tablets have been missing for three weeks. My mother is stretching half a tablet.",
    hoursAgo: 20,
    nodeId: "clinic-medicines",
    nickname: "A granddaughter",
    isPrivate: true,
  },
  {
    text: "No diabetes medicine again. The nurse was kind. She said she does not know when the next delivery comes.",
    hoursAgo: 26,
    nodeId: "clinic-medicines",
    nickname: "An elder",
  },
  {
    text: "The cupboard behind the counter was empty. I saw it. They gave me a paper to take to a pharmacy.",
    hoursAgo: 30,
    nodeId: "clinic-medicines",
    nickname: "A neighbour",
    photoCaption: "A paper listing what the pharmacy would have to sell",
  },
  {
    text: "My baby has a chest infection. No amoxicillin. We are using a wet cloth and prayer.",
    hoursAgo: 34,
    nodeId: "clinic-medicines",
    nickname: "A mother",
  },
  {
    text: "I asked for pain tablets for my tooth. Nothing. Not even the cheap ones.",
    hoursAgo: 40,
    nodeId: "clinic-medicines",
    nickname: "A young man",
  },
  {
    text: "The clinic is open and the nurses are there. The medicines are not. Please do not blame the sisters.",
    hoursAgo: 48,
    nodeId: "clinic-medicines",
    nickname: "A neighbour",
    publicExcerpt: true,
  },
  {
    text: "Four of us from the same street were turned away for the same blood-pressure drug.",
    hoursAgo: 52,
    nodeId: "clinic-medicines",
    nickname: "An elder",
  },
  {
    text: "I took my father. They checked him and then said the treatment is not in stock.",
    hoursAgo: 60,
    nodeId: "clinic-medicines",
    nickname: "A daughter",
    photoCaption: "The bench where people wait after they have been seen",
  },
  {
    text: "We have been told “next week” for a month.",
    hoursAgo: 70,
    nodeId: "clinic-medicines",
    nickname: "A mother",
  },
  {
    text: "The pharmacy wants eight dollars for what the clinic should have had. We bought bread instead.",
    hoursAgo: 76,
    nodeId: "clinic-medicines",
    nickname: "A father",
  },
  {
    text: "No oral rehydration and no zinc. My child has been unwell since Friday. I do not want this read aloud.",
    hoursAgo: 80,
    nodeId: "clinic-medicines",
    nickname: "A mother",
    isPrivate: true,
  },
  {
    text: "I work nights. I came at lunch and the queue was still outside. Then there was no medicine at the end of it.",
    hoursAgo: 90,
    nodeId: "clinic-medicines",
    nickname: "A young woman",
    photoCaption: "People still waiting at lunch time",
  },
  {
    text: "The nurse wrote the name of the tablet on a scrap of paper. The pharmacy did not have it either.",
    hoursAgo: 96,
    nodeId: "clinic-medicines",
    nickname: "An elder",
  },
  {
    text: "Antenatal visit today. Iron tablets are finished. They said come back.",
    hoursAgo: 110,
    nodeId: "clinic-medicines",
    nickname: "A mother",
  },
  {
    text: "I am not angry at the clinic. I am frightened. My husband's pressure was very high and we went home with advice only.",
    hoursAgo: 120,
    nodeId: "clinic-medicines",
    nickname: "A wife",
  },
  {
    text: "Can the church count how many of us left with nothing this week? I will keep the dates.",
    hoursAgo: 130,
    nodeId: "clinic-medicines",
    nickname: "A neighbour",
    publicExcerpt: true,
  },
  {
    text: "Someone in the queue had written the missing items on a piece of cardboard so we would not forget the names.",
    hoursAgo: 140,
    nodeId: "clinic-medicines",
    nickname: "A young man",
    photoCaption: "A handwritten list of what was out of stock",
  },
  {
    text: "I have sat with three families this week who left the clinic with nothing for a fever. I am naming it here so we do not look away.",
    hoursAgo: 150,
    nodeId: "clinic-medicines",
    nickname: "Pastor Rutendo Moyo",
    author: "pastor",
  },
  {
    text: "The tap on 14th Crescent has been dry for four days. We are buying a bucket before school.",
    hoursAgo: 18,
    nodeId: "water",
    nickname: "A neighbour",
  },
  {
    text: "The borehole queue was an hour this morning. The clinic toilet had no water either.",
    hoursAgo: 36,
    nodeId: "water",
    nickname: "A mother",
    photoCaption: "Containers lined up at the borehole",
  },
  {
    text: "We stored water in a drum and it is finished. The children were late for school because of the queue.",
    hoursAgo: 100,
    nodeId: "water",
    nickname: "A father",
  },
  {
    text: "Is the water cut only our street, or the whole of Glen View 3?",
    hoursAgo: 112,
    nodeId: "water",
    nickname: "An elder",
  },
  {
    text: "My son was sent home over a levy. Exams are close. I do not have the paper that explains the charge.",
    hoursAgo: 28,
    nodeId: "school-fees",
    nickname: "A mother",
  },
  {
    text: "The school wants the building levy before they release the report. I am not refusing. I need a way to pay in parts.",
    hoursAgo: 64,
    nodeId: "school-fees",
    nickname: "A father",
  },
  {
    text: "Two girls on our street are sitting at home because of fees. Please do not say their names at church.",
    hoursAgo: 160,
    nodeId: "school-fees",
    nickname: "A neighbour",
  },
  {
    text: "The road by the shops to the clinic is so bad a car cannot pass. We carried my uncle part of the way.",
    hoursAgo: 44,
    nodeId: "roads",
    nickname: "A young man",
    photoCaption: "The broken stretch between the shops and the clinic",
  },
  {
    text: "When it rains, the stretch past the ground floods. That is the ambulance route.",
    hoursAgo: 108,
    nodeId: "roads",
    nickname: "An elder",
  },
  {
    text: "Kombi drivers refuse to turn in after 6pm because of the holes. A night emergency is on foot.",
    hoursAgo: 180,
    nodeId: "roads",
    nickname: "A neighbour",
  },
];

const NODES: ProblemNode[] = [
  {
    id: "clinic-medicines",
    title: "The clinic has no medicine",
    summary: "Glen View Clinic is open, and the nurses are there, but everyday medicines are not.",
    issueId: "clinic-medicines",
    createdAt: 0,
  },
  {
    id: "water",
    title: "Water is not coming",
    summary: "Taps on some streets are dry, and the borehole queue is long.",
    issueId: "water",
    createdAt: 0,
  },
  {
    id: "school-fees",
    title: "School fees and levies",
    summary: "Children are home, or stuck without a report, because a levy is not finished.",
    issueId: "school-fees",
    createdAt: 0,
  },
  {
    id: "roads",
    title: "The road to care",
    summary: "The stretch toward the clinic is hard to pass, especially in the rain.",
    issueId: "roads",
    createdAt: 0,
  },
];

export function buildDemoBucket(churchId: string, now = Date.now()): ChurchBucket {
  const posts: Post[] = SEEDS.map((seed, index) => ({
    id: `demo-post-${index + 1}`,
    churchId,
    author: seed.author ?? "congregant",
    nickname: seed.nickname,
    text: seed.text,
    photoCaption: seed.photoCaption,
    isPrivate: Boolean(seed.isPrivate),
    publicExcerpt: Boolean(seed.publicExcerpt),
    createdAt: now - seed.hoursAgo * 60 * 60 * 1000,
    nodeId: seed.nodeId,
    shared: "local",
  }));

  const nodes = NODES.map((node) => ({
    ...node,
    createdAt: now - 12 * 24 * 60 * 60 * 1000,
  }));

  const lessons: Lesson[] = [
    lesson("written-request", "worked", "The nurse in charge took the page and named a delivery window of two weeks.", now - 40 * 86400000),
    lesson("written-request", "worked", "A dated copy meant the follow-up conversation started from facts, not rumours.", now - 80 * 86400000),
    lesson("written-request", "worked", "Three missing items, written clearly, got a clearer answer than a long complaint.", now - 120 * 86400000),
    lesson("written-request", "partly", "The letter was received, but no date came back. We at least knew who had it.", now - 15 * 86400000),
    lesson("community-meeting", "worked", "The meeting stayed short and ended with a list and two volunteers.", now - 50 * 86400000),
    lesson("community-meeting", "worked", "People heard anonymous lines and recognised the problem without naming neighbours.", now - 90 * 86400000),
    lesson("community-meeting", "didnt", "The room rehearsed anger and produced no list. Nothing was carried to the clinic.", now - 20 * 86400000),
  ];

  return {
    churchName: "Hope Chapel, Glen View",
    pastorName: "Pastor Rutendo Moyo",
    posts,
    nodes,
    lessons,
    campaigns: [
      {
        id: "camp-clinic-letter",
        churchId,
        nodeId: "clinic-medicines",
        tacticId: "written-request",
        pastorWords:
          "We are asking, with respect, which medicines are missing at Glen View Clinic and when a delivery is expected. We are not accusing the nurses. We want a date, and we will keep a copy.",
        createdAt: now - 2 * 86400000,
        status: "active",
        milestones: [
          { id: "m1", label: "People named the hurt", done: true },
          { id: "m2", label: "The church agreed on one list", done: true },
          { id: "m3", label: "A written request was handed over", done: false },
          { id: "m4", label: "The congregation heard what came back", done: false },
        ],
        chat: [
          {
            role: "companion",
            text: "You chose a short written request. What do you want to weigh before anyone carries it to the clinic?",
          },
        ],
      },
    ],
    signups: [
      { id: "s1", campaignId: "camp-clinic-letter", nickname: "Mai Tendai", action: "Sit in at the clinic", showedUp: true, createdAt: now - 20 * 3600000 },
      { id: "s2", campaignId: "camp-clinic-letter", nickname: "A neighbour", action: "Attend the meeting", createdAt: now - 16 * 3600000 },
      { id: "s3", campaignId: "camp-clinic-letter", nickname: "Rudo", action: "Visit the official", showedUp: true, createdAt: now - 12 * 3600000 },
      { id: "s4", campaignId: "camp-clinic-letter", nickname: "Uncle Joe", action: "Come to the town hall", createdAt: now - 8 * 3600000 },
      { id: "s5", campaignId: "camp-clinic-letter", nickname: "A neighbour", action: "Join the debate", showedUp: true, createdAt: now - 5 * 3600000 },
      { id: "s6", campaignId: "camp-clinic-letter", nickname: "Tariro", action: "Attend the meeting", createdAt: now - 3 * 3600000 },
    ],
    updates: [
      {
        id: "u1",
        campaignId: "camp-clinic-letter",
        text: "On Sunday we read the list aloud: paracetamol, antibiotics, blood-pressure tablets, and iron tablets. We agreed to ask the nurse in charge for a delivery date.",
        createdAt: now - 26 * 3600000,
      },
      {
        id: "u2",
        campaignId: "camp-clinic-letter",
        text: "Two people will go on Tuesday morning, not a crowd. We will thank the staff and leave a one-page request.",
        createdAt: now - 6 * 3600000,
      },
    ],
  };
}

function lesson(tacticId: string, outcome: Lesson["outcome"], summary: string, createdAt: number): Lesson {
  return {
    id: uid(`lesson-${tacticId}`),
    tacticId,
    campaignId: "memory",
    nodeId: tacticId === "parent-conversation" ? "school-fees" : "clinic-medicines",
    outcome,
    note: summary,
    answers: [],
    summary,
    createdAt,
  };
}
