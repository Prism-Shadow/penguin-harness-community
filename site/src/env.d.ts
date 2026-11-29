/// <reference types="astro/client" />

declare module "virtual:community-rfc-prs" {
  import type { RfcPrRecord } from "./shared/rfcs";
  export const updatedAt: string;
  export const prs: RfcPrRecord[];
  const data: { updatedAt: string; prs: RfcPrRecord[] };
  export default data;
}
