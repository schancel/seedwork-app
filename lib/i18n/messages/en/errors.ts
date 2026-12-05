/**
 * Messages the server returns as `{ error, code }`. The client shows t(`errors.<code>`);
 * the server also fills `error` in the reader's language (cookie) for anything that shows it verbatim.
 * Machine codes (missing, op, unknown, signIn, forbidden, busy, seed…) keep their old `error` value
 * for compatibility; their message here is what a person sees if one reaches the screen.
 */
export const errors = {
  "errors.tooManyTries": "Too many tries. Wait a minute and try again.",
  "errors.crossSite": "That request came from another site.",
  "errors.sendJson": "Send application/json.",
  "errors.sendProtobuf": "Send application/x-protobuf.",

  "errors.wrongChurchLogin": "That church code or passphrase is not right.",
  "errors.wrongMentorLogin": "That mentor name or passphrase is not right.",
  "errors.signIn": "Sign in again to do that.",
  "errors.forbidden": "That belongs to another church.",
  "errors.missing": "Something was missing. Try again.",
  "errors.op": "Seedwork did not know what to do with that.",
  "errors.unknown": "That is not here any more.",
  "errors.busy": "Someone else saved at the same moment. Try again.",
  "errors.seed": "That seed is not here any more.",
  "errors.topic": "That topic is not here any more.",
  "errors.milestone": "There is no milestone waiting for that.",
  "errors.task": "That task is finished or not here any more.",
  "errors.taskFull": "This task has all the names it can hold. Thank you.",
  "errors.helpersFull": "This seed has all the helpers it can list. Thank you.",
  "errors.tooLarge": "That is too long to send.",

  "errors.badInviteCode": "That code is not right, has been used, or is more than 7 days old.",
  "errors.writeAnswer": "Write an answer first.",
  "errors.answerFirst": "Answer it first.",
  "errors.keepFirst": "Mark the answer worth keeping first.",
  "errors.lessonTitle": "Give the lesson a short title.",
  "errors.writeQuestion": "Write a question first.",
  "errors.chooseMentor": "Choose a mentor.",
  "errors.inviteMentorFirst": "Invite a mentor first.",

  "errors.demoLocked": "Not in the shared demo: everyone uses these codes at once.",
  "errors.passphraseShort": "Use at least {min} characters.",
  "errors.currentPassphraseWrong": "The current passphrase is not right.",
  "errors.passphraseWrong": "The passphrase is not right.",
  "errors.noKey": "This church has no key yet.",
  "errors.badKeyWords": "Those are not 24 valid key words.",

  "errors.churchNotOpen": "That church link is not open.",
  "errors.photoTooLarge": "That photo is too large.",
  "errors.unreadable": "That message could not be read.",
  "errors.textTooLong": "Keep it under {max} characters.",
  "errors.photoType": "Send a JPEG, PNG, WebP or HEIC photo.",
  "errors.photoJpegOnly": "Only JPEG photos can be prepared right now.",
  "errors.photoUnreadable": "This photo couldn't be read.",
  /* r1-stewards: added keys */
  "errors.approveFirst": "Approve a milestone first.",
  "errors.retiredKey": "Those key words were retired at a handover. They cannot come back.",
  "errors.withdrawFirst": "Take it out of the shared guide first.",
  /* root causes: added keys */
  "errors.cause": "That cause is not here any more. Reload the page.",
  "errors.causeName": "Write what is broken.",
  "errors.causePlace": "Write the suburb as one to three words, each starting with a capital letter.",
  "errors.causeTopic": "Choose what neighbours report about it.",
  "errors.titleQuotes": "Write the title in your own words. It must not repeat the pastor's question.",
  "errors.titlePlace": "Leave place names out of the title. The shared guide never says where a church is.",
  "errors.causeBlame": "Name the broken thing and where it is, not a person or a wrong. For example: “Water pump without power in Budiriro”.",
  "errors.publicBlame": "Leave out words that blame or accuse anyone, and party names. Neighbours and the public can read this.",
  "errors.seedExists": "This work is already growing. Open it instead of starting it again.",
  "errors.notSaved": "That did not save. Check the connection and try again.",
};
