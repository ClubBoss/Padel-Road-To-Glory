/** From chapter 8 on the town's duck is everywhere, so some spectators bring one. Picture only; set by the career, read by the court. */
let ducks = false;
export const bringDucks = (on: boolean) => { ducks = on; };
export const ducksInStands = () => ducks;
