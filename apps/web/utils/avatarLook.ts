// What a person can choose for their avatar, and the safe reading of a saved one (19 Dec 2026).
// The figure starts as a dressed mannequin (tone null). Body shape is only ever the person's own choice:
// training, weight and progress never change it.

export interface Option { id: string; label: string }
export interface Colour extends Option { hex: string }

/** From light to dark. The number is what is saved, so a tone keeps its number for good: new ones get the next number. */
export const SKIN_TONES: Colour[] = [
  { id: '5', label: 'Fair', hex: '#F8DCC6' }, { id: '0', label: 'Light', hex: '#F1C9A5' }, { id: '6', label: 'Honey', hex: '#E5B585' }, { id: '1', label: 'Golden', hex: '#D9A066' },
  { id: '7', label: 'Caramel', hex: '#C08650' }, { id: '2', label: 'Bronze', hex: '#A8693D' }, { id: '8', label: 'Copper', hex: '#935738' }, { id: '9', label: 'Chestnut', hex: '#86522F' },
  { id: '3', label: 'Brown', hex: '#7A4A2A' }, { id: '10', label: 'Cocoa', hex: '#633B23' }, { id: '4', label: 'Deep brown', hex: '#4E2F1E' }, { id: '11', label: 'Ebony', hex: '#392218' },
];
export const HAIR_COLOURS: Colour[] = [
  { id: 'black', label: 'Black', hex: '#0D0A09' }, { id: 'brown', label: 'Brown', hex: '#3B2416' }, { id: 'honey', label: 'Honey', hex: '#A5703A' },
  { id: 'copper', label: 'Copper', hex: '#9A4519' }, { id: 'burgundy', label: 'Burgundy', hex: '#5A1629' }, { id: 'grey', label: 'Grey', hex: '#8B8782' },
];
export const EYE_COLOURS: Colour[] = [
  { id: 'dark', label: 'Dark brown', hex: '#2A1409' }, { id: 'brown', label: 'Brown', hex: '#6B3C17' }, { id: 'hazel', label: 'Hazel', hex: '#8A6A2C' }, { id: 'grey', label: 'Grey', hex: '#76848A' },
];
export const CLOTH_COLOURS: Colour[] = [
  { id: 'teal', label: 'Teal', hex: '#0D9488' }, { id: 'orange', label: 'Orange', hex: '#F97316' }, { id: 'yellow', label: 'Yellow', hex: '#F5B301' }, { id: 'red', label: 'Red', hex: '#DC2F45' },
  { id: 'pink', label: 'Pink', hex: '#EC6FA0' }, { id: 'purple', label: 'Purple', hex: '#7C3AED' }, { id: 'blue', label: 'Blue', hex: '#2563EB' }, { id: 'denim', label: 'Denim', hex: '#3D6690' },
  { id: 'navy', label: 'Navy', hex: '#1B2A4A' }, { id: 'green', label: 'Green', hex: '#3F8F4F' }, { id: 'brown', label: 'Brown', hex: '#7A4524' }, { id: 'wine', label: 'Wine', hex: '#6D1A2E' }, { id: 'black', label: 'Black', hex: '#17191C' }, { id: 'stone', label: 'Stone', hex: '#BDB8AE' }, { id: 'white', label: 'White', hex: '#F2F1ED' },
];
export const BACKGROUNDS: Colour[] = [
  { id: 'mint', label: 'Mint', hex: '#5CC9A7' }, { id: 'sunset', label: 'Sunset', hex: '#F97344' }, { id: 'sky', label: 'Sky', hex: '#4C8DF0' },
  { id: 'berry', label: 'Berry', hex: '#9B4DE0' }, { id: 'lime', label: 'Lime', hex: '#79BF3A' }, { id: 'night', label: 'Night', hex: '#10172A' },
];

