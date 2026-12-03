export type TagGroup = 'api' | 'personal';

export interface TagTaxonomyEntry {
  name: string;
  group: TagGroup;
}

/**
 * Tags pessoais/subjetivas: NÃO são preenchidas automaticamente pela API.
 * Dependem do critério pessoal, emoção ou contexto da sessão do usuário.
 */
export const PERSONAL_TAG_NAMES: readonly string[] = [
  'Emocionante',
  'Final Épico',
  'Trágico',
  'Em Família',
  'Repetido',
  'TOP250',
  'Gore',
  'Vilão',
  'Criança Malvada',
  'Abuso Familiar',
];

/**
 * Tags temáticas/objetivas: mapeadas a partir de keywords, gêneros, estúdios,
 * coleções e roteiristas/autores do TMDB de forma curada (sem spam em inglês).
 */
export const API_THEMATIC_TAG_NAMES: readonly string[] = [
  'Personagem LGBT',
  'Super Poder',
  'Demônio',
  'Aliens',
  'Bruxo',
  'Vampiro',
  'Fantasma',
  'Viagem no Tempo',
  'Zumbi',
  'Lobisomem',
  'Dragão',
  'Natal',
  'Halloween',
  'Dystopia/Apocalipse',
  'Robô',
  'Espaço',
  'Multiverso',
  'Animais Antropomórficos',
  'Colégio/Escola',
  'Sequestro',
  'Serial Killer',
  'Vírus / Epidemia',
  'Fatos Reais',
  'Crime Real',
  'Baseado em Anime',
  'Baseado em Jogo',
  'Baseado em Livro',
  'Paródia',
  'Remake',
  'Preto e Branco',
  'Mudo',
  'Marvel',
  'DC',
  'X-Men',
  'Stephen King',
  'Invocaverso',
  'Coletânea',
  'Religião',
  'Preconceito',
];

function normalizeKey(value: string | null | undefined): string {
  return String(value || '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ');
}

const API_TAG_KEY_SET = new Set<string>([
  ...API_THEMATIC_TAG_NAMES.map(normalizeKey),
  'dystopia',
  'distopia',
  'distopia/apocalipse',
  'sk',
  'invocaversus',
]);

const PERSONAL_TAG_KEY_SET = new Set<string>(PERSONAL_TAG_NAMES.map(normalizeKey));

export function getTagGroup(tagName: string): TagGroup {
  const key = normalizeKey(tagName);
  if (API_TAG_KEY_SET.has(key)) return 'api';
  if (PERSONAL_TAG_KEY_SET.has(key)) return 'personal';
  return 'personal';
}

interface KeywordRule {
  tag: string;
  exactKeywords: string[];
}

