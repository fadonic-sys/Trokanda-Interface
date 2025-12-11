import mediterraneanCoastDay from '@assets/generated_images/mediterranean_coastline_golden_hour.png';
import infinityPoolDay from '@assets/generated_images/luxury_infinity_pool_sunrise.png';
import greekTempleDay from '@assets/generated_images/greek_temple_daylight_ruins.png';
import privateJetDay from '@assets/generated_images/luxury_private_jet_interior.png';
import overwaterBungalowsDay from '@assets/generated_images/overwater_bungalows_tropical_paradise.png';
import desertSafariDay from '@assets/generated_images/desert_safari_luxury_tent.png';
import tuscanyVineyardDay from '@assets/generated_images/tuscany_vineyard_golden_hour.png';
import luxuryYachtDay from '@assets/generated_images/luxury_yacht_deck_sunset.png';

import mediterraneanHarborNight from '@assets/generated_images/mediterranean_harbor_night_lights.png';
import rooftopBarNight from '@assets/generated_images/luxury_rooftop_bar_night.png';
import eiffelTowerNight from '@assets/generated_images/eiffel_tower_illuminated_night.png';
import firstClassNight from '@assets/generated_images/first_class_cabin_night_flight.png';
import overwaterVillaNight from '@assets/generated_images/overwater_villa_tropical_night.png';
import desertCampNight from '@assets/generated_images/desert_camp_starry_night.png';
import italianVillaNight from '@assets/generated_images/italian_villa_night_terrace.png';
import yachtMoonlitNight from '@assets/generated_images/luxury_yacht_moonlit_night.png';

export interface ThemeImagePair {
  day: string;
  night: string;
  alt: string;
  category: 'hero' | 'destination' | 'hotel' | 'flight' | 'activity';
}

export const themeImages: ThemeImagePair[] = [
  {
    day: mediterraneanCoastDay,
    night: mediterraneanHarborNight,
    alt: 'Mediterranean coastline',
    category: 'hero',
  },
  {
    day: infinityPoolDay,
    night: rooftopBarNight,
    alt: 'Luxury hotel experience',
    category: 'hotel',
  },
  {
    day: greekTempleDay,
    night: eiffelTowerNight,
    alt: 'Historic landmarks',
    category: 'activity',
  },
  {
    day: privateJetDay,
    night: firstClassNight,
    alt: 'Premium air travel',
    category: 'flight',
  },
  {
    day: overwaterBungalowsDay,
    night: overwaterVillaNight,
    alt: 'Tropical paradise',
    category: 'hotel',
  },
  {
    day: desertSafariDay,
    night: desertCampNight,
    alt: 'Desert adventure',
    category: 'activity',
  },
  {
    day: tuscanyVineyardDay,
    night: italianVillaNight,
    alt: 'European countryside',
    category: 'destination',
  },
  {
    day: luxuryYachtDay,
    night: yachtMoonlitNight,
    alt: 'Luxury yacht experience',
    category: 'activity',
  },
];

export const heroImages = themeImages.filter(img => img.category === 'hero' || img.category === 'destination');
export const hotelImages = themeImages.filter(img => img.category === 'hotel');
export const flightImages = themeImages.filter(img => img.category === 'flight');
export const activityImages = themeImages.filter(img => img.category === 'activity');

export function getThemedImage(pair: ThemeImagePair, isDark: boolean): string {
  return isDark ? pair.night : pair.day;
}
