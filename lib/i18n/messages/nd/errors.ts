// DRAFT: machine-drafted, needs native-speaker review before real use
/** isiNdebele: errors. Glossary and register: docs/i18n/README.md. */
import type { errors as en } from "../en/errors";

export const errors = {} satisfies Partial<Record<keyof typeof en, string>>;
