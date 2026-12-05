// DRAFT: machine-drafted, needs native-speaker review before real use
/** chiShona: errors. Glossary and register: docs/i18n/README.md. */
import type { errors as en } from "../en/errors";

export const errors = {
  "errors.tooManyTries": "Mwaedza kakawandisa. Mira kweminiti, wozoedza zvakare.",
  "errors.crossSite": "Chikumbiro ichi chabva pane imwe saiti.",
  "errors.sendJson": "Tumira application/json.",
  "errors.sendProtobuf": "Tumira application/x-protobuf.",

  "errors.wrongChurchLogin": "Kodhi yechechi kana pasiwedhi hazvina kunaka.",
  "errors.wrongMentorLogin": "Zita remupi wezano kana pasiwedhi hazvina kunaka.",
  "errors.signIn": "Pinda zvakare kuti uite izvozvo.",
  "errors.forbidden": "Izvozvo ndezveimwe chechi.",
  "errors.missing": "Pane chasara. Edza zvakare.",
  "errors.op": "Seedwork haina kunzwisisa zvekuita nazvo.",
  "errors.unknown": "Izvozvo hazvichipo.",
  "errors.busy": "Mumwe munhu achengetedza panguva imwe chete. Edza zvakare.",
  "errors.seed": "Basa iroro harichipo.",
  "errors.topic": "Nyaya iyoyo haichipo.",
  "errors.milestone": "Hapana danho rakamirira izvozvo.",
  "errors.task": "Chekuita ichocho chapera kana kuti hachichipo.",
  "errors.taskFull": "Chekuita ichi chazara mazita. Tatenda.",
  "errors.helpersFull": "Basa iri razara vabatsiri. Tatenda.",
  "errors.tooLarge": "Izvi zvakarebesa kutumira.",

  "errors.badInviteCode": "Kodhi iyoyo haina kunaka, yakatoshandiswa, kana kuti yapfuura mazuva 7.",
  "errors.writeAnswer": "Tanga wanyora mhinduro.",
  "errors.answerFirst": "Tanga wapindura.",
  "errors.keepFirst": "Tanga wati mhinduro yakakodzera kuchengetwa.",
  "errors.lessonTitle": "Ipa chidzidzo musoro mupfupi.",
  "errors.writeQuestion": "Tanga wanyora mubvunzo.",
  "errors.chooseMentor": "Sarudza mupi wezano.",
  "errors.inviteMentorFirst": "Tanga wakoka mupi wezano.",

  "errors.demoLocked": "Hazviitwe mudemo inoshandiswa nevakawanda: munhu wese ari kushandisa makodhi aya panguva imwe chete.",
  "errors.passphraseShort": "Shandisa mavara {min} kana kupfuura.",
  "errors.currentPassphraseWrong": "Pasiwedhi yauri kushandisa parizvino haina kunaka.",
  "errors.passphraseWrong": "Pasiwedhi haina kunaka.",
  "errors.noKey": "Chechi iyi haisati yava nekiyi.",
  "errors.badKeyWords": "Aya haasi mashoko 24 ekiyi akarurama.",

  "errors.churchNotOpen": "Link yechechi iyoyo haina kuvhurwa.",
  "errors.photoTooLarge": "Mufananidzo iwoyo wakakurisa.",
  "errors.unreadable": "Shoko iroro harina kuverengeka.",
  "errors.textTooLong": "Ita kuti rive pasi pemavara {max}.",
  "errors.photoType": "Tumira mufananidzo weJPEG, PNG, WebP kana HEIC.",
  "errors.photoJpegOnly": "Mifananidzo yeJPEG chete ndiyo inogona kugadzirwa parizvino.",
  "errors.photoUnreadable": "Mufananidzo uyu hauna kuverengeka.",
  /* r1-stewards: added keys */
  "errors.approveFirst": "Bvumai danho kutanga.",
  "errors.retiredKey": "Mazwi ekiyi iwayo akabviswa pakuchinjana mufundisi. Haachadzoki.",
  "errors.withdrawFirst": "Ibvisei mugwaro rinogovaniswa kutanga.",
  /* root causes: added keys (DRAFT) */
  "errors.cause": "Chikonzero ichocho hachisisipo. Vhurai peji zvakare.",
  "errors.causeName": "Nyorai chakaputsika.",
  "errors.causePlace": "Nyorai nzvimbo nemashoko mamwe kusvika matatu, rimwe nerimwe richitanga nebhii guru.",
  "errors.causeTopic": "Sarudzai zvinotaurwa nevavakidzani nezvazvo.",
  "errors.titleQuotes": "Nyorai musoro nemashoko enyu. Haufaniri kudzokorora mubvunzo wemufundisi.",
  "errors.titlePlace": "Musaisa mazita enzvimbo mumusoro. Gwaro rinogovaniswa harimbotauri kuti chechi iri kupi.",
  "errors.causeBlame": "Taura chinhu chakaputsika uye pachiri, kwete munhu kana mhosva. Semuenzaniso: “Pombi yemvura isina magetsi muBudiriro”.",
  "errors.publicBlame": "Siyai mashoko anopomera kana kupa munhu mhosva, nemazita emapato. Vavakidzani nevanhu vose vanogona kuverenga izvi.",
  "errors.seedExists": "Basa iri riri kutokura. Rivhurei pane kuritanga zvakare.",
} satisfies Partial<Record<keyof typeof en, string>>;
