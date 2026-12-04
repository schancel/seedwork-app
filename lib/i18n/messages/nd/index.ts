// DRAFT: machine-drafted, needs native-speaker review before real use
import type { Dictionary } from "../en";
import { common } from "./common";
import { errors } from "./errors";
import { mentor } from "./mentor";
import { neighbour } from "./neighbour";
import { pastor } from "./pastor";

export const nd: Dictionary = { ...common, ...neighbour, ...pastor, ...mentor, ...errors };
