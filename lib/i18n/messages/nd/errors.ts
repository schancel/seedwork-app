// DRAFT: machine-drafted, needs native-speaker review before real use
/** isiNdebele: errors. Glossary and register: docs/i18n/README.md. */
import type { errors as en } from "../en/errors";

export const errors = {
  "errors.tooManyTries": "Uzamile kanengi kakhulu. Linda umzuzu, uzame futhi.",
  "errors.crossSite": "Lesi sicelo sivela kwenye iwebhusayithi.",
  "errors.sendJson": "Thumela application/json.",
  "errors.sendProtobuf": "Thumela application/x-protobuf.",

  "errors.wrongChurchLogin": "Ikhodi yebandla kumbe iphasiwedi akulunganga.",
  "errors.wrongMentorLogin": "Ibizo lomeluleki kumbe iphasiwedi akulunganga.",
  "errors.signIn": "Ngena futhi ukuze wenze lokho.",
  "errors.forbidden": "Lokho kungokwelinye ibandla.",
  "errors.missing": "Kukhona okusilele. Zama futhi.",
  "errors.op": "I-Seedwork kayizwisisanga ukuthi yenzeni ngalokho.",
  "errors.unknown": "Lokho kakusekho.",
  "errors.busy": "Omunye ugcine ngesikhathi esifanayo. Zama futhi.",
  "errors.seed": "Lowo msebenzi kawusekho.",
  "errors.topic": "Leyo ndaba kayisekho.",
  "errors.milestone": "Kakukho isigaba esilindele lokho.",
  "errors.task": "Leyo nto yokwenza isiphelile kumbe kayisekho.",
  "errors.taskFull": "Le nto yokwenza isigcwele amabizo. Siyabonga.",
  "errors.helpersFull": "Lumsebenzi usugcwele abasizi. Siyabonga.",
  "errors.tooLarge": "Lokhu kude kakhulu ukuthi kuthunyelwe.",

  "errors.badInviteCode": "Leyo khodi kayilunganga, isisetshenzisiwe, kumbe isidlule insuku eziyi-7.",
  "errors.writeAnswer": "Qala ubhale impendulo.",
  "errors.answerFirst": "Qala uphendule.",
  "errors.keepFirst": "Qala uthi impendulo kufanele igcinwe.",
  "errors.lessonTitle": "Nika isifundo isihloko esifitshane.",
  "errors.writeQuestion": "Qala ubhale umbuzo.",
  "errors.chooseMentor": "Khetha umeluleki.",
  "errors.inviteMentorFirst": "Qala umeme umeluleki.",

  "errors.demoLocked": "Akwenziwa kudemo esetshenziswa ngabanengi: wonke umuntu usebenzisa amakhodi la ngesikhathi esisodwa.",
  "errors.passphraseShort": "Sebenzisa izinhlamvu ezingu-{min} kumbe ngaphezulu.",
  "errors.currentPassphraseWrong": "Iphasiwedi yakhathesi kayilunganga.",
  "errors.passphraseWrong": "Iphasiwedi kayilunganga.",
  "errors.noKey": "Leli bandla kalikabi lesikhiye.",
  "errors.badKeyWords": "Lawa akusiwo amagama esikhiye angu-24 aqondileyo.",

  "errors.churchNotOpen": "Ilinki yebandla leyo kayivulekanga.",
  "errors.photoTooLarge": "Lowo mfanekiso mkhulu kakhulu.",
  "errors.unreadable": "Lowo mlayezo kawufundekanga.",
  "errors.textTooLong": "Kwenze kube ngaphansi kwezinhlamvu ezingu-{max}.",
  "errors.photoType": "Thumela umfanekiso we-JPEG, PNG, WebP kumbe HEIC.",
  "errors.photoJpegOnly": "Yimifanekiso ye-JPEG kuphela engalungiswa khathesi.",
  "errors.photoUnreadable": "Lumfanekiso kawufundekanga.",
  /* r1-stewards: added keys */
  "errors.approveFirst": "Vumela isigaba kuqala.",
  "errors.retiredKey": "Amazwi alesisikhiye asuswa ekunikezeleni. Kawasoze abuye.",
  "errors.withdrawFirst": "Kuqala yikhuphe embhalweni owabelwanayo.",
  /* root causes: added keys (DRAFT) */
  "errors.cause": "Imbangela leyo ayisekho. Vula ikhasi futhi.",
  "errors.causeName": "Bhala okuphukileyo.",
  "errors.causePlace": "Bhala indawo ngamabala amalutshwana kuze kube mathathu, ngalinye liqala ngofeleba omkhulu.",
  "errors.causeTopic": "Khetha okukhulunywa ngomakhelwane ngakho.",
  "errors.titleQuotes": "Bhala isihloko ngamazwi akho. Kasifanele siphinde umbuzo womfundisi.",
  "errors.titlePlace": "Ungafaki amabizo ezindawo esihlokweni. Umbhalo owabelwanayo kawuveli usho ukuthi ibandla likuphi.",
  "errors.causeBlame": "Bala into ephukileyo lalapho ekhona, hatshi umuntu kumbe icala. Isibonelo: “Impompi yamanzi engelagesi eBudiriro”.",
  "errors.publicBlame": "Tshiya amazwi abeka umuntu icala, lamabizo amaqembu. Omakhelwane labantu bonke bangakubala lokhu.",
  "errors.seedExists": "Lumsebenzi selukhula. Luvule kulokuthi uluqale kutsha.",
} satisfies Partial<Record<keyof typeof en, string>>;
