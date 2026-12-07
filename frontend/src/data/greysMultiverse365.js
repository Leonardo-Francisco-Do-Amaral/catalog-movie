export const GREYS_MULTIVERSE_STAR_ID = 'cf_greys_anatomy';

export const NILCE_PHOTO_URL =
  'https://image.tmdb.org/t/p/w500/3bsuBGALululACMrYXy4PVKrdHw.jpg';
export const LEON_PHOTO_URL =
  'https://image.tmdb.org/t/p/w500/uGknkLBtmzAWrjj24DmIekPnO2d.jpg';
export const ATILA_PHOTO_URL =
  'https://image.tmdb.org/t/p/w500/yHC3BrVDLxe4Qyyscob0QkIjvJK.jpg';

const TERRA_365_X_ACTOR_MAP = {
  'Ellen Pompeo': 'Nilce Moretto',
  'Patrick Dempsey': 'Leon Martins',
  'Sandra Oh': 'BRKsEDU',
  'Eric Dane': 'Viniccius13',
  'Katherine Heigl': 'Alanzoka',
  'Kate Walsh': 'Átila Iamarino',
  'Greg Germann': 'Jazzghost',
  'Martin Henderson': 'Davi',
};

export function mapOriginalActorNamesToTerra365X(memberNames) {
  if (!Array.isArray(memberNames)) return [];
  return memberNames.map((name) => TERRA_365_X_ACTOR_MAP[name] || name);
}

