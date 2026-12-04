import { common } from "./common";
import { errors } from "./errors";
import { mentor } from "./mentor";
import { neighbour } from "./neighbour";
import { pastor } from "./pastor";

/** English, the source of truth. Every other dictionary is a partial copy of these keys. */
export const en = { ...common, ...neighbour, ...pastor, ...mentor, ...errors };

export type MessageKey = keyof typeof en;
export type Dictionary = Partial<Record<MessageKey, string>>;
