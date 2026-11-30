import { ageOn, type UserAnswers } from './planEngine';
import { getData, saveData, STORAGE_KEYS } from './storage';

export interface FoodNutrition {
  calories: number | null;
  protein: number | null;
  sugar: number | null;
  fat: number | null;
  salt: number | null;
}

export interface FoodServing {
  amount: number;
  unit: 'g' | 'ml';
  label: string;
}

export interface FoodProduct {
  code: string;
  name: string;
  brand: string | null;
  imageUrl: string | null;
  serving: FoodServing;
  per100: FoodNutrition;
  grade: string | null;
  source: string;
}

export interface RecentFoodScan {
  code: string;
  name: string;
  brand: string | null;
  scannedAt: string;
  grade: string | null;
  serving: FoodServing;
  per100: FoodNutrition;
  imageUrl: string | null;
}

export type FoodLookupResult =
  | { status: 'found'; product: FoodProduct }
  | { status: 'not_found' }
  | { status: 'invalid' }
  | { status: 'offline' };

export const EMPTY_NUTRITION: FoodNutrition = {
  calories: null,
  protein: null,
  sugar: null,
  fat: null,
  salt: null,
};

export const DEFAULT_SERVING: FoodServing = { amount: 100, unit: 'g', label: '100 g' };

export function normaliseBarcode(value: string): string {
  return String(value || '').replace(/\D/g, '');
}

export function isValidBarcode(value: string): boolean {
  const code = normaliseBarcode(value);
  return code.length >= 8 && code.length <= 14;
}

function readNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const parsed = Number(value.replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function field(raw: Record<string, unknown>, key: string): number | null {
  return readNumber(raw[key]);
}

export function normaliseNutriments(raw: Record<string, unknown> | null | undefined): FoodNutrition {
  if (!raw || typeof raw !== 'object') return { ...EMPTY_NUTRITION };
  const caloriesKcal = field(raw, 'energy-kcal_100g');
  const energyKj = field(raw, 'energy_100g');
  return {
    calories: caloriesKcal ?? (energyKj !== null ? Math.round((energyKj / 4.184) * 10) / 10 : null),
    protein: field(raw, 'proteins_100g'),
    sugar: field(raw, 'sugars_100g'),
    fat: field(raw, 'fat_100g'),
    salt: field(raw, 'salt_100g'),
  };
}

export function parseServing(servingSize: unknown, servingQuantity: unknown): FoodServing {
  const quantity = readNumber(servingQuantity);
  if (quantity && quantity > 0) {
    return { amount: quantity, unit: 'g', label: `${Math.round(quantity)} g` };
  }
  if (typeof servingSize === 'string' && servingSize.trim()) {
    const text = servingSize.trim();
    const match = text.match(/(\d+(?:[.,]\d+)?)\s*(kg|g|ml|cl|l)\b/i);
    if (match) {
      const value = Number(match[1].replace(',', '.'));
      const unit = match[2].toLowerCase();
      if (Number.isFinite(value) && value > 0) {
        if (unit === 'kg') return { amount: value * 1000, unit: 'g', label: text };
        if (unit === 'l') return { amount: value * 1000, unit: 'ml', label: text };
        if (unit === 'cl') return { amount: value * 10, unit: 'ml', label: text };
        return { amount: value, unit: unit === 'ml' ? 'ml' : 'g', label: text };
      }
    }
  }
  return { ...DEFAULT_SERVING };
}

export function nutritionForAmount(per100: FoodNutrition, amount: number): FoodNutrition {
  const factor = Math.max(0, amount) / 100;
  const scale = (value: number | null) => (value === null ? null : Math.round(value * factor * 10) / 10);
  return {
    calories: scale(per100.calories),
    protein: scale(per100.protein),
    sugar: scale(per100.sugar),
    fat: scale(per100.fat),
    salt: scale(per100.salt),
  };
}

export function makeFoodProduct(raw: any): FoodProduct | null {
  if (!raw || typeof raw !== 'object') return null;
  const code = normaliseBarcode(raw.code);
  const name = typeof raw.product_name === 'string' && raw.product_name.trim()
    ? raw.product_name.trim()
    : typeof raw.generic_name === 'string' && raw.generic_name.trim()
      ? raw.generic_name.trim()
      : 'Unnamed product';
  const brand = typeof raw.brands === 'string' && raw.brands.trim() ? raw.brands.trim() : null;
  const grade = typeof raw.nutriscore_grade === 'string' && /^[a-e]$/i.test(raw.nutriscore_grade)
    ? raw.nutriscore_grade.toUpperCase()
    : null;
  return {
    code,
    name,
    brand,
    imageUrl: typeof raw.image_front_small_url === 'string' ? raw.image_front_small_url : null,
    serving: parseServing(raw.serving_size, raw.serving_quantity),
    per100: normaliseNutriments(raw.nutriments),
    grade,
    source: 'Open Food Facts',
  };
}

const FOOD_FIELDS = [
  'code',
  'product_name',
  'generic_name',
  'brands',
  'serving_size',
  'serving_quantity',
  'nutriments',
  'image_front_small_url',
  'nutriscore_grade',
].join(',');

export async function lookupFood(
  barcode: string,
  fetchImpl: typeof fetch = fetch
): Promise<FoodLookupResult> {
  const code = normaliseBarcode(barcode);
  if (!isValidBarcode(code)) return { status: 'invalid' };
  const url = `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${FOOD_FIELDS}`;
  try {
    const response = await fetchImpl(url, {
      headers: {
        Accept: 'application/json',
        'User-Agent': 'WorkoutApp/1.0 (food barcode lookup)',
      },
    });
    if (!response.ok) {
      if (response.status === 404) return { status: 'not_found' };
      return { status: 'offline' };
    }
    const body = await response.json();
    if (!body || body.status === 0 || !body.product) return { status: 'not_found' };
    const product = makeFoodProduct(body.product);
    if (!product) return { status: 'not_found' };
    return { status: 'found', product };
  } catch {
    return { status: 'offline' };
  }
}

export function foodGradeLabel(grade: string | null): string | null {
  if (!grade) return null;
  return `Open Food Facts grade: ${grade.toUpperCase()}`;
}

export function isTeenForFood(answers: UserAnswers | null | undefined, now: Date = new Date()): boolean {
  if (!answers?.date_of_birth) return false;
  try {
    return ageOn(answers.date_of_birth, now) < 18;
  } catch {
    return false;
  }
}

export function foodPregnancyNote(answers: UserAnswers | null | undefined): string | null {
  if (answers?.pregnancy_status === 'yes' && answers.pregnancy) {
    return 'Ask your doctor or midwife about food in pregnancy';
  }
  if (answers?.after_birth?.cleared) {
    return 'Ask your doctor or midwife about food after birth';
  }
  return null;
}

export function toRecentFoodScan(product: FoodProduct, now: Date = new Date()): RecentFoodScan {
  return {
    code: product.code,
    name: product.name,
    brand: product.brand,
    scannedAt: now.toISOString(),
    grade: product.grade,
    serving: product.serving,
    per100: product.per100,
    imageUrl: product.imageUrl,
  };
}

export async function getRecentFoodScans(): Promise<RecentFoodScan[]> {
  const saved = await getData<RecentFoodScan[]>(STORAGE_KEYS.FOOD_RECENTS).catch(() => null);
  if (!Array.isArray(saved)) return [];
  return saved.filter((item) => item && typeof item.code === 'string' && typeof item.name === 'string').slice(0, 8);
}

export async function saveRecentFoodScan(product: FoodProduct, now: Date = new Date()): Promise<RecentFoodScan[]> {
  const current = await getRecentFoodScans();
  const next = [toRecentFoodScan(product, now), ...current.filter((item) => item.code !== product.code)].slice(0, 8);
  await saveData(STORAGE_KEYS.FOOD_RECENTS, next);
  return next;
}
