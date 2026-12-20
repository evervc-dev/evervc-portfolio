import type { SeasonalEffect } from "../types";
import { snow } from "./snow";

/** Todos los efectos disponibles. En automático gana el primero cuya fecha coincida. */
export const EFFECTS: readonly SeasonalEffect[] = [snow];
