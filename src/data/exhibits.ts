export type WingId = 'vie-sante' | 'terre-climat' | 'espace-energie' | 'communs-ia';
export type EraType = 'past' | 'future';
export type ExhibitCategory =
  | 'scientific-breakthrough'
  | 'collective-common'
  | 'happy-accident'
  | 'lepine-award'
  | 'scientific-roadmap';

export type FallbackSculptureType =
  | 'dnaHelix'
  | 'barcodePrism'
  | 'petaseEnzyme'
  | 'jwstMirror'
  | 'arthaVisor'
  | 'oceanVortex'
  | 'mrnaCapsule'
  | 'mofLattice'
  | 'neuromorphicChip'
  | 'lisaTriangle'
  | 'iterTokamak'
  | 'basaltMineral';

export interface LocalizedText {
  fr: string;
  ar: string;
}

export interface ExhibitLicense {
  code: 'CC0 1.0' | 'Public Domain' | 'NASA Guidelines' | 'CC-BY 4.0' | 'MIT';
  attribution: string;
  sourceUrl: string;
  notes?: string;
}

export interface Exhibit {
  id: string;
  order: number;
  imagePath: string;
  yearLabel: string;
  era: EraType;
  wing: WingId;
  category: ExhibitCategory;
  isHeroCore: boolean;
  isPioneer?: boolean;
  pioneerNames?: string[];
  title: LocalizedText;
  subtitle: LocalizedText;
  summary: LocalizedText;
  keyMetric: LocalizedText;
  facts: LocalizedText[];
  scientificNuance?: LocalizedText;
  spatial: {
    position: [number, number, number];
    cameraOffset: [number, number, number];
    accentHex: string;
  };
  asset: {
    modelPath?: string;
    fallbackType: FallbackSculptureType;
    license: ExhibitLicense;
  };
}

export interface WingMeta {
  id: WingId;
  angleRad: number;
  accentHex: string;
  name: LocalizedText;
  shortName: LocalizedText;
  description: LocalizedText;
}

export const WINGS: WingMeta[] = [
  {
    id: 'vie-sante',
    angleRad: 0,
    accentHex: '#e5a95c',
    name: {
      fr: 'Salle Vie, Santé & Inclusion',
      ar: 'قاعة الحياة والطب الدقيق والشمول',
    },
    shortName: {
      fr: 'Vie & Santé',
      ar: 'الحياة والطب',
    },
    description: {
      fr: 'Des ciseaux génétiques CRISPR-Cas9 aux thérapies ARNm individualisées et aux inventions inclusives du Concours Lépine.',
      ar: 'من المقص الجيني CRISPR-Cas9 إلى لقاحات mRNA المخصصة للسرطان وابتكارات الشمول الفائزة بجائزة ليبين.',
    },
  },
  {
    id: 'terre-climat',
    angleRad: Math.PI / 2,
    accentHex: '#46d3a7',
    name: {
      fr: 'Salle Terre, Eau & Climat',
      ar: 'قاعة الأرض والمياه والمناخ',
    },
    shortName: {
      fr: 'Terre & Climat',
      ar: 'الأرض والمناخ',
    },
    description: {
      fr: 'Dépollution aquatique, captage solaire d’eau atmosphérique par matériaux MOF et minéralisation du CO₂ en roche basaltique.',
      ar: 'تنظيف المحيطات والأنهار، وحصاد المياه من الهواء الجاف بأطر MOF، وتمعدن الكربون الجوي في صخور البازلت.',
    },
  },
  {
    id: 'espace-energie',
    angleRad: Math.PI,
    accentHex: '#63b8ff',
    name: {
      fr: 'Salle Espace & Énergie Stellaire',
      ar: 'قاعة الفضاء والطاقة النجمية',
    },
    shortName: {
      fr: 'Espace & Énergie',
      ar: 'الفضاء والطاقة',
    },
    description: {
      fr: 'Observer l’aube cosmique avec James Webb, écouter l’espace-temps avec LISA et maîtriser la fusion magnétique avec ITER.',
      ar: 'رصد فجر الكون عبر تلسكوب جيمس ويب، والإنصات لموجات الجاذبية عبر LISA، والتحكم بالاندماج النووي في ITER.',
    },
  },
  {
    id: 'communs-ia',
    angleRad: (3 * Math.PI) / 2,
    accentHex: '#b48bff',
    name: {
      fr: 'Salle Communs, Hasards Heureux & IA Frugale',
      ar: 'قاعة المشاعات والمصادفات والذكاء الرشيد',
    },
    shortName: {
      fr: 'Communs & IA',
      ar: 'المشاعات والذكاء',
    },
    description: {
      fr: 'Transparence alimentaire ouverte, recyclage enzymatique né d’un hasard heureux et architectures neuromorphiques sobres.',
      ar: 'الشفافية الغذائية المفتوحة، والتدوير الإنزيمي الناتج عن مصادفة سعيدة، والذكاء الاصطناعي المقتصد والرقائق العصبية.',
    },
  },
];