const KEYWORD_RULES: KeywordRule[] = [
  {
    tag: 'Personagem LGBT',
    exactKeywords: [
      'lgbt',
      'lgbtq',
      'lgbtq+',
      'lgbt teen',
      'gay',
      'gay theme',
      'gay kiss',
      'gay teenager',
      'gay couple',
      'gay love',
      'gay interest',
      'male homosexuality',
      'female homosexuality',
      'homosexuality',
      'homosexual',
      'lesbian',
      'lesbian relationship',
      'bisexual',
      'transgender',
      'transgender woman',
      'transgender man',
      'non-binary',
      'queer',
      'coming out',
      "boys' love (bl)",
      "girls' love (gl)",
      'drag queen',
      'same-sex relationship',
      'same sex marriage',
    ],
  },
  {
    tag: 'Super Poder',
    exactKeywords: [
      'superhero',
      'superhero team',
      'superhero teamup',
      'teen superhero',
      'masked superhero',
      'female superhero',
      'aging superhero',
      'super power',
      'superpower',
      'superhuman',
      'super speed',
      'super strength',
      'telekinesis',
    ],
  },
  {
    tag: 'Demônio',
    exactKeywords: [
      'demon',
      'demonic',
      'demonic spirit',
      'demonic possession',
      'exorcism',
      'devil',
      'satan',
      'satanism',
      'antichrist',
      'evil spirit',
      'malevolent spirit',
      'demonology',
    ],
  },
  {
    tag: 'Aliens',
    exactKeywords: [
      'alien',
      'aliens',
      'extraterrestrial',
      'extraterrestrial technology',
      'alien contact',
      'alien invasion',
      'alien language',
      'alien technology',
      'ufo',
      'alien abduction',
      'first contact',
    ],
  },
  {
    tag: 'Bruxo',
    exactKeywords: [
      'witch',
      'witchcraft',
      'wizard',
      'sorcerer',
      'sorcery',
      'warlock',
      'black magic',
      'coven',
      'witch burning',
    ],
  },
  {
    tag: 'Vampiro',
    exactKeywords: [
      'vampire',
      'vampire bat',
      'vampire hunter',
      'dracula',
      'nosferatu',
      'dhampir',
    ],
  },
  {
    tag: 'Fantasma',
    exactKeywords: [
      'ghost',
      'ghost child',
      'haunting',
      'haunted house',
      'haunted hotel',
      'poltergeist',
      'apparition',
      'specter',
    ],
  },
  {
    tag: 'Viagem no Tempo',
    exactKeywords: [
      'time travel',
      'time loop',
      'time machine',
      'time paradox',
      'time-manipulation',
      'alternate timeline',
    ],
  },
  {
    tag: 'Zumbi',
    exactKeywords: [
      'zombie',
      'zombie apocalypse',
      'living dead',
      'undead',
      'flesh-eating zombie',
    ],
  },
  {
    tag: 'Lobisomem',
    exactKeywords: ['werewolf', 'lycanthropy', 'werewolves'],
  },
  {
    tag: 'Dragão',
    exactKeywords: [
      'dragon',
      'dragons',
      'wyvern',
      'dragon slayer',
      'dragon rider',
      'chinese dragon',
      'fire breathing dragon',
    ],
  },
  {
    tag: 'Natal',
    exactKeywords: [
      'christmas',
      'santa claus',
      'christmas eve',
      'christmas tree',
      'krampus',
      'christmas holiday',
    ],
  },
  {
    tag: 'Halloween',
    exactKeywords: [
      'halloween',
      'halloween party',
      'trick or treat',
      'trick-or-treating',
      'samhain',
      'all hallows eve',
    ],
  },
  {
    tag: 'Dystopia/Apocalipse',
    exactKeywords: [
      'dystopia',
      'dystopian',
      'dystopian nightmare',
      'apocalypse',
      'post-apocalyptic',
      'post-apocalyptic future',
      'end of the world',
      'doomsday',
      'zombie apocalypse',
      'totalitarianism',
      'police state',
    ],
  },
  {
    tag: 'Robô',
    exactKeywords: [
      'robot',
      'robots',
      'cyborg',
      'android',
      'synthezoid',
      'mecha',
      'mech',
      'automaton',
      'humanoid robot',
      'killer robot',
      'droid',
      'bionic',
      'cybernetic',
    ],
  },
  {
    tag: 'Multiverso',
    exactKeywords: [
      'multiverse',
      'alternate universe',
      'alternative reality',
      'alternate reality',
      'alternate dimension',
      'interdimensional travel',
      'parallel universe',
      'parallel world',
    ],
  },
  {
    tag: 'Animais Antropomórficos',
    exactKeywords: [
      'anthropomorphism',
      'talking animal',
      'anthropomorphic animal',
    ],
  },
  {
    tag: 'Colégio/Escola',
    exactKeywords: [
      'high school',
      'school',
      'boarding school',
      'high school student',
      'high school friends',
      'school party',
      'elementary school',
      'middle school',
      'kindergarten',
      'college',
      'college student',
      'university',
    ],
  },
  {
    tag: 'Sequestro',
    exactKeywords: [
      'kidnapping',
      'abduction',
      'hostage',
      'ransom',
      'child abduction',
      'captive',
      'captivity',
    ],
  },
  {
    tag: 'Fatos Reais',
    exactKeywords: [
      'based on true story',
      'based on real events',
      'true story',
      'biopic',
      'docudrama',
    ],
  },
  {
    tag: 'Crime Real',
    exactKeywords: ['true crime'],
  },
  {
    tag: 'Baseado em Anime',
    exactKeywords: ['anime', 'based on anime', 'based on manga', 'manga'],
  },
  {
    tag: 'Baseado em Jogo',
    exactKeywords: ['based on video game', 'video game adaptation', 'based on game'],
  },
  {
    tag: 'Paródia',
    exactKeywords: ['parody', 'spoof', 'mockumentary'],
  },
  {
    tag: 'Preto e Branco',
    exactKeywords: ['black and white', 'monochrome'],
  },
  {
    tag: 'Mudo',
    exactKeywords: ['silent film'],
  },
  {
    tag: 'Coletânea',
    exactKeywords: ['anthology', 'horror anthology', 'omnibus', 'portmanteau'],
  },
  {
    tag: 'Religião',
    exactKeywords: [
      'religion',
      'religion and supernatural',
      'christianity',
      'catholic',
      'catholicism',
      'roman catholic church',
      'bible',
      'priest',
      'nun',
      'cult',
      'paganism',
      'faith',
      'belief in god',
      'religious fanaticism',
      'bible thumper',
      'prayer',
      'church',
      'islam',
      'judaism',
      'buddhism',
      'hinduism',
      'exorcism',
    ],
  },
  {
    tag: 'Espaço',
    exactKeywords: [
      'outer space',
      'spacecraft',
      'spaceship',
      'space station',
      'space travel',
      'space opera',
      'astronaut',
      'planet mars',
      'alien planet',
      'deep space',
      'interstellar',
    ],
  },
  {
    tag: 'Serial Killer',
    exactKeywords: [
      'serial killer',
      'slasher',
      'mass murderer',
      'spree killer',
    ],
  },
  {
    tag: 'Vírus / Epidemia',
    exactKeywords: [
      'virus',
      'pandemic',
      'epidemic',
      'outbreak',
      'contagion',
      'biological weapon',
      'deadly virus',
      'plague',
      'quarantine',
    ],
  },
  {
    tag: 'Baseado em Livro',
    exactKeywords: [
      'based on novel or book',
      'based on novel',
      'based on book',
      'based on short story',
      'based on young adult novel',
      'based on novella',
      "based on children's book",
    ],
  },
  {
    tag: 'Remake',
    exactKeywords: [
      'remake',
      'horror remake',
      'live action remake',
    ],
  },
  {
    tag: 'Preconceito',
    exactKeywords: [
      'racism',
      'racist',
      'homophobia',
      'xenophobia',
      'segregation',
      'discrimination',
      'prejudice',
      'antisemitism',
      'transphobia',
      'sexism',
      'apartheid',
      'hate crime',
      'islamophobia',
      'racial discrimination',
      'stereotype',
    ],
  },
];

