// Shared navigation hooks, filled in by main.js so screens can call each other without import cycles.
export const nav = {
  go: (tab) => {},
  refresh: () => {},
  map: null,              // map screen API (focusPlace, celebrate, pick, …)
  addPlan: (opts) => {},
  openPlan: (id) => {},
  openPerson: (id) => {},
  editPerson: (opts) => {},
  openPlace: (id) => {},
  openSettings: () => {},
  openHouse: () => {}, openAlbum: () => {}, openRoulette: () => {}, openRecap: () => {}, openWorld: (placeId) => {},
  andanzas: () => [],      // your Andanzas (live list)
  openWorlds: () => {},
  isNew: (id) => false,    // a world never opened on this phone
  news: () => 0,           // invitations and new worlds waiting
  busy: () => false,       // choosing a world
};
