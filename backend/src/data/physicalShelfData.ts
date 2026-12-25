export type PhysicalMediaCategory =
  | 'bluray_original'
  | 'bluray_alternativo'
  | 'dvd_original';

export interface PhysicalShelfCategoryMeta {
  id: PhysicalMediaCategory;
  title: string;
  shortLabel: string;
  subtitle: string;
  badgeLabel: string;
}

export interface PhysicalShelfFilmSeed {
  tmdbId: number;
  title: string;
  originalTitle: string;
  releaseYear: number | null;
  runtime: number | null;
  genres: string[];
  countries: string[];
  directors: string[];
  cast: string[];
  writers: string[];
  composers: string[];
  cinematographers: string[];
  producers: string[];
  studios: string[];
  tagline: string;
  certificationBr: string | null;
  sceneStills: string[];
  posterUrl: string | null;
  backdropUrl: string | null;
  overview: string;
  voteAverage: number | null;
}

export interface PhysicalShelfItemSeed {
  id: string;
  category: PhysicalMediaCategory;
  displayTitle: string;
  editionLabel?: string;
  isBoxSet?: boolean;
  spineStyle: {
    bg: string;
    accent: string;
    text?: string;
  };
  films: PhysicalShelfFilmSeed[];
}

export const PHYSICAL_SHELF_CATEGORIES: PhysicalShelfCategoryMeta[] = [
  {
    id: 'bluray_original',
    title: 'Blu-rays Originais',
    shortLabel: 'Blu-ray Original',
    subtitle: 'Edições oficiais de fábrica em alta definição e boxes especiais',
    badgeLabel: 'BLU-RAY',
  },
  {
    id: 'bluray_alternativo',
    title: 'Blu-rays Alternativos / Autorados',
    shortLabel: 'Blu-ray Alternativo',
    subtitle: 'Edições customizadas, autoradas e tiragens especiais',
    badgeLabel: 'BD ALT',
  },
  {
    id: 'dvd_original',
    title: 'DVDs Originais',
    shortLabel: 'DVD Original',
    subtitle: 'Edições clássicas no formato tradicional de coleção',
    badgeLabel: 'DVD',
  },
];

