// Seed catalog. Artist entries stick to widely documented, non-controversial facts
// (city, group membership, well-known releases). Admins can enrich everything from the dashboard.
// Photos come from Wikimedia Commons under free licenses; imageCredit holds the required attribution.
// Lyric snippets in `bars` are ORIGINAL lines written for this platform, not quotes.

const t = (en, fr, dr) => ({ en, fr, dr });

export const artists = [
  {
    // Facts below are taken from his Deezer and Spotify artist pages (albums, years, collaborations).
    name: 'Stormy', slug: 'stormy', deezerId: 3615211, spotifyId: '5Do9u0GoN4gFn6Nk8NGDhh', city: '', generation: 'new-wave', featured: true,
    styles: ['Trap'], palette: ['#38bdf8', '#0b1220'],
    bio: t(
      'One of the most streamed names of the new Moroccan wave. Stormy’s albums include "Jackpot" (2021), "ICEBERG" (2024) and "DESPERADO" (2026), with the EP "OMEGA" (2025) in between. He has worked with Manal on "SATA 9TTALA" and with ElGrandeToto on the "MARADONA" remix.',
      'L’un des noms les plus écoutés de la nouvelle vague marocaine. Stormy a sorti les albums « Jackpot » (2021), « ICEBERG » (2024) et « DESPERADO » (2026), avec l’EP « OMEGA » (2025) entre les deux. Il a collaboré avec Manal sur « SATA 9TTALA » et avec ElGrandeToto sur le remix de « MARADONA ».',
      'واحد من أكثر الأسماء اللي كتسمع فالموجة الجديدة المغربية. ستورمي خرج الألبومات «Jackpot» (2021)، «ICEBERG» (2024) و«DESPERADO» (2026)، مع الـ EP «OMEGA» (2025) بيناتهم. خدم مع منال ف «SATA 9TTALA» ومع الگراندي طوطو فالريميكس ديال «MARADONA».'
    ),
    tracks: [
      { title: 'Jackpot', year: 2021, album: 'Jackpot' },
      { title: 'ICEBERG', year: 2024, album: 'ICEBERG' },
      { title: 'DESPERADO', year: 2026, album: 'DESPERADO' },
    ],
    clues: ['New wave, among the most streamed', 'Album "ICEBERG" (2024)', '"SATA 9TTALA" with Manal'],
  },
  // The six entries below were checked on Deezer (releases, years, collaborations, related artists)
  // and, where noted, Spotify and press sources. Unknown details (city, style) are left out on purpose.
  {
    name: "L'Morphine", slug: 'lmorphine', deezerId: 49610052, spotifyId: '4vyibjuGePnrB7BzbHkA6u', city: '', generation: 'golden', featured: false,
    styles: ['Rap'], palette: ['#f97316', '#170b05'],
    bio: t(
      'Releasing music since 2012, from "MIXTAPE TOTAL" (2013) to the albums "INK" (2019), "Gala" (2022), "YAKINE" (2024) and "MC3" (2025). His freestyle series "L’morphiniya" runs to dozens of episodes.',
      'Il sort de la musique depuis 2012, de la « MIXTAPE TOTAL » (2013) aux albums « INK » (2019), « Gala » (2022), « YAKINE » (2024) et « MC3 » (2025). Sa série de freestyles « L’morphiniya » compte des dizaines d’épisodes.',
      'كيخرج الموسيقى من 2012، من «MIXTAPE TOTAL» (2013) حتى للألبومات «INK» (2019)، «Gala» (2022)، «YAKINE» (2024) و«MC3» (2025). السلسلة ديال الفريستايلات «L’morphiniya» فيها عشرات ديال الحلقات.'
    ),
    tracks: [{ title: 'INK', year: 2019, album: 'INK' }, { title: 'Gala', year: 2022, album: 'Gala' }, { title: 'YAKINE', year: 2024, album: 'YAKINE' }],
    clues: ['Freestyle series "L’morphiniya"', 'Album "YAKINE" (2024)', 'Album "INK" (2019)'],
  },
  {
    name: 'Pause', slug: 'pause', deezerId: 83321, city: '', generation: 'new-wave', featured: false,
    styles: ['Rap'], palette: ['#22d3ee', '#06141a'],
    bio: t(
      'Also known as Pause Flow. His releases include the EP "SOLARIS" (2019), the EP "Metamorphose" (2023) and the album "112" (2024), with tracks such as "L’Bayda Mon Amour".',
      'Aussi connu sous le nom de Pause Flow. On lui doit l’EP « SOLARIS » (2019), l’EP « Metamorphose » (2023) et l’album « 112 » (2024), avec des titres comme « L’Bayda Mon Amour ».',
      'معروف حتى ب Pause Flow. خرج الـ EP «SOLARIS» (2019)، الـ EP «Metamorphose» (2023) والألبوم «112» (2024)، مع تراكات بحال «L’Bayda Mon Amour».'
    ),
    tracks: [{ title: 'SOLARIS', year: 2019, album: 'SOLARIS' }, { title: '112', year: 2024, album: '112' }],
    clues: ['Also known as Pause Flow', 'EP "SOLARIS" (2019)', 'Album "112" (2024)'],
  },
  {
    name: 'ILY', slug: 'ily', deezerId: 68012672, city: '', generation: 'new-wave', featured: false,
    styles: ['Trap'], palette: ['#ec4899', '#1a0612'],
    bio: t(
      'A woman MC named by Spotify among the artists making Moroccan trap a genre of its own. On streaming platforms since 2018, with tracks such as "Khelouni" and "A Ya Lil".',
      'Une MC que Spotify cite parmi les artistes qui installent le trap marocain comme un genre à part entière. Sur les plateformes depuis 2018, avec des titres comme « Khelouni » et « A Ya Lil ».',
      'MC اللي Spotify ذكراتها من بين الفنانين اللي كيثبتو التراب المغربي كستيل قائم بذاتو. فالپلاتفورمات من 2018، مع تراكات بحال «Khelouni» و«A Ya Lil».'
    ),
    tracks: [],
    clues: ['A woman MC of Moroccan trap', 'Track "Khelouni"', 'On streaming since 2018'],
  },
  {
    name: 'Frizzy', slug: 'frizzy', deezerId: 333077301, city: 'Rabat', generation: 'new-wave', featured: false,
    styles: ['Rap'], palette: ['#a855f7', '#12071c'],
    bio: t(
      'A rapper from Rabat who made her name with freestyles shared online from 2017. "Kinga" (2020) put her on the map; in 2025 she answered Khtek with "Frizelda" and "Big Mom".',
      'Rappeuse de Rabat révélée par ses freestyles publiés en ligne à partir de 2017. « Kinga » (2020) l’a fait connaître ; en 2025, elle répond à Khtek avec « Frizelda » et « Big Mom ».',
      'رابورة من الرباط بانت بالفريستايلات اللي كانت كتنشر من 2017. «Kinga» (2020) عرّفات بيها؛ ف 2025 جاوبات Khtek ب «Frizelda» و«Big Mom».'
    ),
    tracks: [{ title: 'Kinga', year: 2020, album: '' }],
    clues: ['From Rabat', 'Track "Kinga" (2020)', '"Frizelda" in a 2025 clash'],
  },
  {
    name: 'Mobydick', slug: 'mobydick', deezerId: 342459, city: '', generation: 'golden', featured: false,
    styles: ['Rap'], palette: ['#0ea5e9', '#061018'],
    bio: t(
      'Releasing since 2006, one of the older names of the scene. His albums include "Lmoutchou Family" (2011), "Fast Food" (2014), "Lmadda Lkham" (2016) and "PARIS-RABAT" (2023), with collaborations alongside Dada and Sefyu.',
      'Il sort de la musique depuis 2006, l’un des noms anciens de la scène. Ses albums incluent « Lmoutchou Family » (2011), « Fast Food » (2014), « Lmadda Lkham » (2016) et « PARIS-RABAT » (2023), avec des collaborations aux côtés de Dada et Sefyu.',
      'كيخرج الموسيقى من 2006، من الأسماء القديمة فالسين. من الألبومات ديالو «Lmoutchou Family» (2011)، «Fast Food» (2014)، «Lmadda Lkham» (2016) و«PARIS-RABAT» (2023)، مع كولابوات مع Dada و Sefyu.'
    ),
    tracks: [{ title: 'Fast Food', year: 2014, album: 'Fast Food' }, { title: 'Lmadda Lkham', year: 2016, album: 'Lmadda Lkham' }, { title: 'PARIS-RABAT', year: 2023, album: 'PARIS-RABAT' }],
    clues: ['Releasing since 2006', 'Album "Lmadda Lkham" (2016)', 'Track "Zanga Zanga"'],
  },
  {
    name: 'Fat Mizzo', slug: 'fat-mizzo', deezerId: 74867732, spotifyId: '4sGgnHfL5rjJqK5WxQl9bU', city: '', generation: 'golden', featured: false,
    styles: ['Rap'], palette: ['#84cc16', '#0d1405'],
    bio: t(
      'A rapper whose singles include "Benzo" (2017), "ASMR" (2021) and "Hiphop is dead" (2022), plus tracks such as "MTV CRIBS".',
      'Rappeur dont les singles incluent « Benzo » (2017), « ASMR » (2021) et « Hiphop is dead » (2022), ainsi que des titres comme « MTV CRIBS ».',
      'رابور من السينگلات ديالو «Benzo» (2017)، «ASMR» (2021) و«Hiphop is dead» (2022)، وتراكات بحال «MTV CRIBS».'
    ),
    tracks: [{ title: 'Benzo', year: 2017, album: '' }, { title: 'Hiphop is dead', year: 2022, album: '' }],
    clues: ['Single "Benzo" (2017)', 'Single "Hiphop is dead" (2022)', 'Track "MTV CRIBS"'],
  },
  {
    name: 'Don Bigg', slug: 'don-bigg', deezerId: 342437, imageUrl: 'artists/don-bigg.webp', imagePosition: '50% 35%',
    imageCredit: { author: 'Spy-jones', license: 'CC BY-SA 3.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/', source: 'https://commons.wikimedia.org/wiki/File:BiggTaoufiqHazeb.jpg' },
    city: 'Casablanca', generation: 'golden', featured: true,
    styles: ['Conscious', 'Boom bap'], palette: ['#e11d2e', '#1a1a1a'],
    bio: t(
      'One of the most influential voices in Moroccan rap. Don Bigg rose through the Casablanca scene in the 2000s and became known for direct, socially engaged lyrics in Darija. His 2006 album "Mgharba Tal Moute" is widely cited as a landmark for the genre in Morocco.',
      "L'une des voix les plus influentes du rap marocain. Don Bigg s'est imposé sur la scène de Casablanca dans les années 2000 avec des textes directs et engagés en darija. Son album « Mgharba Tal Moute » (2006) est souvent cité comme un tournant du genre au Maroc.",
      'واحد من أكبر الأصوات فالراب المغربي. دون بيگ طلع من سين كازا فسنوات 2000، وتعرف بكلامو المباشر واللي كيهضر على المجتمع بالدارجة. الألبوم ديالو «مغاربة تال الموت» (2006) كيتحسب نقطة تحول فالراب المغربي.'
    ),
    tracks: [{ title: 'Mgharba Tal Moute', year: 2006, album: 'Mgharba Tal Moute' }],
    clues: ['Casablanca', 'Rose to fame in the 2000s', 'Album "Mgharba Tal Moute" (2006)'],
  },
  {
    name: 'ElGrandeToto', slug: 'elgrandetoto', deezerId: 52463032, imageUrl: 'artists/elgrandetoto.webp', imagePosition: '50% 30%',
    imageCredit: { author: 'Mohamed ElAmine Ould Mamar (drawing)', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', source: 'https://commons.wikimedia.org/wiki/File:Portrait_de_ElGrande_Toto_02.jpg' },
    city: 'Casablanca', generation: 'new-wave', featured: true,
    styles: ['Trap', 'Street rap'], palette: ['#f43f5e', '#0b0b0f'],
    bio: t(
      'A leading figure of the new Moroccan wave. ElGrandeToto built a massive streaming audience with trap-driven records mixing Darija, French and English. His album "Caméléon" was released in 2022.',
      'Figure majeure de la nouvelle vague marocaine. ElGrandeToto a bâti une énorme audience en streaming avec des morceaux trap mêlant darija, français et anglais. Son album « Caméléon » est sorti en 2022.',
      'من أكبر الأسماء فالموجة الجديدة. الگراندي طوطو جمع جمهور كبير فالستريمينگ بالتراب، وكيخلط الدارجة والفرنسية والإنگليزية. الألبوم ديالو «Caméléon» خرج ف 2022.'
    ),
    tracks: [],
    clues: ['Casablanca', 'New wave, trap sound', 'Album "Caméléon" (2022)'],
  },
  {
    name: 'Dizzy DROS', slug: 'dizzy-dros', deezerId: 5361605, spotifyId: '5eA2wbwYcQ2iOJ3uc8byIh', imageUrl: 'artists/dizzy-dros.webp', imagePosition: '75% 28%',
    imageCredit: { author: 'Zmhamdi', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', source: 'https://commons.wikimedia.org/wiki/File:LS_FESTIVAL_x_Dizzy_DROS.jpg' },
    city: 'Casablanca', generation: 'golden', featured: true,
    styles: ['Lyrical', 'Boom bap', 'Trap'], palette: ['#22c55e', '#111827'],
    bio: t(
      'A Casablanca rapper respected for dense wordplay and technical delivery in Darija. Dizzy DROS is often named among the strongest lyricists of his generation and moves comfortably between boom bap and modern production.',
      'Rappeur casablancais respecté pour ses jeux de mots denses et sa technique en darija. Dizzy DROS est souvent cité parmi les meilleurs lyricistes de sa génération et passe aisément du boom bap aux productions modernes.',
      'رابور من كازا معروف بالكلمات المعقدة والتقنية ديالو فالدارجة. ديزي دروس كيتذكر بزاف من بين أحسن الليريسيست فالجيل ديالو، وكيدوز بين البوم باپ والبيتات الجديدة بلا مشكل.'
    ),
    tracks: [],
    clues: ['Casablanca', 'Known for wordplay and technique', 'Moves between boom bap and trap'],
  },
  {
    name: 'Shayfeen', slug: 'shayfeen', deezerId: 9841534, city: 'Safi', generation: 'new-wave', featured: true,
    styles: ['Trap', 'Experimental'], palette: ['#0f7b3e', '#e11d2e'],
    bio: t(
      'A duo from Safi made up of Shobee and Small X. Shayfeen helped put cities outside the Casablanca–Rabat axis on the map with a modern, experimental sound and strong visual identity.',
      'Duo de Safi composé de Shobee et Small X. Shayfeen a contribué à mettre en lumière les villes hors de l’axe Casablanca–Rabat avec un son moderne et expérimental et une identité visuelle forte.',
      'دويو من آسفي: شوبي و سمول إكس. شايفين عاونو باش المدن اللي برا محور كازا-الرباط تبان، بصوت جديد وتجريبي وستايل بصري قوي.'
    ),
    tracks: [],
    clues: ['A duo', 'From Safi', 'Members: Shobee and Small X'],
  },
  {
    name: 'Manal', slug: 'manal', deezerId: 451940, imageUrl: 'artists/manal.webp', imagePosition: '50% 25%',
    imageCredit: { author: 'Lalla plus', license: 'CC BY 3.0', licenseUrl: 'https://creativecommons.org/licenses/by/3.0/', source: 'https://commons.wikimedia.org/wiki/File:Manal.png' },
    city: '', generation: 'new-wave', featured: false,
    styles: ['R&B', 'Pop-rap'], palette: ['#ec4899', '#1f1235'],
    bio: t(
      'Singer and songwriter who blends R&B, pop and urban sounds with Darija. Manal is one of the most visible women in the Moroccan urban scene.',
      'Chanteuse et autrice qui mêle R&B, pop et sonorités urbaines en darija. Manal est l’une des femmes les plus visibles de la scène urbaine marocaine.',
      'مغنية وكاتبة كتخلط الآر أند بي والپوپ والصوت الأوربان بالدارجة. منال من أكثر النساء اللي باينين فالسين الأوربان المغربي.'
    ),
    tracks: [{ title: 'Niya', album: '' }],
    clues: ['Singer and songwriter', 'Blends R&B and pop', 'Track "Niya"'],
  },
  {
    name: 'Lartiste', slug: 'lartiste', deezerId: 1670355, imageUrl: 'artists/lartiste.webp', imagePosition: '50% 35%',
    imageCredit: { author: 'Polkakaoba38', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', source: 'https://commons.wikimedia.org/wiki/File:Lartiste_en_concert.png' },
    city: 'France / Morocco', generation: 'new-wave', featured: false,
    styles: ['Pop-rap', 'Urban'], palette: ['#f59e0b', '#111111'],
    bio: t(
      'French-Moroccan artist whose melodic, pop-leaning rap reached audiences across Europe and North Africa. His single "Mafiosa" (2018) became a major hit.',
      'Artiste franco-marocain dont le rap mélodique et pop a touché l’Europe et l’Afrique du Nord. Son single « Mafiosa » (2018) a été un énorme succès.',
      'فنان فرنسي-مغربي، الراب ديالو ميلوديك وقريب للپوپ ووصل لأوروبا وشمال إفريقيا. السينگل «Mafiosa» (2018) كان هيت كبير.'
    ),
    tracks: [{ title: 'Mafiosa', year: 2018, album: '' }, { title: 'Chocolat', year: 2016, album: '' }],
    clues: ['French-Moroccan', 'Melodic, pop-leaning rap', 'Hit single "Mafiosa" (2018)'],
  },
  {
    name: 'Muslim', slug: 'muslim', deezerId: 341109, imageUrl: 'artists/muslim.webp', imagePosition: '50% 30%',
    imageCredit: { author: 'MRE24 Archive', license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/', source: 'https://commons.wikimedia.org/wiki/File:Muslim_rap.jpg' },
    city: 'Tangier', generation: 'golden', featured: false,
    styles: ['Conscious', 'Boom bap'], palette: ['#38bdf8', '#0b1220'],
    bio: t(
      'A rapper from Tangier known for socially conscious themes and a loyal following built over many years in the Moroccan scene.',
      'Rappeur de Tanger connu pour ses thèmes engagés et un public fidèle construit au fil des années sur la scène marocaine.',
      'رابور من طنجة معروف بالمواضيع الاجتماعية وجمهور وفي بناه على سنين فالسين المغربي.'
    ),
    tracks: [],
    clues: ['From Tangier', 'Socially conscious themes', 'A long-standing name of the scene'],
  },
  {
    name: 'H-Kayne', slug: 'h-kayne', deezerId: 1343557, city: 'Meknes', generation: 'pioneer', featured: false,
    styles: ['Old school', 'Boom bap'], palette: ['#a3e635', '#14140f'],
    bio: t(
      'A group from Meknes counted among the pioneers of Moroccan rap. H-Kayne helped bring rap in Darija to festival stages in the 2000s.',
      'Groupe de Meknès compté parmi les pionniers du rap marocain. H-Kayne a contribué à amener le rap en darija sur les scènes de festivals dans les années 2000.',
      'مجموعة من مكناس من الرواد ديال الراب المغربي. H-Kayne عاونو باش الراب بالدارجة يطلع لمنصات المهرجانات فسنوات 2000.'
    ),
    tracks: [],
    clues: ['A group', 'From Meknes', 'Pioneers of the 2000s scene'],
  },
  {
    name: 'Fnaïre', slug: 'fnaire', deezerId: 2469601, city: 'Marrakech', generation: 'pioneer', featured: false,
    styles: ['Fusion', 'Traditional'], palette: ['#fb923c', '#1c1008'],
    bio: t(
      'A group from Marrakech known for fusing rap with traditional Moroccan music. Fnaïre showed that rap and heritage sounds could live on the same track.',
      'Groupe de Marrakech connu pour sa fusion du rap et de la musique traditionnelle marocaine. Fnaïre a montré que rap et sons du patrimoine pouvaient partager le même morceau.',
      'مجموعة من مراكش معروفة بالخلطة ديال الراب مع الموسيقى التقليدية المغربية. فناير بيّنو بلي الراب والتراث يقدرو يكونو فنفس التراك.'
    ),
    tracks: [],
    clues: ['A group', 'From Marrakech', 'Fuses rap with traditional Moroccan music'],
  },
];

// category: pictures | quizzes | battles | hardcore. `path` = client route for games outside the question engine.
// `featured` games are the home page "Top games"; `order` sorts everything.
const tag = (en, fr, dr) => t(en, fr, dr);
export const games = [
  // ---- Battles & rankings ----
  {
    slug: 'rapper-battle', category: 'battles', path: '/battle', badge: 'VS', covers: ['dizzy-dros', 'muslim'], type: 'battle', icon: 'Swords', accent: '#e11d2e', order: 1, featured: true, questionsPerRound: 7, timePerQuestion: 60,
    title: t('Rapper Battle', 'Rapper Battle', 'باطل ديال الرابورات'),
    description: t('Rappers head to head, 15 seconds of their biggest track each. Knock them out and crown your champion.', 'Rappeurs en face à face, 15 secondes de leur plus gros son chacun. Élimine-les et couronne ton champion.', 'رابورات وجه لوجه، 15 ثانية من أكبر تراك ديال كل واحد. حيّدهم وتوّج البطل ديالك.'),
    tags: [tag('Listen', 'Écoute', 'سمع'), tag('Knockout', 'Élimination', 'إقصاء')],
  },
  {
    slug: 'tier-list', category: 'battles', path: '/tier-list', badge: 'S', covers: ['elgrandetoto', 'don-bigg'], type: 'ranking', icon: 'Crown', accent: '#f5b301', order: 2, featured: true, questionsPerRound: 9, timePerQuestion: 60,
    title: t('Tier List', 'Tier List', 'تير ليست'),
    description: t('Rank the scene from S to D, then share your list as an image.', 'Classe la scène de S à D, puis partage ta liste en image.', 'رتّب السين من S ل D، ومن بعد بارطاجي الليستة ديالك كتصويرة.'),
    tags: [tag('Rank', 'Classe', 'رتّب'), tag('Share', 'Partage', 'بارطاجي')],
  },
  {
    slug: 'album-battle', category: 'battles', path: '/album-battle', badge: 'GOAT', covers: ['lartiste', 'muslim'], type: 'battle', icon: 'Disc3', accent: '#ffcc00', order: 2, featured: true, questionsPerRound: 7, timePerQuestion: 60,
    title: t('Album Battle', 'Album Battle', 'باطل ديال الألبومات'),
    description: t('Real albums head to head, 15 seconds of their biggest track each. One GOAT. You decide.', 'De vrais albums en face à face, 15 secondes de leur plus gros titre. Un seul GOAT. C’est toi qui décides.', 'ألبومات حقيقية وجه لوجه، 15 ثانية من أكبر تراك فكل واحد. GOAT واحد. نتا اللي كتقرر.'),
    tags: [tag('Albums', 'Albums', 'ألبومات'), tag('GOAT', 'GOAT', 'GOAT')],
  },
  // ---- Picture games ----
  {
    slug: 'memory', category: 'pictures', path: '/memory', badge: '★★', covers: ['manal', 'muslim'], type: 'arcade', icon: 'Sparkles', accent: '#a855f7', order: 4, featured: false, questionsPerRound: 6, timePerQuestion: 60,
    title: t('Memory Flip', 'Memory', 'ميموري'),
    description: t('Flip the cards and match each rapper with one of their album covers.', 'Retourne les cartes et associe chaque rappeur à la pochette d’un de ses albums.', 'قلب الكارطات وجمع كل رابور مع پوشيط ديال شي ألبوم ديالو.'),
    tags: [tag('Memory', 'Mémoire', 'ذاكرة'), tag('2 min', '2 min', '2 دقايق')],
  },
  {
    slug: 'zoom-pochette', category: 'pictures', path: '/music/zoom', badge: '🔍', covers: ['dizzy-dros'], type: 'arcade', icon: 'Search', accent: '#38bdf8', order: 4, featured: false, questionsPerRound: 8, timePerQuestion: 15,
    title: t('Cover Zoom', 'Zoom pochette', 'زوم على الپوشيط'),
    description: t('An album cover, zoomed way in. Name it before it opens up.', 'Une pochette d’album zoomée à fond. Trouve-la avant qu’elle se dévoile.', 'پوشيط ديال ألبوم مزوّمة بزاف. عرفها قبل ما تبان كاملة.'),
    tags: [tag('Covers', 'Pochettes', 'پوشيطات'), tag('Zoom', 'Zoom', 'زوم')],
  },
  {
    slug: 'mystery-mc', category: 'pictures', path: '/mystery', badge: '?', covers: ['elgrandetoto'], type: 'mystery', icon: 'Ghost', accent: '#a855f7', order: 3, featured: true, questionsPerRound: 8, timePerQuestion: 60,
    title: t('Mystery MC', 'Mystery MC', 'Mystery MC'),
    description: t('Who is today’s rapper? Eight guesses, and each one tells you how close you are.', 'C’est qui le rappeur du jour ? Huit essais, chacun te dit si tu chauffes.', 'شكون هو الرابور ديال اليوم؟ تمنية ديال المحاولات، وكل وحدة كتقولك واش قربتي.'),
    tags: [tag('Daily', 'Quotidien', 'كل نهار'), tag('8 guesses', '8 essais', '8 محاولات')],
  },
  {
    slug: 'shkoun-hada', category: 'pictures', covers: ['muslim', 'don-bigg'], badge: '?', type: 'guess-rapper', icon: 'ScanFace', accent: '#e11d2e', order: 4, featured: false, questionsPerRound: 8, timePerQuestion: 15,
    title: t('Shkoun Hada?', 'Shkoun Hada ?', 'شكون هادا؟'),
    description: t('A profile card, four names. Who is it?', 'Une fiche, quatre noms. C’est qui ?', 'بطاقة وربعة ديال الأسماء. شكون هو؟'),
  },
  // ---- Quizzes ----
  {
    slug: 'sorti-en-premier', category: 'quizzes', path: '/music/first', badge: '1?', covers: ['dizzy-dros', 'elgrandetoto'], type: 'arcade', icon: 'CalendarCheck', accent: '#38bdf8', order: 6, featured: false, questionsPerRound: 8, timePerQuestion: 10,
    title: t('Which Came First?', 'Lequel en premier ?', 'شكون خرج الأول؟'),
    description: t('Two real releases. Pick the older one.', 'Deux vraies sorties. Choisis la plus ancienne.', 'جوج إصدارات حقيقية. ختار اللي قدم.'),
    tags: [tag('Covers', 'Pochettes', 'پوشيطات'), tag('8 rounds', '8 manches', '8 جولات')],
  },
  {
    slug: 'blind-test', category: 'quizzes', path: '/music/blind', badge: '♪', covers: ['elgrandetoto', 'lartiste'], type: 'arcade', icon: 'Headphones', accent: '#ffcc00', order: 5, featured: true, questionsPerRound: 8, timePerQuestion: 20,
    title: t('Blind Test', 'Blind test', 'بلايند تيست'),
    description: t('Fifteen seconds of a real track. Name the artist, or the title.', 'Quinze secondes d’un vrai son. Trouve l’artiste, ou le titre.', 'خمستاش ثانية من تراك حقيقي. لقا الفنان، ولا العنوان.'),
    tags: [tag('Listen', 'Écoute', 'سمع'), tag('15 s', '15 s', '15 ث')],
  },
  {
    slug: 'qui-l-a-sorti', category: 'quizzes', path: '/music/released', badge: '?', covers: ['don-bigg'], type: 'arcade', icon: 'Disc3', accent: '#e11d2e', order: 6, featured: false, questionsPerRound: 8, timePerQuestion: 15,
    title: t('Who Released It?', 'Qui l’a sorti ?', 'شكون خرجو؟'),
    description: t('A real cover, its title and year. Which artist dropped it?', 'Une vraie pochette, son titre et son année. Quel artiste l’a sortie ?', 'پوشيط حقيقية، العنوان والعام ديالها. شمن فنان خرجها؟'),
    tags: [tag('Covers', 'Pochettes', 'پوشيطات'), tag('Quiz', 'Quiz', 'كويز')],
  },
  {
    slug: 'kmel-l-bar', category: 'quizzes', covers: ['dizzy-dros'], type: 'complete-lyrics', icon: 'PenLine', accent: '#22c55e', order: 5, featured: false, questionsPerRound: 8, timePerQuestion: 15,
    title: t('Finish the Bar', 'Complète la rime', 'كمّل البار'),
    description: t('Original Darija bars with a missing word. Find the punch.', 'Des rimes originales en darija avec un mot manquant.', 'بارات أصلية بالدارجة ناقصاها كلمة. لقا البانش.'),
  },
  {
    slug: 'rap-iq', category: 'quizzes', covers: ['manal'], type: 'quiz', icon: 'Brain', accent: '#a855f7', order: 6, featured: false, questionsPerRound: 10, timePerQuestion: 15,
    title: t('Rap IQ Quiz', 'Quiz Rap IQ', 'كويز Rap IQ'),
    description: t('Culture, slang, scenes and history. Prove your level.', 'Culture, argot, scènes et histoire. Montre ton niveau.', 'الثقافة، الكلمات، السينات والتاريخ. بيّن المستوى ديالك.'),
  },
  {
    slug: 'tlata-dyal-clues', category: 'quizzes', covers: ['elgrandetoto'], type: 'clues', icon: 'Search', accent: '#38bdf8', order: 7, featured: false, questionsPerRound: 6, timePerQuestion: 21,
    title: t('Three Clues', 'Trois indices', 'تلاتة ديال الكلوز'),
    description: t('Clues drop one by one. Answer early for big points.', 'Les indices tombent un par un. Réponds tôt pour plus de points.', 'الكلوز كيطيحو وحدة بوحدة. جاوب بكري تاخد پوانات كثر.'),
  },
  {
    slug: 'smiya-dyal-track', category: 'quizzes', covers: ['lartiste'], type: 'guess-song', icon: 'Disc3', accent: '#f59e0b', order: 8, featured: false, questionsPerRound: 6, timePerQuestion: 15,
    title: t('Name the Track', 'Trouve le son', 'جيب سمية التراك'),
    description: t('Release details, artists and titles. Connect them.', 'Détails de sortie, artistes et titres. Relie-les.', 'التفاصيل، الفنانين والعناوين. ربط بيناتهم.'),
  },
  {
    slug: 'vrai-ou-faux', category: 'quizzes', path: '/arcade/true-false', badge: '✓✕', covers: ['lartiste'], type: 'arcade', icon: 'CheckCircle2', accent: '#22c55e', order: 9, featured: false, questionsPerRound: 12, timePerQuestion: 6,
    title: t('True or False', 'Vrai ou faux', 'صحيح ولا غلط'),
    description: t('Fast calls on the scene. Six seconds per statement.', 'Des affirmations sur la scène. Six secondes pour trancher.', 'جمل على السين. ستة ديال الثواني باش تقرر.'),
    tags: [tag('Fast', 'Rapide', 'زربة'), tag('12 calls', '12 réponses', '12 جواب')],
  },
  {
    slug: 'devine-annee', category: 'quizzes', path: '/arcade/year', badge: '20??', covers: ['manal'], type: 'arcade', icon: 'CalendarCheck', accent: '#38bdf8', order: 10, featured: false, questionsPerRound: 6, timePerQuestion: 15,
    title: t('Guess the Year', 'Devine l’année', 'خمّن العام'),
    description: t('Put each release in the right year.', 'Replace chaque sortie à la bonne année.', 'رجّع كل إصدار للعام ديالو.'),
    tags: [tag('Releases', 'Sorties', 'إصدارات'), tag('Years', 'Années', 'سنين')],
  },
  // ---- Hardcore ----
  {
    slug: 'survie', category: 'hardcore', path: '/arcade/survival', badge: '♥♥♥', covers: ['muslim'], type: 'arcade', icon: 'Flame', accent: '#e11d2e', order: 11, featured: false, questionsPerRound: 10, timePerQuestion: 12,
    title: t('Survival', 'Survie', 'البقاء'),
    description: t('Three lives. It gets harder every five answers. How far can you go?', 'Trois vies. Ça se corse toutes les cinq réponses. Jusqu’où tu tiens ?', 'تلاتة ديال الأرواح. كتصعاب كل خمسة ديال الأجوبة. حتى فين توصل؟'),
    tags: [tag('3 lives', '3 vies', '3 أرواح'), tag('Endless', 'Sans fin', 'بلا نهاية')],
  },
  {
    slug: '60-secondes', category: 'hardcore', path: '/arcade/sixty', badge: '60s', covers: ['dizzy-dros'], type: 'arcade', icon: 'Zap', accent: '#f5b301', order: 12, featured: false, questionsPerRound: 10, timePerQuestion: 60,
    title: t('60 Seconds', '60 secondes', '60 ثانية'),
    description: t('As many right answers as you can in one minute. Misses cost time.', 'Un maximum de bonnes réponses en une minute. Une erreur coûte du temps.', 'جاوب صحيح على قد ما تقدر فدقيقة. الغلط كيكلفك وقت.'),
    tags: [tag('Timer', 'Chrono', 'كرونو'), tag('Arcade', 'Arcade', 'أركاد')],
  },
  {
    slug: 'perfect-10', category: 'hardcore', path: '/arcade/perfect', badge: '10/10', covers: ['elgrandetoto'], type: 'arcade', icon: 'Target', accent: '#a855f7', order: 13, featured: false, questionsPerRound: 10, timePerQuestion: 12,
    title: t('Perfect 10', 'Perfect 10', 'Perfect 10'),
    description: t('Ten hard questions. One miss and it’s over.', 'Dix questions difficiles. Une seule erreur et c’est fini.', 'عشرة ديال الأسئلة صعاب. غلطة وحدة وسالات.'),
    tags: [tag('1 life', '1 vie', 'روح وحدة'), tag('Hard', 'Difficile', 'صعيب')],
  },
];

// Artists that perform as a group (Mystery MC uses it as a hint).
export const groups = ['shayfeen', 'h-kayne', 'fnaire'];

// Dated facts for "Guess the Year". Only widely documented dates; releases match the artist entries above.
export const yearFacts = [
  [t('Don Bigg releases the album "Mgharba Tal Moute"', 'Don Bigg sort l’album « Mgharba Tal Moute »', 'دون بيگ كيخرج الألبوم «مغاربة تال الموت»'), 2006],
  [t('ElGrandeToto releases the album "Caméléon"', 'ElGrandeToto sort l’album « Caméléon »', 'الگراندي طوطو كيخرج الألبوم «Caméléon»'), 2022],
  [t('Lartiste releases "Mafiosa"', 'Lartiste sort « Mafiosa »', 'لارتيست كيخرج «Mafiosa»'), 2018],
  [t('Lartiste releases "Chocolat"', 'Lartiste sort « Chocolat »', 'لارتيست كيخرج «Chocolat»'), 2016],
  [t('First edition of the Gnaoua World Music Festival in Essaouira', 'Première édition du Festival Gnaoua d’Essaouira', 'أول دورة ديال مهرجان كناوة فالصويرة'), 1998],
  [t('First edition of L’Boulevard in Casablanca', 'Première édition du Boulevard à Casablanca', 'أول دورة ديال البولفار فكازا'), 1999],
  [t('First edition of the Mawazine festival in Rabat', 'Première édition du festival Mawazine à Rabat', 'أول دورة ديال مهرجان موازين فالرباط'), 2001],
  [t('Roland launches the TR-808 drum machine', 'Roland lance la boîte à rythmes TR-808', 'Roland كتخرج آلة الإيقاع TR-808'), 1980],
  [t('DJ Kool Herc’s Bronx party, often called the birth of hip-hop', 'La soirée de DJ Kool Herc dans le Bronx, souvent vue comme la naissance du hip-hop', 'الحفلة ديال DJ Kool Herc فالبرونكس، اللي كيتعتابر ولادة الهيپ هوپ'), 1973],
];

// Original bars: [bar with ___, options (first is correct), meaning en, fr, dr, difficulty]
export const bars = [
  ['Jit mn l7ouma, ma3ndi ghir ___ w l9alam', ['l7lam', 'tomobil', 'dhab', 'flous'], 'I came from the hood with nothing but dreams and a pen', 'Je viens du quartier, rien que des rêves et un stylo', 'جيت من الحومة، ما عندي غير الأحلام والقلم', 'easy'],
  ['Casa katsahar, w ana nktb f ___', ['lil', 'sba7', 'l3id', 'chta'], 'Casa stays up late and I write through the night', 'Casa veille et moi j’écris la nuit', 'كازا كتسهر وأنا نكتب فالليل', 'easy'],
  ['Mama dawat 3liya, w l\'mic howa ___', ['slahi', 'sa7bi', 'darna', 'l7ma9'], 'Mom prayed for me, and the mic is my weapon', 'Maman a prié pour moi, le micro c’est mon arme', 'ماما داوات عليا، والميك هو سلاحي', 'medium'],
  ['Mn Tanja l Lagouira, l\'flow wa7ed w ___ wa7da', ['lbled', 'tomobil', 'lmdina', 'l9adia'], 'From Tangier to Lagouira, one flow, one country', 'De Tanger à Lagouira, un seul flow, un seul pays', 'من طنجة للگويرة، الفلو واحد والبلاد وحدة', 'easy'],
  ['Tal3in b chwiya, l9imma ma katjich ___', ['f nhar', 'b flous', 'b zhar', 'mn sma'], 'We climb slowly, the summit doesn’t come in a day', 'On monte doucement, le sommet ne vient pas en un jour', 'طالعين بشوية، القمة ما كتجيش فنهار', 'medium'],
  ['Atay b n3na3, w l\'beat 3amer ___', ['bass', 'sokar', '7lib', 'ma'], 'Mint tea, and the beat is full of bass', 'Thé à la menthe, et le beat plein de basses', 'أتاي بالنعناع، والبيت عامر باص', 'easy'],
  ['3iniya f sma, w rjliya f ___', ['l\'ard', 'l\'b7er', 'tomobil', 'sbat'], 'Eyes on the sky, feet on the ground', 'Les yeux au ciel, les pieds sur terre', 'عينيا فالسما ورجليا فالأرض', 'easy'],
  ['Sme3 l\'kick, 9albi kay___', ['do99', 'bki', 'n3es', 'dh7ek'], 'Hear the kick, my heart is knocking', 'Écoute le kick, mon cœur cogne', 'سمع الكيك، قلبي كيدق', 'medium'],
  ['Lli bgha l\'3sel, ysber l ___', ['9ris n7el', '7ar chems', 'l\'jo3', 'l\'berd'], 'Who wants the honey must bear the bee stings (a Moroccan proverb, flipped into a bar)', 'Qui veut le miel supporte les piqûres (proverbe marocain)', 'اللي بغا العسل يصبر لقريص النحل', 'hard'],
  ['Ma kayn walo bla ___, w l\'khedma hiya l\'beat', ['sber', 'zher', 'flous', 'l\'mic'], 'Nothing comes without patience, and hard work is the beat', 'Rien sans patience, et le travail c’est le beat', 'ما كاين والو بلا صبر، والخدمة هي البيت', 'medium'],
  ['Bin l\'ahl w l\'7ouma, kbert ana w ___', ['s7abi', 'tomobil', 'l\'mic', 'l\'batal'], 'Between family and the block, I grew up with my friends', 'Entre la famille et le quartier, j’ai grandi avec mes potes', 'بين الأهل والحومة، كبرت أنا وصحابي', 'easy'],
  ['Nhar jm3a, l\'kseksou f l\'mida w ___ f l\'oudnin', ['l\'beat', 'l\'ma', 'sokar', 'atay'], 'Friday couscous on the table and the beat in my ears', 'Couscous du vendredi sur la table et le beat dans les oreilles', 'نهار الجمعة، الكسكسو فالميدة والبيت فالودنين', 'medium'],
  ['Kanktb b l\'7e9, ma kanbi3ch ___', ['rassi', 'sbabti', 'l\'atay', 'sakoshi'], 'I write the truth, I don’t sell myself', 'J’écris la vérité, je ne me vends pas', 'كنكتب بالحق، ما كنبيعش راسي', 'medium'],
  ['Derb Sultan, Hay Mohammadi, Casa kamla ___', ['m3aya', 'mdhoba', 'barda', 'khawya'], 'Derb Sultan, Hay Mohammadi, the whole of Casa is with me', 'Derb Sultan, Hay Mohammadi, tout Casa est avec moi', 'درب السلطان، الحي المحمدي، كازا كاملة معايا', 'hard'],
  ['L\'medina 9dima, walakin l\'flow ___', ['jdid', '9dim', 'mrid', 'b3id'], 'The medina is old, but the flow is new', 'La médina est ancienne, mais le flow est neuf', 'المدينة قديمة، ولكن الفلو جديد', 'easy'],
  ['Kol punchline ___, kat9tel l\'beat', ['k9artassa', 'kwarda', 'khobza', 'kmansa'], 'Every punchline is a bullet, it kills the beat', 'Chaque punchline est une balle, elle tue le beat', 'كل پانشلاين كرطاسة، كتقتل البيت', 'hard'],
  ['Ghir rbe7t chwiya, w bdaw l\'3dyan ___', ['ytkellmo', 'ydahko', 'yn3so', 'yghenniw'], 'I won a little and the haters started talking', 'J’ai un peu gagné et les rageux se sont mis à parler', 'غير ربحت شوية وبداو العديان يتكلمو', 'medium'],
  ['Ana w l\'beat b7al l\'7out w ___', ['l\'b7er', 'sma', 'l\'7jer', 'l\'3afia'], 'Me and the beat, like fish and the sea', 'Moi et le beat, comme le poisson et la mer', 'أنا والبيت بحال الحوت والبحر', 'hard'],
];

// Rap & Moroccan music culture quiz. [prompt t(), options [t()|string], answerIndex, difficulty, explanation?]
export const quiz = [
  [t('Which city is commonly shortened to "Casa"?', 'Quelle ville est souvent abrégée en « Casa » ?', 'شمن مدينة كيقولو ليها «كازا»؟'), ['Casablanca', 'Rabat', 'Tangier', 'Agadir'], 0, 'easy'],
  [t('What is "Darija"?', 'Qu’est-ce que la « darija » ?', 'شنو هي «الدارجة»؟'), [t('Moroccan colloquial Arabic', 'L’arabe dialectal marocain', 'العربية المغربية اللي كنهضرو بيها'), t('A rap festival', 'Un festival de rap', 'مهرجان ديال الراب'), t('A drum rhythm', 'Un rythme de percussions', 'إيقاع ديال الطبل'), t('A dance style', 'Un style de danse', 'ستيل ديال الشطيح')], 0, 'easy'],
  [t('Which Moroccan city hosts the famous Gnaoua World Music Festival?', 'Quelle ville marocaine accueille le célèbre Festival Gnaoua ?', 'فاين كيتدار مهرجان كناوة المشهور؟'), ['Essaouira', 'Fes', 'Oujda', 'Tetouan'], 0, 'easy'],
  [t('Mawazine, one of Africa’s biggest music festivals, takes place in…', 'Mawazine, l’un des plus grands festivals d’Afrique, a lieu à…', 'موازين، واحد من أكبر المهرجانات فإفريقيا، كيتدار ف…'), ['Rabat', 'Marrakech', 'Casablanca', 'Agadir'], 0, 'medium'],
  [t('L’Boulevard is a long-running urban and alternative music festival based in…', 'L’Boulevard est un festival historique de musiques urbaines basé à…', 'البولفار مهرجان قديم ديال الموسيقى الأوربان، كاين ف…'), ['Casablanca', 'Rabat', 'Fes', 'Safi'], 0, 'medium'],
  [t('Shayfeen come from which city?', 'De quelle ville vient Shayfeen ?', 'شايفين من شمن مدينة؟'), ['Safi', 'Meknes', 'Tangier', 'Oujda'], 0, 'easy'],
  [t('H-Kayne is a pioneering rap group from…', 'H-Kayne est un groupe pionnier originaire de…', 'H-Kayne مجموعة رائدة من…'), ['Meknes', 'Marrakech', 'Casablanca', 'Kenitra'], 0, 'medium'],
  [t('Which group is known for fusing rap with traditional Moroccan music, from Marrakech?', 'Quel groupe de Marrakech mêle rap et musique traditionnelle marocaine ?', 'شمن مجموعة من مراكش كتخلط الراب مع الموسيقى التقليدية؟'), ['Fnaïre', 'H-Kayne', 'Shayfeen', 'Muslim'], 0, 'medium'],
  [t('Which artist released the album "Caméléon" in 2022?', 'Quel artiste a sorti l’album « Caméléon » en 2022 ?', 'شكون خرج الألبوم «Caméléon» ف 2022؟'), ['ElGrandeToto', 'Don Bigg', 'Dizzy DROS', 'Muslim'], 0, 'easy'],
  [t('"Mgharba Tal Moute" (2006) is an album by…', '« Mgharba Tal Moute » (2006) est un album de…', '«مغاربة تال الموت» (2006) ألبوم ديال…'), ['Don Bigg', 'Lartiste', 'Fnaïre', 'Manal'], 0, 'easy'],
  [t('What does "Mgharba Tal Moute" roughly mean?', 'Que veut dire à peu près « Mgharba Tal Moute » ?', 'شنو معنى «مغاربة تال الموت»؟'), [t('Moroccans until death', 'Marocains jusqu’à la mort', 'مغاربة حتى للموت'), t('Moroccan streets', 'Les rues du Maroc', 'زناقي المغرب'), t('Children of Casa', 'Enfants de Casa', 'ولاد كازا'), t('The last word', 'Le dernier mot', 'الكلمة الأخيرة')], 0, 'medium'],
  [t('Who are the two members of Shayfeen?', 'Qui sont les deux membres de Shayfeen ?', 'شكون هوما جوج ديال الأعضاء ديال شايفين؟'), ['Shobee & Small X', 'Muslim & Bigg', 'Toto & Dizzy', 'Manal & Lartiste'], 0, 'medium'],
  [t('The French-Moroccan hit "Mafiosa" (2018) is by…', 'Le tube franco-marocain « Mafiosa » (2018) est de…', 'الهيت «Mafiosa» (2018) ديال…'), ['Lartiste', 'ElGrandeToto', 'Don Bigg', 'H-Kayne'], 0, 'easy'],
  [t('Muslim is a rapper from which city?', 'Muslim est un rappeur de quelle ville ?', 'مسلم رابور من شمن مدينة؟'), ['Tangier', 'Agadir', 'Safi', 'Fes'], 0, 'medium'],
  [t('In hip-hop, what is a "diss track"?', 'En hip-hop, qu’est-ce qu’un « diss track » ?', 'فالهيپ هوپ، شنو هو «الديس تراك»؟'), [t('A song attacking another artist', 'Un morceau qui attaque un autre artiste', 'تراك كيهاجم فنان آخر'), t('A love song', 'Une chanson d’amour', 'أغنية ديال الحب'), t('An instrumental', 'Un instrumental', 'أنستروموندال'), t('A remix', 'Un remix', 'ريميكس')], 0, 'easy'],
  [t('What does BPM measure?', 'Que mesure le BPM ?', 'شنو كيقيس الـ BPM؟'), [t('Tempo (beats per minute)', 'Le tempo (battements par minute)', 'السرعة ديال البيت فالدقيقة'), t('Volume', 'Le volume', 'الصوت'), t('Number of verses', 'Le nombre de couplets', 'عدد الكوپليات'), t('Bass level', 'Le niveau des basses', 'قوة الباص')], 0, 'easy'],
  [t('Which drum machine’s deep bass hits define the "808" sound in trap?', 'Quelle boîte à rythmes donne son nom au son « 808 » de la trap ?', 'شمن آلة كتعطي الصوت ديال «808» فالتراب؟'), ['Roland TR-808', 'Yamaha DX7', 'Akai MPC60', 'Korg M1'], 0, 'hard'],
  [t('"Boom bap" refers to…', 'Le « boom bap » désigne…', '«البوم باپ» هو…'), [t('A classic hip-hop drum style (kick + snare)', 'Un style de batterie hip-hop classique (grosse caisse + caisse claire)', 'ستيل كلاسيكي ديال الطبول فالهيپ هوپ'), t('A Moroccan festival', 'Un festival marocain', 'مهرجان مغربي'), t('A dance move', 'Un pas de danse', 'حركة ديال الشطيح'), t('A type of microphone', 'Un type de micro', 'نوع ديال الميكرو')], 0, 'medium'],
  [t('Which of these is NOT one of the four classic elements of hip-hop culture?', 'Lequel n’est PAS l’un des quatre éléments classiques du hip-hop ?', 'شمن وحدة ماشي من الأربعة ديال العناصر الكلاسيكية ديال الهيپ هوپ؟'), [t('Fashion design', 'Le stylisme', 'تصميم الأزياء'), t('MCing', 'Le MCing', 'الـ MCing'), t('DJing', 'Le DJing', 'الـ DJing'), t('Graffiti', 'Le graffiti', 'الگرافيتي')], 0, 'medium'],
  [t('An improvised rap performed on the spot is called a…', 'Un rap improvisé sur le moment s’appelle un…', 'الراب اللي كيتدار فالبلاصة بلا تحضير سميتو…'), ['Freestyle', 'Hook', 'Outro', 'Sample'], 0, 'easy'],
  [t('The catchy repeated part of a song is the…', 'La partie accrocheuse et répétée d’un morceau, c’est le…', 'الجزء اللي كيتعاود ويبقى فالراس سميتو…'), ['Hook', 'Bridge', 'Verse', 'Intro'], 0, 'easy'],
  [t('Gnawa music is traditionally played with which three-string bass lute?', 'La musique gnawa se joue traditionnellement avec quel luth-basse à trois cordes ?', 'كناوة كيعزفو تقليدياً بشمن آلة بتلاتة ديال الخيوط؟'), ['Guembri', 'Oud', 'Kanun', 'Rebab'], 0, 'hard'],
  [t('The metal castanets used in Gnawa music are called…', 'Les castagnettes métalliques de la musique gnawa s’appellent…', 'الصنوج الحديدية ديال كناوة كيتسماو…'), ['Qraqeb', 'Bendir', 'Darbuka', 'Ghaita'], 0, 'hard'],
  [t('"Raï" music is most strongly associated with which Moroccan region?', 'Le raï est surtout associé à quelle région du Maroc ?', 'الراي مرتابط بزاف بشمن جهة فالمغرب؟'), [t('The Oriental (Oujda)', 'L’Oriental (Oujda)', 'الجهة الشرقية (وجدة)'), t('Souss', 'Le Souss', 'سوس'), t('The Rif coast', 'La côte du Rif', 'ساحل الريف'), t('Draa', 'Le Drâa', 'درعة')], 0, 'medium'],
  [t('In Darija, "l7ouma" means…', 'En darija, « l7ouma » veut dire…', 'فالدارجة، «الحومة» كتعني…'), [t('The neighborhood', 'Le quartier', 'الحي'), t('The money', 'L’argent', 'الفلوس'), t('The microphone', 'Le micro', 'الميكرو'), t('The night', 'La nuit', 'الليل')], 0, 'easy'],
  [t('A short project, longer than a single but shorter than an album, is an…', 'Un projet court, plus long qu’un single mais plus court qu’un album, c’est un…', 'مشروع قصير، كبر من سينگل وصغر من ألبوم، سميتو…'), ['EP', 'LP', 'OST', 'BPM'], 0, 'easy'],
  [t('"Feat." on a tracklist means…', '« Feat. » sur une tracklist signifie…', '«Feat.» فالتراكليست كتعني…'), [t('A guest artist appears', 'Un artiste invité participe', 'فنان ضيف مشارك'), t('The track is a remix', 'C’est un remix', 'ريميكس'), t('The track is live', 'C’est en live', 'لايف'), t('The track is censored', 'C’est censuré', 'مسنسر')], 0, 'easy'],
  [t('Which language mix is most typical of modern Moroccan rap lyrics?', 'Quel mélange de langues est typique du rap marocain moderne ?', 'شمن خليط ديال اللغات كيبان بزاف فالراب المغربي الجديد؟'), [t('Darija with French and English', 'Darija avec français et anglais', 'الدارجة مع الفرنسية والإنگليزية'), t('Only classical Arabic', 'Uniquement l’arabe classique', 'غير العربية الفصحى'), t('Only Spanish', 'Uniquement l’espagnol', 'غير السبليونية'), t('Latin', 'Le latin', 'اللاتينية')], 0, 'easy'],
];

export const challenges = (now = new Date()) => {
  const day = 86400000;
  return [
    {
      gameSlug: 'rap-iq', difficulty: 'hard', targetScore: 1500, bonusXp: 250,
      title: t('Rap IQ: Hard Mode Week', 'Rap IQ : semaine hardcore', 'Rap IQ: سيمانة الهارد'),
      description: t('Score 1,500+ on hard questions to earn 250 bonus XP.', 'Fais 1 500+ sur les questions difficiles pour gagner 250 XP bonus.', 'جيب 1500+ فالأسئلة الصعيبة وربح 250 XP بونوس.'),
      startsAt: new Date(now.getTime() - day), endsAt: new Date(now.getTime() + 6 * day),
    },
    {
      gameSlug: 'kmel-l-bar', difficulty: 'medium', targetScore: 1000, bonusXp: 150,
      title: t('Bar for Bar', 'Rime pour rime', 'بار ببار'),
      description: t('Finish the bars and reach 1,000 points.', 'Complète les rimes et atteins 1 000 points.', 'كمل البارات ووصل ل 1000 پوان.'),
      startsAt: new Date(now.getTime() - day), endsAt: new Date(now.getTime() + 3 * day),
    },
    {
      gameSlug: 'tlata-dyal-clues', difficulty: 'easy', targetScore: 800, bonusXp: 100,
      title: t('Detective Weekend', 'Week-end détective', 'ويكاند ديال المحقق'),
      description: t('Identify artists from clues. 800 points unlocks the bonus.', 'Identifie les artistes grâce aux indices. 800 points débloquent le bonus.', 'عرف الفنانين من الكلوز. 800 پوان كتحل البونوس.'),
      startsAt: new Date(now.getTime() - 2 * day), endsAt: new Date(now.getTime() + 2 * day),
    },
  ];
};
