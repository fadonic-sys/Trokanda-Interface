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

import santoriniDay from '@assets/generated_images/santorini_caldera_sunny_day.png';
import santoriniNight from '@assets/generated_images/santorini_caldera_night.png';
import swissAlpsDay from '@assets/generated_images/swiss_alps_chalet_daytime.png';
import swissAlpsNight from '@assets/generated_images/swiss_alps_chalet_night.png';
import baliDay from '@assets/generated_images/bali_rice_terraces_daylight.png';
import baliNight from '@assets/generated_images/bali_resort_pool_night.png';
import safariLodgeDay from '@assets/generated_images/african_safari_lodge_sunset.png';
import safariCampNight from '@assets/generated_images/african_safari_camp_night.png';
import maldivesDay from '@assets/generated_images/maldives_resort_aerial_day.png';
import maldivesNight from '@assets/generated_images/maldives_villa_night.png';
import tokyoDay from '@assets/generated_images/tokyo_shibuya_daytime.png';
import tokyoNight from '@assets/generated_images/tokyo_neon_night.png';
import cruiseDay from '@assets/generated_images/cruise_ship_deck_sunny.png';
import cruiseNight from '@assets/generated_images/cruise_ship_night_deck.png';
import amalfiDay from '@assets/generated_images/amalfi_coast_sunny_day.png';
import amalfiNight from '@assets/generated_images/amalfi_coast_night.png';
import machuPicchuDay from '@assets/generated_images/machu_picchu_sunny_morning.png';
import machuPicchuNight from '@assets/generated_images/machu_picchu_starry_night.png';
import dubaiDay from '@assets/generated_images/dubai_marina_daytime.png';
import dubaiNight from '@assets/generated_images/dubai_skyline_night.png';
import provenceDay from '@assets/generated_images/provence_lavender_fields_day.png';
import provenceNight from '@assets/generated_images/provence_village_night.png';
import boraBoraDay from '@assets/generated_images/bora_bora_spa_resort_day.png';
import boraBoraNight from '@assets/generated_images/bora_bora_bungalow_night.png';
import cappadociaDay from '@assets/generated_images/cappadocia_balloons_sunrise.png';
import cappadociaNight from '@assets/generated_images/cappadocia_cave_hotel_night.png';
import barrierReefDay from '@assets/generated_images/great_barrier_reef_day.png';
import barrierReefNight from '@assets/generated_images/great_barrier_reef_night.png';
import costaRicaDay from '@assets/generated_images/costa_rica_treehouse_day.png';
import costaRicaNight from '@assets/generated_images/costa_rica_treehouse_night.png';
import norwegianFjordsDay from '@assets/generated_images/norwegian_fjords_day.png';
import norwegianFjordsNight from '@assets/generated_images/norwegian_fjords_aurora_night.png';

import scubaDivingDay from '@assets/generated_images/scuba_diving_tropical_day.png';
import scubaDivingNight from '@assets/generated_images/night_diving_bioluminescent.png';
import skiingDay from '@assets/generated_images/alpine_skiing_sunny_day.png';
import skiingNight from '@assets/generated_images/night_skiing_illuminated.png';
import golfDay from '@assets/generated_images/golf_course_ocean_view.png';
import golfNight from '@assets/generated_images/rooftop_dinner_city_night.png';
import wineTastingDay from '@assets/generated_images/wine_tasting_vineyard_day.png';
import wineTastingNight from '@assets/generated_images/wine_cellar_candlelit_night.png';
import helicopterDay from '@assets/generated_images/helicopter_grand_canyon_day.png';
import helicopterNight from '@assets/generated_images/helicopter_vegas_night.png';
import surfingDay from '@assets/generated_images/surfing_tropical_beach_day.png';
import surfingNight from '@assets/generated_images/beach_bonfire_tropical_night.png';
import kayakingDay from '@assets/generated_images/kayaking_fjord_sunny_day.png';
import kayakingNight from '@assets/generated_images/kayaking_bioluminescent_night.png';
import horsebackDay from '@assets/generated_images/horseback_patagonia_day.png';
import horsebackNight from '@assets/generated_images/stargazing_desert_camp_night.png';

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
  {
    day: santoriniDay,
    night: santoriniNight,
    alt: 'Santorini Greece',
    category: 'hero',
  },
  {
    day: swissAlpsDay,
    night: swissAlpsNight,
    alt: 'Swiss Alps chalet',
    category: 'destination',
  },
  {
    day: baliDay,
    night: baliNight,
    alt: 'Bali Indonesia',
    category: 'destination',
  },
  {
    day: safariLodgeDay,
    night: safariCampNight,
    alt: 'African safari',
    category: 'activity',
  },
  {
    day: maldivesDay,
    night: maldivesNight,
    alt: 'Maldives paradise',
    category: 'hero',
  },
  {
    day: tokyoDay,
    night: tokyoNight,
    alt: 'Tokyo Japan',
    category: 'destination',
  },
  {
    day: cruiseDay,
    night: cruiseNight,
    alt: 'Luxury cruise',
    category: 'activity',
  },
  {
    day: amalfiDay,
    night: amalfiNight,
    alt: 'Amalfi Coast Italy',
    category: 'hero',
  },
  {
    day: machuPicchuDay,
    night: machuPicchuNight,
    alt: 'Machu Picchu Peru',
    category: 'activity',
  },
  {
    day: dubaiDay,
    night: dubaiNight,
    alt: 'Dubai UAE',
    category: 'destination',
  },
  {
    day: provenceDay,
    night: provenceNight,
    alt: 'Provence France',
    category: 'hero',
  },
  {
    day: boraBoraDay,
    night: boraBoraNight,
    alt: 'Bora Bora Polynesia',
    category: 'hotel',
  },
  {
    day: cappadociaDay,
    night: cappadociaNight,
    alt: 'Cappadocia Turkey',
    category: 'hero',
  },
  {
    day: barrierReefDay,
    night: barrierReefNight,
    alt: 'Great Barrier Reef Australia',
    category: 'activity',
  },
  {
    day: costaRicaDay,
    night: costaRicaNight,
    alt: 'Costa Rica rainforest',
    category: 'hotel',
  },
  {
    day: norwegianFjordsDay,
    night: norwegianFjordsNight,
    alt: 'Norwegian fjords',
    category: 'hero',
  },
  {
    day: scubaDivingDay,
    night: scubaDivingNight,
    alt: 'Scuba diving adventure',
    category: 'activity',
  },
  {
    day: skiingDay,
    night: skiingNight,
    alt: 'Alpine skiing',
    category: 'activity',
  },
  {
    day: golfDay,
    night: golfNight,
    alt: 'Luxury golf',
    category: 'activity',
  },
  {
    day: wineTastingDay,
    night: wineTastingNight,
    alt: 'Wine tasting experience',
    category: 'activity',
  },
  {
    day: helicopterDay,
    night: helicopterNight,
    alt: 'Helicopter tour',
    category: 'activity',
  },
  {
    day: surfingDay,
    night: surfingNight,
    alt: 'Surfing adventure',
    category: 'activity',
  },
  {
    day: kayakingDay,
    night: kayakingNight,
    alt: 'Kayaking experience',
    category: 'activity',
  },
  {
    day: horsebackDay,
    night: horsebackNight,
    alt: 'Horseback riding adventure',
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
