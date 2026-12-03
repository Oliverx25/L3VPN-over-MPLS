import type { SlideDef } from "../types";
import { introSlides } from "./01-introduccion";
import { evolucionSlides } from "./02-evolucion";
import { fundamentosSlides } from "./03-fundamentos";
import { funcionamientoSlides } from "./04-funcionamiento";
import { protocolosSlides } from "./05-protocolos";
import { l3vpnSlides } from "./06-l3vpn";
import { implementacionSlides } from "./07-implementacion-nos";
import { evidenciasSlides } from "./08-evidencias";
import { conclusionesSlides } from "./09-conclusiones";
import { anexosSlides } from "./10-anexos";

export const mainSlides: SlideDef[] = [
  ...introSlides,
  ...evolucionSlides,
  ...fundamentosSlides,
  ...funcionamientoSlides,
  ...protocolosSlides,
  ...l3vpnSlides,
  ...implementacionSlides,
  ...evidenciasSlides,
  ...conclusionesSlides,
];

export const annexSlides: SlideDef[] = [...anexosSlides];

export const slides: SlideDef[] = [...mainSlides, ...annexSlides];
