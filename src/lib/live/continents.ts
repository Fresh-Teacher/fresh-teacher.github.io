// ISO 3166 country codes grouped by continent, for browsing live TV and radio.
const groups = {
  Africa: 'DZ AO BJ BW BF BI CM CV CF TD KM CG CD CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU YT MA MZ NA NE NG RE RW SH ST SN SC SL SO ZA SS SD TZ TG TN UG EH ZM ZW',
  Europe: 'AX AL AD AT BY BE BA BG HR CY CZ DK EE FO FI FR DE GI GR GG HU IS IE IM IT JE XK LV LI LT LU MT MD MC ME NL MK NO PL PT RO RU SM RS SK SI ES SJ SE CH UA GB VA',
  Asia: 'AF AM AZ BH BD BT BN KH CN GE HK IN ID IR IQ IL JP JO KZ KW KG LA LB MO MY MV MN MM NP KP OM PK PS PH QA SA SG KR LK SY TW TJ TH TL TR TM AE UZ VN YE',
  Americas: 'AI AG AR AW BS BB BZ BM BO BQ BR CA KY CL CO CR CU CW DM DO EC SV FK GF GL GD GP GT GY HT HN JM MQ MX MS NI PA PY PE PR BL KN LC MF PM VC SX SR TT TC US UY VE VG VI',
  Oceania: 'AS AU CK FJ PF GU KI MH FM NR NC NZ NU NF MP PW PG PN WS SB TK TO TV VU WF',
} as const;

export type Continent = keyof typeof groups;
export const continents = Object.keys(groups) as Continent[];
const byCode = new Map<string, Continent>();
for (const continent of continents) for (const code of groups[continent].split(' ')) byCode.set(code, continent);

export function continentOf(countryCode: string | undefined): Continent | undefined {
  return countryCode ? byCode.get(countryCode.toUpperCase()) : undefined;
}
export function isContinent(value: unknown): value is Continent {
  return typeof value === 'string' && (continents as string[]).includes(value);
}
