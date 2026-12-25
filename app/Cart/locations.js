// npm i @bangladeshi/bangladesh-address
import {
  allDivision,
  districtsOf,
  upazilaNamesOf,
  thanaNamesOf,
} from "@bangladeshi/bangladesh-address";

const divisionByDistrict = Object.fromEntries(
  allDivision().flatMap((division) =>
    districtsOf(division).map((district) => [district, division])
  )
);

export const DISTRICTS = Object.keys(divisionByDistrict).sort();
export const divisionOf = (district) => divisionByDistrict[district] || "";
export const areasOf = (district) =>
  district
    ? [...new Set([...thanaNamesOf(district), ...upazilaNamesOf(district)])].sort()
    : [];