const o = (id: string, label: string): Option => ({ id, label });
export const FIGURES = [o('female', 'Woman'), o('male', 'Man')];
export const BODIES = [o('slim', 'Slim'), o('average', 'Average'), o('athletic', 'Athletic'), o('strong', 'Strong'), o('full', 'Full')];
/** More shapes for a woman's figure, and the chest. Only for people aged 18 or over: teenagers use Grove too. */
export const WOMAN_BODIES = [o('hourglass', 'Slim and shapely'), o('curvy', 'Curvy'), o('pear', 'Wide hips'), o('apple', 'Round middle'), o('plus', 'Full and curvy')];
export const CHESTS = [o('small', 'Small'), o('medium', 'Medium'), o('full', 'Full'), o('fuller', 'Very full')];
export const FACES = [o('natural', 'Natural'), o('oval', 'Oval'), o('round', 'Round'), o('square', 'Square'), o('long', 'Long'), o('heart', 'Heart'), o('diamond', 'Diamond')];
export const CHINS = [o('natural', 'Natural'), o('pointed', 'Pointed'), o('wide', 'Wide'), o('strong', 'Strong'), o('short', 'Short'), o('dimple', 'Dimple')];
export const NOSES = [o('natural', 'Natural'), o('broad', 'Broad'), o('slim', 'Slim'), o('button', 'Button'), o('long', 'Long')];
export const LIPS = [o('natural', 'Natural'), o('full', 'Full'), o('slim', 'Slim'), o('wide', 'Wide'), o('small', 'Small')];
export const EYES = [o('natural', 'Natural'), o('big', 'Big'), o('narrow', 'Narrow'), o('almond', 'Almond'), o('hooded', 'Hooded')];
export const BROWS = [o('natural', 'Natural'), o('soft', 'Soft'), o('thick', 'Thick'), o('thin', 'Thin'), o('straight', 'Straight'), o('arched', 'Arched')];
export const HAIRS = [o('none', 'Bald'), o('shaved', 'Shaved'), o('low', 'Low cut'), o('curls', 'Curls'), o('afro', 'Afro'), o('puff', 'High puff'), o('cornrows', 'Cornrows'), o('braids', 'Braids'), o('locs', 'Locs'), o('headwrap', 'Headwrap'), o('hijab', 'Hijab')];
export const BEARDS = [o('none', 'None'), o('stubble', 'Stubble'), o('short', 'Short'), o('full', 'Full')];
export const OUTFITS = [o('none', 'Top and bottoms'), o('ankaradress', 'Ankara dress'), o('maxidress', 'Long dress'), o('boubou', 'Boubou'), o('agbada', 'Agbada'), o('senatorset', 'Senator'), o('suit', 'Suit'), o('tracksuit', 'Tracksuit'), o('dungarees', 'Dungarees')];
export const TOPS = [o('tee', 'T-shirt'), o('polo', 'Polo'), o('jersey', 'Football top'), o('print', 'Ankara top'), o('adire', 'Adire top'), o('longsleeve', 'Long sleeve'), o('stripetee', 'Stripes'), o('sweatshirt', 'Sweatshirt'), o('hoodie', 'Hoodie'), o('tracktop', 'Track top'), o('shirt', 'Shirt'), o('stripeshirt', 'Striped shirt'), o('jacket', 'Jacket'), o('senator', 'Kaftan top')];
export const BOTTOMS = [o('jeans', 'Jeans'), o('trousers', 'Trousers'), o('joggers', 'Joggers'), o('trackpants', 'Track pants'), o('leggings', 'Leggings'), o('capri', 'Short leggings'), o('shorts', 'Shorts'), o('widetrousers', 'Wide trousers'), o('printtrousers', 'Ankara trousers'), o('kneeskirt', 'Knee skirt'), o('longskirt', 'Long skirt'), o('printskirt', 'Ankara skirt')];
export const SHOE_STYLES = [o('trainers', 'Trainers'), o('slipons', 'Slip-ons'), o('leather', 'Leather shoes')];
export const EXTRAS = [o('glasses', 'Glasses'), o('sunglasses', 'Sunglasses'), o('earrings', 'Hoops'), o('studs', 'Ear studs'), o('necklace', 'Necklace'), o('headband', 'Headband'), o('watch', 'Watch'), o('headphones', 'Headphones')];

export interface AvatarLook {
  /** 0 to 4, or null while the figure is still a mannequin. */
  tone: number | null;
  figure: string; body: string; chest: string; face: string; chin: string; nose: string; lips: string; eyes: string; brows: string; eyeColor: string;
  hair: string; hairColor: string; wrapColor: string; beard: string;
  /** A whole outfit, or 'none' to choose a top and bottoms. */
  outfit: string; outfitColor: string; shoeStyle: string;
  top: string; topColor: string; bottom: string; bottomColor: string; shoes: string; extras: string[]; bandColor: string; bg: string;
  /** The profile picture made from this figure when it was saved. */
  pic?: string;
}