export const GREYS_MULTIVERSE_VERSIONS = [
  {
    id: 'original',
    earthCode: 'Terra Original',
    shortLabel: 'Terra Original',
    pillLabel: '🏥 Terra Original',
    bannerBadge: "TERRA ORIGINAL • GREY'S ANATOMY",
    buttonText: 'Mudar Multiverso • Terra 365',
    nextHint: 'Saltar para Terra 365 (Leon & Nilce)',
    accentHex: '#38bdf8',
    hideTimeline: false,
    filmMode: 'original',
    customThemeClass:
      'from-sky-500/20 via-cyan-500/15 to-blue-500/20 border-sky-400/55 text-sky-100',
  },
  {
    id: 'terra_365_casal',
    earthCode: 'Terra 365',
    shortLabel: 'Terra 365 • Leon & Nilce',
    pillLabel: '🌍 Terra 365 (Leon & Nilce)',
    bannerBadge: 'FENDA MULTIVERSAL TERRA 365 • YOUTUBE BRASIL',
    buttonText: 'Mudar Multiverso • Terra 365-X',
    nextHint: 'Saltar para Terra 365-X (Anatomia da Nilce)',
    accentHex: '#10b981',
    hideTimeline: true,
    filmMode: 'youtube_channels',
    customThemeClass:
      'from-emerald-500/25 via-teal-500/20 to-amber-500/20 border-emerald-400/60 text-emerald-100',
    overrideStar: {
      name: 'Leon Martins & Nilce Moretto',
      icon: '🔑',
      kindLabel: '🌍 Casal Terra 365 • Criadores do YouTube Brasil',
      tagline:
        'Dos primeiros vídeos gravados na Alemanha para Vancouver e para a história da internet: Coisa de Nerd, Cadê a Chave? & Integridade!',
      knownFor:
        'Coisa de Nerd • Cadê a Chave? • República Coisa de Nerd • Rolê Gourmet • Finanças com a Nilce • Controle Dois • Podcasts & Debates',
      rpgClassLabel: 'Guardiões Íntegros da Web Brasileira',
      bioSource: 'Multiverso Terra 365',
      portraitUrl: NILCE_PHOTO_URL,
      nationalityCodes: ['br', 'ca', 'de'],
      nationalityLabel: 'Brasil • Vancouver (Canadá) • Alemanha',
      lifespanLabel: 'Juntos da Alemanha ao Canadá • Memória Viva do YouTube BR',
      placeOfBirth: 'Brasil • Estúdio em Vancouver, Canadá',
      topFilmTitle: 'Coisa de Nerd & Cadê a Chave?',
      worstFilmTitle: 'Entender mudanças de algoritmo às 3h da manhã',
      biography:
        'Nilce Moretto (jornalista formada, marcada pelo humor espontâneo e por programas como o Rolê Gourmet) e Leon Martins (formado em Relações Internacionais, que começou gravando gameplays e ciência ainda morando na Alemanha) formam um dos casais mais admirados, éticos e longevos da internet brasileira.\n\nDepois de conquistarem o país com o Coisa de Nerd, mudaram-se para Vancouver, no Canadá, em 2014, transformando o dia a dia no diário afetivo Cadê a Chave? sem perder o compromisso com pensamento crítico, tecnologia, história e respeito absoluto pelo público.',
      quote:
        'Não importa o algoritmo nem a polêmica do dia: pensamento crítico, respeito ao público e curiosidade genuína atravessam qualquer era da internet.',
      curiosities: [
        'Da Alemanha ao Fenômeno Coisa de Nerd (2009–2013): Leon iniciou o canal enquanto ainda morava e estudava na Alemanha, gravando jogos como StarCraft e Minecraft até Nilce entrar em cena — transformando o projeto em um império de tecnologia, ciência e cultura pop, além de render o famoso meme da semelhança de Nilce com Ellen Pompeo.',
        'Vancouver, "Cadê a Chave?" & Reinvenção Ética (2014–Atual): Após a mudança para o Canadá, o casal lançou o vlog diário Cadê a Chave? e expandiu formatos para o República Coisa de Nerd, Rolê Gourmet, Finanças com a Nilce, Controle Dois e participações em podcasts como NerdCast, Poucas e Chutando a Escada.',
        'Homenagem Especial do Curador: Leon e Nilce são o casal mais íntegro da internet brasileira — não vivem de fofoca nem querem aparecer a qualquer custo, sabendo adaptar o conteúdo para acompanhar seu público e o algoritmo do YouTube com lucidez. Para quem os acompanha desde a época em que Leon gravava da Alemanha, fica aqui a homenagem sincera às duas pessoas que ajudaram a moldar pensamento crítico, visão política e paixão por tecnologia. Obrigado por tudo!',
      ],
      members: [
        {
          name: 'Nilce Moretto',
          roleLabel:
            'Jornalista & Co-Criadora • Cadê a Chave? • Rolê Gourmet • Sósia Oficial da Meredith Grey',
          photoUrl: NILCE_PHOTO_URL,
          nationalityCode: 'br',
          nationalityLabel: 'Brasil',
          lifespanLabel: 'Jornalista & Criadora Digital',
          placeOfBirth: 'Brasil • Residente em Vancouver, Canadá',
          rpgClassLabel: 'Oradora do Bom Senso & Humor Ácido',
          watchedCount: 8,
          topUserFilm: { title: 'Cadê a Chave? & Rolê Gourmet' },
          worstUserFilm: { title: 'Perder a chave na neve de -15°C' },
          biography:
            'Jornalista brasileira com carreira na televisão e nas redações antes de mergulhar de cabeça no YouTube com Leon Martins. Dono de carisma inconfundível no Cadê a Chave?, Rolê Gourmet e quadros financeiros, ganhou o coração do público pela inteligência afiada e pelo eterno meme de parecer gêmea brasileira da atriz Ellen Pompeo.',
        },
        {
          name: 'Leon Martins',
          roleLabel:
            'Criador do Coisa de Nerd • Estudos na Alemanha • Geopolítica, Games & Tecnologia',
          photoUrl: LEON_PHOTO_URL,
          nationalityCode: 'br',
          nationalityCodes: ['br', 'ca', 'de'],
          nationalityLabel: 'Brasil • Alemanha / Canadá',
          lifespanLabel: 'Criador desde os vlogs da Alemanha (2009)',
          placeOfBirth: 'Brasil • Formado na Europa / Vancouver',
          rpgClassLabel: 'Analista Arcano de Tecnologia & Política',
          watchedCount: 8,
          topUserFilm: { title: 'Coisa de Nerd (Canal Principal)' },
          worstUserFilm: { title: 'Explicar política para algoritmo caótico' },
          biography:
            'Graduado e pós-graduado em Relações Internacionais com passagens acadêmicas pela Alemanha e Dinamarca, Leon Martins fundou o Coisa de Nerd direto do quarto europeu em 2009–2010. Combinou games, história, geopolítica e tecnologia com didatismo raro, tornando-se referência intelectual de uma geração.',
        },
      ],
      channels: [
        {
          id: 'ch_coisa_de_nerd',
          title: 'Coisa de Nerd',
          year: '2009–Atual',
          badge: '📺 Canal Principal',
          emoji: '🧠',
          accent: 'from-sky-500/25 to-indigo-500/25 border-sky-400/45',
          members: ['Leon Martins', 'Nilce Moretto'],
          role: 'O carro-chefe criado na Alemanha: games históricos, hardware, ciência, tecnologia, história e análises de mundo para milhões de inscritos.',
        },
        {
          id: 'ch_cade_a_chave',
          title: 'Cadê a Chave?',
          year: '2013–Atual',
          badge: '🔑 Vlog Diário',
          emoji: '🏡',
          accent: 'from-amber-500/25 to-rose-500/25 border-amber-400/45',
          members: ['Nilce Moretto', 'Leon Martins'],
          role: 'A vida real do casal entre Brasil, mudanças internacionais e o dia a dia acolhedor em Vancouver — conversas sinceras, viagens e pets.',
        },
        {
          id: 'ch_republica',
          title: 'República Coisa de Nerd',
          year: '2015–Atual',
          badge: '🎮 Entretenimento',
          emoji: '🎯',
          accent: 'from-emerald-500/25 to-teal-500/25 border-emerald-400/45',
          members: ['Leon Martins', 'Nilce Moretto'],
          role: 'Desafios divertidos, gameplays descontraídas, experimentos e reações em dupla fora da pauta pesada.',
        },
        {
          id: 'ch_role_gourmet',
          title: 'Rolê Gourmet',
          year: 'Era Clássica',
          badge: '🍳 Participação',
          emoji: '🥐',
          accent: 'from-orange-500/25 to-amber-500/25 border-orange-400/45',
          members: ['Nilce Moretto'],
          role: 'Participações memoráveis de culinária e humor onde Nilce brilhou com sua espontaneidade jornalística e tiradas icônicas.',
        },
        {
          id: 'ch_financas',
          title: 'Financeiro / Finanças com a Nilce',
          year: 'Série Especial',
          badge: '💰 Educação',
          emoji: '📈',
          accent: 'from-lime-500/25 to-emerald-500/25 border-lime-400/45',
          members: ['Nilce Moretto', 'Leon Martins'],
          role: 'Organização financeira, consumo consciente e planejamento de vida traduzidos sem enrolação.',
        },
        {
          id: 'ch_controle_dois',
          title: 'Controle Dois',
          year: '2014–2020',
          badge: '🕹️ Collabs Canadá',
          emoji: '🎲',
          accent: 'from-purple-500/25 to-pink-500/25 border-purple-400/45',
          members: ['Leon Martins', 'Nilce Moretto', 'BRKsEDU'],
          role: 'Super Mario Maker, Gartic, Fall Guys e sessões hilárias em grupo com a turma brasileira radicada no Canadá.',
        },
        {
          id: 'ch_alemanha',
          title: 'Era Vlogs na Alemanha',
          year: '2010–2013',
          badge: '🇩🇪 Origem',
          emoji: '🎓',
          accent: 'from-yellow-500/25 to-red-500/20 border-yellow-400/45',
          members: ['Leon Martins'],
          role: 'As primeiras gravações direto do dormitório e ruas alemãs falando sobre cultura europeia, estudos e StarCraft antes da explosão nacional.',
        },
        {
          id: 'ch_podcasts',
          title: 'Podcasts & Debates',
          year: 'NerdCast, Poucas & Chutando a Escada',
          badge: '🎙️ Pensamento Crítico',
          emoji: '🗣️',
          accent: 'from-cyan-500/25 to-blue-500/25 border-cyan-400/45',
          members: ['Leon Martins', 'Nilce Moretto'],
          role: 'Entrevistas marcantes debatendo geopolítica, algoritmo das redes sociais, história contemporânea e carreira criativa sem sensacionalismo.',
        },
      ],
    },
  },
  {
    id: 'terra_365_zueira',
    earthCode: 'Terra 365-X',
    shortLabel: 'Terra 365-X • Anatomia da Nilce',
    pillLabel: '🩺 Terra 365-X (Anatomia da Nilce)',
    bannerBadge: "TERRA 365-X • GREY'S ANATOMY × YOUTUBE BRASIL",
    buttonText: 'Voltar para Terra Original',
    nextHint: 'Voltar para Terra Original (Série Real)',
    accentHex: '#ec4899',
    hideTimeline: true,
    filmMode: 'original_parody',
    customThemeClass:
      'from-fuchsia-500/25 via-purple-500/20 to-rose-500/25 border-fuchsia-400/60 text-fuchsia-100',
    overrideStar: {
      name: "Anatomia da Nilce: Grey's Terra 365-X",
      icon: '🩺',
      kindLabel: '🩺 Terra 365-X • Crossover Médico YouTube BR',
      tagline:
        '"Depois do jornalismo, Nilce investiu sua carreira na medicina..." — Dra. Nilce Grey, Dr. Leon Shepherd, BRKsEDU, Viniccius13, Jazzghost & Cia!',
      knownFor:
        'Cadê o Bisturi? • Neurocirurgia 60 FPS • UTI Automática de Redstone • Live Médica de 4h • Hospital em Escala 1:1',
      rpgClassLabel: 'Residente-Chefe do Hospital Casa Automática',
      bioSource: 'Arquivo Secreto Terra 365-X',
      portraitUrl: NILCE_PHOTO_URL,
      nationalityCodes: ['br', 'ca'],
      nationalityLabel: 'Seattle × Vancouver • Hospital 365-X',
      lifespanLabel: 'Temporada 365 • Elenco Multiversal',
      placeOfBirth: 'Grey Sloan Memorial • Ala de Redstone & Hardware',
      topFilmTitle: 'As Vantagens de Ser Invisível (com Átila Iamarino)',
      worstFilmTitle: 'Operar a 24 FPS sem pistão grudento',
      biography:
        'Nesta linha temporal alternativa, cansada de tentar explicar por que ela e Ellen Pompeo nunca aparecem na mesma sala, Nilce Moretto resolveu validar o meme: após o jornalismo, investiu tudo na carreira médica e assumiu o comando cirúrgico de Seattle ao lado do neurocirurgião Leon Martins.\n\nPara completar o hospital, a equipe trouxe BRKsEDU na cardiotorácica a 60 FPS, Viniccius13 & Davi automatizando a UTI com Redstone, Alanzoka no pronto-socorro, Átila Iamarino com gráficos de 4 horas no elevador e Jazzghost construindo uma réplica em escala 1:1 do centro cirúrgico!',
      quote:
        '“É um lindo dia para salvar lives... digo, vidas! Agora quem pegou a chave do centro cirúrgico — e por que tem Redstone no desfibrilador?” — Dra. Nilce Grey',
      curiosities: [
        'A Virada de Carreira da Dra. Nilce (Paródia de Ellen Pompeo): Depois do jornalismo e do Rolê Gourmet, Nilce investiu na medicina — virou Meredith Grey oficial do hospital, opera usando o jaleco do "Cadê a Chave?" e ainda corrige o português dos residentes enquanto procura onde Leon estacionou o carro na neve.',
        'Dr. Leon Shepherd, Dr. BRKsEDU & UTI de Redstone: Como Derek Shepherd, Leon interrompe cada neurocirurgia para gravar um episódio de 25 minutos comparando política alemã com sinapses; BRKsEDU só inicia transplantes dizendo "Fala galera, aqui é o EDU!" cravado em 60 FPS, enquanto Viniccius13 e Davi constroem um elevador de maca automático com pistão grudento de Redstone.',
        'Reunião Clínica: Quando o alarme cardíaco toca, Alanzoka (como Izzie Stevens) dá um berro histórico no corredor — até o elevador abrir em câmera lenta para Átila Iamarino sair com 90 slides e Dr. Jazzghost Koracick revelar que reconstruiu o bloco cirúrgico inteiro no Minecraft antes do fim do episódio!',
      ],
      members: [
        {
          name: 'Nilce Moretto',
          roleLabel: 'Dra. Nilce Grey (Ellen Pompeo) • Ex-Jornalista → Chefe de Cirurgia',
          photoUrl: NILCE_PHOTO_URL,
          emojiAvatar: '🩺',
          nationalityCode: 'br',
          nationalityLabel: 'Brasil',
          lifespanLabel: 'Protagonista • Terra 365-X',
          placeOfBirth: 'Bancada de Jornalismo → Centro Cirúrgico',
          rpgClassLabel: 'Meredith Grey do Multiverso BR',
          biography:
            'Depois do jornalismo, Nilce investiu sua carreira na medicina para encerrar de vez a discussão sobre quem é quem nas fotos! Chefia a ala cirúrgica com humor ácido, organiza as finanças do hospital melhor que a diretoria e nunca acha a chave da sala 4.',
        },
        {
          name: 'Leon Martins',
          roleLabel: 'Dr. Leon "McNerd" Shepherd (Patrick Dempsey) • Neuro & Geopolítica',
          photoUrl: LEON_PHOTO_URL,
          emojiAvatar: '🧠',
          nationalityCode: 'br',
          nationalityCodes: ['br', 'ca', 'de'],
          nationalityLabel: 'Alemanha → Seattle',
          lifespanLabel: 'Pós-doutor em Neuro & Algoritmo',
          placeOfBirth: 'Estúdio Europeu / Centro Cirúrgico',
          rpgClassLabel: 'McDreamy da Análise Crítica',
          biography:
            'Assume o posto de Patrick Dempsey com cabelo perfeitamente penteado e a mania incurável de pausar qualquer cirurgia cerebral para abrir um gráfico sobre tecnologia, hardware ou história europeia.',
        },
        {
          name: 'BRKsEDU',
          roleLabel: 'Dr. Edu "60 FPS" Yang (Sandra Oh) • Cardiotorácica Ultra HD',
          emojiAvatar: '🎮',
          nationalityCode: 'br',
          nationalityCodes: ['br', 'ca'],
          nationalityLabel: 'Brasil / Canadá',
          lifespanLabel: 'Especialista em Bipe a 60 FPS',
          placeOfBirth: 'Sala Cirúrgica em 4K Ultra HD',
          rpgClassLabel: 'Cristina Yang dos Games',
          biography:
            '"Fala galera, aqui é o EDU no centro cirúrgico!" — Tão competitivo quanto Sandra Oh em Grey’s Anatomy, exige que o eletrocardiograma nunca caia de frame e avalia cada sutura de 0 a 10.',
        },
        {
          name: 'Viniccius13',
          roleLabel: 'Dr. Viniccius "McRedstone" Sloan (Eric Dane) • Plástica & Automação',
          emojiAvatar: '⚡',
          nationalityCode: 'br',
          nationalityLabel: 'Brasil (Casa Automática)',
          lifespanLabel: 'Chefe da Ala Redstone',
          placeOfBirth: 'Farm Automática de Gaze & Bisturi',
          rpgClassLabel: 'Engenheiro-Cirurgião de Redstone',
          biography:
            'Em homenagem divertida ao McSteamy clássico: substituiu o bloco cirúrgico inteiro por observadores, funis, trilhos energizados e um sistema automático de anestesia conectado direto na Casa Automática.',
        },
        {
          name: 'Alanzoka',
          roleLabel: 'Dr. Alan Stevens (Katherine Heigl) • Rei das Reações de Emergência',
          emojiAvatar: '😱',
          nationalityCode: 'br',
          nationalityLabel: 'Brasil',
          lifespanLabel: 'Reflexos de Pro-Player',
          placeOfBirth: 'Pronto-Socorro do Jumpscare',
          rpgClassLabel: 'Cirurgião das Reações Épicas',
          biography:
            'Herda o lado dramático de Katherine Heigl reagindo com sustos memoráveis toda vez que alguém derruba uma pinça — mas garante a clutch salvando o paciente no último segundo!',
        },
        {
          name: 'Átila Iamarino',
          roleLabel: 'Dr. Átila Montgomery (Kate Walsh) • Infectologia & Live de 4h',
          photoUrl: ATILA_PHOTO_URL,
          emojiAvatar: '📊',
          nationalityCode: 'br',
          nationalityLabel: 'Brasil',
          lifespanLabel: 'Doutor em Epidemiologia de Elevador',
          placeOfBirth: 'Laboratório Nerdologia',
          rpgClassLabel: 'Lenda dos Gráficos Clínicos',
          biography:
            'Entra no corredor na cena clássica de Kate Walsh — só que em vez de drama amoroso, traz um flipchart com 70 gráficos científicos provando por que o estagiário esqueceu de lavar as mãos.',
        },
        {
          name: 'Jazzghost',
          roleLabel: 'Dr. Jazzghost Koracick (Greg Germann) • Arquiteto do Hospital Bloco a Bloco',
          emojiAvatar: '👻',
          nationalityCode: 'br',
          nationalityLabel: 'Brasil',
          lifespanLabel: 'Construtor-Chefe do Grey Sloan',
          placeOfBirth: 'Ala Cirúrgica Escala 1:1',
          rpgClassLabel: 'Mestre da Construção Cirúrgica',
          biography:
            'Substitui Greg Germann com perfeccionismo arquitetônico: antes de qualquer operação, constrói uma maquete detalhada em escala 1:1 do hospital inteiro — com decoração interior, jardim e heliponto!',
        },
        {
          name: 'Davi',
          roleLabel: 'Dr. Davi Riggs (Martin Henderson) • Logística & Parceiro de Redstone',
          emojiAvatar: '🧱',
          nationalityCode: 'br',
          nationalityLabel: 'Brasil',
          lifespanLabel: 'Parceiro do Viniccius13',
          placeOfBirth: 'Depósito Infinito de Poções',
          rpgClassLabel: 'Mestre da Logística Médica',
          biography:
            'Onde está Viniccius13, está Davi organizando o estoque infinito de curativos, etiquetando os baús de raio-X e garantindo o suprimento da emergência quando a Redstone entra em curto!',
        },
      ],
    },
  },
];
