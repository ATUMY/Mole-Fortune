export const TILE_IDS = Object.freeze({
  AIR: 'air',
  SOIL: 'soil',
  CLAY: 'clay',
  SAND: 'sand',
  STONE: 'stone',
  COAL: 'coal',
  LIMESTONE: 'limestone',
  IRON_ORE: 'iron_ore',
  COPPER_ORE: 'copper_ore',
  SILVER_ORE: 'silver_ore',
  GOLD_ORE: 'gold_ore',
  QUARTZ: 'quartz',
  CRYSTAL: 'crystal',
  GRANITE: 'granite',
  SLATE: 'slate',
});

export const TILE_CATEGORIES = Object.freeze({
  EMPTY: 'empty',
  SOIL: 'soil',
  ROCK: 'rock',
  ORE: 'ore',
  MINERAL: 'mineral',
});

const RAW_TILE_DEFINITIONS = {
  [TILE_IDS.AIR]: {
    id: TILE_IDS.AIR,
    name: 'Пустота',
    category: TILE_CATEGORIES.EMPTY,
    color: 'transparent',
    secondaryColor: 'transparent',
    hardness: 0,
    breakable: false,
    description: 'Открытое воздушное пространство над поверхностью или выработанная полость.',
  },
  [TILE_IDS.SOIL]: {
    id: TILE_IDS.SOIL,
    name: 'Земля',
    category: TILE_CATEGORIES.SOIL,
    color: '#5a3f28',
    secondaryColor: '#452e1c',
    hardness: 1,
    breakable: true,
    description: 'Плодородный верхний грунт с мелкими корнями и органическими вкраплениями.',
  },
  [TILE_IDS.CLAY]: {
    id: TILE_IDS.CLAY,
    name: 'Глина',
    category: TILE_CATEGORIES.SOIL,
    color: '#8e5539',
    secondaryColor: '#704029',
    hardness: 1.5,
    breakable: true,
    description: 'Плотный вязкий слой глины тёплого терракотового оттенка.',
  },
  [TILE_IDS.SAND]: {
    id: TILE_IDS.SAND,
    name: 'Песок',
    category: TILE_CATEGORIES.SOIL,
    color: '#b79862',
    secondaryColor: '#987c49',
    hardness: 1,
    breakable: true,
    description: 'Сыпучая песчаная прослойка в верхних горизонтах грунта.',
  },
  [TILE_IDS.STONE]: {
    id: TILE_IDS.STONE,
    name: 'Камень',
    category: TILE_CATEGORIES.ROCK,
    color: '#596166',
    secondaryColor: '#444b50',
    hardness: 2.5,
    breakable: true,
    description: 'Базовая подземная порода средней прочности.',
  },
  [TILE_IDS.COAL]: {
    id: TILE_IDS.COAL,
    name: 'Уголь',
    category: TILE_CATEGORIES.ORE,
    color: '#34393e',
    secondaryColor: '#1b1e22',
    hardness: 3,
    breakable: true,
    description: 'Слой ископаемого каменного угля с матовыми сколами.',
  },
  [TILE_IDS.LIMESTONE]: {
    id: TILE_IDS.LIMESTONE,
    name: 'Известняк',
    category: TILE_CATEGORIES.ROCK,
    color: '#9b9682',
    secondaryColor: '#817c69',
    hardness: 3,
    breakable: true,
    description: 'Светлая осадочная порода со слоистой текстурой.',
  },
  [TILE_IDS.IRON_ORE]: {
    id: TILE_IDS.IRON_ORE,
    name: 'Железная руда',
    category: TILE_CATEGORIES.ORE,
    color: '#5e5b59',
    secondaryColor: '#a85f3c',
    hardness: 4,
    breakable: true,
    description: 'Каменный пласт с бурыми включениями железистого минерала.',
  },
  [TILE_IDS.COPPER_ORE]: {
    id: TILE_IDS.COPPER_ORE,
    name: 'Медная руда',
    category: TILE_CATEGORIES.ORE,
    color: '#4e5957',
    secondaryColor: '#c26f43',
    hardness: 4.5,
    breakable: true,
    description: 'Плотная порода с прожилками самородной меди и лёгкой патиной.',
  },
  [TILE_IDS.SILVER_ORE]: {
    id: TILE_IDS.SILVER_ORE,
    name: 'Серебряная руда',
    category: TILE_CATEGORIES.ORE,
    color: '#4b535c',
    secondaryColor: '#c6d1da',
    hardness: 5.5,
    breakable: true,
    description: 'Тёмный сланцевый блок с холодными блестящими жилами серебра.',
  },
  [TILE_IDS.GOLD_ORE]: {
    id: TILE_IDS.GOLD_ORE,
    name: 'Золотая руда',
    category: TILE_CATEGORIES.ORE,
    color: '#5c554b',
    secondaryColor: '#d9a838',
    hardness: 6.5,
    breakable: true,
    description: 'Глубинная порода с ценными самородными вкраплениями золота.',
  },
  [TILE_IDS.QUARTZ]: {
    id: TILE_IDS.QUARTZ,
    name: 'Кварц',
    category: TILE_CATEGORIES.MINERAL,
    color: '#737b80',
    secondaryColor: '#dde5e8',
    hardness: 5,
    breakable: true,
    description: 'Светлый полупрозрачный минерал, встречающийся в известняковых и глубинных жилах.',
  },
  [TILE_IDS.CRYSTAL]: {
    id: TILE_IDS.CRYSTAL,
    name: 'Редкий кристалл',
    category: TILE_CATEGORIES.MINERAL,
    color: '#3b4f58',
    secondaryColor: '#5db9b1',
    hardness: 7.5,
    breakable: true,
    description: 'Редкий глубинный самоцвет с чёткими природными гранями.',
  },
  [TILE_IDS.GRANITE]: {
    id: TILE_IDS.GRANITE,
    name: 'Гранит',
    category: TILE_CATEGORIES.ROCK,
    color: '#695456',
    secondaryColor: '#503f41',
    hardness: 7,
    breakable: true,
    description: 'Очень твёрдая глубинная магматическая порода с зернистой структурой.',
  },
  [TILE_IDS.SLATE]: {
    id: TILE_IDS.SLATE,
    name: 'Сланец',
    category: TILE_CATEGORIES.ROCK,
    color: '#3c454d',
    secondaryColor: '#2b3239',
    hardness: 5.5,
    breakable: true,
    description: 'Тёмная слоистая порода средних и глубоких горизонтов шахты.',
  },
};

export const TileDefinitions = Object.freeze(
  Object.fromEntries(
    Object.entries(RAW_TILE_DEFINITIONS).map(([key, def]) => [
      key,
      Object.freeze({ ...def }),
    ])
  )
);

const FALLBACK_TILE = TileDefinitions[TILE_IDS.STONE];

export function hasTileDefinition(tileId) {
  return (
    typeof tileId === 'string' &&
    Object.prototype.hasOwnProperty.call(TileDefinitions, tileId)
  );
}

export function getTileDefinition(tileId) {
  if (hasTileDefinition(tileId)) {
    return TileDefinitions[tileId];
  }
  return FALLBACK_TILE;
}

export function getAllTileDefinitions() {
  return Object.values(TileDefinitions);
}

export default TileDefinitions;
