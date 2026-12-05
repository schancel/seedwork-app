import { storedText } from "./stored-text";

export type Toolbox = {
  law: string[];
  who: string[];
  numbers: { text: string; source: string }[];
};

/** Sourced civic facts. The model is not asked to invent figures. */
export const TOOLBOX: Record<string, Toolbox> = {
  water: {
    law: ["The Constitution, section 77, promises safe, clean, potable water."],
    who: ["The City of Harare treats and supplies municipal water.", "The Ministry of Health and Child Care is the office for whether drinking water is safe."],
    numbers: [
      { text: "Harare needs about US$2.3–2.7 million a month for water-treatment chemicals.", source: "Reported 29 Oct 2026" },
    ],
  },
  sewage: {
    law: ["Councils are expected to carry wastewater away from homes and streets."],
    who: ["The City of Harare runs the sewers and the treatment works."],
    numbers: [
      { text: "About 80 million litres a day of raw sewage has been reaching the Mukuvisi, for about 15 years.", source: "Parliamentary committee, 25 Sep 2026" },
    ],
  },
  ambulance: {
    law: ["A public hospital is expected to help people reach care in an emergency."],
    who: ["The City of Harare is responsible for the council ambulance service."],
    numbers: [{ text: "Only 4 of 32 required council ambulances were working.", source: "November 2024" }],
  },
  medicine: {
    law: ["Public clinics are expected to stock essential primary-care medicines and to say when they cannot."],
    who: ["The nurse in charge and the district health office know what was ordered.", "NatPharm buys and distributes public medicines."],
    numbers: [
      { text: "Essential medicine availability was about 50%.", source: "October 2026" },
      { text: "NatPharm needed about US$47 million and had about US$6 million.", source: "September 2026" },
    ],
  },
  wetlands: {
    law: ["Monavale Vlei is one of Zimbabwe’s seven Ramsar wetland sites."],
    who: ["The Environmental Management Agency considers development on a wetland.", "The City of Harare decides local planning permission."],
    numbers: [
      { text: "The Save Monavale Vlei Campaign appealed an EMA development approval.", source: "December 2025" },
    ],
  },
  power: {
    law: ["Households can report a cut and ask which fault is known."],
    who: ["The power utility is the office for a line that is down."],
    numbers: [],
  },
  refuse: {
    law: ["Households can ask the City of Harare when refuse will be collected."],
    who: ["The City of Harare runs household refuse collection."],
    numbers: [],
  },
  roads: {
    law: ["Residents can report a specific stretch that blocks the way to a clinic or school."],
    who: ["The City of Harare maintains many neighbourhood roads."],
    numbers: [],
  },
};

/** The facts for a topic; with `locale`, in the reader's language (lib/stored-text, round 4 L8). */
export function toolboxFor(issueOrTopic: string, locale = "en"): Toolbox {
  const box = TOOLBOX[issueOrTopic] ?? {
    law: ["Ask the office in charge what they are meant to provide."],
    who: ["Start with the local office that runs the service."],
    numbers: [],
  };
  if (locale === "en") return box;
  return {
    law: box.law.map((line) => storedText(line, locale)),
    who: box.who.map((line) => storedText(line, locale)),
    numbers: box.numbers.map((item) => ({ ...item, text: storedText(item.text, locale) })),
  };
}