export interface TmdbTagExtractionInput {
  keywords?: Array<string | { name?: string }>;
  genres?: Array<string | { name?: string }>;
  companies?: Array<string | { name?: string }>;
  collectionName?: string | null;
  crew?: Array<{ name?: string; job?: string; department?: string }>;
}

export interface TmdbTagExtractionResult {
  suggestedTags: string[];
  rawKeywords: string[];
  matchedReasons: Record<string, string[]>;
}

export function extractCuratedTagsFromTmdb(input: TmdbTagExtractionInput): TmdbTagExtractionResult {
  const rawKeywords = Array.from(
    new Set(
      (input.keywords || [])
        .map((k) => (typeof k === 'string' ? k : k?.name || ''))
        .map((s) => s.trim())
        .filter(Boolean)
    )
  );
  const kwLowerSet = new Set(rawKeywords.map((k) => k.toLowerCase()));

  const genreNorms = new Set(
    (input.genres || [])
      .map((g) => (typeof g === 'string' ? g : g?.name || ''))
      .map(normalizeKey)
      .filter(Boolean)
  );

  const companyNamesLower = (input.companies || [])
    .map((c) => (typeof c === 'string' ? c : c?.name || ''))
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

  const collectionLower = String(input.collectionName || '').trim().toLowerCase();

  const crewNamesLower = (input.crew || [])
    .map((c) => String(c?.name || '').trim().toLowerCase())
    .filter(Boolean);

  const suggestedSet = new Set<string>();
  const matchedReasons: Record<string, string[]> = {};

  const addTag = (tag: string, reason: string) => {
    suggestedSet.add(tag);
    if (!matchedReasons[tag]) matchedReasons[tag] = [];
    if (!matchedReasons[tag].includes(reason)) {
      matchedReasons[tag].push(reason);
    }
  };

  // 1. Regras curadas por keywords exatas do TMDB
  for (const rule of KEYWORD_RULES) {
    for (const kw of rule.exactKeywords) {
      if (kwLowerSet.has(kw)) {
        addTag(rule.tag, `kw:${kw}`);
      }
    }
  }

  // 2. Crime Real: além de "true crime", detecta Documentário+Crime ou Crime baseado em fatos reais
  const hasCrimeGenre = genreNorms.has('crime') || genreNorms.has('policial');
  const hasDocGenre = genreNorms.has('documentario') || genreNorms.has('documentary');
  if (hasCrimeGenre && (hasDocGenre || suggestedSet.has('Fatos Reais'))) {
    addTag('Crime Real', hasDocGenre ? 'genre:Documentário+Crime' : 'genre:Crime+Fatos Reais');
  }

  // 3. Marvel
  const isMarvelCompany = companyNamesLower.some(
    (c) => c.includes('marvel studios') || c.includes('marvel entertainment')
  );
  if (isMarvelCompany) {
    addTag('Marvel', 'company:Marvel');
  }
  if (kwLowerSet.has('marvel cinematic universe (mcu)') || kwLowerSet.has('marvel comics')) {
    addTag('Marvel', 'kw:Marvel');
  }

  // 4. DC
  const isDcCompany = companyNamesLower.some(
    (c) =>
      c === 'dc' ||
      c.includes('dc comics') ||
      c.includes('dc entertainment') ||
      c.includes('dc studios') ||
      c.includes('dc films')
  );
  if (isDcCompany) {
    addTag('DC', 'company:DC');
  }
  if (
    kwLowerSet.has('dc extended universe (dceu)') ||
    kwLowerSet.has('dc comics') ||
    kwLowerSet.has('dc universe')
  ) {
    addTag('DC', 'kw:DC');
  }

  // 5. X-Men
  if (
    collectionLower.includes('x-men') ||
    collectionLower.includes('wolverine') ||
    collectionLower.includes('deadpool')
  ) {
    addTag('X-Men', `collection:${input.collectionName}`);
  }
  if (kwLowerSet.has('x-men') || (suggestedSet.has('Marvel') && kwLowerSet.has('mutant'))) {
    addTag('X-Men', 'kw:X-Men/Mutant');
  }

  // 6. Stephen King (créditos de roteiro/obra ou keyword)
  if (crewNamesLower.some((n) => n === 'stephen king')) {
    addTag('Stephen King', 'crew:Stephen King');
  }
  if (kwLowerSet.has('stephen king')) {
    addTag('Stephen King', 'kw:stephen king');
  }

  // 7. Invocaverso (coleção Invocação do Mal / Annabelle / A Freira / La Llorona)
  if (
    collectionLower.includes('conjuring') ||
    collectionLower.includes('invocação do mal') ||
    collectionLower.includes('invocacao do mal') ||
    collectionLower.includes('annabelle') ||
    collectionLower.includes('the nun') ||
    collectionLower.includes('a freira') ||
    collectionLower.includes('la llorona')
  ) {
    addTag('Invocaverso', `collection:${input.collectionName}`);
  }

  // Ordena seguindo a ordem canônica de API_THEMATIC_TAG_NAMES
  const orderMap = new Map(API_THEMATIC_TAG_NAMES.map((t, idx) => [t, idx]));
  const suggestedTags = Array.from(suggestedSet).sort(
    (a, b) => (orderMap.get(a) ?? 999) - (orderMap.get(b) ?? 999)
  );

  return {
    suggestedTags,
    rawKeywords,
    matchedReasons,
  };
}
