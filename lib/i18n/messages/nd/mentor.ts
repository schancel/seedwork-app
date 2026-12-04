// DRAFT: machine-drafted, needs native-speaker review before real use
/** isiNdebele: mentor. Glossary and register: docs/i18n/README.md. */
import type { mentor as en } from "../en/mentor";

export const mentor = {} satisfies Partial<Record<keyof typeof en, string>>;
