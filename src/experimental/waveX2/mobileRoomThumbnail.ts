import room0 from '../../assets/mobile-art/room-0.webp';
import room1 from '../../assets/mobile-art/room-1.webp';
import room2 from '../../assets/mobile-art/room-2.webp';
import room3 from '../../assets/mobile-art/room-3.webp';
import room4 from '../../assets/mobile-art/room-4.webp';
import room5 from '../../assets/mobile-art/room-5.webp';
import room6 from '../../assets/mobile-art/room-6.webp';
import room7 from '../../assets/mobile-art/room-7.webp';

/** 256px derivatives of the original room plates, for the small ladder/mantel only.
 * The build imports are content-addressed; the full-resolution room is unchanged. */
const THUMBNAILS: Readonly<Record<string,string>> = {
  '/assets/wave-x2/room-0-warm.webp': room0,
  '/assets/unified-career/room-1.webp': room1,
  '/assets/unified-career/room-2.webp': room2,
  '/assets/unified-career/room-3.webp': room3,
  '/assets/career-homes/coach-house.webp': room4,
  '/assets/career-homes/training-villa.webp': room5,
  '/assets/career-homes/academy-wing.webp': room6,
  '/assets/career-homes/champions-estate.webp': room7,
};
export const mobileRoomThumbnail = (plate:string):string => THUMBNAILS[plate] ?? plate;