export const DEFAULT_LOOK: AvatarLook = {
  tone: null, figure: 'female', body: 'average', chest: 'medium', face: 'natural', chin: 'natural', nose: 'natural', lips: 'natural', eyes: 'natural', brows: 'natural', eyeColor: 'dark',
  hair: 'low', hairColor: 'black', wrapColor: 'orange', beard: 'none',
  outfit: 'none', outfitColor: 'blue', shoeStyle: 'trainers',
  top: 'tee', topColor: 'stone', bottom: 'joggers', bottomColor: 'stone', shoes: 'stone', extras: [], bandColor: 'orange', bg: 'mint',
};

const CHOICES: Partial<Record<keyof AvatarLook, Option[]>> = {
  figure: FIGURES, body: [...BODIES, ...WOMAN_BODIES], chest: CHESTS, face: FACES, chin: CHINS, nose: NOSES, lips: LIPS, eyes: EYES, brows: BROWS, eyeColor: EYE_COLOURS, hair: HAIRS, hairColor: HAIR_COLOURS,
  wrapColor: CLOTH_COLOURS, beard: BEARDS, outfit: OUTFITS, outfitColor: CLOTH_COLOURS, shoeStyle: SHOE_STYLES, top: TOPS, topColor: CLOTH_COLOURS, bottom: BOTTOMS, bottomColor: CLOTH_COLOURS, shoes: CLOTH_COLOURS, bandColor: CLOTH_COLOURS, bg: BACKGROUNDS,
};

export const MAX_PICTURE_LENGTH = 150_000;
/** Only a small JPEG made by the avatar itself counts as its picture. */
export function isAvatarPicture(value: unknown): value is string {
  return typeof value === 'string' && value.length <= MAX_PICTURE_LENGTH && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(value);
}

/** A saved look, with anything unknown put back to its starting choice. Older avatars (skin tone and hair only) still open. */
export function readLook(saved: unknown): AvatarLook {
  const s = (saved && typeof saved === 'object' ? saved : {}) as Record<string, unknown>;
  const look: AvatarLook = { ...DEFAULT_LOOK, extras: [] };
  if (Number.isInteger(s.tone) && (s.tone as number) >= 0 && (s.tone as number) < SKIN_TONES.length) look.tone = s.tone as number;
  const hair = s.hair === 'wrap' ? 'headwrap' : s.hair;
  for (const key of Object.keys(CHOICES) as (keyof AvatarLook)[]) {
    const value = key === 'hair' ? hair : s[key];
    if (CHOICES[key]!.some((c) => c.id === value)) (look as unknown as Record<string, unknown>)[key] = value;
  }
  if (Array.isArray(s.extras)) look.extras = EXTRAS.map((e) => e.id).filter((id) => (s.extras as unknown[]).includes(id));
  if (isAvatarPicture(s.pic)) look.pic = s.pic;
  return look;
}

/** The shapes someone may choose. */
export const bodiesFor = (figure: string, adult: boolean): Option[] => (figure === 'female' && adult ? [...BODIES, ...WOMAN_BODIES] : BODIES);
/** Puts a shape that isn't offered (a man's figure, or someone under 18) back to the usual one. */
export function allowedLook(look: AvatarLook, adult: boolean): AvatarLook {
  const body = bodiesFor(look.figure, adult).some((b) => b.id === look.body) ? look.body : 'average';
  const chest = look.figure === 'female' && adult ? look.chest : 'medium';
  return body === look.body && chest === look.chest ? look : { ...look, body, chest };
}

/** Only one thing can be worn over the eyes, in the ears, or over the head at a time. */
const ONE_OF = [['glasses', 'sunglasses'], ['earrings', 'studs'], ['headband', 'headphones']];
export function toggleExtra(extras: string[], id: string): string[] {
  if (extras.includes(id)) return extras.filter((e) => e !== id);
  const rivals = ONE_OF.find((g) => g.includes(id)) ?? [];
  return [...extras.filter((e) => !rivals.includes(e)), id];
}

/** A scarf covers the ears and hair, so these can't be seen with one. */
export const COVERED_BY_SCARF = ['earrings', 'studs', 'headband', 'headphones'];
export const isScarf = (hair: string) => hair === 'headwrap' || hair === 'hijab';
