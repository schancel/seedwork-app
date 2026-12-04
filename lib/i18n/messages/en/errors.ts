/**
 * Messages the server returns as `{ error, code }`. The client shows t(`errors.<code>`);
 * the server also fills `error` in the reader's language (cookie) for anything that shows it verbatim.
 */
export const errors = {
  "errors.tooManyTries": "Too many tries. Wait a minute and try again.",
};