export const PHYSICAL_SHELF_ITEMS: PhysicalShelfItemSeed[] = [
  {
    "id": "br-a-chegada",
    "category": "bluray_original",
    "displayTitle": "A Chegada",
    "spineStyle": {
      "bg": "#0f172a",
      "accent": "#38bdf8"
    },
    "films": [
      {
        "tmdbId": 329865,
        "title": "A Chegada",
        "originalTitle": "Arrival",
        "releaseYear": 2016,
        "runtime": 116,
        "genres": [
          "Drama",
          "Ficção científica",
          "Mistério"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Denis Villeneuve"
        ],
        "cast": [
          "Amy Adams",
          "Jeremy Renner",
          "Forest Whitaker",
          "Michael Stuhlbarg",
          "Mark O'Brien",
          "馬泰",
          "Abigail Pniowsky",
          "Julia Scarlett Dan"
        ],
        "writers": [
          "Eric Heisserer"
        ],
        "composers": [
          "Jóhann Jóhannsson"
        ],
        "cinematographers": [
          "Bradford Young"
        ],
        "producers": [
          "Shawn Levy",
          "Karen Lunder",
          "Dan Levine"
        ],
        "studios": [
          "FilmNation Entertainment",
          "Lava Bear Films",
          "21 Laps Entertainment"
        ],
        "tagline": "Por que eles estão aqui?",
        "certificationBr": "10",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/8MUZz7oPXQftFTslZpRP3CVMOoq.jpg",
          "https://image.tmdb.org/t/p/w780/r8FD6CC3GgjWaGVkZh00AcedfpA.jpg",
          "https://image.tmdb.org/t/p/w780/uKPbFF08QkRMvIAsgCh1soeyPhZ.jpg",
          "https://image.tmdb.org/t/p/w780/iTyh3hqTUjiRqQo8Uz1w1KtQti9.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/3rDwbFpn6z5HJUgDjpfhEePx8VI.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/8MUZz7oPXQftFTslZpRP3CVMOoq.jpg",
        "overview": "Quando seres interplanetários deixam marcas na Terra, a Dra. Louise Banks, uma linguista especialista no assunto, é procurada por militares para traduzir os sinais e desvendar se os alienígenas representam uma ameaça. No entanto, a resposta para todas as perguntas e mistérios coloca em risco  a vida de Louise e a de toda a humanidade.",
        "voteAverage": 7.6
      }
    ]
  },
  {
    "id": "br-a-hora-do-espanto",
    "category": "bluray_original",
    "displayTitle": "A Hora do Espanto",
    "editionLabel": "Edição de 2 discos",
    "spineStyle": {
      "bg": "#1e0b16",
      "accent": "#ef4444"
    },
    "films": [
      {
        "tmdbId": 58151,
        "title": "A Hora do Espanto",
        "originalTitle": "Fright Night",
        "releaseYear": 2011,
        "runtime": 106,
        "genres": [
          "Terror",
          "Comédia"
        ],
        "countries": [
          "Índia",
          "Estados Unidos"
        ],
        "directors": [
          "Craig Gillespie"
        ],
        "cast": [
          "Anton Yelchin",
          "Colin Farrell",
          "Toni Collette",
          "David Tennant",
          "Imogen Poots",
          "Christopher Mintz-Plasse",
          "Dave Franco",
          "Reid Ewing"
        ],
        "writers": [
          "Marti Noxon",
          "Tom Holland"
        ],
        "composers": [
          "Ramin Djawadi"
        ],
        "cinematographers": [
          "Javier Aguirresarobe"
        ],
        "producers": [
          "Michael De Luca",
          "Alison R. Rosenzweig"
        ],
        "studios": [
          "Gaeta / Rosenzweig Films",
          "DreamWorks Pictures",
          "Michael De Luca Productions"
        ],
        "tagline": "Você não pode fugir do mal quando ele mora ao lado",
        "certificationBr": "16",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/hTfAhmwSqr79bQAAf5n68q2lw0v.jpg",
          "https://image.tmdb.org/t/p/w780/llSmoD6mmfIQIQspwbckAYd110Z.jpg",
          "https://image.tmdb.org/t/p/w780/tnZqY8OiVgGGnwkYpyvzALFbmKd.jpg",
          "https://image.tmdb.org/t/p/w780/r0BcHa2kYI3D6qJS79CYSN8DH1Z.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/3FRvJEZFB2eNtYKJlopC5LI3i6O.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/hTfAhmwSqr79bQAAf5n68q2lw0v.jpg",
        "overview": "Charley está encantado por sua namorada Amy, o que faz com que ele não dê muita atenção ao papo do amigo Ed sobre o fato do novo vizinho dele, Jerry Dandridge, ser um vampiro. Na verdade, nem mesmo sua mãe Jane acredita que ele possa fazer mal a alguém, mas o sumiço de Ed faz com que Charley comece a investigar e sua descoberta coloca todos em perigo. A única salvação parece ser Peter Vincent, famoso mágico da cidade que parece entender de vampiros, mas depois afirma ser tudo fantasia. E agora?",
        "voteAverage": 6.3
      }
    ]
  },
  {
    "id": "br-hugo-cabret",
    "category": "bluray_original",
    "displayTitle": "A Invenção de Hugo Cabret",
    "spineStyle": {
      "bg": "#172554",
      "accent": "#fbbf24"
    },
    "films": [
      {
        "tmdbId": 44826,
        "title": "A Invenção de Hugo Cabret",
        "originalTitle": "Hugo",
        "releaseYear": 2011,
        "runtime": 126,
        "genres": [
          "Aventura",
          "Drama",
          "Família"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Martin Scorsese"
        ],
        "cast": [
          "Asa Butterfield",
          "Ben Kingsley",
          "Chloë Grace Moretz",
          "Sacha Baron Cohen",
          "Ray Winstone",
          "Emily Mortimer",
          "Christopher Lee",
          "Helen McCrory"
        ],
        "writers": [
          "John Logan"
        ],
        "composers": [
          "Howard Shore"
        ],
        "cinematographers": [
          "Robert Richardson"
        ],
        "producers": [
          "Tim Headington",
          "Martin Scorsese",
          "Graham King"
        ],
        "studios": [
          "GK Films",
          "Infinitum Nihil"
        ],
        "tagline": "Um dos diretores mais lendários do nosso tempo leva você a uma aventura extraordinária.",
        "certificationBr": "10",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/Aj81Gu3u1a64qXFOLDuF5gdxyy0.jpg",
          "https://image.tmdb.org/t/p/w780/jlh5bNiSPcbQ79Nt31kE2GxIR3h.jpg",
          "https://image.tmdb.org/t/p/w780/hOqEO1NevBoYjQBWlJwKPt2rvKm.jpg",
          "https://image.tmdb.org/t/p/w780/hzdlDnCrgUlizHRY7JEjSQCRyhg.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/df4KBKhswf9GODVQqBAsHVJP5HG.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/Aj81Gu3u1a64qXFOLDuF5gdxyy0.jpg",
        "overview": "Paris, anos 30. Hugo Cabret é um órfão que vive escondido nas paredes da estação de trem. Ele guarda consigo um robô quebrado, deixado por seu pai. Um dia, ao fugir do inspetor, ele conhece Isabelle, uma jovem com quem faz amizade. Logo Hugo descobre que ela tem uma chave com o fecho em forma de coração, exatamente do mesmo tamanho da fechadura existente no robô. O robô volta então a funcionar, levando a dupla a tentar resolver um mistério mágico.",
        "voteAverage": 7.2
      }
    ]
  },
  {
    "id": "br-origem-dos-guardioes",
    "category": "bluray_original",
    "displayTitle": "A Origem dos Guardiões",
    "spineStyle": {
      "bg": "#0c2340",
      "accent": "#60a5fa"
    },
    "films": [
      {
        "tmdbId": 81188,
        "title": "A Origem dos Guardiões",
        "originalTitle": "Rise of the Guardians",
        "releaseYear": 2012,
        "runtime": 97,
        "genres": [
          "Ação",
          "Aventura",
          "Animação",
          "Família",
          "Fantasia"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Peter Ramsey"
        ],
        "cast": [
          "Chris Pine",
          "Alec Baldwin",
          "Jude Law",
          "Isla Fisher",
          "Hugh Jackman",
          "Dakota Goyo",
          "Isabella Blake-Thomas",
          "Jacob Bertrand"
        ],
        "writers": [
          "David Lindsay-Abaire"
        ],
        "composers": [
          "Alexandre Desplat"
        ],
        "cinematographers": [],
        "producers": [
          "Nancy Bernstein",
          "Christina Steinberg"
        ],
        "studios": [
          "DreamWorks Animation"
        ],
        "tagline": "As lendas se unem.",
        "certificationBr": "L",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/46IGtYNjpIvQYRIQlb2X493Wh8x.jpg",
          "https://image.tmdb.org/t/p/w780/5TocKDeCb9vF7R8Xq32kyPUfx8C.jpg",
          "https://image.tmdb.org/t/p/w780/9xH31pfwXY6qvmhYhTguI1yOib4.jpg",
          "https://image.tmdb.org/t/p/w780/ePiMkavsyOIaimuYZEkbj7MyPD2.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/hLiI13YstciHqiuHCkD786wpIYn.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/46IGtYNjpIvQYRIQlb2X493Wh8x.jpg",
        "overview": "As crianças do mundo inteiro são protegidas por um seleto grupo de guardiões: Papai Noel, Fada do Dente, Coelho da Páscoa e Sandman. São eles que garantem a inocência e as lendas infantis. Mas um espírito maligno, o Breu, pretende transformar todos os sonhos em pesadelo, despertando medo em todas as crianças. Para combater este adversário poderoso, a Lua designa um novo guardião para ajudar o grupo: Jack Frost, um garotinho invisível que controla o inverno. Sem conhecer sua própria vocação de guardião, ele embarca em uma aventura na qual vai descobrir tanto sobre as crianças quanto sobre seu próprio passado.",
        "voteAverage": 7.4
      }
    ]
  },
  {
    "id": "br-setima-alma",
    "category": "bluray_original",
    "displayTitle": "A Sétima Alma",
    "spineStyle": {
      "bg": "#18181b",
      "accent": "#dc2626"
    },
    "films": [
      {
        "tmdbId": 43931,
        "title": "A Sétima Alma",
        "originalTitle": "My Soul to Take",
        "releaseYear": 2010,
        "runtime": 107,
        "genres": [
          "Terror"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Wes Craven"
        ],
        "cast": [
          "Max Thieriot",
          "John Magaro",
          "Denzel Whitaker",
          "Zena Grey",
          "Nick Lashaway",
          "Paulina Olszynski",
          "Emily Meade",
          "Jeremy Chu"
        ],
        "writers": [
          "Wes Craven"
        ],
        "composers": [
          "Marco Beltrami"
        ],
        "cinematographers": [
          "Petra Korner"
        ],
        "producers": [
          "Wes Craven",
          "Anthony Katagas",
          "Iya Labunka"
        ],
        "studios": [
          "Rogue Pictures",
          "Relativity Media",
          "Corvus Corax Productions"
        ],
        "tagline": "Only one has the power to save their souls.",
        "certificationBr": "16",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/s2k1T7LbdRJ7EbtdeO9B8pmG47p.jpg",
          "https://image.tmdb.org/t/p/w780/x4SkKn0SgcKAxd9MvzB8X6s7GFg.jpg",
          "https://image.tmdb.org/t/p/w780/nIkuvDAdluDBJf2mkSk1Fs0QYjn.jpg",
          "https://image.tmdb.org/t/p/w780/gbzdsWshzRCt14fSBdDtdFHnvll.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/8tAJocbUDJduVv0G3wcbERtG7ys.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/s2k1T7LbdRJ7EbtdeO9B8pmG47p.jpg",
        "overview": "Numa pequena cidade existe a lenda de que um assassino serial jurou na noite de sua morte que voltaria para matar as sete crianças que nasceram naquele dia. Passados 16 anos, pessoas começam a sumir e um dos principais suspeitos também nasceu na fatídica data. Seu nome é Adam \"Bug\" Heller (Max Thieriot), ele sofre de terríveis pesadelos sobre crimes, não sabe se pode ajudar seus amigos ou se tem um \"trabalho\" para continuar.",
        "voteAverage": 5.5
      }
    ]
  },
  {
    "id": "br-avenida-do-terror-388",
    "category": "bluray_original",
    "displayTitle": "Avenida do Terror, 388",
    "spineStyle": {
      "bg": "#141418",
      "accent": "#a1a1aa"
    },
    "films": [
      {
        "tmdbId": 73943,
        "title": "Avenida do Terror, 388",
        "originalTitle": "388 Arletta Avenue",
        "releaseYear": 2011,
        "runtime": 87,
        "genres": [
          "Thriller",
          "Terror"
        ],
        "countries": [
          "Canadá"
        ],
        "directors": [
          "Randall Cole"
        ],
        "cast": [
          "Nick Stahl",
          "Mia Kirshner",
          "Devon Sawa",
          "Charlotte Sullivan",
          "Aaron Abrams",
          "Krista Bridges",
          "Daniel Lévesque",
          "Gerry Dee"
        ],
        "writers": [
          "Randall Cole"
        ],
        "composers": [],
        "cinematographers": [
          "Gavin Smith"
        ],
        "producers": [
          "Steven Hoban"
        ],
        "studios": [
          "Copperheart Entertainment"
        ],
        "tagline": "",
        "certificationBr": null,
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/dDGKfYF90ZJFiqrcAOhNIBmxUeL.jpg",
          "https://image.tmdb.org/t/p/w780/3NvhMOrFzCRdhkL1Lc8AEh0JTSu.jpg",
          "https://image.tmdb.org/t/p/w780/arzUSIftk9pJcXFLvMtDdaN1p3S.jpg",
          "https://image.tmdb.org/t/p/w780/6ZudiO41buQsrwnAxV3qsoXT9xe.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/aK1ACo13ZHEJFO8fLxOMexhGxXW.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/dDGKfYF90ZJFiqrcAOhNIBmxUeL.jpg",
        "overview": "Filmado a partir do ponto de vista de cameras escondidas, o filme segue o casal James e Amy Deakin. Eles são filmados por um observador misterioso em sua casa, nas ruas e em seu local de trabalho. O assediador usa informações obtidas nas filmagens procurando rachaduras na relação do casal e sutilmente os manipulando ao seu favor. Até que Amy, de repente, desaparece e James não tem certeza se ela foi raptada ou simplesmente o deixou. Os atos do algoz se tornam cada vez mais violentos e James tenta desesperadamente descobrir quem está por trás do terror a fim de salvar sua esposa. Mas parece que o observador está sempre a um passo na frente da jogada...",
        "voteAverage": 5.1
      }
    ]
  },
  {
    "id": "br-boa-noite-mamae",
    "category": "bluray_original",
    "displayTitle": "Boa Noite, Mamãe!",
    "spineStyle": {
      "bg": "#27272a",
      "accent": "#e4e4e7"
    },
    "films": [
      {
        "tmdbId": 284303,
        "title": "Boa Noite, Mamãe!",
        "originalTitle": "Ich seh, Ich seh",
        "releaseYear": 2015,
        "runtime": 99,
        "genres": [
          "Terror",
          "Mistério",
          "Thriller"
        ],
        "countries": [
          "Áustria"
        ],
        "directors": [
          "Severin Fiala",
          "Veronika Franz"
        ],
        "cast": [
          "Elias Schwarz",
          "Lukas Schwarz",
          "Susanne Wuest",
          "Hans Escher",
          "Elfriede Schatz",
          "Karl Purker",
          "Georg Deliovsky",
          "Christian Steindl"
        ],
        "writers": [
          "Veronika Franz",
          "Severin Fiala"
        ],
        "composers": [
          "Olga Neuwirth"
        ],
        "cinematographers": [
          "Martin Gschlacht"
        ],
        "producers": [
          "Ulrich Seidl"
        ],
        "studios": [
          "Koch Media",
          "Ulrich Seidl Filmproduktion",
          "Radius Productions"
        ],
        "tagline": "O seu pior pesadelo está em casa.",
        "certificationBr": "16",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/59ngv0FYgQvtHzcJKD76qNaEID7.jpg",
          "https://image.tmdb.org/t/p/w780/sAL08jstWHVSQ4MwR1AFulhy891.jpg",
          "https://image.tmdb.org/t/p/w780/g2fziL6LeOSnCCR8zEthQjj5EvO.jpg",
          "https://image.tmdb.org/t/p/w780/lVXzDzVk4IFoPyqLDdYSq93ZMAp.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/pl3rsmrUuNjnanlxFE1rjazlYPJ.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/sAL08jstWHVSQ4MwR1AFulhy891.jpg",
        "overview": "Está no auge do verão. Numa casa isolada na zona rural entre bosques e o campo residem dois irmãos gêmeos, de 10 anos, que estão esperando por sua mãe. Quando ela volta, com o rosto cheio de curativos e coberto por ataduras, após uma cirurgia plástica, nada é como era antes. Distante e misteriosa, ela se fecha no mundo dela e não interage mais com os filhos ou com o mundo exterior. Começando a duvidar que esta mulher é realmente sua mãe, os meninos decidem descobrir a verdade a qualquer preço.",
        "voteAverage": 6.7
      }
    ]
  },
  {
    "id": "br-caso-39",
    "category": "bluray_original",
    "displayTitle": "Caso 39",
    "spineStyle": {
      "bg": "#111827",
      "accent": "#f87171"
    },
    "films": [
      {
        "tmdbId": 28355,
        "title": "Caso 39",
        "originalTitle": "Case 39",
        "releaseYear": 2009,
        "runtime": 109,
        "genres": [
          "Terror",
          "Mistério",
          "Thriller"
        ],
        "countries": [
          "Canadá",
          "Estados Unidos"
        ],
        "directors": [
          "Christian Alvart"
        ],
        "cast": [
          "Renée Zellweger",
          "Jodelle Ferland",
          "Ian McShane",
          "Bradley Cooper",
          "Adrian Lester",
          "Kerry O'Malley",
          "Callum Keith Rennie",
          "Cynthia Stevenson"
        ],
        "writers": [
          "Ray Wright"
        ],
        "composers": [
          "Michl Britsch"
        ],
        "cinematographers": [
          "Hagen Bogdanski"
        ],
        "producers": [
          "Steve Golin",
          "Lisa Bruce",
          "Kevin Misher"
        ],
        "studios": [
          "Paramount Vantage",
          "Misher Films",
          "Anonymous Content"
        ],
        "tagline": "Alguns casos nunca deveriam ser abertos.",
        "certificationBr": "16",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/1i1Jfc9e15uRM3fGp7Detsjsapw.jpg",
          "https://image.tmdb.org/t/p/w780/ziwE93OzF61KlHbsXBo2WkqQ85b.jpg",
          "https://image.tmdb.org/t/p/w780/dpxetyhEP7gYwjWn0GOG3S9v9As.jpg",
          "https://image.tmdb.org/t/p/w780/qPNoCO4aEpKiXopvJ0qH2HHjvLz.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/2QPs8f22LceRvKLjX177Y6sNcYX.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/1i1Jfc9e15uRM3fGp7Detsjsapw.jpg",
        "overview": "Emily Jenkins (Renée Zellweger) é uma dedicada assistente social que está diante do caso 39, referente à garota Lilith Sullivan (Jodelle Ferland). Os pais de Lilith tentam feri-la, o que faz com que Emily intervenha. Encantada com a garota, Emily oferece que more com ela até que seja encontrada uma família adotiva. Só que há um mistério por trás da garota, já que todos que se aproximam dela aparentam enlouquecer.",
        "voteAverage": 6.3
      }
    ]
  },
  {
    "id": "br-colheita-maldita",
    "category": "bluray_original",
    "displayTitle": "Colheita Maldita",
    "spineStyle": {
      "bg": "#291709",
      "accent": "#f59e0b"
    },
    "films": [
      {
        "tmdbId": 25754,
        "title": "Colheita Maldita",
        "originalTitle": "Children of the Corn",
        "releaseYear": 2009,
        "runtime": 92,
        "genres": [
          "Terror",
          "Thriller",
          "Cinema TV"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Donald P. Borchers"
        ],
        "cast": [
          "David Anders",
          "Kandyse McClure",
          "Remington Jennings",
          "Daniel Newman",
          "Preston Bailey",
          "Robert Gerdisch",
          "Jordan Schmidt",
          "Austin Dreher"
        ],
        "writers": [
          "Donald P. Borchers",
          "Stephen King"
        ],
        "composers": [
          "Jonathan Elias",
          "Nathaniel Morgan"
        ],
        "cinematographers": [
          "Jamie Thompson"
        ],
        "producers": [],
        "studios": [
          "Children of the Corn Productions",
          "Planet Productions",
          "Fox Television Studios"
        ],
        "tagline": "Saiba como tudo começou!",
        "certificationBr": null,
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/hmmLX3wR20VD0kl9moXfI7EqSad.jpg",
          "https://image.tmdb.org/t/p/w780/wb0ojT7DaGrdB9eL3XYDA5xpWkF.jpg",
          "https://image.tmdb.org/t/p/w780/zToHgzGG3BDDe8KnuWzGWOReDlL.jpg",
          "https://image.tmdb.org/t/p/w780/tvMCSfYGUgLKaMZGPoVSTuRenzA.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/jqeSl6S7qoDNKy9k34bFaBELpSy.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/hmmLX3wR20VD0kl9moXfI7EqSad.jpg",
        "overview": "Um casal infeliz decide realizar uma viagem para tentar retomar a felicidade de seu casamento, que se encontra praticamente acabado. No entanto, a jornada de reconciliação será interrompida por um bizarro e aterrorizante fato: o casal encontra, no meio do caminho, um culto formado por crianças assassinas que precisam de sangue humano para completar seus rituais.",
        "voteAverage": 4.4
      }
    ]
  },
  {
    "id": "br-deadpool",
    "category": "bluray_original",
    "displayTitle": "Deadpool",
    "spineStyle": {
      "bg": "#450a0a",
      "accent": "#ef4444"
    },
    "films": [
      {
        "tmdbId": 293660,
        "title": "Deadpool",
        "originalTitle": "Deadpool",
        "releaseYear": 2016,
        "runtime": 107,
        "genres": [
          "Ação",
          "Aventura",
          "Comédia"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Tim Miller"
        ],
        "cast": [
          "Ryan Reynolds",
          "Morena Baccarin",
          "Ed Skrein",
          "T.J. Miller",
          "Gina Carano",
          "Leslie Uggams",
          "Brianna Hildebrand",
          "Stefan Kapičić"
        ],
        "writers": [
          "Rhett Reese",
          "Paul Wernick"
        ],
        "composers": [
          "Tom Holkenborg"
        ],
        "cinematographers": [
          "Ken Seng"
        ],
        "producers": [
          "Ryan Reynolds",
          "Lauren Shuler Donner",
          "Simon Kinberg"
        ],
        "studios": [
          "20th Century Fox",
          "The Donners' Company",
          "Genre Films"
        ],
        "tagline": "Super herói. Super f*#dão. Super sexy.",
        "certificationBr": "16",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/en971MEXui9diirXlogOrPKmsEn.jpg",
          "https://image.tmdb.org/t/p/w780/rFj9IKlL75B2pXhZA60jkNWvxeW.jpg",
          "https://image.tmdb.org/t/p/w780/k2VX0gFu2BEJhvduQTq2ioYp8z7.jpg",
          "https://image.tmdb.org/t/p/w780/wsPO5Jny82b0pksjSvjUHEYHDkz.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/tekExNqal2kcHp8BKiHX5jjxK9J.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/en971MEXui9diirXlogOrPKmsEn.jpg",
        "overview": "Depois de passar por um experimento desonesto que lhe concede um fator de cura acelerado, mas desfigura seu rosto, o ex-agente das Forças Especiais Wade Wilson assume o alter ego de Deadpool. Com suas novas habilidades e um senso de humor sombrio e perverso, Deadpool persegue o homem que quase destruiu sua vida.",
        "voteAverage": 7.6
      }
    ]
  },
  {
    "id": "br-demonio",
    "category": "bluray_original",
    "displayTitle": "Demônio",
    "spineStyle": {
      "bg": "#181210",
      "accent": "#ea580c"
    },
    "films": [
      {
        "tmdbId": 44040,
        "title": "Demônio",
        "originalTitle": "Devil",
        "releaseYear": 2010,
        "runtime": 80,
        "genres": [
          "Terror",
          "Mistério",
          "Thriller"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "John Erick Dowdle"
        ],
        "cast": [
          "Chris Messina",
          "Bojana Novaković",
          "Jenny O'Hara",
          "Logan Marshall-Green",
          "Jacob Vargas",
          "Bokeem Woodbine",
          "Matt Craven",
          "Caroline Dhavernas"
        ],
        "writers": [
          "Brian Nelson",
          "M. Night Shyamalan"
        ],
        "composers": [
          "Fernando Velázquez"
        ],
        "cinematographers": [
          "Tak Fujimoto"
        ],
        "producers": [
          "Sam Mercer",
          "John Rusk",
          "M. Night Shyamalan"
        ],
        "studios": [
          "Universal Pictures",
          "MRC",
          "The Night Chronicles"
        ],
        "tagline": "Coisas ruins acontecem por uma razão.",
        "certificationBr": "16",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/ixdki635IBcNserCl7GHbqiQOJf.jpg",
          "https://image.tmdb.org/t/p/w780/yuGyks7DE9NrRfguRWYomN4KNcm.jpg",
          "https://image.tmdb.org/t/p/w780/y5sgiV4lMiKeo12KA8L88bgWwNk.jpg",
          "https://image.tmdb.org/t/p/w780/hukRou9qxJISRCKOSMIKnoLPYYL.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/t6iFo5XA7MlbSRCBzxCFPvVSmMb.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/ixdki635IBcNserCl7GHbqiQOJf.jpg",
        "overview": "Cinco pessoas que nunca se viram ficam presas em um elevador de um prédio comercial. Antes de chegarem a seus respectivos andares, algo acontece e o elevador para no meio do caminho. O que para muitos já seria motivo de tensão, piora ainda mais porque estranhos e violentos acontecimentos começam a surgir dentro do pequeno espaço, pois alguém ali dentro não é quem aparenta ser. O medo e a maldade tomam conta do local e, do lado de fora, ninguém consegue arranjar um jeito de ajudá-los.",
        "voteAverage": 6.1
      }
    ]
  },
  {
    "id": "br-depois-da-terra",
    "category": "bluray_original",
    "displayTitle": "Depois da Terra",
    "spineStyle": {
      "bg": "#102016",
      "accent": "#4ade80"
    },
    "films": [
      {
        "tmdbId": 82700,
        "title": "Depois da Terra",
        "originalTitle": "After Earth",
        "releaseYear": 2013,
        "runtime": 100,
        "genres": [
          "Ficção científica",
          "Ação",
          "Aventura"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "M. Night Shyamalan"
        ],
        "cast": [
          "Jaden Smith",
          "Will Smith",
          "Sophie Okonedo",
          "Zoë Kravitz",
          "Glenn Morshower",
          "Kristofer Hivju",
          "Sacha Dhawan",
          "Chris Geere"
        ],
        "writers": [
          "Gary Whitta",
          "Will Smith",
          "M. Night Shyamalan"
        ],
        "composers": [
          "James Newton Howard"
        ],
        "cinematographers": [
          "Peter Suschitzky"
        ],
        "producers": [
          "James Lassiter",
          "Will Smith",
          "Caleeb Pinkett"
        ],
        "studios": [
          "Columbia Pictures",
          "Overbrook Entertainment",
          "Blinding Edge Pictures"
        ],
        "tagline": "O perigo é real. O medo é uma escolha.",
        "certificationBr": "12",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/aeqvR4yhyNo8qtKlQv3hbBVFiN6.jpg",
          "https://image.tmdb.org/t/p/w780/e3posvSzYf9PjrQg27W64Kyc8qq.jpg",
          "https://image.tmdb.org/t/p/w780/958IEMxVqU3FFOdZll3PcFLoyef.jpg",
          "https://image.tmdb.org/t/p/w780/pfCp6OmgJW9YzqPRhCD7ItFSicb.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/1Kcjf0DXimg44Z1bEuzXUjJHNqi.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/e3posvSzYf9PjrQg27W64Kyc8qq.jpg",
        "overview": "Cypher embarca em uma viagem espacial ao lado do filho, Kitai, mas uma chuva de asteroides os forçam a pousar na Terra, que há mil anos não é habitada por humanos. Com Cypher gravemente ferido, Kitai enfrenta grandes perigos na busca do sinalizador, o único objeto que pode ajudá-los a voltar para casa.",
        "voteAverage": 5.2
      }
    ]
  },
  {
    "id": "br-doutor-sono",
    "category": "bluray_original",
    "displayTitle": "Doutor Sono",
    "spineStyle": {
      "bg": "#1c1917",
      "accent": "#fb923c"
    },
    "films": [
      {
        "tmdbId": 501170,
        "title": "Doutor Sono",
        "originalTitle": "Doctor Sleep",
        "releaseYear": 2019,
        "runtime": 152,
        "genres": [
          "Terror",
          "Fantasia"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Mike Flanagan"
        ],
        "cast": [
          "Ewan McGregor",
          "Rebecca Ferguson",
          "Kyliegh Curran",
          "Cliff Curtis",
          "Zahn McClarnon",
          "Emily Alyn Lind",
          "Selena Anduze",
          "Robert Longstreet"
        ],
        "writers": [
          "Mike Flanagan"
        ],
        "composers": [
          "Andrew Grush",
          "Taylor Stewart"
        ],
        "cinematographers": [
          "Michael Fimognari"
        ],
        "producers": [
          "Trevor Macy",
          "Jon Berg"
        ],
        "studios": [
          "Vertigo Entertainment",
          "Intrepid Pictures",
          "Warner Bros. Pictures"
        ],
        "tagline": "Ouse voltar",
        "certificationBr": "16",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/ap6Zc5NDOfbZaMhkRDyghbGeLf0.jpg",
          "https://image.tmdb.org/t/p/w780/gKk8Bg4qpHfniAJC3phzCZpkaIg.jpg",
          "https://image.tmdb.org/t/p/w780/1nm0sk8UUx9jHCTHuMKe2jkt4Pn.jpg",
          "https://image.tmdb.org/t/p/w780/A1lvRqwbLz0PIs5QyivFVzCarc6.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/1Sp02vj2faWSF72OqIM9E7HuSG9.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/ap6Zc5NDOfbZaMhkRDyghbGeLf0.jpg",
        "overview": "Ainda marcado pelo trauma que sofreu quando criança no Overlook Hotel, Dan Torrance enfrenta os fantasmas do passado quando conhece Abra, uma adolescente corajosa que precisa desesperadamente de sua ajuda – e que possui uma poderosa capacidade extra-sensorial chamada \"brilho\".",
        "voteAverage": 7.2
      }
    ]
  },
  {
    "id": "br-dracula-historia-nunca-contada",
    "category": "bluray_original",
    "displayTitle": "Drácula: A História Nunca Contada",
    "spineStyle": {
      "bg": "#1e1b2e",
      "accent": "#c084fc"
    },
    "films": [
      {
        "tmdbId": 49017,
        "title": "Dracula: A História Nunca Contada",
        "originalTitle": "Dracula Untold",
        "releaseYear": 2014,
        "runtime": 92,
        "genres": [
          "Terror",
          "Ação",
          "Fantasia"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Gary Shore"
        ],
        "cast": [
          "Luke Evans",
          "Sarah Gadon",
          "Dominic Cooper",
          "Art Parkinson",
          "Charles Dance",
          "Diarmaid Murtagh",
          "Paul Kaye",
          "William Houston"
        ],
        "writers": [
          "Burk Sharpless",
          "Matt Sazama"
        ],
        "composers": [
          "Ramin Djawadi"
        ],
        "cinematographers": [
          "John Schwartzman"
        ],
        "producers": [
          "Michael De Luca"
        ],
        "studios": [
          "Universal Pictures",
          "Legendary Pictures",
          "Michael De Luca Productions"
        ],
        "tagline": "Toda linhagem tem um começo.",
        "certificationBr": "14",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/oa0bHsnrD96miW3Yx10HWb211Sj.jpg",
          "https://image.tmdb.org/t/p/w780/f02FFv77Rh62633YEjimv7C6JM3.jpg",
          "https://image.tmdb.org/t/p/w780/jm3EXw3jDg1Luc3cg9vWN1LaiQV.jpg",
          "https://image.tmdb.org/t/p/w780/dEnQj5lxhJirjWFlMSH6TFNLSzJ.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/cCq6nnwIki2HGg6DjjtFSxxgCUY.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/oa0bHsnrD96miW3Yx10HWb211Sj.jpg",
        "overview": "Os habitantes da Transilvânia sempre foram inimigos dos turcos, com quem tiveram batalhas épicas. Para evitar que sua população fosse massacrada, o rei local aceitou entregar aos turcos centenas de crianças. Entre elas estava seu próprio filho, Vlad Tepes (Luke Evans), que aprendeu com os turcos a arte de guerrear. Logo Vlad ganhou fama pela ferocidade nas batalhas e também por empalar os derrotados. De volta à Transilvânia, onde é nomeado príncipe, ele governa em paz por 10 anos. Só que o rei Mehmed (Dominic Cooper) mais uma vez exige que 100 crianças sejam entregues aos turcos. Vlad se recusa e, com isso, inicia uma nova guerra. Para vencê-la, ele recorre a um ser das trevas (Charles Dance) que vive pela região. Após beber o sangue dele, Vlad se torna um vampiro e ganha poderes sobrehumanos.",
        "voteAverage": 6.5
      }
    ]
  },
  {
    "id": "br-efeito-borboleta-revelacao",
    "category": "bluray_original",
    "displayTitle": "Efeito Borboleta: Revelação",
    "spineStyle": {
      "bg": "#0b1d2c",
      "accent": "#22d3ee"
    },
    "films": [
      {
        "tmdbId": 16258,
        "title": "Efeito Borboleta - Revelação",
        "originalTitle": "The Butterfly Effect 3: Revelations",
        "releaseYear": 2009,
        "runtime": 90,
        "genres": [
          "Ficção científica",
          "Thriller",
          "Drama",
          "Crime"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Seth Grossman"
        ],
        "cast": [
          "Mia Serafino",
          "Rachel Miner",
          "Chris Carmack",
          "Melissa Jones",
          "Lynch R. Travis",
          "Sarah Habel",
          "Chantel Giacalone",
          "Hugh Maguire"
        ],
        "writers": [
          "Holly Brix"
        ],
        "composers": [
          "Adam Balazs"
        ],
        "cinematographers": [
          "Dan Stoloff"
        ],
        "producers": [
          "A.J. Dix",
          "J.C. Spink",
          "Brendan Ferguson"
        ],
        "studios": [
          "After Dark Films",
          "BenderSpink",
          "FilmEngine"
        ],
        "tagline": "Death repeats itself.",
        "certificationBr": "16",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/rJmBb1ZXY5wNsAGLmkLhkYJo0WO.jpg",
          "https://image.tmdb.org/t/p/w780/dZ1Uk7mCn1CHmeDYnlYGo0P0b2D.jpg",
          "https://image.tmdb.org/t/p/w780/foplAbUZrCeWHntCAb2BqFJCZHw.jpg",
          "https://image.tmdb.org/t/p/w780/2KFqRcAtw1IeercHtg9I9WwwoA7.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/HdgTkLzVx08sfUyUNTivb2EoV7.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/dZ1Uk7mCn1CHmeDYnlYGo0P0b2D.jpg",
        "overview": "Sam Reed, que desde que sobreviveu a um incêndio quando era criança ganhou o poder de viajar no tempo. Ele usa seu talento para tentar impedir a morte de Rachel Miner, sua namorada do colegial que fora assassinada vivida pela atriz Rachel Miner. Mas, ao fazer isso, Sam sem querer acaba liberando um perigoso serial killer e terá que lidar com as conseqüências de seus atos.",
        "voteAverage": 5.5
      }
    ]
  },
  {
    "id": "br-filhos-da-escuridao",
    "category": "bluray_original",
    "displayTitle": "Filhos da Escuridão",
    "spineStyle": {
      "bg": "#09090b",
      "accent": "#94a3b8"
    },
    "films": [
      {
        "tmdbId": 64622,
        "title": "Filhos da Escuridão",
        "originalTitle": "Hidden 3D",
        "releaseYear": 2011,
        "runtime": 82,
        "genres": [
          "Terror",
          "Thriller"
        ],
        "countries": [
          "Itália",
          "Canadá"
        ],
        "directors": [
          "Antoine Thomas"
        ],
        "cast": [
          "Sean Clement",
          "Simonetta Solder",
          "Jordan Hayes",
          "Jason Blicker",
          "Bjanka Murgel",
          "Devon Bostick",
          "Alessia Agrosì",
          "Allan Kolman"
        ],
        "writers": [
          "Mariano Baino",
          "Alana Smithy",
          "Coralina Cataldi-Tassoni"
        ],
        "composers": [
          "Alessandro Molinari"
        ],
        "cinematographers": [],
        "producers": [
          "Lorenzo Von Lorch",
          "André Rouleau",
          "Alessandro Verdecchi"
        ],
        "studios": [
          "Caramel Films",
          "Don Carmody Productions",
          "ReDark"
        ],
        "tagline": "Imagine seus piores medos se tornando reais!",
        "certificationBr": null,
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/43U82uXEsPd0fchBT49nSUSXHMz.jpg",
          "https://image.tmdb.org/t/p/w780/r4gPaRBcSmuEhHXgsSyuoEjAVgN.jpg",
          "https://image.tmdb.org/t/p/w780/2FkvtD5J8qzqSgyEBTBNYMXIiuL.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/mVJuiBgeHygy6JLh6KVtJTdPeAH.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/43U82uXEsPd0fchBT49nSUSXHMz.jpg",
        "overview": "Certo dia, BrianCarter recebe uma inesperada herança, um centro de recuperação para viciados, no qual sua mãe desenvolveu um misterioso tratamento experimental. Du­rante uma visita, ele percebe algo sinistro no prédio aban­donado e então encontra um equipamento utilizado para a cura dos internos, que tinha como efeito colateral gerar crianças que se alimentam de vidas humanas, crianças mu­tantes que ainda vivem entre aquelas paredes. Com os mu­tantes à caça de suas novas vítimas, Brian e seus amigos lu­tam para sobreviver ao inacreditável e logo percebem que é melhor que certos segredos nunca sejam descobertos.",
        "voteAverage": 3.4
      }
    ]
  },
  {
    "id": "br-jojo-rabbit",
    "category": "bluray_original",
    "displayTitle": "Jojo Rabbit",
    "spineStyle": {
      "bg": "#3b1d12",
      "accent": "#facc15"
    },
    "films": [
      {
        "tmdbId": 515001,
        "title": "Jojo Rabbit",
        "originalTitle": "Jojo Rabbit",
        "releaseYear": 2019,
        "runtime": 108,
        "genres": [
          "Comédia",
          "Guerra",
          "Drama"
        ],
        "countries": [
          "Nova Zelândia",
          "Estados Unidos"
        ],
        "directors": [
          "Taika Waititi"
        ],
        "cast": [
          "Roman Griffin Davis",
          "Thomasin McKenzie",
          "Scarlett Johansson",
          "Taika Waititi",
          "Sam Rockwell",
          "Rebel Wilson",
          "Alfie Allen",
          "Stephen Merchant"
        ],
        "writers": [
          "Taika Waititi"
        ],
        "composers": [
          "Michael Giacchino"
        ],
        "cinematographers": [
          "Mihai Malaimare Jr."
        ],
        "producers": [
          "Taika Waititi",
          "Chelsea Winstanley",
          "Carthew Neal"
        ],
        "studios": [
          "Fox Searchlight Pictures",
          "Defender Films",
          "Piki Films"
        ],
        "tagline": "Uma sátira anti-ódio.",
        "certificationBr": "14",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/qtgkNOIsFjbqdikd5npGO2Cqsqb.jpg",
          "https://image.tmdb.org/t/p/w780/lTyikzfGgRX5ZqIfVeT26APYfRL.jpg",
          "https://image.tmdb.org/t/p/w780/fNjEw11CfvDliHWBpAD2Izrk3Qx.jpg",
          "https://image.tmdb.org/t/p/w780/yiblPli3rTHBGVCFdaFebPYvWrt.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/tW7uzT7lRcBA00NJw2W2SDSKjCv.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/lTyikzfGgRX5ZqIfVeT26APYfRL.jpg",
        "overview": "Jojo é um garoto alemão solitário que descobre que sua mãe está escondendo uma garota judia no sótão. Ajudado apenas por seu amigo imaginário, Adolf Hitler, Jojo deve enfrentar seu nacionalismo cego enquanto a Segunda Guerra Mundial prossegue.",
        "voteAverage": 8
      }
    ]
  },
  {
    "id": "br-krampus",
    "category": "bluray_original",
    "displayTitle": "Krampus: O Terror do Natal",
    "spineStyle": {
      "bg": "#260d12",
      "accent": "#f87171"
    },
    "films": [
      {
        "tmdbId": 287903,
        "title": "Krampus: O Terror do Natal",
        "originalTitle": "Krampus",
        "releaseYear": 2015,
        "runtime": 98,
        "genres": [
          "Terror",
          "Comédia",
          "Fantasia"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Michael Dougherty"
        ],
        "cast": [
          "Adam Scott",
          "Toni Collette",
          "David Koechner",
          "Allison Tolman",
          "Conchata Ferrell",
          "Emjay Anthony",
          "Stefania LaVie Owen",
          "Krista Stadler"
        ],
        "writers": [
          "Michael Dougherty",
          "Todd Casey",
          "Zach Shields"
        ],
        "composers": [
          "Douglas Pipes"
        ],
        "cinematographers": [
          "Jules O'Loughlin"
        ],
        "producers": [
          "Jon Jashni",
          "Alex Garcia",
          "Thomas Tull"
        ],
        "studios": [
          "Universal Pictures",
          "Legendary Pictures",
          "Zam Pictures"
        ],
        "tagline": "É melhor se comportar.",
        "certificationBr": "12",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/h3X1YZXNeklLNKRVOS6DHGRosog.jpg",
          "https://image.tmdb.org/t/p/w780/vpip36rKLNonjYAZkJSPxM5RCn8.jpg",
          "https://image.tmdb.org/t/p/w780/e7spsAHWMiCJR7fgufagUEs0EhG.jpg",
          "https://image.tmdb.org/t/p/w780/eSJtPyyz90IaXW5JFEJo9WSfPtk.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/5HFWjkHTIenV9nbaRiJtyIBItUX.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/h3X1YZXNeklLNKRVOS6DHGRosog.jpg",
        "overview": "Uma família se prepara para as festas de Natal, mas o pequeno Max não está contente de ver seus familiares brigando o tempo inteiro. Irritado, ele acaba despertando uma força maligna chamada Krampus, que nada mais é do que a sombra do Papai Noel. Este monstro ataca principalmente pessoas que não acreditam no Natal, e coloca em risco Max e toda a sua família.",
        "voteAverage": 6.2
      }
    ]
  },
  {
    "id": "br-exterminador-salvacao",
    "category": "bluray_original",
    "displayTitle": "O Exterminador do Futuro: A Salvação",
    "spineStyle": {
      "bg": "#1f2937",
      "accent": "#f97316"
    },
    "films": [
      {
        "tmdbId": 534,
        "title": "O Exterminador do Futuro: A Salvação",
        "originalTitle": "Terminator Salvation",
        "releaseYear": 2009,
        "runtime": 115,
        "genres": [
          "Ação",
          "Ficção científica",
          "Thriller"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "McG"
        ],
        "cast": [
          "Christian Bale",
          "Sam Worthington",
          "Moon Bloodgood",
          "Helena Bonham Carter",
          "Anton Yelchin",
          "Common",
          "Zach McGowan",
          "Bryce Dallas Howard"
        ],
        "writers": [
          "John Brancato",
          "Michael Ferris"
        ],
        "composers": [
          "Danny Elfman"
        ],
        "cinematographers": [
          "Shane Hurlbut"
        ],
        "producers": [
          "Victor Kubicek",
          "Jeffrey Silver",
          "Moritz Borman"
        ],
        "studios": [
          "The Halcyon Company",
          "Moritz Borman Productions",
          "Wonderland Sound and Vision"
        ],
        "tagline": "O fim começa.",
        "certificationBr": "14",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/zaVANqWHNnCFt0oHbjFSOM0WPbk.jpg",
          "https://image.tmdb.org/t/p/w780/uifaXfJxjTMeNttw5u04nHx1G5w.jpg",
          "https://image.tmdb.org/t/p/w780/aA47323g6COINCoipQtHvDVpYJt.jpg",
          "https://image.tmdb.org/t/p/w780/a25Xg5XDl2YLrcSUdyDaZfCXqMm.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/khMIfRCgsMMqjxuGtJ2dUfJ551R.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/uifaXfJxjTMeNttw5u04nHx1G5w.jpg",
        "overview": "John Connor é o líder da resistência humana contra o domínio das máquinas, coordenadas pela Skynet e seu exército de exterminadores. Quando surge um homem chamado Marcus Wright, cuja última memória que possui é de estar no corredor da morte, Connor precisa descobrir se ele foi enviado do futuro ou resgatado do passado, ao mesmo tempo, em que a Skynet prepara seu ataque definitivo que pode aniquilar a humanidade.",
        "voteAverage": 6.1
      }
    ]
  },
  {
    "id": "br-o-jogo-mortal",
    "category": "bluray_original",
    "displayTitle": "O Jogo Mortal",
    "spineStyle": {
      "bg": "#111827",
      "accent": "#cbd5e1"
    },
    "films": [
      {
        "tmdbId": 183258,
        "title": "O Jogo Mortal",
        "originalTitle": "All Things To All Men",
        "releaseYear": 2013,
        "runtime": 84,
        "genres": [
          "Thriller",
          "Crime"
        ],
        "countries": [
          "Reino Unido"
        ],
        "directors": [
          "George Isaac"
        ],
        "cast": [
          "Toby Stephens",
          "Rufus Sewell",
          "Gabriel Byrne",
          "Leo Gregory",
          "Pierre Mascolo",
          "Terence Maynard",
          "Julian Sands",
          "Elsa Pataky"
        ],
        "writers": [
          "George Isaac"
        ],
        "composers": [
          "Thomas Wander"
        ],
        "cinematographers": [
          "Howard Atherton"
        ],
        "producers": [
          "George Isaac",
          "Pierre Mascolo"
        ],
        "studios": [
          "Universal Pictures",
          "Cipher Films"
        ],
        "tagline": "Once You Are In. There's No Getting Out",
        "certificationBr": "12",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/mVmFKtzE9wwIxpla5EyyFEUaTbX.jpg",
          "https://image.tmdb.org/t/p/w780/20bvTXtbdzmYymjvE5klZPxMNOX.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/gOZXR3uod5ePQoaEa57Eu87noap.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/mVmFKtzE9wwIxpla5EyyFEUaTbX.jpg",
        "overview": "Ambientado na Londres contemporânea, O Jogo Mortal é a história de Riley (Toby Stephens), um ladrão profissional de alto nível contratado para dar o golpe definitivo. Mas Riley inadvertidamente entra em um jogo mortal de gato e rato, entre Parker (Rufus Sewell) chefe de uma arrojada unidade da polícia e Joseph Corso (Gabriel Byrne) um renomado e temido chefe do crime.",
        "voteAverage": 4.3
      }
    ]
  },
  {
    "id": "br-o-pintassilgo",
    "category": "bluray_original",
    "displayTitle": "O Pintassilgo",
    "spineStyle": {
      "bg": "#272017",
      "accent": "#eab308"
    },
    "films": [
      {
        "tmdbId": 472674,
        "title": "O Pintassilgo",
        "originalTitle": "The Goldfinch",
        "releaseYear": 2019,
        "runtime": 149,
        "genres": [
          "Drama",
          "Crime",
          "Mistério"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "John Crowley"
        ],
        "cast": [
          "Ansel Elgort",
          "Oakes Fegley",
          "Nicole Kidman",
          "Jeffrey Wright",
          "Luke Wilson",
          "Sarah Paulson",
          "Willa Fitzgerald",
          "Aneurin Barnard"
        ],
        "writers": [
          "Peter Straughan"
        ],
        "composers": [
          "Trevor Gureckis"
        ],
        "cinematographers": [
          "Roger Deakins"
        ],
        "producers": [
          "Brad Simpson",
          "Nina Jacobson"
        ],
        "studios": [
          "Color Force",
          "Amazon Studios",
          "Warner Bros. Pictures"
        ],
        "tagline": "The story of a stolen life.",
        "certificationBr": "16",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/lXSJETt0cbiemixfHuBpopAg8pT.jpg",
          "https://image.tmdb.org/t/p/w780/3NNrRobiuNXpmTWJIPyo1lgR3Yd.jpg",
          "https://image.tmdb.org/t/p/w780/quQclWrHc4Frij35zNlMf2ThxM4.jpg",
          "https://image.tmdb.org/t/p/w780/2l1EnvqowTFAwcByKeXDwdhiJI0.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/8RVeYA2NKbT50A7ioZmMReLdAsR.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/lXSJETt0cbiemixfHuBpopAg8pT.jpg",
        "overview": "Theodore Decker sobreviveu a um atentado terrorista em uma galeria de arte, mas perdeu sua mãe no local. Vivendo em Las Vegas, ele acaba ingressando em uma carreira perigosa e à margem da lei: a falsificação de obras.",
        "voteAverage": 7.1
      }
    ]
  },
  {
    "id": "br-os-escolhidos",
    "category": "bluray_original",
    "displayTitle": "Os Escolhidos",
    "spineStyle": {
      "bg": "#091521",
      "accent": "#38bdf8"
    },
    "films": [
      {
        "tmdbId": 145135,
        "title": "Os Escolhidos",
        "originalTitle": "Dark Skies",
        "releaseYear": 2013,
        "runtime": 97,
        "genres": [
          "Ficção científica",
          "Thriller",
          "Terror"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Scott Stewart"
        ],
        "cast": [
          "Keri Russell",
          "Josh Hamilton",
          "Dakota Goyo",
          "J.K. Simmons",
          "Trevor St. John",
          "Annie Thurman",
          "Myndy Crist",
          "Josh Wingate"
        ],
        "writers": [
          "Scott Stewart"
        ],
        "composers": [
          "Joseph Bishara"
        ],
        "cinematographers": [
          "David Boyd"
        ],
        "producers": [
          "Jason Blum"
        ],
        "studios": [
          "Cinema Vehicle Services",
          "Alliance Films",
          "Automatik Entertainment"
        ],
        "tagline": "Depois de ter sido escolhido, você pertence a eles.",
        "certificationBr": "14",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/dpacUvALgHNIDriiiYB7qBcG1H0.jpg",
          "https://image.tmdb.org/t/p/w780/iuAvVRvTKQQKhWIU9ZYuzcq7kC.jpg",
          "https://image.tmdb.org/t/p/w780/dygbVJZ2ROkj0F7cVKPNBwHExPt.jpg",
          "https://image.tmdb.org/t/p/w780/oLuAgHcYk9UrulfFJCmYfcnvmgB.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/w6reBLxU6m8aIgga1JyceE15gVY.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/dpacUvALgHNIDriiiYB7qBcG1H0.jpg",
        "overview": "A família Barret leva uma vida pacata e tranquila no subúrbio, mas isso começa a mudar quando uma série de estranhos e misteriosos eventos passa a fazer parte de sua rotina. A família acaba descobrindo que existe uma terrível e mortal força atrás dela e precisará lutar por sua sobrevivência.",
        "voteAverage": 6.4
      }
    ]
  },
  {
    "id": "br-pandorum",
    "category": "bluray_original",
    "displayTitle": "Pandorum",
    "spineStyle": {
      "bg": "#0a161c",
      "accent": "#2dd4bf"
    },
    "films": [
      {
        "tmdbId": 19898,
        "title": "Pandorum",
        "originalTitle": "Pandorum",
        "releaseYear": 2009,
        "runtime": 107,
        "genres": [
          "Ação",
          "Terror",
          "Mistério",
          "Ficção científica",
          "Thriller"
        ],
        "countries": [
          "Alemanha",
          "Reino Unido",
          "Estados Unidos"
        ],
        "directors": [
          "Christian Alvart"
        ],
        "cast": [
          "Ben Foster",
          "Dennis Quaid",
          "Cam Gigandet",
          "Antje Traue",
          "Cung Le",
          "Eddie Rouse",
          "Norman Reedus",
          "André Hennicke"
        ],
        "writers": [
          "Travis Milloy",
          "Christian Alvart"
        ],
        "composers": [
          "Michl Britsch"
        ],
        "cinematographers": [
          "Wedigo von Schultzendorff"
        ],
        "producers": [
          "Robert Kulzer",
          "Paul W. S. Anderson",
          "Jeremy Bolt"
        ],
        "studios": [
          "Impact Pictures",
          "Studio Babelsberg",
          "Summit Entertainment"
        ],
        "tagline": "O medo está próximo.",
        "certificationBr": "14",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/2M5V8VcK02o4R5cxe7Ew1ltaxKr.jpg",
          "https://image.tmdb.org/t/p/w780/840lFdv99SK0l2CQSxPHiQBO0s6.jpg",
          "https://image.tmdb.org/t/p/w780/qyWmkIgVUwHxnzWgI8YjaJR4WWG.jpg",
          "https://image.tmdb.org/t/p/w780/qA6U9t06D9NlyuC3spRIewQSIcs.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/32DXbOlYuiN2En7tPVc65eJoTcJ.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/2M5V8VcK02o4R5cxe7Ew1ltaxKr.jpg",
        "overview": "Em 500 anos a humanidade estará migrando do Planeta Terra pois ele estará morrendo. É quando dois homens acordam em uma nave espacial. Sem saber onde estão, o que estão fazendo lá e quanto tempo se passou uma sensação imediata de vazio é substituída pelo medo que logo se tornará algo inimaginável. Com as poucas lembranças de fatos passados nas suas vidas eles terão que lutar pela sobrevivência de toda a raça humana.",
        "voteAverage": 6.6
      }
    ]
  },
  {
    "id": "br-peter-pan",
    "category": "bluray_original",
    "displayTitle": "Peter Pan",
    "spineStyle": {
      "bg": "#132a1f",
      "accent": "#34d399"
    },
    "films": [
      {
        "tmdbId": 266647,
        "title": "Peter Pan",
        "originalTitle": "Pan",
        "releaseYear": 2015,
        "runtime": 111,
        "genres": [
          "Fantasia",
          "Aventura",
          "Família",
          "Ação"
        ],
        "countries": [
          "Reino Unido",
          "Estados Unidos"
        ],
        "directors": [
          "Joe Wright"
        ],
        "cast": [
          "Levi Miller",
          "Garrett Hedlund",
          "Hugh Jackman",
          "Rooney Mara",
          "Adeel Akhtar",
          "Nonso Anozie",
          "Amanda Seyfried",
          "Kathy Burke"
        ],
        "writers": [
          "Jason Fuchs"
        ],
        "composers": [
          "John Powell"
        ],
        "cinematographers": [
          "Seamus McGarvey",
          "John Mathieson"
        ],
        "producers": [
          "Greg Berlanti",
          "Sarah Schechter",
          "Paul Webster"
        ],
        "studios": [
          "Moving Picture Company",
          "Berlanti Productions",
          "Warner Bros. Pictures"
        ],
        "tagline": "Every legend has a beginning.",
        "certificationBr": "10",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/fACoy2VWw9lz1UbqrgtbIcSYi5e.jpg",
          "https://image.tmdb.org/t/p/w780/9hPWRD8UDeU4zGede1ZNdjxcnHy.jpg",
          "https://image.tmdb.org/t/p/w780/irgXyLx6IZUzlcYeNvExdpIqDDJ.jpg",
          "https://image.tmdb.org/t/p/w780/yMdctkBIJz88qxl6Tl5CDGyRDvg.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/dlV2y53liGAFhjDDh4EydvIoLvp.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/fACoy2VWw9lz1UbqrgtbIcSYi5e.jpg",
        "overview": "Peter é um garoto de 12 anos que vive em um orfanato em Londres, no período da Segunda Guerra Mundial. Um dia, ele e várias crianças são sequestradas por piratas em um navio voador, que logo é perseguido por caças do exército britânico. O navio escapa e logo ruma para a Terra do Nunca, um lugar mágico e distante onde o capitão Barba Negra escraviza crianças e adultos para que encontrem pixum, uma pedra preciosa que concentra pó de fada. Em pleno garimpo, Peter conhece James Hook, que tem planos para fugir do local.",
        "voteAverage": 6
      }
    ]
  },
  {
    "id": "br-quero-matar-meu-chefe",
    "category": "bluray_original",
    "displayTitle": "Quero Matar Meu Chefe",
    "spineStyle": {
      "bg": "#2b1215",
      "accent": "#fb7185"
    },
    "films": [
      {
        "tmdbId": 51540,
        "title": "Quero Matar Meu Chefe",
        "originalTitle": "Horrible Bosses",
        "releaseYear": 2011,
        "runtime": 98,
        "genres": [
          "Comédia",
          "Crime"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Seth Gordon"
        ],
        "cast": [
          "Jason Bateman",
          "Charlie Day",
          "Jason Sudeikis",
          "Kevin Spacey",
          "Jennifer Aniston",
          "Colin Farrell",
          "Jamie Foxx",
          "Donald Sutherland"
        ],
        "writers": [
          "John Francis Daley",
          "Jonathan Goldstein",
          "Michael Markowitz"
        ],
        "composers": [
          "Christopher Lennertz"
        ],
        "cinematographers": [
          "David Hennings"
        ],
        "producers": [
          "Brett Ratner",
          "Jay Stern"
        ],
        "studios": [
          "New Line Cinema",
          "RAT Entertainment"
        ],
        "tagline": "Você já desejou que seu chefe estivesse morto?",
        "certificationBr": "14",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/9fkYHcOtaz4cKmlDWw7tqUr5TUt.jpg",
          "https://image.tmdb.org/t/p/w780/boYgWd96Fl5bTPwGmePr9bF3mb7.jpg",
          "https://image.tmdb.org/t/p/w780/mNYsY9LwGH5Wrr8irNFYRDbJoyZ.jpg",
          "https://image.tmdb.org/t/p/w780/6DqmgDDjLYaDCtqBBGRlai7RlWh.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/21srJ2ovhQJJgCNk4IhuuswemHM.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/9fkYHcOtaz4cKmlDWw7tqUr5TUt.jpg",
        "overview": "Três amigos têm um problema em comum: eles odeiam seus chefes exploradores. Assim, bolam um plano. Já que não podem pedir demissão, contratam um consultor que os ajudará a matar os chefes.",
        "voteAverage": 6.6
      }
    ]
  },
  {
    "id": "br-tao-forte-e-tao-perto",
    "category": "bluray_original",
    "displayTitle": "Tão Forte e Tão Perto",
    "spineStyle": {
      "bg": "#1e293b",
      "accent": "#fde047"
    },
    "films": [
      {
        "tmdbId": 64685,
        "title": "Tão Forte e Tão Perto",
        "originalTitle": "Extremely Loud & Incredibly Close",
        "releaseYear": 2011,
        "runtime": 129,
        "genres": [
          "Drama"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Stephen Daldry"
        ],
        "cast": [
          "Tom Hanks",
          "Sandra Bullock",
          "Thomas Horn",
          "Viola Davis",
          "John Goodman",
          "Jeffrey Wright",
          "Zoe Caldwell",
          "Max von Sydow"
        ],
        "writers": [
          "Eric Roth"
        ],
        "composers": [
          "Alexandre Desplat"
        ],
        "cinematographers": [
          "Chris Menges"
        ],
        "producers": [
          "Scott Rudin"
        ],
        "studios": [
          "Warner Bros. Pictures",
          "Scott Rudin Productions"
        ],
        "tagline": "Nada tem tanto poder como a curiosidade de uma criança.",
        "certificationBr": "10",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/hTc55dlCPMP4oqrUU66GjKjSblp.jpg",
          "https://image.tmdb.org/t/p/w780/rcGmaZEAMoN8zJsNZrnKoRHBUrC.jpg",
          "https://image.tmdb.org/t/p/w780/2wzmD41DXTm7wddFtwi8RffHpWn.jpg",
          "https://image.tmdb.org/t/p/w780/44p596MdBerYAsiRh71l4VghtJJ.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/wtGC278lQrtQ7lNVncq6Dx4RBsH.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/hTc55dlCPMP4oqrUU66GjKjSblp.jpg",
        "overview": "Um menino de 9 anos perde seu pai no atentado de 11 de setembro em Nova York. Ele acha uma chave em sua casa e acredita ser uma mensagem de seu pai. Começa assim uma comovente expedição pela cidade para achar a fechadura que se abre com a chave.",
        "voteAverage": 7
      }
    ]
  },
  {
    "id": "br-todo-mundo-em-panico-5",
    "category": "bluray_original",
    "displayTitle": "Todo Mundo em Pânico V",
    "spineStyle": {
      "bg": "#271036",
      "accent": "#e879f9"
    },
    "films": [
      {
        "tmdbId": 4258,
        "title": "Todo Mundo em Pânico 5",
        "originalTitle": "Scary Movie 5",
        "releaseYear": 2013,
        "runtime": 86,
        "genres": [
          "Comédia"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Malcolm D. Lee"
        ],
        "cast": [
          "Ashley French",
          "Simon Rex",
          "Gracie Whitton",
          "Ava Kolker",
          "Dylan Morris",
          "Ryan Morris",
          "Lidia Porto",
          "Darrell Hammond"
        ],
        "writers": [
          "Pat Proft",
          "David Zucker"
        ],
        "composers": [
          "James L. Venable"
        ],
        "cinematographers": [
          "Steven Douglas Smith"
        ],
        "producers": [
          "David Zucker",
          "Phil Dornfeld"
        ],
        "studios": [
          "Dimension Films",
          "Brad Grey Pictures"
        ],
        "tagline": "Muita inatividade para anormais",
        "certificationBr": "16",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/2eW8VlLXjUq4OKk8SYf5KTr91Kv.jpg",
          "https://image.tmdb.org/t/p/w780/wD3KBSb5BHpSiMfOkwyesiJeG1t.jpg",
          "https://image.tmdb.org/t/p/w780/30wpL6o0XznOiJdtR5EBs2hBHG5.jpg",
          "https://image.tmdb.org/t/p/w780/7t4ze1cWi3Cb7OdnuDcooDme6qo.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/xx8Lw28eJGEn8QyQVQExuIBDo3z.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/2eW8VlLXjUq4OKk8SYf5KTr91Kv.jpg",
        "overview": "O novo filme da franquia mais politicamente incorreta do cinema inclui paródias dos filmes \"Atividade Paranormal\", \"Mama\", \"A Entidade\", \"A Morte do Demônio\", \"A Origem\", \"Cisne Negro\" e outras referências da cultura pop.",
        "voteAverage": 4.8
      }
    ]
  },
  {
    "id": "br-transformers-box-trilogia",
    "category": "bluray_original",
    "displayTitle": "Transformers – Box Trilogia",
    "editionLabel": "Box Trilogia • 3 filmes",
    "isBoxSet": true,
    "spineStyle": {
      "bg": "#0f172a",
      "accent": "#f59e0b"
    },
    "films": [
      {
        "tmdbId": 1858,
        "title": "Transformers",
        "originalTitle": "Transformers",
        "releaseYear": 2007,
        "runtime": 144,
        "genres": [
          "Aventura",
          "Ficção científica",
          "Ação"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Michael Bay"
        ],
        "cast": [
          "Shia LaBeouf",
          "Megan Fox",
          "Mark Ryan",
          "Peter Cullen",
          "Hugo Weaving",
          "Josh Duhamel",
          "Tyrese Gibson",
          "Charlie Adler"
        ],
        "writers": [
          "Alex Kurtzman",
          "Roberto Orci",
          "John Rogers"
        ],
        "composers": [
          "Steve Jablonsky"
        ],
        "cinematographers": [
          "Mitchell Amundsen"
        ],
        "producers": [
          "Tom DeSanto",
          "Don Murphy",
          "Lorenzo di Bonaventura"
        ],
        "studios": [
          "DreamWorks Pictures",
          "di Bonaventura Pictures",
          "DeSanto/Murphy Productions"
        ],
        "tagline": "Sua guerra. Nosso mundo.",
        "certificationBr": "10",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/iCDMBi6WLjUBnt24dNwHqqF81UL.jpg",
          "https://image.tmdb.org/t/p/w780/77P56ZcL8M9Cw7FIptMIGjhNJoj.jpg",
          "https://image.tmdb.org/t/p/w780/1mBRoDVPPJ4T7bDleBBaYvGUYUc.jpg",
          "https://image.tmdb.org/t/p/w780/iq6oCC769VhakJubpAeJNFCgvff.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/Vdzjr6r2B0oLVR0z1wiPjYEbXu.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/iCDMBi6WLjUBnt24dNwHqqF81UL.jpg",
        "overview": "O destino da humanidade está em jogo quando duas raças de robôs, os Autobots e os vilões Decepticons, chegam à Terra. Os robôs possuem a capacidade de se transformarem em diferentes objetos mecânicos enquanto buscam a chave do poder supremo com a ajuda do jovem Sam.",
        "voteAverage": 6.9
      },
      {
        "tmdbId": 8373,
        "title": "Transformers: A Vingança dos Derrotados",
        "originalTitle": "Transformers: Revenge of the Fallen",
        "releaseYear": 2009,
        "runtime": 150,
        "genres": [
          "Ficção científica",
          "Ação",
          "Aventura"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Michael Bay"
        ],
        "cast": [
          "Shia LaBeouf",
          "Megan Fox",
          "Peter Cullen",
          "Hugo Weaving",
          "Tony Todd",
          "Josh Duhamel",
          "Tyrese Gibson",
          "John Turturro"
        ],
        "writers": [
          "Roberto Orci",
          "Alex Kurtzman",
          "Ehren Kruger"
        ],
        "composers": [
          "Steve Jablonsky"
        ],
        "cinematographers": [
          "Ben Seresin"
        ],
        "producers": [
          "Lorenzo di Bonaventura",
          "Don Murphy",
          "Tom DeSanto"
        ],
        "studios": [
          "DreamWorks Pictures",
          "Paramount Pictures",
          "di Bonaventura Pictures"
        ],
        "tagline": "A vingança está chegando.",
        "certificationBr": "10",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/bH1bhjn37uA1zOPvyHbzJSvza7v.jpg",
          "https://image.tmdb.org/t/p/w780/z0Q4R2h9Z94PXUpjPXL7HpjvvMF.jpg",
          "https://image.tmdb.org/t/p/w780/zbdoCe1meTyy0v1fsIxZ9Q0ef3H.jpg",
          "https://image.tmdb.org/t/p/w780/1BsGNqNhPcxyCsSRKvM4Qku1UJ0.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/xggdkMUwiY4zwlSXbp7AqPxAvQt.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/bH1bhjn37uA1zOPvyHbzJSvza7v.jpg",
        "overview": "Passaram-se dois anos desde que Sam Witwicky e os Autobots salvaram a raça humana e tentam ter uma vida normal: Sam está começando a faculdade, enquanto os Autobots trabalham com uma organização militar secreta e tentam construir uma casa para eles na Terra. Porém, um antigo Decepticon conhecido como 'The Fallen' aparece para se vingar, então Sam e sua namorada Mikaela precisam desvendar a história dos Transformes e achar um caminho para derrotá-lo.",
        "voteAverage": 6.2
      },
      {
        "tmdbId": 38356,
        "title": "Transformers: O Lado Oculto da Lua",
        "originalTitle": "Transformers: Dark of the Moon",
        "releaseYear": 2011,
        "runtime": 154,
        "genres": [
          "Ação",
          "Ficção científica",
          "Aventura"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Michael Bay"
        ],
        "cast": [
          "Shia LaBeouf",
          "Rosie Huntington-Whiteley",
          "Peter Cullen",
          "Leonard Nimoy",
          "John Turturro",
          "Frances McDormand",
          "Josh Duhamel",
          "Tyrese Gibson"
        ],
        "writers": [
          "Ehren Kruger"
        ],
        "composers": [
          "Steve Jablonsky"
        ],
        "cinematographers": [
          "Amir Mokri"
        ],
        "producers": [
          "Ian Bryce",
          "Tom DeSanto",
          "Kenny Bates"
        ],
        "studios": [
          "Paramount Pictures",
          "di Bonaventura Pictures",
          "DeSanto/Murphy Productions"
        ],
        "tagline": "A Ultima Resistência",
        "certificationBr": "12",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/h3js4rulxzKMOokM2oO5Kr0mBZU.jpg",
          "https://image.tmdb.org/t/p/w780/ngAPwWMsghEomAjIThFCm5gmIP9.jpg",
          "https://image.tmdb.org/t/p/w780/cKNNFPZ2bOLoN2G1LmfhxNmjhj9.jpg",
          "https://image.tmdb.org/t/p/w780/x2sSPVVKFt20vzHDwOWJK1UUfSj.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/1B1o592zAr0pny4qPGceT56Ug2m.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/h3js4rulxzKMOokM2oO5Kr0mBZU.jpg",
        "overview": "Sam Witwicky e sua nova namorada, Carly, entram na briga quando os Decepticons renovam sua guerra contra os Autobots. Optimus Prime acredita que ressuscitar o antigo Transformer Sentinel Prime, ex-líder dos Autobots, pode levar à vitória. Essa decisão tem consequências devastadoras e a guerra parece pender a favor dos Decepticons, causando um conflito épico em Chicago.",
        "voteAverage": 6.2
      }
    ]
  },
  {
    "id": "br-valente",
    "category": "bluray_original",
    "displayTitle": "Valente",
    "spineStyle": {
      "bg": "#0c2724",
      "accent": "#f97316"
    },
    "films": [
      {
        "tmdbId": 62177,
        "title": "Valente",
        "originalTitle": "Brave",
        "releaseYear": 2012,
        "runtime": 93,
        "genres": [
          "Aventura",
          "Animação",
          "Família",
          "Fantasia"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Mark Andrews",
          "Brenda Chapman"
        ],
        "cast": [
          "Kelly Macdonald",
          "Emma Thompson",
          "Billy Connolly",
          "Julie Walters",
          "Robbie Coltrane",
          "Kevin McKidd",
          "Craig Ferguson",
          "Peigi Barker"
        ],
        "writers": [
          "Mark Andrews",
          "Steve Purcell",
          "Brenda Chapman"
        ],
        "composers": [
          "Patrick Doyle"
        ],
        "cinematographers": [
          "Robert Anderson",
          "Danielle Feinberg"
        ],
        "producers": [
          "Katherine Sarafian"
        ],
        "studios": [
          "Pixar"
        ],
        "tagline": "Mude seu destino.",
        "certificationBr": "L",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/qx9ts2hBYJrkIQxhryitxnLlm2u.jpg",
          "https://image.tmdb.org/t/p/w780/3SszodoxSiJRQVoFg9IRjrMcSuJ.jpg",
          "https://image.tmdb.org/t/p/w780/4gC8WdOeis3h1UC4qVvdhN2wlIP.jpg",
          "https://image.tmdb.org/t/p/w780/esIwzihCKlyqT6AjdI3q6WdSi5u.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/gYbCpjAsyJ0uO0rKcvJ295INZZp.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/qx9ts2hBYJrkIQxhryitxnLlm2u.jpg",
        "overview": "Merida é uma arqueira talentosa e a filha obstinada do Rei Fergus e da Rainha Elinor. Determinada a seguir o seu próprio caminho, a jovem princesa desafia um antigo costume querido pelos senhores da terra. Quando desencadeia o caos no reino, Mérida tem de recorrer a todos os seus talentos e recursos (incluindo os seus irmãos trigémeos) para quebrar um feitiço horrível e descobrir o verdadeiro significado de bravura.",
        "voteAverage": 7
      }
    ]
  },
  {
    "id": "br-velozes-5",
    "category": "bluray_original",
    "displayTitle": "Velozes & Furiosos 5: Operação Rio",
    "spineStyle": {
      "bg": "#23170b",
      "accent": "#fb923c"
    },
    "films": [
      {
        "tmdbId": 51497,
        "title": "Velozes & Furiosos 5: Operação Rio",
        "originalTitle": "Fast Five",
        "releaseYear": 2011,
        "runtime": 131,
        "genres": [
          "Ação",
          "Thriller",
          "Crime"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Justin Lin"
        ],
        "cast": [
          "Vin Diesel",
          "Paul Walker",
          "Jordana Brewster",
          "Tyrese Gibson",
          "Ludacris",
          "Matt Schulze",
          "Sung Kang",
          "Gal Gadot"
        ],
        "writers": [
          "Chris Morgan"
        ],
        "composers": [
          "Brian Tyler"
        ],
        "cinematographers": [
          "Stephen F. Windon"
        ],
        "producers": [
          "Vin Diesel",
          "Michael Fottrell",
          "Neal H. Moritz"
        ],
        "studios": [
          "Original Film",
          "Universal Pictures",
          "One Race"
        ],
        "tagline": "Sinta a velocidade.",
        "certificationBr": "12",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/bPo8dh4gRpMtuBwj4n87Ebe3V7r.jpg",
          "https://image.tmdb.org/t/p/w780/tQN9JEQ4N4aqej7O6AkQtt0dLpt.jpg",
          "https://image.tmdb.org/t/p/w780/qwDk1mnnlmRJdNV4D7Dnp8leaVM.jpg",
          "https://image.tmdb.org/t/p/w780/byGcS8vhbTmlPaYUUdywmmrnCNz.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/5BKmQMUPOEtDFDCBW8jrUCI9ZbI.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/tQN9JEQ4N4aqej7O6AkQtt0dLpt.jpg",
        "overview": "Desde que o ex-policial Brian O'Conner e Mia Torretto libertaram Dom da prisão, eles viajam pelas fronteiras para fugir das autoridades. No Rio de Janeiro, eles fazem um último trabalho antes que possam ganhar sua liberdade definitiva. Montando sua equipe de elite de pilotos de carro, Brian e Dom sabem que têm de enfrentar o empresário corrupto que quer vê-los mortos, antes que o agente federal em sua trilha os encontre.",
        "voteAverage": 7.2
      }
    ]
  },
  {
    "id": "br-vivendo-no-limite",
    "category": "bluray_original",
    "displayTitle": "Vivendo no Limite",
    "spineStyle": {
      "bg": "#1e1b26",
      "accent": "#a78bfa"
    },
    "films": [
      {
        "tmdbId": 53100,
        "title": "Vivendo no Limite",
        "originalTitle": "Bringing Up Bobby",
        "releaseYear": 2011,
        "runtime": 93,
        "genres": [
          "Comédia"
        ],
        "countries": [
          "Países Baixos",
          "Estados Unidos",
          "Reino Unido"
        ],
        "directors": [
          "Famke Janssen"
        ],
        "cast": [
          "Milla Jovovich",
          "Spencer List",
          "Bill Pullman",
          "Rory Cochrane",
          "Marcia Cross",
          "Lauren Analla",
          "Don Kruizinga",
          "Dalton Olive"
        ],
        "writers": [
          "Famke Janssen",
          "Cole Frates"
        ],
        "composers": [
          "Tom Holkenborg"
        ],
        "cinematographers": [
          "Guido van Gennep"
        ],
        "producers": [],
        "studios": [],
        "tagline": "",
        "certificationBr": "12",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/dvIrh4T6rUOQzpW9ABLpsh1h8Gs.jpg",
          "https://image.tmdb.org/t/p/w780/9E34VBIULX6N9eaMMF0ntuqI8vI.jpg",
          "https://image.tmdb.org/t/p/w780/hqLIb1Un0i6jAThO44h2YUh17yf.jpg",
          "https://image.tmdb.org/t/p/w780/jpMiw1p1CTg6fBHI3duhhFuqLDX.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/9GMjwd1gYitI4pT5CK6wOxqwivm.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/dvIrh4T6rUOQzpW9ABLpsh1h8Gs.jpg",
        "overview": "É a história de uma trapaceira e seu filho que vão para Oklahoma num esforço para escapar de seu passado e construir um futuro melhor. Olivia e Bobby seguem alegremente seu caminho de aventuras, até que o passado criminoso dela os alcança.",
        "voteAverage": 4.9
      }
    ]
  },
  {
    "id": "br-xmen-apocalipse",
    "category": "bluray_original",
    "displayTitle": "X-Men: Apocalipse",
    "spineStyle": {
      "bg": "#141b38",
      "accent": "#60a5fa"
    },
    "films": [
      {
        "tmdbId": 246655,
        "title": "X-Men: Apocalipse",
        "originalTitle": "X-Men: Apocalypse",
        "releaseYear": 2016,
        "runtime": 144,
        "genres": [
          "Ficção científica",
          "Fantasia",
          "Ação"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Bryan Singer"
        ],
        "cast": [
          "James McAvoy",
          "Michael Fassbender",
          "Jennifer Lawrence",
          "Nicholas Hoult",
          "Oscar Isaac",
          "Rose Byrne",
          "Evan Peters",
          "Josh Helman"
        ],
        "writers": [
          "Bryan Singer",
          "Michael Dougherty",
          "Dan Harris"
        ],
        "composers": [
          "John Ottman"
        ],
        "cinematographers": [
          "Newton Thomas Sigel"
        ],
        "producers": [
          "Lauren Shuler Donner",
          "Simon Kinberg",
          "Hutch Parker"
        ],
        "studios": [
          "The Donners' Company",
          "Bad Hat Harry Productions",
          "Genre Films"
        ],
        "tagline": "Apenas os fortes sobreviverão.",
        "certificationBr": "12",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/sTQNRqLbfCXolrb5CizAW1dj528.jpg",
          "https://image.tmdb.org/t/p/w780/2ex2beZ4ssMeOduLD0ILzXKCiep.jpg",
          "https://image.tmdb.org/t/p/w780/iCrF2EyzEGy32E1qJ7QK6TSjIdA.jpg",
          "https://image.tmdb.org/t/p/w780/9MYVjUEHFC41wXjtCGBkb379Odd.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/czKpsvSmpzMoOuuJXGjBHMoH1qq.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/sTQNRqLbfCXolrb5CizAW1dj528.jpg",
        "overview": "Apocalipse, o primeiro mutante de todos, consegue retornar à vida após milhares de anos. Agora, ele sai à procura de seguidores para dominar o mundo. Caberá aos X-Men se unirem para impedir os planos do vilão e evitar uma catástofre mundial.",
        "voteAverage": 6.5
      }
    ]
  },
  {
    "id": "br-xmen-origens-wolverine",
    "category": "bluray_original",
    "displayTitle": "X-Men Origens: Wolverine",
    "spineStyle": {
      "bg": "#1f1916",
      "accent": "#f59e0b"
    },
    "films": [
      {
        "tmdbId": 2080,
        "title": "X-Men Origens: Wolverine",
        "originalTitle": "X-Men Origins: Wolverine",
        "releaseYear": 2009,
        "runtime": 108,
        "genres": [
          "Aventura",
          "Ação",
          "Ficção científica"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Gavin Hood"
        ],
        "cast": [
          "Hugh Jackman",
          "Liev Schreiber",
          "Danny Huston",
          "Lynn Collins",
          "Kevin Durand",
          "Dominic Monaghan",
          "Taylor Kitsch",
          "Daniel Henney"
        ],
        "writers": [
          "David Benioff",
          "Skip Woods"
        ],
        "composers": [
          "Harry Gregson-Williams"
        ],
        "cinematographers": [
          "Donald McAlpine"
        ],
        "producers": [
          "Hugh Jackman",
          "Lauren Shuler Donner",
          "John Palermo"
        ],
        "studios": [
          "The Donners' Company",
          "Seed Productions",
          "20th Century Fox"
        ],
        "tagline": "Testemunhe a origem.",
        "certificationBr": "14",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/p4GzAzjlL7lXIVGvayg7zvzGTSi.jpg",
          "https://image.tmdb.org/t/p/w780/wvqdJLVh0mSblly7UnYFPEk04Wd.jpg",
          "https://image.tmdb.org/t/p/w780/fUoXenTsrdUcgG0sLYbOBouvtTs.jpg",
          "https://image.tmdb.org/t/p/w780/sLwau4hTHfefYTpecFDUnzXYAAO.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/a3V6xhrI4gpMv4MI5RKj9AtK3Nf.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/p4GzAzjlL7lXIVGvayg7zvzGTSi.jpg",
        "overview": "Tentando esquecer seu passado sombrio, Logan, mais conhecido como Wolverine, parece ter encontrado o amor e a felicidade com Kayla Silverfox. Mas a paz de Logan é abalada quando Victor Creed, seu irmão cruel, assassina brutalmente Kayla. A sede de vingança de Logan o leva ao programa Arma X. Ele passa por um processo doloroso para fortalecer seus ossos com adamantium, o que o torna praticamente indestrutível.",
        "voteAverage": 6.3
      }
    ]
  },
  {
    "id": "alt-a-hora-do-mal",
    "category": "bluray_alternativo",
    "displayTitle": "A Hora do Mal",
    "spineStyle": {
      "bg": "#1b1118",
      "accent": "#f43f5e"
    },
    "films": [
      {
        "tmdbId": 1078605,
        "title": "A Hora do Mal",
        "originalTitle": "Weapons",
        "releaseYear": 2025,
        "runtime": 128,
        "genres": [
          "Terror",
          "Mistério"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Zach Cregger"
        ],
        "cast": [
          "Julia Garner",
          "Josh Brolin",
          "Alden Ehrenreich",
          "Austin Abrams",
          "Benedict Wong",
          "Amy Madigan",
          "Cary Christopher",
          "Toby Huss"
        ],
        "writers": [
          "Zach Cregger"
        ],
        "composers": [
          "Zach Cregger",
          "Ryan Holladay"
        ],
        "cinematographers": [
          "Larkin Seiple"
        ],
        "producers": [
          "Zach Cregger",
          "Roy Lee",
          "J.D. Lifshitz"
        ],
        "studios": [
          "Subconscious",
          "Vertigo Entertainment",
          "BoulderLight Pictures"
        ],
        "tagline": "As coisas mais inofensivas podem te machucar",
        "certificationBr": "18",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/8VyTWJrNEyV2MTWvniDVp0MpOAe.jpg",
          "https://image.tmdb.org/t/p/w780/1UkoQ0cvWEIKY7uth2WswAxQinW.jpg",
          "https://image.tmdb.org/t/p/w780/wJ20rOZ1VgkCqv1jeOQB2Brny9k.jpg",
          "https://image.tmdb.org/t/p/w780/9mKhhHBfIAWy9TNVHAXqMEFokes.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/psEJSjQr6I9GSJTdW28CKC4Kffs.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/8VyTWJrNEyV2MTWvniDVp0MpOAe.jpg",
        "overview": "Quando todas as crianças de uma mesma classe, exceto uma, somem misteriosamente, na mesma noite e exatamente ao mesmo tempo, todos da cidade começam a se questionar quem ou o que está por trás deste estranho desaparecimento.",
        "voteAverage": 7.2
      }
    ]
  },
  {
    "id": "alt-a-odisseia",
    "category": "bluray_alternativo",
    "displayTitle": "A Odisseia",
    "spineStyle": {
      "bg": "#161b2e",
      "accent": "#fbbf24"
    },
    "films": [
      {
        "tmdbId": 1368337,
        "title": "A Odisseia",
        "originalTitle": "The Odyssey",
        "releaseYear": 2026,
        "runtime": 172,
        "genres": [
          "Aventura",
          "Ação",
          "Fantasia"
        ],
        "countries": [
          "Reino Unido",
          "Estados Unidos"
        ],
        "directors": [
          "Christopher Nolan"
        ],
        "cast": [
          "Matt Damon",
          "Tom Holland",
          "Anne Hathaway",
          "Robert Pattinson",
          "Himesh Patel",
          "Charlize Theron",
          "John Leguizamo",
          "Travis Scott"
        ],
        "writers": [
          "Christopher Nolan"
        ],
        "composers": [
          "Ludwig Göransson",
          "Callum Armstrong"
        ],
        "cinematographers": [
          "Hoyte van Hoytema"
        ],
        "producers": [
          "Christopher Nolan",
          "Emma Thomas"
        ],
        "studios": [
          "Universal Pictures",
          "Syncopy"
        ],
        "tagline": "Desafie os deuses.",
        "certificationBr": "14",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/wkEZ7YmWdn7GeFBoNz2RAiLlwDB.jpg",
          "https://image.tmdb.org/t/p/w780/iDiTY1wA35YWzTmXLTtqaxtN6tc.jpg",
          "https://image.tmdb.org/t/p/w780/CB00q3rBf09v8OC0FVNPlBtwmN.jpg",
          "https://image.tmdb.org/t/p/w780/dZI4Ek4qc2Fib2G1zFkGhKKuc6j.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/rKg1iPC0xrmyd9cZYvcil8d9I6W.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/iDiTY1wA35YWzTmXLTtqaxtN6tc.jpg",
        "overview": "Acompanhe o rei grego Odisseu em sua perigosa jornada de 20 anos para voltar a Ítaca após a Guerra de Troia, enfrentando monstros e deuses enquanto sua esposa Penélope resiste em seu reino.",
        "voteAverage": 8
      }
    ]
  },
  {
    "id": "alt-batman-superman-super-filhos",
    "category": "bluray_alternativo",
    "displayTitle": "Batman e Superman: Batalha dos Super Filhos",
    "spineStyle": {
      "bg": "#111d36",
      "accent": "#38bdf8"
    },
    "films": [
      {
        "tmdbId": 886396,
        "title": "Batman e Superman: Batalha dos Super Filhos",
        "originalTitle": "Batman and Superman: Battle of the Super Sons",
        "releaseYear": 2022,
        "runtime": 79,
        "genres": [
          "Animação",
          "Ação",
          "Ficção científica"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Matt Peters"
        ],
        "cast": [
          "Jack Dylan Grazer",
          "Jack Griffo",
          "Laura Bailey",
          "Troy Baker",
          "Darin De Paul",
          "Tom Kenny",
          "Nolan North",
          "Zeno Robinson"
        ],
        "writers": [
          "Jeremy Adams"
        ],
        "composers": [
          "Kristopher Carter",
          "Lolita Ritmanis"
        ],
        "cinematographers": [],
        "producers": [
          "Jim Krieg"
        ],
        "studios": [
          "Warner Bros. Animation",
          "DC"
        ],
        "tagline": "Próxima geração de heróis.",
        "certificationBr": "12",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/91GdZU3BVorhrL71OwXBj5GoIbM.jpg",
          "https://image.tmdb.org/t/p/w780/8VSaa8ZCy43zm7aRzsyCnKOfarm.jpg",
          "https://image.tmdb.org/t/p/w780/3uG3Ki2QkBTVXHwGFhstdOOmivh.jpg",
          "https://image.tmdb.org/t/p/w780/1iw9jKjTJHp6pvFuWdnuSjF3XEc.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/jkJjwFsZeQByufSkoY52SsmxdP0.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/8VSaa8ZCy43zm7aRzsyCnKOfarm.jpg",
        "overview": "Jonathan Kent e o jovem companheiro relutante Damian Wayne estão encarregados de salvar o mundo da destruição iminente. Os dois devem unir forças para resgatar seus pais e salvar o planeta, tornando-se os super-heróis que deveriam ser.",
        "voteAverage": 7.7
      }
    ]
  },
  {
    "id": "alt-dracula-demeter",
    "category": "bluray_alternativo",
    "displayTitle": "Drácula: A Última Viagem do Deméter",
    "spineStyle": {
      "bg": "#131d21",
      "accent": "#2dd4bf"
    },
    "films": [
      {
        "tmdbId": 635910,
        "title": "Drácula: A Última Viagem do Deméter",
        "originalTitle": "The Last Voyage of the Demeter",
        "releaseYear": 2023,
        "runtime": 119,
        "genres": [
          "Terror",
          "Fantasia"
        ],
        "countries": [
          "Alemanha",
          "Índia",
          "Reino Unido",
          "Estados Unidos"
        ],
        "directors": [
          "André Øvredal"
        ],
        "cast": [
          "Corey Hawkins",
          "Aisling Franciosi",
          "David Dastmalchian",
          "Javier Botet",
          "Liam Cunningham",
          "Chris Walley",
          "Jon Jon Briones",
          "Stefan Kapičić"
        ],
        "writers": [
          "Zak Olkewicz",
          "Bragi F. Schut"
        ],
        "composers": [
          "Bear McCreary"
        ],
        "cinematographers": [
          "Tom Stern"
        ],
        "producers": [
          "Mike Medavoy",
          "Arnold Messer",
          "Bradley J. Fischer"
        ],
        "studios": [
          "Phoenix Pictures",
          "DreamWorks Pictures",
          "Reliance Entertainment"
        ],
        "tagline": "The legend of Dracula is born.",
        "certificationBr": "16",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/dKC5qWi6S8SKkSzrP6LxTk0cb98.jpg",
          "https://image.tmdb.org/t/p/w780/ksPPn1SI3AhGy4WHpQfoHFVXwwe.jpg",
          "https://image.tmdb.org/t/p/w780/1UvbJ9gB5HGiwmVEd16pl3VRHgI.jpg",
          "https://image.tmdb.org/t/p/w780/2xMJ9yAkcxvRbzR8403naynjlcg.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/bojgIXdqn5VbvO8EtQVsLXrepSb.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/dKC5qWi6S8SKkSzrP6LxTk0cb98.jpg",
        "overview": "A tripulação do navio mercante Demeter tenta sobreviver à viagem oceânica de Carpathia a Londres enquanto são perseguidos todas as noites por uma presença impiedosa a bordo do navio.",
        "voteAverage": 6.7
      }
    ]
  },
  {
    "id": "alt-lances-inocentes",
    "category": "bluray_alternativo",
    "displayTitle": "Lances Inocentes",
    "spineStyle": {
      "bg": "#211b13",
      "accent": "#eab308"
    },
    "films": [
      {
        "tmdbId": 14291,
        "title": "Lances Inocentes",
        "originalTitle": "Searching for Bobby Fischer",
        "releaseYear": 1993,
        "runtime": 110,
        "genres": [
          "Drama"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Steven Zaillian"
        ],
        "cast": [
          "Max Pomeranc",
          "Joe Mantegna",
          "Joan Allen",
          "Ben Kingsley",
          "Laurence Fishburne",
          "Michael Nirenberg",
          "Robert Stephens",
          "David Paymer"
        ],
        "writers": [
          "Steven Zaillian"
        ],
        "composers": [
          "James Horner"
        ],
        "cinematographers": [
          "Conrad Hall"
        ],
        "producers": [
          "William Horberg",
          "Scott Rudin"
        ],
        "studios": [
          "Mirage Enterprises",
          "Scott Rudin Productions",
          "Paramount Pictures"
        ],
        "tagline": "Toda jornada começa com um único movimento.",
        "certificationBr": "10",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/swXvzkH1oSVHh4flmcthXnusbwc.jpg",
          "https://image.tmdb.org/t/p/w780/wNMqY1U1lT3j57CiS44OTAdUWbq.jpg",
          "https://image.tmdb.org/t/p/w780/kNzHNqlFy2FCzwihvfcMMAQ5NbX.jpg",
          "https://image.tmdb.org/t/p/w780/9iEEkKtIsSLexxBaGsp1H6MZRlK.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/raultaRGTQ8jd6NOhHWpIQa6Y1R.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/swXvzkH1oSVHh4flmcthXnusbwc.jpg",
        "overview": "Menino de sete anos de idade apresenta talento extraordinário para o xadrez. Seu pai, um cronista esportivo, começa a inscrevê-lo em torneios, nos quais é tido como uma revelação. A busca pelo sucesso ameaça tornar-se obsessiva, mas pai e filho têm uma rara oportunidade de reavaliar sua relação.",
        "voteAverage": 7.1
      }
    ]
  },
  {
    "id": "alt-livro-de-henry",
    "category": "bluray_alternativo",
    "displayTitle": "O Livro de Henry",
    "spineStyle": {
      "bg": "#171c26",
      "accent": "#93c5fd"
    },
    "films": [
      {
        "tmdbId": 382614,
        "title": "O Livro de Henry",
        "originalTitle": "The Book of Henry",
        "releaseYear": 2017,
        "runtime": 105,
        "genres": [
          "Drama",
          "Thriller",
          "Mistério"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Colin Trevorrow"
        ],
        "cast": [
          "Naomi Watts",
          "Jaeden Martell",
          "Jacob Tremblay",
          "Sarah Silverman",
          "Lee Pace",
          "Maddie Ziegler",
          "Dean Norris",
          "Bobby Moynihan"
        ],
        "writers": [
          "Gregg Hurwitz"
        ],
        "composers": [
          "Michael Giacchino"
        ],
        "cinematographers": [
          "John Schwartzman"
        ],
        "producers": [
          "Adam Richman",
          "Carla Hacken",
          "Jenette Kahn"
        ],
        "studios": [
          "Sidney Kimmel Entertainment",
          "Double Nickel Entertainment"
        ],
        "tagline": "Never leave things undone.",
        "certificationBr": "12",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/sYnrdolxonyMucMezj8PMVBRlVr.jpg",
          "https://image.tmdb.org/t/p/w780/uG9lBtZmsyrZ0OPgrbvf9YOVLJr.jpg",
          "https://image.tmdb.org/t/p/w780/wqJ1pIPx3ngzwIxfXJdiXarcUxs.jpg",
          "https://image.tmdb.org/t/p/w780/plATa28SrtQ4oabkA73q7hr7DKv.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/3WElgi83JCvmZMIKwGfzYcaz2gt.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/sYnrdolxonyMucMezj8PMVBRlVr.jpg",
        "overview": "Henry é um garotinho de 11 anos, o pequeno gênio da família, com quem a mãe, Susan, e o irmão, Peter, podem contar para tudo. Henry é apaixonado pela vizinha, Christina, enteada do comissário de polícia. Para protegê-la das crueldades do padrasto, Henry cria um plano e traça todos os passos no seu caderno... é quando sua mãe descobre e decide ajudá-lo a colocar tudo em ação.",
        "voteAverage": 7.5
      }
    ]
  },
  {
    "id": "alt-sempre-em-frente",
    "category": "bluray_alternativo",
    "displayTitle": "Sempre em Frente",
    "spineStyle": {
      "bg": "#1b1c1f",
      "accent": "#d4d4d8"
    },
    "films": [
      {
        "tmdbId": 632617,
        "title": "Sempre em Frente",
        "originalTitle": "C'mon C'mon",
        "releaseYear": 2021,
        "runtime": 109,
        "genres": [
          "Drama"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Mike Mills"
        ],
        "cast": [
          "Joaquin Phoenix",
          "Gaby Hoffmann",
          "Woody Norman",
          "Scoot McNairy",
          "Molly Webster",
          "Jaboukie Young-White",
          "Deborah Strang",
          "Sunni Patterson"
        ],
        "writers": [
          "Mike Mills"
        ],
        "composers": [
          "Bryce Dessner",
          "Aaron Dessner"
        ],
        "cinematographers": [
          "Robbie Ryan"
        ],
        "producers": [
          "Chelsea Barnard",
          "Lila Yacoub",
          "Andrea Longacre-White"
        ],
        "studios": [
          "A24",
          "Be Funny When You Can"
        ],
        "tagline": "Be funny, when you can.",
        "certificationBr": "10",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/zs1I3ZFUDEWa5rFyph7OrMH1aJ9.jpg",
          "https://image.tmdb.org/t/p/w780/ejkbJM697dNrtQvIiUpeUPGpoXX.jpg",
          "https://image.tmdb.org/t/p/w780/gzKjgrWDLpeueQu5i9LWq5EYat5.jpg",
          "https://image.tmdb.org/t/p/w780/x9jle4czMjmmskqqwp3XziqT7UT.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/aXktvjotXObNdQdnYkyNNMJqNX0.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/zs1I3ZFUDEWa5rFyph7OrMH1aJ9.jpg",
        "overview": "Johnny é um jornalista de rádio que viaja pelo país entrevistando várias crianças sobre seus pensamentos a respeito de seu mundo e seu futuro",
        "voteAverage": 7.2
      }
    ]
  },
  {
    "id": "alt-shang-chi",
    "category": "bluray_alternativo",
    "displayTitle": "Shang-Chi e a Lenda dos Dez Anéis",
    "spineStyle": {
      "bg": "#2b1212",
      "accent": "#f59e0b"
    },
    "films": [
      {
        "tmdbId": 566525,
        "title": "Shang-Chi e a Lenda dos Dez Anéis",
        "originalTitle": "Shang-Chi and the Legend of the Ten Rings",
        "releaseYear": 2021,
        "runtime": 132,
        "genres": [
          "Ação",
          "Aventura",
          "Fantasia"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Destin Daniel Cretton"
        ],
        "cast": [
          "Simu Liu",
          "Tony Chiu-Wai Leung",
          "Awkwafina",
          "Ben Kingsley",
          "张梦儿",
          "Fala Chen",
          "Michelle Yeoh",
          "元華"
        ],
        "writers": [
          "Destin Daniel Cretton",
          "David Callaham",
          "Andrew Lanham"
        ],
        "composers": [
          "Joel P. West"
        ],
        "cinematographers": [
          "Bill Pope"
        ],
        "producers": [
          "Jonathan Schwartz",
          "Kevin Feige"
        ],
        "studios": [
          "Marvel Studios"
        ],
        "tagline": "Você não pode fugir do seu destino.",
        "certificationBr": "12",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/zxWAv1A34kdYslBi4ekMDtgIGUt.jpg",
          "https://image.tmdb.org/t/p/w780/r7K6Xt0RX4Mw0cAbZVw5cyb1Tux.jpg",
          "https://image.tmdb.org/t/p/w780/fJbWgOb9pSQXihM9m10bRvl2dJ8.jpg",
          "https://image.tmdb.org/t/p/w780/cinER0ESG0eJ49kXlExM0MEWGxW.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/d3wNegI8XJF8Kto6KhlqPicBRAp.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/zxWAv1A34kdYslBi4ekMDtgIGUt.jpg",
        "overview": "Shang-Chi precisa confrontar o passado que pensou ter deixado para trás. Ao mesmo tempo, ele é envolvido em uma teia de mistérios da organização conhecida como Dez Anéis.",
        "voteAverage": 7.5
      }
    ]
  },
  {
    "id": "alt-supergirl",
    "category": "bluray_alternativo",
    "displayTitle": "Supergirl",
    "spineStyle": {
      "bg": "#181836",
      "accent": "#f43f5e"
    },
    "films": [
      {
        "tmdbId": 1081003,
        "title": "Supergirl",
        "originalTitle": "Supergirl",
        "releaseYear": 2026,
        "runtime": 108,
        "genres": [
          "Ação",
          "Aventura",
          "Ficção científica"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Craig Gillespie"
        ],
        "cast": [
          "Milly Alcock",
          "Eve Ridley",
          "Matthias Schoenaerts",
          "Jason Momoa",
          "David Krumholtz",
          "Emily Beecham",
          "David Corenswet",
          "Kadiff Kirwan"
        ],
        "writers": [
          "Ana Nogueira"
        ],
        "composers": [
          "Claudia Sarne"
        ],
        "cinematographers": [
          "Rob Hardy"
        ],
        "producers": [
          "James Gunn",
          "Peter Safran"
        ],
        "studios": [
          "DC Studios",
          "Troll Court Entertainment",
          "The Safran Company"
        ],
        "tagline": "Verdade. Justiça. Tanto Faz.",
        "certificationBr": "14",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/54KIfdTEzOliHDKx0OkzYGqAICx.jpg",
          "https://image.tmdb.org/t/p/w780/4X2YSe8PaYbsBqX3TDmmIU4vOju.jpg",
          "https://image.tmdb.org/t/p/w780/cbyslfazMuDUGt4W6QcO3cKq8xj.jpg",
          "https://image.tmdb.org/t/p/w780/70GFlSR8e4A4sUZtWril19Cucy7.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/pgKFmJ4mvohpI6LUdRj6uIn6wQR.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/54KIfdTEzOliHDKx0OkzYGqAICx.jpg",
        "overview": "Quando um adversário implacável atinge alguém muito próximo dela, Kara Zor-El relutantemente une forças com uma companheira improvável em uma épica jornada interestelar de vingança e justiça.",
        "voteAverage": 6.6
      }
    ]
  },
  {
    "id": "alt-um-mundo-perfeito",
    "category": "bluray_alternativo",
    "displayTitle": "Um Mundo Perfeito",
    "spineStyle": {
      "bg": "#241a13",
      "accent": "#fbbf24"
    },
    "films": [
      {
        "tmdbId": 9559,
        "title": "Um Mundo Perfeito",
        "originalTitle": "A Perfect World",
        "releaseYear": 1993,
        "runtime": 138,
        "genres": [
          "Drama",
          "Crime"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Clint Eastwood"
        ],
        "cast": [
          "Kevin Costner",
          "Clint Eastwood",
          "Laura Dern",
          "T.J. Lowther",
          "Bradley Whitford",
          "Keith Szarabajka",
          "Leo Burmester",
          "Paul Hewitt"
        ],
        "writers": [
          "John Lee Hancock"
        ],
        "composers": [
          "Lennie Niehaus"
        ],
        "cinematographers": [
          "Jack N. Green"
        ],
        "producers": [
          "David Valdes",
          "Mark Johnson"
        ],
        "studios": [
          "Malpaso Productions",
          "Warner Bros. Pictures"
        ],
        "tagline": "Em um mundo perfeito, o destino é capaz de formar estranhas amizades.",
        "certificationBr": "12",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/xTZvY5qVsOKinCuYgx9GZ9opXiM.jpg",
          "https://image.tmdb.org/t/p/w780/bbHziUiIFiSFYNnPfD1pPfRvyFe.jpg",
          "https://image.tmdb.org/t/p/w780/3K54t5psPT0Ufqd2zbXK0sB4KUL.jpg",
          "https://image.tmdb.org/t/p/w780/pnRmgz1WkaC929tx5zU3QLBnCjj.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/ysJgoGsNxV5ZCWMh5dlCNxaMIEv.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/xTZvY5qVsOKinCuYgx9GZ9opXiM.jpg",
        "overview": "Em 1963, no Texas, o fugitivo Butch toma como refém um garoto), e a dupla dá início a uma viagem pelo interior do Estado para fugir do Texas Ranger Red, que está em seu encalço. No encalço do policial, está a promotora Sally, que tenta garantir os direitos dos envolvidos na perseguição. Enquanto até o FBI entra na história para deter o fugitivo, ele e seu novo amigo desenvolvem uma relação muito especial, feita de empatia, amizade e proteção. E com tempo limitado.",
        "voteAverage": 7.5
      }
    ]
  },
  {
    "id": "alt-verao-de-84",
    "category": "bluray_alternativo",
    "displayTitle": "Verão de 84 (Summer of 84)",
    "spineStyle": {
      "bg": "#241226",
      "accent": "#f472b6"
    },
    "films": [
      {
        "tmdbId": 470229,
        "title": "Verão de 84",
        "originalTitle": "Summer of 84",
        "releaseYear": 2018,
        "runtime": 106,
        "genres": [
          "Drama",
          "Terror",
          "Mistério"
        ],
        "countries": [
          "Canadá",
          "Estados Unidos"
        ],
        "directors": [
          "Yoann-Karl Whissell",
          "François Simard",
          "Anouk Whissell"
        ],
        "cast": [
          "Graham Verchere",
          "Judah Lewis",
          "Caleb Emery",
          "Cory Gruter-Andrew",
          "Tiera Skovbye",
          "Rich Sommer",
          "Jason Gray-Stanford",
          "J. Alex Brinson"
        ],
        "writers": [
          "Matt Leslie",
          "Stephen J. Smith"
        ],
        "composers": [
          "Jean-Philippe Bernier",
          "Jean-Nicolas Leupi"
        ],
        "cinematographers": [
          "Jean-Philippe Bernier"
        ],
        "producers": [
          "Matt Leslie",
          "Jameson Parker",
          "Shawn Williamson"
        ],
        "studios": [
          "Brightlight Pictures",
          "Gunpowder & Sky"
        ],
        "tagline": "Até serial killers são vizinhos de alguém",
        "certificationBr": "16",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/iEYDBciiuW68Q5bLCzkVBgKnfi7.jpg",
          "https://image.tmdb.org/t/p/w780/7rhSZiL188hMpAygdMxxw8A0OlC.jpg",
          "https://image.tmdb.org/t/p/w780/sTltv7CP7YZDFjnog30njewOnPx.jpg",
          "https://image.tmdb.org/t/p/w780/tSMbrZPZR45G9mdouXWSWrVc9Jj.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/zYk9W3HAa0JyHLnPfYjy11241IZ.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/iEYDBciiuW68Q5bLCzkVBgKnfi7.jpg",
        "overview": "Os adolescentes Davey, Woody, Eaton e Farraday aproveitam os dias do verão de 1984. Mas Davey está invocado com a ideia de que seu vizinho, um policial, possa ser um serial killer. É quando os amigos decidem investigar se isso realmente é verdade.",
        "voteAverage": 6.9
      }
    ]
  },
  {
    "id": "dvd-a-profecia",
    "category": "dvd_original",
    "displayTitle": "A Profecia",
    "spineStyle": {
      "bg": "#160d0e",
      "accent": "#dc2626"
    },
    "films": [
      {
        "tmdbId": 806,
        "title": "A Profecia",
        "originalTitle": "The Omen",
        "releaseYear": 2006,
        "runtime": 110,
        "genres": [
          "Terror",
          "Mistério",
          "Thriller"
        ],
        "countries": [
          "Reino Unido",
          "Estados Unidos"
        ],
        "directors": [
          "John Moore"
        ],
        "cast": [
          "Liev Schreiber",
          "Julia Stiles",
          "Mia Farrow",
          "David Thewlis",
          "Pete Postlethwaite",
          "Michael Gambon",
          "Seamus Davey-Fitzpatrick",
          "Predrag Bjelac"
        ],
        "writers": [
          "David Seltzer"
        ],
        "composers": [
          "Marco Beltrami"
        ],
        "cinematographers": [
          "Jonathan Sela"
        ],
        "producers": [
          "Glenn Williamson",
          "John Moore"
        ],
        "studios": [
          "20th Century Fox"
        ],
        "tagline": "From the eternal sea he rises. Creating armies on either shore. Turning man against his brother. Until man exists no more.",
        "certificationBr": "16",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/cIdt86pqHfSZQRduKh0xFvnqtwE.jpg",
          "https://image.tmdb.org/t/p/w780/4GvVZ7SrSHdkvyIVd5QNx4Yk9Fn.jpg",
          "https://image.tmdb.org/t/p/w780/oJOytnASxnwK61PD7Wyu9Gc2ihq.jpg",
          "https://image.tmdb.org/t/p/w780/xIUllvT7at1ua65O2HT7MUA9pVk.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/rN61lR87sthJKEewINVfijPLp04.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/cIdt86pqHfSZQRduKh0xFvnqtwE.jpg",
        "overview": "Robert Thorn (Liev Schreiber) é um diplomata, que está prestes a ter um filho com sua esposa Katherine (Julia Stiles). Porém a criança morre logo após o parto, o que faz com que Robert adote um bebê para colocá-lo no lugar do filho, sem que Katherine soubesse. Seis anos depois Damien (Seamus Davey-Fitzpatrick), o filho de Robert e Katherine, começa a dar sinais de que seja o Anti-Cristo.",
        "voteAverage": 5.6
      }
    ]
  },
  {
    "id": "dvd-cemiterio-maldito",
    "category": "dvd_original",
    "displayTitle": "Cemitério Maldito",
    "spineStyle": {
      "bg": "#141712",
      "accent": "#84cc16"
    },
    "films": [
      {
        "tmdbId": 8913,
        "title": "Cemitério Maldito",
        "originalTitle": "Pet Sematary",
        "releaseYear": 1989,
        "runtime": 103,
        "genres": [
          "Terror"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Mary Lambert"
        ],
        "cast": [
          "Dale Midkiff",
          "Fred Gwynne",
          "Denise Crosby",
          "Brad Greenquist",
          "Michael Lombard",
          "Miko Hughes",
          "Blaze Berdahl",
          "Susan Blommaert"
        ],
        "writers": [
          "Stephen King"
        ],
        "composers": [
          "Elliot Goldenthal"
        ],
        "cinematographers": [
          "Peter Stein"
        ],
        "producers": [
          "Richard P. Rubinstein"
        ],
        "studios": [
          "Paramount Pictures"
        ],
        "tagline": "Às vezes é melhor estar morto.",
        "certificationBr": "16",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/xWq3T9P4NU2pTdZ3hXFygsNnAq4.jpg",
          "https://image.tmdb.org/t/p/w780/6G5C9XG7ceNGVNpAGWWaTioHpu5.jpg",
          "https://image.tmdb.org/t/p/w780/4VbxnYgzOTUJ6TXF6s6sF8JhUzM.jpg",
          "https://image.tmdb.org/t/p/w780/nddpCar1VUsaUKaoEtodsNBwtAr.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/tCcvXujoq2DKLZxbREQZLezitra.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/xWq3T9P4NU2pTdZ3hXFygsNnAq4.jpg",
        "overview": "Recentemente os Creeds se mudaram para uma nova casa nos arredores de Chicago. A casa é perfeita, exceto por duas coisas: Os reboques, que vivem fazendo barulho na estrada, e o misterioso cemitério no bosque atrás da casa. Os vizinhos dos Creeds estão relutantes em falar sobre o cemitério e eles tem um bom motivo para tal comportamento. Gradativamente o casal toma conhecimento da verdade e ficam chocados ao saberem do perigo que seus filhos correm. Quando o gato da família morre atropelado, eles o enterram em um cemitério indígena que tem o poder de ressuscitar o que for deixado naquele terreno, mas as consequências são inimagináveis.",
        "voteAverage": 6.7
      }
    ]
  },
  {
    "id": "dvd-django-livre",
    "category": "dvd_original",
    "displayTitle": "Django Livre",
    "spineStyle": {
      "bg": "#29100e",
      "accent": "#f59e0b"
    },
    "films": [
      {
        "tmdbId": 68718,
        "title": "Django Livre",
        "originalTitle": "Django Unchained",
        "releaseYear": 2012,
        "runtime": 165,
        "genres": [
          "Drama",
          "Faroeste"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Quentin Tarantino"
        ],
        "cast": [
          "Jamie Foxx",
          "Christoph Waltz",
          "Leonardo DiCaprio",
          "Kerry Washington",
          "Samuel L. Jackson",
          "Walton Goggins",
          "Dennis Christopher",
          "James Remar"
        ],
        "writers": [
          "Quentin Tarantino"
        ],
        "composers": [
          "Luis Bacalov"
        ],
        "cinematographers": [
          "Robert Richardson"
        ],
        "producers": [
          "Stacey Sher",
          "Reginald Hudlin",
          "Pilar Savone"
        ],
        "studios": [
          "The Weinstein Company",
          "Columbia Pictures"
        ],
        "tagline": "O D é mudo, a revanche não será.",
        "certificationBr": "16",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/5ygng1tW8r2hLqPl3hjNsuG0NwC.jpg",
          "https://image.tmdb.org/t/p/w780/2oZklIzUbvZXXzIFzv7Hi68d6xf.jpg",
          "https://image.tmdb.org/t/p/w780/s4cJQaj40SwMifUrrdtdOJsjnRO.jpg",
          "https://image.tmdb.org/t/p/w780/n2eUT4zQA2yYcKOgAFidgOyiFoH.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/ar63Sx8jeqk0OOu2uchS477S2zE.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/2oZklIzUbvZXXzIFzv7Hi68d6xf.jpg",
        "overview": "Django é um escravo, comprado pelo caçador de recompensas alemão Dr. King Schultz para auxiliá-lo em uma missão. A dupla acaba fazendo amizade e, após resolver os problemas do caçador, parte em busca por Broomhilda, esposa de Django. Para isso, eles devem enfrentar o vilão Calvin Candie, proprietário da escrava.",
        "voteAverage": 8.2
      }
    ]
  },
  {
    "id": "dvd-efeito-borboleta-revelacao",
    "category": "dvd_original",
    "displayTitle": "Efeito Borboleta: Revelação",
    "spineStyle": {
      "bg": "#0c1b29",
      "accent": "#38bdf8"
    },
    "films": [
      {
        "tmdbId": 16258,
        "title": "Efeito Borboleta - Revelação",
        "originalTitle": "The Butterfly Effect 3: Revelations",
        "releaseYear": 2009,
        "runtime": 90,
        "genres": [
          "Ficção científica",
          "Thriller",
          "Drama",
          "Crime"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Seth Grossman"
        ],
        "cast": [
          "Mia Serafino",
          "Rachel Miner",
          "Chris Carmack",
          "Melissa Jones",
          "Lynch R. Travis",
          "Sarah Habel",
          "Chantel Giacalone",
          "Hugh Maguire"
        ],
        "writers": [
          "Holly Brix"
        ],
        "composers": [
          "Adam Balazs"
        ],
        "cinematographers": [
          "Dan Stoloff"
        ],
        "producers": [
          "A.J. Dix",
          "J.C. Spink",
          "Brendan Ferguson"
        ],
        "studios": [
          "After Dark Films",
          "BenderSpink",
          "FilmEngine"
        ],
        "tagline": "Death repeats itself.",
        "certificationBr": "16",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/rJmBb1ZXY5wNsAGLmkLhkYJo0WO.jpg",
          "https://image.tmdb.org/t/p/w780/dZ1Uk7mCn1CHmeDYnlYGo0P0b2D.jpg",
          "https://image.tmdb.org/t/p/w780/foplAbUZrCeWHntCAb2BqFJCZHw.jpg",
          "https://image.tmdb.org/t/p/w780/2KFqRcAtw1IeercHtg9I9WwwoA7.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/HdgTkLzVx08sfUyUNTivb2EoV7.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/dZ1Uk7mCn1CHmeDYnlYGo0P0b2D.jpg",
        "overview": "Sam Reed, que desde que sobreviveu a um incêndio quando era criança ganhou o poder de viajar no tempo. Ele usa seu talento para tentar impedir a morte de Rachel Miner, sua namorada do colegial que fora assassinada vivida pela atriz Rachel Miner. Mas, ao fazer isso, Sam sem querer acaba liberando um perigoso serial killer e terá que lidar com as conseqüências de seus atos.",
        "voteAverage": 5.5
      }
    ]
  },
  {
    "id": "dvd-forrest-gump",
    "category": "dvd_original",
    "displayTitle": "Forrest Gump",
    "spineStyle": {
      "bg": "#172133",
      "accent": "#fde047"
    },
    "films": [
      {
        "tmdbId": 13,
        "title": "Forrest Gump: O Contador de Histórias",
        "originalTitle": "Forrest Gump",
        "releaseYear": 1994,
        "runtime": 142,
        "genres": [
          "Comédia",
          "Drama",
          "Romance"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Robert Zemeckis"
        ],
        "cast": [
          "Tom Hanks",
          "Robin Wright",
          "Gary Sinise",
          "Mykelti Williamson",
          "Sally Field",
          "Sam Anderson",
          "Geoffrey Blake",
          "Peter Dobson"
        ],
        "writers": [
          "Eric Roth"
        ],
        "composers": [
          "Alan Silvestri"
        ],
        "cinematographers": [
          "Don Burgess"
        ],
        "producers": [
          "Wendy Finerman",
          "Steve Tisch",
          "Steve Starkey"
        ],
        "studios": [
          "Paramount Pictures",
          "The Steve Tisch Company",
          "Wendy Finerman Productions"
        ],
        "tagline": "A vida é como uma caixinha de bombons... você nunca sabe o que vai encontrar.",
        "certificationBr": "14",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/66Kn4XWhkuPkJxOJyPEx4U2CUfN.jpg",
          "https://image.tmdb.org/t/p/w780/ghgfzbEV7kbpbi1O8eIILKVXEA8.jpg",
          "https://image.tmdb.org/t/p/w780/qdIMHd4sEfJSckfVJfKQvisL02a.jpg",
          "https://image.tmdb.org/t/p/w780/tlEFuIlaxRPXIYVHXbOSAMCfWqk.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/d74WpIsH8379TIL4wUxDneRCYv2.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/66Kn4XWhkuPkJxOJyPEx4U2CUfN.jpg",
        "overview": "Quarenta anos da história dos Estados Unidos, vistos pelos olhos de Forrest Gump, um rapaz com QI abaixo da média e com boas intenções. Por obra do acaso, ele consegue participar de momentos cruciais, como a Guerra do Vietnã e o Caso Watergate, mas continua pensando no seu amor de infância, Jenny Curran.",
        "voteAverage": 8.5
      }
    ]
  },
  {
    "id": "dvd-it-capitulo-2",
    "category": "dvd_original",
    "displayTitle": "It: A Coisa – Capítulo 2",
    "spineStyle": {
      "bg": "#240c0f",
      "accent": "#ef4444"
    },
    "films": [
      {
        "tmdbId": 474350,
        "title": "IT: Capítulo Dois",
        "originalTitle": "IT Chapter Two",
        "releaseYear": 2019,
        "runtime": 170,
        "genres": [
          "Terror",
          "Thriller",
          "Drama"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Andy Muschietti"
        ],
        "cast": [
          "Jessica Chastain",
          "James McAvoy",
          "Bill Hader",
          "Isaiah Mustafa",
          "Jay Ryan",
          "James Ransone",
          "Andy Bean",
          "Bill Skarsgård"
        ],
        "writers": [
          "Gary Dauberman",
          "Jason Fuchs"
        ],
        "composers": [
          "Benjamin Wallfisch"
        ],
        "cinematographers": [
          "Checco Varese"
        ],
        "producers": [
          "Roy Lee",
          "Dan Lin",
          "Barbara Muschietti"
        ],
        "studios": [
          "Vertigo Entertainment",
          "Double Dream",
          "Rideback"
        ],
        "tagline": "A coisa termina.",
        "certificationBr": "16",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/8moTOzunF7p40oR5XhlDvJckOSW.jpg",
          "https://image.tmdb.org/t/p/w780/6LVSrgm83UYWlrLTCVGmWhFKYO0.jpg",
          "https://image.tmdb.org/t/p/w780/ycnDQVqHerSaQWQkemHcXOPOnA0.jpg",
          "https://image.tmdb.org/t/p/w780/p15fLYp0X04mS8cbHVj7mZ6PBBE.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/qjKvLv6Z2D9QWEOdnsrffguazHk.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/8moTOzunF7p40oR5XhlDvJckOSW.jpg",
        "overview": "Vinte e sete anos após o Clube dos Otários derrotar Pennywise, It está de volta. Agora adultos Os Otários seguiram com suas vidas, mas com os recentes desaparecimentos em Derry, Mike resolve reunir o grupo novamente. Perturbados pelo passado, eles precisam vencer seus medos para destruir Pennywise, que está ainda mais perigoso, de uma vez por todas.",
        "voteAverage": 6.8
      }
    ]
  },
  {
    "id": "dvd-michael-jackson-sem-mascara",
    "category": "dvd_original",
    "displayTitle": "Michael Jackson: A História Sem Máscara",
    "spineStyle": {
      "bg": "#1b1824",
      "accent": "#facc15"
    },
    "films": [
      {
        "tmdbId": 31236,
        "title": "Michael Jackson: A História Sem Máscara",
        "originalTitle": "Michael Jackson : Unmasked",
        "releaseYear": 2009,
        "runtime": 46,
        "genres": [
          "Documentário"
        ],
        "countries": [
          "Estados Unidos"
        ],
        "directors": [
          "Sonia Anderson"
        ],
        "cast": [
          "Michael Jackson"
        ],
        "writers": [],
        "composers": [],
        "cinematographers": [],
        "producers": [],
        "studios": [],
        "tagline": "",
        "certificationBr": null,
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/yu7sRF5mgOo1ZuGbLWOc47ZjKvk.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/6d6rQcsJ5hiAd20M7V4MNc3DBNP.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/yu7sRF5mgOo1ZuGbLWOc47ZjKvk.jpg",
        "overview": "Interviews with people associated with the performer and clips help to illuminate the development of the icon and myth. Interviewees include a former police officer and a plastic surgeon.",
        "voteAverage": 7.3
      }
    ]
  },
  {
    "id": "dvd-samurai-x",
    "category": "dvd_original",
    "displayTitle": "Samurai X: O Filme",
    "spineStyle": {
      "bg": "#241216",
      "accent": "#fb7185"
    },
    "films": [
      {
        "tmdbId": 127533,
        "title": "Samurai X: O Filme",
        "originalTitle": "るろうに剣心",
        "releaseYear": 2012,
        "runtime": 134,
        "genres": [
          "Ação",
          "Aventura",
          "Fantasia",
          "Guerra",
          "História"
        ],
        "countries": [
          "Japão"
        ],
        "directors": [
          "大友啓史"
        ],
        "cast": [
          "佐藤健",
          "武井咲",
          "吉川晃司",
          "Yu Aoi",
          "Munetaka Aoki",
          "綾野剛",
          "須藤元気",
          "田中偉登"
        ],
        "writers": [
          "藤井清美",
          "大友啓史"
        ],
        "composers": [
          "Naoki Sato"
        ],
        "cinematographers": [
          "石坂拓郎"
        ],
        "producers": [
          "松橋真三",
          "久松猛朗",
          "畠中達郎"
        ],
        "studios": [
          "Studio Swan",
          "ROCKWORKS",
          "C&I entertainment"
        ],
        "tagline": "O lendário andarilho agora em live action.",
        "certificationBr": "12",
        "sceneStills": [
          "https://image.tmdb.org/t/p/w780/2bHoj05gR7I5gp4oeoDCY6bU42d.jpg",
          "https://image.tmdb.org/t/p/w780/gTrzLPMfJXQ6wJa5GrPVCv148Fk.jpg",
          "https://image.tmdb.org/t/p/w780/oLPxM7Zx2tsilktqrxCUz5M99cc.jpg",
          "https://image.tmdb.org/t/p/w780/eK8haajpcaI6hoto7B57gUt943r.jpg"
        ],
        "posterUrl": "https://image.tmdb.org/t/p/w500/3EM3KapkBIGFs4mXg2HDG4dED1.jpg",
        "backdropUrl": "https://image.tmdb.org/t/p/w1280/2bHoj05gR7I5gp4oeoDCY6bU42d.jpg",
        "overview": "Kenshin Himura ficou conhecido como um dos melhores assassinos do país. Porém, cansado de tanta matança, ele abandona sua espada durante uma batalha e jura que não matará mais ninguém. Sua arma é recolhida por um dos derrotados e, passado algum tempo, uma série de assassinatos relacionados ao tráfico de ópio começam a acontecer. Himura passa a ser falsamente acusado de assassinato e sua promessa de nunca mais tirar uma vida é testada.",
        "voteAverage": 7.5
      }
    ]
  }
];
