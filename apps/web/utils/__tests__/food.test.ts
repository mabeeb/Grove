import { beforeEach, describe, expect, it, vi } from 'vitest';

const mockStorage = new Map<string, string>();
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: vi.fn(async (key: string) => (mockStorage.has(key) ? mockStorage.get(key)! : null)),
    setItem: vi.fn(async (key: string, value: string) => { mockStorage.set(key, value); }),
    removeItem: vi.fn(async (key: string) => { mockStorage.delete(key); }),
  },
}));

import {
  foodGradeLabel,
  foodPregnancyNote,
  getRecentFoodScans,
  isValidBarcode,
  lookupFood,
  makeFoodProduct,
  normaliseBarcode,
  normaliseNutriments,
  nutritionForAmount,
  parseServing,
  saveRecentFoodScan,
  isTeenForFood,
} from '../food';
import type { UserAnswers } from '../planEngine';

const productBody = {
  status: 1,
  product: {
    code: '1234567890123',
    product_name: 'Example noodles',
    brands: 'Example brand',
    serving_size: '30 g',
    serving_quantity: '30',
    image_front_small_url: 'https://example.test/food.jpg',
    nutriscore_grade: 'c',
    nutriments: {
      'energy-kcal_100g': 400,
      proteins_100g: '9.5',
      sugars_100g: 4,
      fat_100g: 15.2,
      salt_100g: 1.1,
    },
  },
};

beforeEach(() => {
  mockStorage.clear();
  vi.restoreAllMocks();
});

describe('barcode helpers', () => {
  it('accepts 8 to 14 digits and strips spacing', () => {
    expect(normaliseBarcode('123 456 789 0123')).toBe('1234567890123');
    expect(isValidBarcode('12345678')).toBe(true);
    expect(isValidBarcode('12345678901234')).toBe(true);
    expect(isValidBarcode('123')).toBe(false);
    expect(isValidBarcode('123456789012345')).toBe(false);
  });

  it('reads serving size and quantity', () => {
    expect(parseServing('1 pack (30 g)', 30)).toEqual({ amount: 30, unit: 'g', label: '30 g' });
    expect(parseServing('250 ml', null)).toEqual({ amount: 250, unit: 'ml', label: '250 ml' });
    expect(parseServing('', null)).toEqual({ amount: 100, unit: 'g', label: '100 g' });
  });

  it('keeps missing nutrient values missing', () => {
    expect(normaliseNutriments({ 'energy-kcal_100g': '100' })).toEqual({
      calories: 100,
      protein: null,
      sugar: null,
      fat: null,
      salt: null,
    });
    expect(normaliseNutriments({ energy_100g: 418.4 }).calories).toBe(100);
  });

  it('scales per 100 g values to the chosen serving', () => {
    expect(nutritionForAmount({ calories: 400, protein: 10, sugar: 5, fat: 20, salt: 1 }, 30)).toEqual({
      calories: 120,
      protein: 3,
      sugar: 1.5,
      fat: 6,
      salt: 0.3,
    });
  });
});

describe('Open Food Facts lookup', () => {
  it('builds a product from the response', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, status: 200, json: async () => productBody })) as unknown as typeof fetch;
    const result = await lookupFood('1234567890123', fetchMock);
    expect(result.status).toBe('found');
    if (result.status !== 'found') throw new Error('missing product');
    expect(result.product.name).toBe('Example noodles');
    expect(result.product.serving.amount).toBe(30);
    expect(result.product.per100.calories).toBe(400);
    expect(result.product.grade).toBe('C');
    expect(foodGradeLabel(result.product.grade)).toBe('Open Food Facts grade: C');
  });

  it('reports not found and offline calmly', async () => {
    const notFound = vi.fn(async () => ({ ok: true, status: 200, json: async () => ({ status: 0 }) })) as unknown as typeof fetch;
    expect(await lookupFood('12345678', notFound)).toEqual({ status: 'not_found' });
    const offline = vi.fn(async () => ({ ok: false, status: 503, json: async () => ({}) })) as unknown as typeof fetch;
    expect(await lookupFood('12345678', offline)).toEqual({ status: 'offline' });
    const invalid = vi.fn() as unknown as typeof fetch;
    expect(await lookupFood('12', invalid)).toEqual({ status: 'invalid' });
  });

  it('returns null when the API has no product name or object', () => {
    expect(makeFoodProduct(null)).toBeNull();
    expect(makeFoodProduct({ code: '12345678' })?.name).toBe('Unnamed product');
  });
});

describe('food groups and recent scans', () => {
  it('detects teens and pregnancy notes', () => {
    const teen = { date_of_birth: '2012-01-01', pregnancy_status: 'no' } as UserAnswers;
    const pregnancy = {
      date_of_birth: '1994-01-01',
      pregnancy_status: 'yes',
      pregnancy: { due_date: '2027-06-01', complication: false },
    } as UserAnswers;
    const now = new Date('2026-11-30T09:00:00');
    expect(isTeenForFood(teen, now)).toBe(true);
    expect(isTeenForFood(pregnancy, now)).toBe(false);
    expect(foodPregnancyNote(pregnancy)).toBe('Ask your doctor or midwife about food in pregnancy');
  });

  it('stores recent scans once per barcode and caps the list', async () => {
    const fetchMock = vi.fn(async () => ({ ok: true, status: 200, json: async () => productBody })) as unknown as typeof fetch;
    const result = await lookupFood('1234567890123', fetchMock);
    if (result.status !== 'found') throw new Error('missing product');
    await saveRecentFoodScan(result.product, new Date('2026-11-30T09:00:00'));
    await saveRecentFoodScan(result.product, new Date('2026-11-30T10:00:00'));
    const recent = await getRecentFoodScans();
    expect(recent).toHaveLength(1);
    expect(recent[0].scannedAt).toBe(new Date('2026-11-30T10:00:00').toISOString());
  });
});
