// block-town kit: the people, the town, the camera helpers and the Pakistan set, added to the three.js base.
import { addPeople } from './people.js';
import { addTown } from './town.js';
import { addCamera } from './camera.js';
import { addPakistan } from './pakistan.js';
import { addPlaces } from './pakistan-places.js';
import { addShaadi } from './pakistan-shaadi.js';
import { addTales } from './pakistan-tales.js';
export const addBlocky = (kit) => addTales(addShaadi(addPlaces(addPakistan(addCamera(addTown(addPeople(kit)))))));