export const EXHIBITS: Exhibit[] = [
  /* ===================== 6 PAST EXHIBITS (2006–2026) ===================== */
  {
    id: 'crispr-casgevy',
    imagePath: '/images/exhibits/crispr-casgevy.webp',
    order: 1,
    yearLabel: '2012–2024',
    era: 'past',
    wing: 'vie-sante',
    category: 'scientific-breakthrough',
    isHeroCore: true,
    isPioneer: true,
    pioneerNames: ['Emmanuelle Charpentier', 'Jennifer Doudna'],
    title: {
      fr: "Les ciseaux génétiques CRISPR-Cas9 et l'avènement de Casgevy",
      ar: 'المقص الجيني CRISPR-Cas9 وأول علاج جيني مُعتمد (Casgevy)',
    },
    subtitle: {
      fr: 'De la découverte bactérienne au premier traitement validé contre la drépanocytose',
      ar: 'من اكتشاف آلية دفاع بكتيرية إلى أول علاج جيني معتمد لفقر الدم المنجلي',
    },
    summary: {
      fr: "Née d'une rencontre entre la microbiologiste française Emmanuelle Charpentier et l'Américaine Jennifer Doudna, la technologie CRISPR-Cas9 a transformé un mécanisme immunitaire bactérien en outil de chirurgie génétique de haute précision, aboutissant en une décennie au premier traitement approuvé Casgevy.",
      ar: 'بدأت القصة بلقاء بين عالمة الأحياء الدقيقة الفرنسية إيمانويل شاربانتييه والأمريكية جينيفر دودنا، فتحوّل استكشاف آلية دفاع بكتيرية عام 2012 إلى أدق أداة لتحرير الحمض النووي ثم إلى أول علاج معتمد لفقر الدم المنجلي.',
    },
    keyMetric: {
      fr: '93,5 % sans crise vaso-occlusive (≥ 12 mois)',
      ar: '93.5% خالون من الأزمات لمدة 12 شهراً',
    },
    facts: [
      {
        fr: 'Prix Nobel de Chimie 2020 décerné au premier duo 100 % féminin de l’histoire du prix (portant le total à 7 femmes en 120 ans, soit 3,78 %).',
        ar: 'نالت شاربانتييه ودودنا جائزة نوبل في الكيمياء 2020 كأول ثنائي نسائي يتشارك الجائزة في تاريخها (7 نساء فقط خلال 120 عاماً).',
      },
      {
        fr: 'Autorisé par la FDA le 8 décembre 2023 puis par l’EMA en février 2024 pour les patients dès 12 ans atteints de drépanocytose sévère ou bêta-thalassémie.',
        ar: 'اعتمدته FDA في ديسمبر 2023 ثم EMA في فبراير 2024 كأول علاج مبني على CRISPR-Cas9 للمرضى بعمر 12 عاماً فأكثر.',
      },
      {
        fr: 'Dans l’essai pivot, 29 patients sur 31 (93,5 %) sont restés sans crise vaso-occlusive sévère pendant au moins 12 mois consécutifs.',
        ar: 'في التجربة السريرية المرجعية، خلا 93.5% من المرضى (29 من أصل 31) من نوبات انسداد الأوعية الدموية الحادة لمدة 12 شهراً متتالية.',
      },
    ],
    scientificNuance: {
      fr: 'Défi éthique majeur : un coût estimé à ~2,2 millions de dollars par dose face à jusqu’à 400 000 nouveaux cas annuels de drépanocytose dans le monde.',
      ar: 'تحدٍ أخلاقي بارز: تبلغ كلفة الجرعة الواحدة نحو 2.2 مليون دولار مقابل ما يصل إلى 400 ألف إصابة جديدة سنوياً حول العالم.',
    },
    spatial: {
      position: [0, 0, -10.5],
      cameraOffset: [0, 2.4, 4.2],
      accentHex: '#e5a95c',
    },
    asset: {
      modelPath: '/models/crispr-cas9.glb',
      fallbackType: 'dnaHelix',
      license: {
        code: 'Public Domain',
        attribution: 'NIH 3D (Entries 2392 / 3DPX-003784-2 — Public Domain; 3DPX-023619 CC-BY-NC excluded)',
        sourceUrl: 'https://3d.nih.gov/',
      },
    },
  },
  {
    id: 'open-food-facts',
    imagePath: '/images/exhibits/open-food-facts.webp',
    order: 2,
    yearLabel: '2012–2026',
    era: 'past',
    wing: 'communs-ia',
    category: 'collective-common',
    isHeroCore: false,
    title: {
      fr: 'Open Food Facts : Le commun numérique de la transparence alimentaire',
      ar: 'أوبن فود فاكتس (Open Food Facts): المشاع الرقمي للشفافية الغذائية',
    },
    subtitle: {
      fr: 'La base citoyenne mondiale indépendante pour décrypter nos aliments',
      ar: 'قاعدة البيانات التطوعية العالمية لكشف المضافات والأغذية فائقة المعالجة',
    },
    summary: {
      fr: "Lancé le 19 mai 2012 par Stéphane Gigandet et Pierre Slamich, ce commun numérique citoyen transforme le scan de codes-barres en bien public mondial indépendant, refusant tout financement de l'industrie agroalimentaire.",
      ar: 'أطلق المبرمج الفرنسي ستيفان غيغانديه (مع بيير سلاميش) عام 2012 مبادرة تطوعية مفتوحة تحوّل مسح الرموز الشريطية إلى قاعدة معرفة عامة مستقلة تماماً عن شركات الصناعة الغذائية.',
    },
    keyMetric: {
      fr: '4+ millions de produits · 180+ pays',
      ar: '+4 ملايين منتج في أكثر من 180 دولة',
    },
    facts: [
      {
        fr: 'Plus de 4 millions de produits alimentaires référencés dans plus de 180 pays (dont 1 302 152 sur le portail France) grâce à plus de 80 000 contributeurs bénévoles.',
        ar: 'تجاوزت القاعدة 4 ملايين منتج غذائي في أكثر من 180 دولة (منها 1,302,152 منتجاً على البوابة الفرنسية) بمساهمة أكثر من 80 ألف متطوع.',
      },
      {
        fr: 'Reconnu Digital Public Good en 2024, sous licence ouverte ODbL, alimentant plus de 300 applications et ~4 millions de scans mensuels (Nutri-Score, Green-Score, NOVA).',
        ar: 'اعترفت به الجهات الدولية كمنفعة رقمية عامة عام 2024 برخصة ODbL المفتوحة لتغذية أكثر من 300 تطبيق و4 ملايين عملية مسح شهرياً.',
      },
      {
        fr: 'Sobriété financière remarquable : infrastructure mondiale opérée pour ~169 660 € en 2025 (~172 360 € estimés en 2026) via dons citoyens et subventions.',
        ar: 'كفاءة تقشفية استثنائية: بلغت كلفة تشغيل البنية التحتية العالمية نحو 169,660 يورو عام 2025 (تُقدّر بـ172,360 يورو في 2026) عبر تبرعات الأفراد والمنح فقط.',
      },
    ],
    spatial: {
      position: [-10.5, 0, -3.2],
      cameraOffset: [4.2, 2.4, 0],
      accentHex: '#b48bff',
    },
    asset: {
      fallbackType: 'barcodePrism',
      license: {
        code: 'MIT',
        attribution: 'Procedural Three.js Glass Barcode Prism & Nutri-Score InstancedMesh (0 KB external download)',
        sourceUrl: 'https://fr.openfoodfacts.org/',
      },
    },
  },
  {
    id: 'petase-carbios',
    imagePath: '/images/exhibits/petase-carbios.webp',
    order: 3,
    yearLabel: '2016–2026',
    era: 'past',
    wing: 'communs-ia',
    category: 'happy-accident',
    isHeroCore: false,
    title: {
      fr: 'Du hasard heureux de la PETase au biorecyclage enzymatique (Carbios)',
      ar: 'المصادفة السعيدة لإنزيم PETase والتدوير الحيوي الفرنسي (Carbios)',
    },
    subtitle: {
      fr: 'Collection Insolite & Hasards Heureux — dépolymériser le plastique par enzyme',
      ar: 'مجموعة المصادفات السعيدة — تفكيك البلاستيك والمنسوجات إلى وحداتها النقية',
    },
    summary: {
      fr: "En 2018, en étudiant par rayons X l'enzyme d'une bactérie mangeuse de PET (Ideonella sakaiensis), des chercheurs créent par pur hasard une mutation 20 % plus efficace. En France, Carbios et l'INSA Toulouse industrialisent un enzyme thermostable recyclant le PET à l'infini.",
      ar: 'في 2018، أثناء فحص إنزيم بكتيريا تتغذى على البلاستيك بالأشعة السينية، نتجت بالمصادفة طفرة أسرع في هضم PET. وبالتوازي طوّرت شركة Carbios الفرنسية ومعهد تولوز إنزيماً مقاوماً للحرارة يعيد البلاستيك إلى وحداته الأولية.',
    },
    keyMetric: {
      fr: '> 95 % de conversion en 24 h (Carbios 2026)',
      ar: 'تحويل > 95% خلال 24 ساعة',
    },
    facts: [
      {
        fr: 'La mutation accidentelle de la PETase publiée dans PNAS en 2018 a amélioré de ~20 % la dégradation du PET avec dissolution visible en 96 h.',
        ar: 'حققت طفرة PETase المكتشفة مصادفةً عام 2018 (منشورة في PNAS) تحسناً بنحو 20% في تفكيك البلاستيك خلال 96 ساعة.',
      },
      {
        fr: 'Carbios et TBI Toulouse ont publié dans Nature (avril 2020) un enzyme dépolymérisant ≥ 90 % du PET en 10 heures à 72 °C pour ~4 % du coût du PET vierge.',
        ar: 'نشرت Carbios ومعهد تولوز في Nature (أبريل 2020) إنزيماً يفكك ≥ 90% من PET خلال 10 ساعات عند 72 درجة مئوية بكلفة ~4% من البلاستيك البكر.',
      },
      {
        fr: 'En 2026, Carbios annonce > 95 % de conversion en 24 h sur déchets textiles complexes à Clermont-Ferrand, tout en restant conditionnée au bouclage financier de son usine commerciale de Longlaville.',
        ar: 'في 2026 أعلنت Carbios نسبة تحويل تفوق 95% خلال 24 ساعة على مخلفات نسيجية معقدة، مع ربط إطلاق مصنعها التجاري الأول في Longlaville باستكمال التمويل.',
      },
    ],
    spatial: {
      position: [-10.5, 0, 3.2],
      cameraOffset: [4.2, 2.4, 0],
      accentHex: '#e89b48',
    },
    asset: {
      modelPath: '/models/petase-enzyme.glb',
      fallbackType: 'petaseEnzyme',
      license: {
        code: 'CC-BY 4.0',
        attribution: 'NIH 3D Entry 15812 (PDB 6ANE) / BTP — CC-BY 4.0',
        sourceUrl: 'https://3d.nih.gov/entries/15812',
      },
    },
  },
  {
    id: 'jwst-telescope',
    imagePath: '/images/exhibits/jwst-telescope.webp',
    order: 4,
    yearLabel: '2021–2026',
    era: 'past',
    wing: 'espace-energie',
    category: 'scientific-breakthrough',
    isHeroCore: true,
    isPioneer: true,
    pioneerNames: ['Nancy Grace Roman (mère de Hubble/héritage spatial)', 'Pierre Ferruit (NIRSpec)'],
    title: {
      fr: "Le Télescope Spatial James Webb (JWST) : L'œil infrarouge aux confins du temps",
      ar: 'تلسكوب جيمس ويب الفضائي (JWST): عين البشرية على فجر الكون',
    },
    subtitle: {
      fr: 'Pièce maîtresse suspendue sous l’Oculus central de la Rotonde 2026',
      ar: 'التحفة المحورية المعلّقة تحت الفتحة السماوية للقبة المركزية',
    },
    summary: {
      fr: "Fruit d'une coopération NASA, ESA et CSA lancée sur Ariane 5 depuis la Guyane française le 25 décembre 2021 avec le spectrographe NIRSpec (co-dirigé à Lyon), JWST déploie son origami doré à 1,5 million de km pour capter la lumière des premières galaxies.",
      ar: 'ثمرة تعاون NASA وESA وCSA انطلقت على صاروخ Ariane 5 من غويانا الفرنسية في 25 ديسمبر 2021، ليفتح مرآته الذهبية السداسية في أعماق الفضاء ويلتقط ضوء المجرات الأولى.',
    },
    keyMetric: {
      fr: '18 miroirs hexagonaux en or · 6,5 m · L2 à 1,5 M km',
      ar: '18 مرآة سداسية ذهبية · قطر 6.5 م · مدار L2',
    },
    facts: [
      {
        fr: 'Miroir primaire de 6,5 m (25 m², soit 6× la collecte de Hubble) composé de 18 hexagones en béryllium recouverts de 100 nm d’or pur.',
        ar: 'قطر المرآة الرئيسية 6.5 أمتار (6 أضعاف قدرة هابل) مكونة من 18 مرآة سداسية من البيريليوم مطلية بطبقة ذهب بسماكة 100 نانومتر.',
      },
      {
        fr: 'En orbite L2 à 1,5 million de km, protégé par un pare-soleil 5 couches de la taille d’un court de tennis (21,20 × 14,16 m, SPF 1 million) maintenant ~40 K.',
        ar: 'يعمل على بُعد 1.5 مليون كم في مدار L2 خلف درع شمسي خماسي الطبقات بحجم ملعب تنس يحفظ الأجهزة عند 40 كلفن.',
      },
      {
        fr: 'Structure arrière supportant > 2 400 kg avec une stabilité de 32 nm (1/10 000e d’un cheveu), observant des galaxies au-delà de 13 milliards d’années-lumière et Sagittarius A* en février 2025.',
        ar: 'ثبات هيكلي يبلغ 32 نانومتراً مكّنه من رصد مجرات تتجاوز 13 مليار سنة ضوئية وتصوير نشاط قرص الثقب الأسود Sagittarius A* في فبراير 2025.',
      },
    ],
    spatial: {
      position: [0, 4.6, 0],
      cameraOffset: [0, 3.2, 8.8],
      accentHex: '#f4c95d',
    },
    asset: {
      modelPath: '/models/jwst.glb',
      fallbackType: 'jwstMirror',
      license: {
        code: 'NASA Guidelines',
        attribution: 'NASA 3D Resources — James Webb Space Telescope (B).glb (980.71 KB) · Credit: NASA/Christopher R. Meaney (no endorsement implied)',
        sourceUrl: 'https://science.nasa.gov/3d-resources/james-webb-space-telescope-b/',
      },
    },
  },
  {
    id: 'artha-france-lepine',
    imagePath: '/images/exhibits/artha-france-lepine.webp',
    order: 5,
    yearLabel: '2024',
    era: 'past',
    wing: 'vie-sante',
    category: 'lepine-award',
    isHeroCore: false,
    isPioneer: true,
    pioneerNames: ['Gabrielle de Puységur', 'Rémi du Chalard'],
    title: {
      fr: 'Artha France : Remplacer la vue par le toucher (Grand Prix Concours Lépine 2024)',
      ar: 'أرثا فرانس (Artha France): استبدال الرؤية باللمس — جائزة ليبين 2024',
    },
    subtitle: {
      fr: 'Exposition éphémère Concours Lépine 2024–2026 (avec Spokeo 2025 & Mr Turbino 2026)',
      ar: 'معرض مؤقت لمخترعي ليبين 2024–2026 — تحويل تضاريس المكان إلى نبضات لمسية',
    },
    summary: {
      fr: "Conçue par Rémi du Chalard (ISEP) et son équipe avec l'Institut de la Vision et l'INJA, une mini-caméra sur lunettes traduit l'espace en impulsions tactiles sur une ceinture lombaire grâce à la plasticité cérébrale.",
      ar: 'طوّر المهندس الفرنسي ريمي دو شالار وفريقه كاميرا دقيقة على نظارة عادية تُرسل عبر الذكاء الاصطناعي تضاريس المكان على شكل نبضات لمسية فوق حزام قطني في ظهر المستخدم.',
    },
    keyMetric: {
      fr: 'Grand Prix Lépine 2024 · 450+ testeurs · 100 km parcourus',
      ar: 'الجائزة الكبرى ليبين 2024 · 450+ مختبراً ميدانياً',
    },
    facts: [
      {
        fr: 'Lauréat du Grand Prix du Concours Lépine 2024 (Prix du Président de la République — vase de Sèvres) devant 250 projets et un jury de 45 membres.',
        ar: 'فاز بالجائزة الكبرى لمسابقة ليبين – جائزة رئيس الجمهورية لعام 2024 متفوقاً على 250 مشروعاً أمام لجنة من 45 محكماً.',
      },
      {
        fr: '5 années de R&D et plus de 450 personnes aveugles ou malvoyantes ayant parcouru 100 km en autonomie lors des tests terrain.',
        ar: 'استغرق تطويره 5 سنوات واختبره ميدانياً أكثر من 450 شخصاً من المكفوفين وضعاف البصر قطعوا به 100 كيلومتر باستقلالية كاملة.',
      },
      {
        fr: 'Répond au besoin de 1,7 million de personnes déficientes visuelles en France et dialogue dans notre vitrine Lépine avec Spokeo (2025, conduction osseuse) et Mr Turbino (2026).',
        ar: 'يستجيب لاحتياج 1.7 مليون شخص من ذوي الإعاقة البصرية في فرنسا وحدها، ويتكامل في نافذة ليبين مع فائز 2025 (Spokeo) وفائز 2026 (Mr Turbino).',
      },
    ],
    spatial: {
      position: [4.2, 0, -10.5],
      cameraOffset: [0, 2.3, 4.2],
      accentHex: '#e89b48',
    },
    asset: {
      fallbackType: 'arthaVisor',
      license: {
        code: 'MIT',
        attribution: 'Procedural Three.js Visor & Point-Cloud Relief Waves Sculpture',
        sourceUrl: 'https://www.isep.fr/',
      },
    },
  },
  {
    id: 'ocean-cleanup-turbino',
    imagePath: '/images/exhibits/ocean-cleanup-turbino.webp',
    order: 6,
    yearLabel: '2013–2026',
    era: 'past',
    wing: 'terre-climat',
    category: 'lepine-award',
    isHeroCore: true,
    title: {
      fr: 'Dépollution Aquatique : De The Ocean Cleanup au vortex Mr Turbino (Lépine 2026)',
      ar: 'تنظيف المحيطات والأنهار: من «ذي أوشن كلين أب» إلى دوامة Mr Turbino (ليبين 2026)',
    },
    subtitle: {
      fr: 'Intercepteurs fluviaux solaires et vortex sous-marin français sans moteur',
      ar: 'تكامل المبادرة البيئية العالمية مع الابتكار الفرنسي المستقل لتصفية اللدائن الدقيقة',
    },
    summary: {
      fr: "Ce double jalon associe les intercepteurs solaires fluviaux de The Ocean Cleanup (fondé par Boyan Slat) et l'invention française Mr Turbino (Alain Dalfonso Peral, Grand Prix Lépine mai 2026) qui aspire les microplastiques des fonds marins sans piéger la vie marine.",
      ar: 'يجمع هذا المعروض بين اعتراض البلاستيك في الأنهار قبل وصوله للبحر عبر The Ocean Cleanup، والابتكار الفرنسي Mr Turbino الفائز بالجائزة الكبرى لليبين مايو 2026 لجذب اللدائن الدقيقة دون سحب الكائنات البحرية.',
    },
    keyMetric: {
      fr: '60+ millions de kg extraits (juil. 2026) · Grand Prix Lépine 2026',
      ar: '+60 مليون كغ من النفايات · الجائزة الكبرى ليبين 2026',
    },
    facts: [
      {
        fr: 'The Ocean Cleanup a extrait un record de > 25 millions de kg en 2025 seul, dépassant 50 M kg cumulés en mars 2026 puis 60 M kg en juillet 2026.',
        ar: 'سجلت The Ocean Cleanup إزالة أكثر من 25 مليون كغ في 2025 وحدها، لتتجاوز 60 مليون كغ تراكمياً بحلول يوليو 2026.',
      },
      {
        fr: 'Environ 1 000 rivières (1 % des cours d’eau) transportent ~80 % du plastique fluvial : 20 Intercepteurs solaires déployés dans 9 pays (subvention 121 M$ en 2026 pour « 30 Cities »).',
        ar: 'نحو 1,000 نهر تنقل ~80% من بلاستيك الأنهار؛ نشرت المنظمة 20 وحدة Interceptor شمسية في 9 دول ونالت منحة 121 مليون دولار عام 2026 لبرنامج «30 مدينة».',
      },
      {
        fr: 'Mr Turbino a remporté le Prix du Président de la République au 125e Concours Lépine (10 mai 2026) face à un flux mondial estimé à ~11 millions de tonnes de plastique/an (PNUE).',
        ar: 'تُوّج Mr Turbino بجائزة رئيس الجمهورية في 10 مايو 2026 كحل مكمل لللدائن الدقيقة أمام تدفق عالمي يقدّره برنامج الأمم المتحدة للبيئة بـ11 مليون طن سنوياً.',
      },
    ],
    scientificNuance: {
      fr: 'Le nettoyage curatif ne remplace pas la réduction à la source ; les opérations dans le Pacifique ont été mises en pause en avril 2026 pour affiner la cartographie des hotspots.',
      ar: 'التنظيف الميداني لا يغني عن المنع عند المصدر، وقد توقفت عمليات المحيط الهادئ مؤقتاً في أبريل 2026 لتطوير رسم خرائط البؤر.',
    },
    spatial: {
      position: [10.5, 0, -2.5],
      cameraOffset: [-4.2, 2.4, 0],
      accentHex: '#46d3a7',
    },
    asset: {
      modelPath: '/models/meandrina-coral.glb',
      fallbackType: 'oceanVortex',
      license: {
        code: 'CC0 1.0',
        attribution: 'Smithsonian Open Access 3D (Meandrina meandrites — CC0 Public Domain) + Procedural Glass Vortex',
        sourceUrl: 'https://3d.si.edu/',
      },
    },
  },

  /* ===================== 6 FUTURE EXHIBITS (2026–2046 — FADING MEMORIES) ===================== */
  {
    id: 'mrna-cancer-vaccines',
    imagePath: '/images/exhibits/mrna-cancer-vaccines.webp',
    order: 7,
    yearLabel: '2028–2034',
    era: 'future',
    wing: 'vie-sante',
    category: 'scientific-roadmap',
    isHeroCore: true,
    title: {
      fr: 'Vaccins anticancéreux individualisés à ARNm (INTerpath-001)',
      ar: 'اللقاحات الشخصية ضد السرطان بتقنية mRNA (INTerpath-001)',
    },
    subtitle: {
      fr: 'Souvenir de 2046 — Thérapie néoantigénique sur mesure issue de la Phase 3',
      ar: 'ذكرى من 2046 — تدريب الخلايا التائية على استهداف الطفرات الفردية لكل ورم',
    },
    summary: {
      fr: "À partir du séquençage génomique de la tumeur de chaque patient, l'oncologie des années 2030 fabrique un vaccin ARNm sur mesure entraînant le système immunitaire contre les néoantigènes propres au cancer.",
      ar: 'انطلاقاً من تسلسل الجينوم الفردي لورم كل مريض، يتجه علاج الأورام خلال الثلاثينيات لتصنيع لقاح mRNA مفصّل لكل حالة يدرّب الخلايا التائية على مهاجمة الورم بدقة عالية.',
    },
    keyMetric: {
      fr: '-42 % à -58 % de risque de récidive ou décès (Phase 3 ESMO 2026)',
      ar: 'خفض خطر الانتكاس أو الوفاة بنسبة 42%–58%',
    },
    facts: [
      {
        fr: 'Essai mondial Phase 3 INTerpath-001 (Merck & Moderna, ESMO oct. 2026, 1 137 patients mélanome IIB–IV) : -42 % de risque en ITT (HR = 0,58, p < 0,001) et -49 % en mITT.',
        ar: 'في تجربة المرحلة الثالثة INTerpath-001 (أكتوبر 2026 على 1,137 مريضاً): خفض اللقاح خطر الانتكاس أو الوفاة بنسبة 42% (ITT) و49% (mITT).',
      },
      {
        fr: 'Après les 6 premiers mois nécessaires à la réponse immunitaire, la réduction atteint 58 % (HR = 0,42) avec un profil de tolérance comparable au pembrolizumab seul (14,2 % vs 13,4 %).',
        ar: 'بعد الأشهر الستة الأولى اللازمة لبناء الاستجابة المناعية بلغ الخفض 58% (HR = 0.42) مع تقارب الأعراض الجانبية الشديدة بين المجموعتين.',
      },
      {
        fr: 'Fabrication individualisée réussie pour > 99 % des patients et plus de 30 études d’enregistrement en cours sur plusieurs cancers précoces.',
        ar: 'نجح التصنيع الفردي المخصص لأكثر من 99% من المرضى مع أكثر من 30 دراسة تسجيلية جارية لأنواع متعددة من السرطان.',
      },
    ],
    spatial: {
      position: [-3.8, 0, -18.5],
      cameraOffset: [0, 2.4, 4.4],
      accentHex: '#5ce1e6',
    },
    asset: {
      fallbackType: 'mrnaCapsule',
      license: {
        code: 'MIT',
        attribution: 'Procedural Three.js Lipid Nanoparticle & mRNA Helix with GLSL uDissolve Memory Shader',
        sourceUrl: 'https://www.merck.com/',
      },
    },
  },
  {
    id: 'mof-water-harvesters',
    imagePath: '/images/exhibits/mof-water-harvesters.webp',
    order: 8,
    yearLabel: '2030–2038',
    era: 'future',
    wing: 'terre-climat',
    category: 'scientific-roadmap',
    isHeroCore: true,
    title: {
      fr: "Moissonneurs d'eau atmosphérique solaires à structures MOF",
      ar: 'حاصدات المياه الجوية الشمسية عبر الأطر العضوية المعدنية (MOFs)',
    },
    subtitle: {
      fr: 'Souvenir de 2046 — Eau potable produite depuis l’air désertique par simple lumière solaire',
      ar: 'ذكرى من 2046 — استخلاص مياه شرب نقية من الهواء الصحراوي الجاف دون أنابيب',
    },
    summary: {
      fr: "Issus de la chimie réticulaire (Prix Nobel de Chimie 2025), les matériaux poreux MOF capturent la vapeur d'eau dès 18 % d'humidité et la libèrent à 70 °C par chaleur solaire passive pour sécuriser les régions arides.",
      ar: 'بناءً على الكيمياء الشبكية الحائزة على نوبل الكيمياء 2025، تتيح أجهزة شمسية لا مركزية استخلاص مياه شرب فائقة النقاء مباشرة من الهواء الصحراوي الجاف.',
    },
    keyMetric: {
      fr: '1,8 L/kg/jour dès 18 % d’humidité (CAU-10-H, 2026)',
      ar: '1.8 لتر/كغ/يوم عند رطوبة 18% فقط',
    },
    facts: [
      {
        fr: 'Prix Nobel de Chimie 2025 attribué le 8 octobre 2025 à Susumu Kitagawa, Richard Robson et Omar Yaghi pour les structures métallo-organiques (MOFs).',
        ar: 'مُنحت جائزة نوبل في الكيمياء لعام 2025 لكل من كيتاغاوا وروبسون وياغي لتطوير الأطر العضوية المعدنية (MOFs).',
      },
      {
        fr: 'L’atmosphère renferme ~50 000 km³ d’eau douce (6× tous les fleuves) ; MOF-303 a produit 700 g/kg/jour dans le désert de Mojave et 210 mL/kg dans la Vallée de la Mort (Nature Water 2023).',
        ar: 'يحتوي الغلاف الجوي على 50,000 كم³ من المياه العذبة؛ وحققت MOF-303 إنتاجاً ميدانياً 700 غ/كغ/يوم في صحراء موهافي وتجربة ناجحة في وادي الموت.',
      },
      {
        fr: 'En juillet 2026, l’université de Kiel dévoile CAU-10-H (prêt pour l’industrie), captant dès 18 % d’humidité avec un rendement projeté de 1,8 L/kg/jour à 70 °C.',
        ar: 'في يوليو 2026 أعلن باحثو جامعة كيل عن مركب CAU-10-H المهيأ للإنتاج الصناعي الذي يلتقط الرطوبة عند 18% بقدرة متوقعة 1.8 لتر/كغ/يوم.',
      },
    ],
    spatial: {
      position: [18.5, 0, -3.5],
      cameraOffset: [-4.4, 2.4, 0],
      accentHex: '#4de8b2',
    },
    asset: {
      fallbackType: 'mofLattice',
      license: {
        code: 'MIT',
        attribution: 'Procedural MOF Crystalline Lattice (InstancedMesh) with GLSL uDissolve Memory Shader',
        sourceUrl: 'https://www.nobelprize.org/prizes/chemistry/2025/summary/',
      },
    },
  },
  {
    id: 'neuromorphic-frugal-ai',
    imagePath: '/images/exhibits/neuromorphic-frugal-ai.webp',
    order: 9,
    yearLabel: '2032–2042',
    era: 'future',
    wing: 'communs-ia',
    category: 'scientific-roadmap',
    isHeroCore: false,
    title: {
      fr: 'IA frugale (AFNOR SPEC 2314) & architectures neuromorphiques',
      ar: 'الذكاء الاصطناعي الرشيد (AFNOR SPEC 2314) والرقائق العصبية',
    },
    subtitle: {
      fr: 'Souvenir de 2046 — Calcul événementiel bio-inspiré consommant jusqu’à 100× moins d’énergie',
      ar: 'ذكرى من 2046 — دمج الذاكرة بالمعالجة دون استهلاك طاقة إلا عند ورود نبضة بيانات',
    },
    summary: {
      fr: "Face à la dérive énergétique des centres de données, le référentiel français AFNOR SPEC 2314 converge avec les puces neuromorphiques (Loihi, NorthPole) qui n'activent leurs neurones artificiels que par impulsions parcimonieuses.",
      ar: 'في مقابل استنزاف الطاقة في مراكز البيانات، يتقاطع المعيار الفرنسي AFNOR SPEC 2314 مع العتاد العصبي المستوحى من الدماغ لتوفير ذكاء اصطناعي محلي رفيق بالمناخ.',
    },
    keyMetric: {
      fr: 'Jusqu’à 100× moins d’énergie · 31 pratiques AFNOR SPEC 2314',
      ar: 'وفر طاقي حتى 100× · 31 ممارسة في AFNOR SPEC 2314',
    },
    facts: [
      {
        fr: 'Publié le 28 juin 2024 par l’AFNOR (83 experts), le référentiel AFNOR SPEC 2314 rassemble 31 recommandations pratiques pour mesurer et réduire l’empreinte écologique de l’IA.',
        ar: 'أصدرت AFNOR في يونيو 2024 معيار AFNOR SPEC 2314 (بمشاركة 83 خبيراً) متضمناً 31 توصية عملية لخفض البصمة البيئية للذكاء الاصطناعي.',
      },
      {
        fr: 'Intel Loihi 2 (1 M neurones, ~1 W) consomme jusqu’à 100× moins qu’un GPU classique (300–700 W) avec une latence 75× inférieure à Jetson Orin Nano ; Loihi 3 vise des applications commerciales fin 2026.',
        ar: 'تستهلك شريحة Intel Loihi 2 طاقة أقل حتى 100 مرة من بطاقات GPU التقليدية وبزمن استجابة أقل بـ75 مرة مع استهداف تطبيقات Loihi 3 التجارية.',
      },
      {
        fr: 'Intel Hala Point atteint 1,15 milliard de neurones (≤ 2 600 W) et IBM NorthPole (Science 2023) dépasse de 25× l’efficacité énergétique de GPU équivalents.',
        ar: 'وصلت Intel Hala Point إلى 1.15 مليار عصبون وحققت شريحة IBM NorthPole كفاءة تفوق GPUs المماثلة بـ25 مرة.',
      },
    ],
    scientificNuance: {
      fr: 'Le principal verrou actuel reste la maturité des compilateurs et des algorithmes d’entraînement impulsionnel (Spiking Neural Networks).',
      ar: 'يكمن التحدي الراهن في نضج أدوات البرمجة وخوارزميات التدريب النبضي.',
    },
    spatial: {
      position: [-18.5, 0, 0],
      cameraOffset: [4.4, 2.4, 0],
      accentHex: '#b48bff',
    },
    asset: {
      fallbackType: 'neuromorphicChip',
      license: {
        code: 'MIT',
        attribution: 'Procedural Neuromorphic Crystal Chip & Sparse Spike Tubes with GLSL uDissolve',
        sourceUrl: 'https://www.afnor.org/',
      },
    },
  },
  {
    id: 'esa-lisa',
    imagePath: '/images/exhibits/esa-lisa.webp',
    order: 10,
    yearLabel: '2035–2044',
    era: 'future',
    wing: 'espace-energie',
    category: 'scientific-roadmap',
    isHeroCore: false,
    title: {
      fr: "LISA : Le premier observatoire spatial d'ondes gravitationnelles (ESA)",
      ar: 'مرصد ليزا الفضائي للموجات الثقالية (ESA LISA)',
    },
    subtitle: {
      fr: 'Souvenir de 2046 — Un triangle laser de 2,5 millions de km à l’écoute de l’espace-temps',
      ar: 'ذكرى من 2046 — مثلث ليزري كوني للإنصات لتموّجات نسيج الزمكان',
    },
    summary: {
      fr: "Adoptée par l'Agence Spatiale Européenne et construite par OHB System AG pour un lancement Ariane 6 en 2035, la constellation LISA déploiera trois satellites reliés par six faisceaux laser pour écouter la fusion des trous noirs supermassifs.",
      ar: 'تطلق وكالة الفضاء الأوروبية ثلاث مركبات تتبادل 6 أشعة ليزر عبر ملايين الكيلومترات للإنصات لتموجات الزمكان الناتجة عن اندماج الثقوب السوداء الفائقة.',
    },
    keyMetric: {
      fr: 'Triangle laser de 2,5 M km · Lancement Ariane 6 (2035)',
      ar: 'مثلث ليزري بطول 2.5 مليون كم · إطلاق 2035',
    },
    facts: [
      {
        fr: 'Mission formellement adoptée par l’ESA le 25 janvier 2024 et contrat industriel signé avec OHB System AG le 17 juin 2025 pour un lancement Ariane 6 prévu en 2035.',
        ar: 'اعتمدت ESA المهمة رسمياً في يناير 2024 وأبرمت عقد البناء مع OHB System AG في يونيو 2025 تمهيداً للإطلاق عام 2035 على صاروخ Ariane 6.',
      },
      {
        fr: '3 satellites en orbite héliocentrique formant un triangle équilatéral de 2,5 millions de km de côté relié par 6 faisceaux laser.',
        ar: 'يتكوّن المرصد من 3 مركبات فضائية بتشكيل مثلث متساوي الأضلاع طول كل ضلع منه 2.5 مليون كيلومتر تربطها 6 أشعة ليزر.',
      },
      {
        fr: 'L’ESA estime la détection de plus de 10 000 événements gravitationnels inaccessibles aux détecteurs terrestres.',
        ar: 'تشير تقديرات ESA إلى قدرة المرصد على رصد أكثر من 10,000 حدث لموجات ثقالية تتعذر مراقبتها من سطح الأرض.',
      },
    ],
    spatial: {
      position: [-3.8, 0, 18.5],
      cameraOffset: [0, 2.4, -4.4],
      accentHex: '#63b8ff',
    },
    asset: {
      fallbackType: 'lisaTriangle',
      license: {
        code: 'MIT',
        attribution: 'Procedural LISA 3-Spacecraft Laser Triangle & Vertex-Shader Spacetime Grid with GLSL uDissolve',
        sourceUrl: 'https://www.esa.int/Science_Exploration/Space_Science/Lisa',
      },
    },
  },
  {
    id: 'iter-fusion',
    imagePath: '/images/exhibits/iter-fusion.webp',
    order: 11,
    yearLabel: '2034–2045',
    era: 'future',
    wing: 'espace-energie',
    category: 'scientific-roadmap',
    isHeroCore: true,
    title: {
      fr: "Fusion magnétique contrôlée : D'ITER (Cadarache) aux centrales pilotes",
      ar: 'الاندماج النووي المغناطيسي المتحكم فيه: من ITER (كاداراش) إلى المحطات التجريبية',
    },
    subtitle: {
      fr: 'Souvenir de 2046 — Reproduire l’énergie des étoiles sur Terre (Q ≥ 10)',
      ar: 'ذكرى من 2046 — النجوم المصغّرة على الأرض بطاقة نظيفة وأمان سلبي ذاتي',
    },
    summary: {
      fr: "À Saint-Paul-lez-Durance (Cadarache) dans le sud de la France, la coopération internationale d'ITER vise à démontrer un gain d'énergie de fusion Q ≥ 10 (500 MW produits pour 50 MW injectés) afin d'ouvrir la voie aux centrales pilotes DEMO.",
      ar: 'في موقع كاداراش بجنوب فرنسا، تتضافر خبرات دولية لتشغيل أكبر مفاعل توكاماك مغناطيسي في التاريخ لإثبات الكسب الصافي للبلازما (Q ≥ 10) تمهيداً لمحطات الكهرباء التجريبية.',
    },
    keyMetric: {
      fr: '500 MW pour 50 MW injectés (Q ≥ 10) · Baseline 2034–2039',
      ar: '500 ميغاواط مقابل 50 ميغاواط (عائد Q ≥ 10)',
    },
    facts: [
      {
        fr: 'Conçu pour délivrer 500 MW thermiques pour 50 MW de chauffage (Q ≥ 10) sur des impulsions ≥ 300 s, dépassant le record JET (16 MW, Q = 0,67).',
        ar: 'صُمم ITER لإنتاج 500 ميغاواط مقابل 50 ميغاواط من التسخين (Q ≥ 10) لنبضات تدوم ≥ 300 ثانية متجاوزاً الرقم القياسي لمفاعل JET.',
      },
      {
        fr: 'La fusion deutérium-tritium libère ~4 millions de fois plus d’énergie que la combustion fossile et 4× plus que la fission, avec sûreté passive intrinsèque.',
        ar: 'يطلق اندماج الديتيريوم–التريتيوم طاقة تفوق الوقود الأحفوري بـ4 ملايين مرة والانشطار النووي بـ4 مرات مع أمان سلبي ذاتي.',
      },
      {
        fr: 'Selon la Baseline 2024 : fermeture du cryostat en 2033, début de la recherche en 2034, énergie magnétique maximale en 2036 et opérations D-T en 2039.',
        ar: 'وفق الجدول المحدّث رسمياً (Baseline 2024): إغلاق الكرايوستات 2033، بدء البحث 2034، ذروة الطاقة المغناطيسية 2036، وبلازما D-T عام 2039.',
      },
    ],
    scientificNuance: {
      fr: 'ITER est un réacteur expérimental qui ne produira pas d’électricité sur le réseau ; il valide la physique du plasma brûlant et la régénération du tritium pour DEMO.',
      ar: 'ITER مفاعل تجريبي لن يولّد الكهرباء بنفسه، بل يبرهن فيزياء الكسب الصافي وتوليد التريتيوم تمهيداً لمحطات DEMO التجارية.',
    },
    spatial: {
      position: [3.8, 0, 18.5],
      cameraOffset: [0, 2.4, -4.4],
      accentHex: '#5ce1e6',
    },
    asset: {
      fallbackType: 'iterTokamak',
      license: {
        code: 'MIT',
        attribution: 'Procedural ITER Tokamak Torus & Magnetic Coils (InstancedMesh) with GLSL uDissolve',
        sourceUrl: 'https://www.iter.org/few-lines',
      },
    },
  },
  {
    id: 'carbfix-dac-basalt',
    imagePath: '/images/exhibits/carbfix-dac-basalt.webp',
    order: 12,
    yearLabel: '2035–2046',
    era: 'future',
    wing: 'terre-climat',
    category: 'scientific-roadmap',
    isHeroCore: false,
    title: {
      fr: 'Minéralisation du CO₂ atmosphérique en pierre (DAC+S & CarbFix)',
      ar: 'الالتقاط المباشر للكربون وتمعدنه صخرياً (Mammoth & CarbFix)',
    },
    subtitle: {
      fr: 'Souvenir de 2046 — Transformer le carbone capté en calcite permanente dans le basalte',
      ar: 'ذكرى من 2046 — تحويل ثاني أكسيد الكربون الملتقط إلى صخر كربونات صلب خلال عامين',
    },
    summary: {
      fr: "Né avec la participation fondatrice du CNRS Toulouse dès 2007, le procédé CarbFix dissout le CO₂ capté dans l'air et l'injecte dans le basalte volcanique où il se minéralise durablement en calcite.",
      ar: 'بمشاركة تأسيسية من المركز الوطني للبحث العلمي في تولوز (CNRS)، يذيب مشروع CarbFix ثاني أكسيد الكربون ويحقنه في البازلت البركاني ليتحول دائماً إلى صخر كربونات صلب.',
    },
    keyMetric: {
      fr: '> 95 % minéralisé en calcite en < 2 ans (CarbFix)',
      ar: 'تمعدن > 95% من CO₂ خلال أقل من عامين',
    },
    facts: [
      {
        fr: 'L’expérience CarbFix (Science, 2016) a prouvé la minéralisation de > 95 % du CO₂ injecté en moins de deux ans ; capacité géologique théorique mondiale estimée entre 46 000 et 100 000 Gt.',
        ar: 'أظهرت تجربة CarbFix (Science 2016) تمعدن أكثر من 95% من CO₂ خلال أقل من عامين، بسعة تخزينية جيولوجية عالمية بين 46,000 و100,000 غيغاطن.',
      },
      {
        fr: 'L’usine Mammoth de Climeworks (capacité nominale 36 000 t/an, ~22 000 t net estimé) a annoncé en sept. 2026 des conteneurs améliorés à 1,37 t/jour avec > 50 % de baisse des coûts.',
        ar: 'صُممت محطة Mammoth بقدرة اسمية 36,000 طن/سنة، وأعلنت Climeworks في سبتمبر 2026 مضاعفة أداء حاوياتها وخفض كلفة التشغيل بأكثر من 50%.',
      },
      {
        fr: 'Rigueur scientifique anti-greenwashing : le captage direct vérifié mondial ne dépassait pas ~1 500 t en 2025 (énergie élevée 1 500–3 000 kWh/t) — un complément, jamais un substitut à la baisse radicale des émissions.',
        ar: 'ضبط علمي ضد التهويل: لم يتجاوز الالتقاط المباشر الموثّق عالمياً ~1,500 طن في 2025 باستهلاك طاقة مرتفع؛ لذا فهو مكمل لخفض الانبعاثات الجذري لا بديل عنه.',
      },
    ],
    spatial: {
      position: [18.5, 0, 3.5],
      cameraOffset: [-4.4, 2.4, 0],
      accentHex: '#63b8ff',
    },
    asset: {
      fallbackType: 'basaltMineral',
      license: {
        code: 'MIT',
        attribution: 'Procedural Hexagonal Basalt Columns & Calcite Crystallization with GLSL uDissolve',
        sourceUrl: 'https://www.carbfix.com/',
      },
    },
  },
];

export const FUTURE_EXHIBITS = EXHIBITS.filter((e) => e.era === 'future');
export const PAST_EXHIBITS = EXHIBITS.filter((e) => e.era === 'past');
export const TOTAL_FUTURE_MEMORIES = FUTURE_EXHIBITS.length;
