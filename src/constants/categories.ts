import type { CategoryId } from '../types';

export interface Category {
  id: CategoryId;
  label: string;
  emoji: string;
  color: string;
  /** Lighter stop for 3D gradients. */
  light: string;
  hint: string;
}

/**
 * Fixed order, never cycled. Colours checked with the dataviz validator
 * (light #FFFAE4 and dark #1B2422 surfaces). Adjacent green/red is 7.8 ΔE
 * under protanopia, so slices always carry a gap, an icon and a text label.
 * Icons: public/categories/*.webp from Fluent Emoji 3D (MIT, Microsoft). `emoji` is the plain-text fallback.
 */
export const CATEGORIES: Category[] = [
  { id: 'food', label: 'Food', emoji: '🍜', color: '#E24B2A', light: '#F4845F', hint: 'Meals, cafés, konbini, drinks' },
  { id: 'transport', label: 'Transport', emoji: '🚆', color: '#3F8A55', light: '#6DB37E', hint: 'Trains, buses, taxis, transit cards' },
  { id: 'flights', label: 'Flights', emoji: '✈️', color: '#2F7FB8', light: '#63A8DA', hint: 'Airfare, bags, seats' },
  { id: 'activities', label: 'Activities', emoji: '🎟️', color: '#D98A12', light: '#F2B544', hint: 'Tickets, tours, rentals, day trips' },
  { id: 'shopping', label: 'Shopping', emoji: '🛍️', color: '#C2457A', light: '#E07BA3', hint: 'Souvenirs, clothes, gifts' },
  { id: 'stay', label: 'Stay', emoji: '🏨', color: '#7357C2', light: '#9D86E0', hint: 'Hotels, hostels, night bus' },
  { id: 'fees', label: 'Essentials', emoji: '🧾', color: '#A35A28', light: '#CB8452', hint: 'SIM, insurance, visas, city tax' },
  { id: 'others', label: 'Others', emoji: '✨', color: '#2A9D8F', light: '#5CC2B5', hint: 'Anything else' },
];

export const CATEGORY_BY_ID = Object.fromEntries(CATEGORIES.map((c) => [c.id, c])) as Record<CategoryId, Category>;

export const categoryOf = (id: string): Category => CATEGORY_BY_ID[id as CategoryId] ?? CATEGORY_BY_ID.others;
