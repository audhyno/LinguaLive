export interface WordToken {
  word: string;
  reading: string;
  meaningId: string;
  partOfSpeech?: string;
}

export interface VocabularyCard {
  id: string;
  term: string;
  readingOrPhonetic: string;
  translation: string; // Bahasa Indonesia meaning
  exampleSentence: string;
  partOfSpeech: string;
  language: string;
  mastered?: boolean;
}

export interface GrammarCorrection {
  id: string;
  originalPhrase: string;
  wrongWordUsed?: string;
  betterWordChoice?: string;
  correctedPhrase: string;
  explanation: string; // Explained in Bahasa Indonesia
  category: string;
  timestamp: string;
  language: string;
}

export interface SuggestedPrompt {
  target: string;
  phonetic: string;
  translation: string; // Bahasa Indonesia translation
  intent: string;
  wordBreakdown: WordToken[];
}

export interface RepeatDrillStep {
  stepNumber: number;
  stageLabel: string;
  coachInstructionId: string;
  targetPhrase: string;
  phonetic: string;
  translationId: string;
  wordBreakdown: WordToken[];
}

export interface RoleplayScenario {
  id: string;
  title: string;
  language: string;
  languageCode: string;
  defaultCefr: string;
  cityAndLocation: string;
  partnerName: string;
  partnerRole: string;
  defaultVoice: "Zephyr" | "Kore" | "Puck" | "Fenrir" | "Charon";
  settingDescription: string;
  culturalNote: string;
  openingCoachGuideId: string;
  openingLineTarget: string;
  openingLinePhonetic: string;
  openingLineTranslation: string; // Bahasa Indonesia
  openingWordBreakdown: WordToken[];
  repeatDrillSteps: RepeatDrillStep[];
  milestones: string[];
  suggestedPrompts: SuggestedPrompt[];
  starterVocabulary: Omit<VocabularyCard, "id" | "language">[];
  motifType:
    | "bistro"
    | "studio"
    | "izakaya"
    | "apartment"
    | "market"
    | "trattoria";
}

export const CEFR_LEVELS = [
  { id: "A1 Beginner", code: "A1", label: "A1 · Dasar (Ulangi Kata & Kalimat Pendek)" },
  { id: "A2 Elementary", code: "A2", label: "A2 · Pemula Lanjut (Percakapan Harian)" },
  { id: "B1 Intermediate", code: "B1", label: "B1 · Menengah (Percakapan Lancar)" },
  { id: "B2 Upper-Intermediate", code: "B2", label: "B2 · Menengah Atas (Nuansa & Idiom)" },
  { id: "C1 Advanced", code: "C1", label: "C1 · Mahir (Setara Penutur Asli)" },
];

export const VOICE_PERSONAS: {
  id: "Zephyr" | "Kore" | "Puck" | "Fenrir" | "Charon";
  name: string;
  timbre: string;
}[] = [
  { id: "Zephyr", name: "Zephyr", timbre: "Hangat, jelas & sabar membimbing" },
  { id: "Kore", name: "Kore", timbre: "Jernih, artikulatif & ekspresif" },
  { id: "Puck", name: "Puck", timbre: "Ramah, santai & penuh semangat" },
  { id: "Fenrir", name: "Fenrir", timbre: "Tenang, tegas & terstruktur" },
  { id: "Charon", name: "Charon", timbre: "Pelan, berwibawa & mudah diikuti" },
];

export const ROLEPLAY_SCENARIOS: RoleplayScenario[] = [
  {
    id: "english-london-cafe",
    title: "Bahasa Inggris Dasar: Memesan Kopi & Mengobrol di London",
    language: "English",
    languageCode: "en-GB",
    defaultCefr: "A1 Beginner",
    cityAndLocation: "London · Covent Garden",
    partnerName: "Oliver Bennett",
    partnerRole: "Friendly Barista & Speaking Coach",
    defaultVoice: "Zephyr",
    settingDescription:
      "Anda baru tiba di sebuah kafe hangat di London. Oliver akan membimbing Anda dari dasar: mulai dengan menirukan kata dan kalimat pendek bahasa Inggris, lalu mengoreksi jika ada pilihan kata yang kurang tepat.",
    culturalNote:
      "Dalam Bahasa Inggris sehari-hari, gunakan 'Could I have...' atau 'I would like...' вместо 'Give me...' atau 'I want...' agar terdengar sopan dan natural.",
    openingCoachGuideId:
      "Mari mulai dari dasar! Dengarkan kalimat pembuka Oliver, perhatikan arti per katanya dalam Bahasa Indonesia, lalu ulangi kalimat pertama di bawah.",
    openingLineTarget:
      "Good morning! Welcome to our café. First, please repeat after me: Could I have a hot latte, please?",
    openingLinePhonetic:
      "Gud mor-ning! Wel-kam tu aw-er ka-fei. Ferst, plis ri-pit af-ter mi: Kud ai hev e hot la-tei, plis?",
    openingLineTranslation:
      "Selamat pagi! Selamat datang di kafe kami. Pertama, coba ulangi kata-kata saya: Bolehkah saya pesan satu latte hangat, tolong?",
    openingWordBreakdown: [
      { word: "Good morning", reading: "gud mor-ning", meaningId: "Selamat pagi" },
      { word: "Welcome", reading: "wel-kam", meaningId: "Selamat datang" },
      { word: "to", reading: "tu", meaningId: "ke / di" },
      { word: "our café", reading: "aw-er ka-fei", meaningId: "kafe kami" },
      { word: "First", reading: "ferst", meaningId: "Pertama-tama" },
      { word: "please repeat", reading: "plis ri-pit", meaningId: "tolong ulangi" },
      { word: "after me", reading: "af-ter mi", meaningId: "setelah saya" },
      { word: "Could I have", reading: "kud ai hev", meaningId: "Bolehkah saya meminta/pesan" },
      { word: "a hot latte", reading: "e hot la-tei", meaningId: "satu kopi latte hangat" },
      { word: "please?", reading: "plis", meaningId: "tolong / silakan" },
    ],
    repeatDrillSteps: [
      {
        stepNumber: 1,
        stageLabel: "Tahap 1 · Ulangi Kalimat Pesanan Sopan",
        coachInstructionId:
          "Ulangi kalimat ini dengan suara atau klik 'Ucapkan / Kirim'. Hindari kata 'I want coffee', gunakan 'Could I have...'",
        targetPhrase: "Could I have a hot latte, please?",
        phonetic: "Kud ai hev e hot la-tei, plis?",
        translationId: "Bolehkah saya memesan satu latte hangat, tolong?",
        wordBreakdown: [
          { word: "Could", reading: "kud", meaningId: "Bolehkah / bisakah (sopan)" },
          { word: "I", reading: "ai", meaningId: "saya" },
          { word: "have", reading: "hev", meaningId: "mendapatkan / memesan" },
          { word: "a", reading: "e", meaningId: "satu / sebuah" },
          { word: "hot latte", reading: "hot la-tei", meaningId: "latte hangat" },
          { word: "please", reading: "plis", meaningId: "tolong" },
        ],
      },
      {
        stepNumber: 2,
        stageLabel: "Tahap 2 · Ulangi Cara Menjawab Makan di Tempat",
        coachInstructionId:
          "Sekarang ulangi kalimat untuk mengatakan Anda ingin minum di kafe (bukan 'eat here', tapi 'have it here' / 'for here').",
        targetPhrase: "I would like to have it here, thank you.",
        phonetic: "Ai wud laik tu hev it hir, thengk yu.",
        translationId: "Saya ingin menikmatinya di sini, terima kasih.",
        wordBreakdown: [
          { word: "I would like", reading: "ai wud laik", meaningId: "Saya ingin (sopan)" },
          { word: "to have", reading: "tu hev", meaningId: "menikmati / makan-minum" },
          { word: "it", reading: "it", meaningId: "itu (pesanannya)" },
          { word: "here", reading: "hir", meaningId: "di sini" },
          { word: "thank you", reading: "thengk yu", meaningId: "terima kasih" },
        ],
      },
      {
        stepNumber: 3,
        stageLabel: "Tahap 3 · Ulangi Pertanyaan Harga & Pembayaran",
        coachInstructionId:
          "Terakhir, ulangi kalimat untuk menanyakan total harga dan apakah bisa membayar dengan kartu.",
        targetPhrase: "How much is that in total? Can I pay by card?",
        phonetic: "Haw mach is dhet in to-tel? Ken ai pei bai kard?",
        translationId: "Berapa harganya secara total? Bisakah saya membayar dengan kartu?",
        wordBreakdown: [
          { word: "How much", reading: "haw mach", meaningId: "Berapa harganya" },
          { word: "is that", reading: "is dhet", meaningId: "itu" },
          { word: "in total?", reading: "in to-tel", meaningId: "secara keseluruhan / total?" },
          { word: "Can I", reading: "ken ai", meaningId: "Bisakah saya" },
          { word: "pay", reading: "pei", meaningId: "membayar" },
          { word: "by card?", reading: "bai kard", meaningId: "menggunakan kartu?" },
        ],
      },
    ],
    milestones: [
      "Mengulangi kalimat pesanan minuman dengan struktur sopan 'Could I have...'",
      "Menyebutkan apakah pesanan untuk diminum di tempat ('for here') atau dibawa pulang ('to go')",
      "Menanyakan total harga dan metode pembayaran dalam Bahasa Inggris",
    ],
    suggestedPrompts: [
      {
        target: "Could I have a hot latte and a butter croissant, please?",
        phonetic: "Kud ai hev e hot la-tei end e ba-ter krwa-song, plis?",
        translation: "Bolehkah saya pesan satu latte hangat dan satu croissant mentega?",
        intent: "Latihan 1 · Pesan minuman & roti",
        wordBreakdown: [
          { word: "Could I have", reading: "kud ai hev", meaningId: "Bolehkah saya pesan" },
          { word: "a hot latte", reading: "e hot la-tei", meaningId: "satu latte hangat" },
          { word: "and", reading: "end", meaningId: "dan" },
          { word: "a butter croissant", reading: "e ba-ter krwa-song", meaningId: "satu croissant mentega" },
          { word: "please?", reading: "plis", meaningId: "tolong?" },
        ],
      },
      {
        target: "I would like to have it here. Do you have any oat milk?",
        phonetic: "Ai wud laik tu hev it hir. Du yu hev e-ni out milk?",
        translation: "Saya ingin minum di sini. Apakah Anda punya susu oat?",
        intent: "Latihan 2 · Minum di sini & tanya opsi susu",
        wordBreakdown: [
          { word: "I would like", reading: "ai wud laik", meaningId: "Saya ingin (sopan)" },
          { word: "to have it here", reading: "tu hev it hir", meaningId: "menikmatinya di sini" },
          { word: "Do you have", reading: "du yu hev", meaningId: "Apakah Anda punya" },
          { word: "any", reading: "e-ni", meaningId: "sedikitpun / stok" },
          { word: "oat milk?", reading: "out milk", meaningId: "susu gandum (oat)?" },
        ],
      },
      {
        target: "How much is that in total? Can I pay by card?",
        phonetic: "Haw mach is dhet in to-tel? Ken ai pei bai kard?",
        translation: "Berapa total semuanya? Bisakah saya membayar dengan kartu?",
        intent: "Latihan 3 · Tanya harga & bayar",
        wordBreakdown: [
          { word: "How much", reading: "haw mach", meaningId: "Berapa harga" },
          { word: "is that", reading: "is dhet", meaningId: "itu" },
          { word: "in total?", reading: "in to-tel", meaningId: "secara total?" },
          { word: "Can I pay", reading: "ken ai pei", meaningId: "Bisakah saya bayar" },
          { word: "by card?", reading: "bai kard", meaningId: "dengan kartu?" },
        ],
      },
    ],
    starterVocabulary: [
      {
        term: "Could I have...",
        readingOrPhonetic: "kud ai hev",
        translation: "Bolehkah saya meminta / memesan... (lebih sopan daripada 'I want')",
        exampleSentence: "Could I have a glass of water, please?",
        partOfSpeech: "Phrase",
      },
      {
        term: "For here or to go?",
        readingOrPhonetic: "for hir or tu gou",
        translation: "Makan di sini atau dibawa pulang?",
        exampleSentence: "Would you like your coffee for here or to go?",
        partOfSpeech: "Idiom",
      },
      {
        term: "By card / In cash",
        readingOrPhonetic: "bai kard / in kesh",
        translation: "Dengan kartu / Secara tunai (bukan 'with card')",
        exampleSentence: "Can I pay by card, or is it cash only?",
        partOfSpeech: "Phrase",
      },
    ],
    motifType: "bistro",
  },
  {
    id: "english-singapore-interview",
    title: "Bahasa Inggris Karir: Perkenalan Diri & Wawancara di Singapura",
    language: "English",
    languageCode: "en-US",
    defaultCefr: "A2 Elementary",
    cityAndLocation: "Singapore · Marina Bay",
    partnerName: "Sarah Lim",
    partnerRole: "Regional Talent Lead & English Coach",
    defaultVoice: "Kore",
    settingDescription:
      "Anda sedang berlatih wawancara kerja dan perkenalan diri dalam Bahasa Inggris bersama Sarah. Dia akan memandu Anda mengulangi kalimat pembuka yang profesional dan mengoreksi kata-kata yang kurang tepat.",
    culturalNote:
      "Saat memperkenalkan pengalaman kerja dalam Bahasa Inggris, gunakan 'I am responsible for...' atau 'I have been working as...' daripada menerjemahkan langsung dari Bahasa Indonesia.",
    openingCoachGuideId:
      "Sarah memandu Anda memperkenalkan diri secara profesional. Ikuti latihan ulangi kalimat perkenalan di bawah sebelum menjawab pertanyaan lanjutan.",
    openingLineTarget:
      "Hello! It is great to meet you today. Let's practice from the basics — please repeat after me: Thank you for having me today.",
    openingLinePhonetic:
      "He-lou! It is greit tu mit yu tu-dei. Lets prek-tis from dhe bei-siks — plis ri-pit af-ter mi: Thengk yu for he-ving mi tu-dei.",
    openingLineTranslation:
      "Halo! Senang sekali bertemu Anda hari ini. Mari berlatih dari dasar — tolong ulangi kata-kata saya: Terima kasih telah mengundang saya hari ini.",
    openingWordBreakdown: [
      { word: "Hello!", reading: "he-lou", meaningId: "Halo!" },
      { word: "It is great", reading: "it is greit", meaningId: "Sangat menyenangkan" },
      { word: "to meet you", reading: "tu mit yu", meaningId: "bertemu dengan Anda" },
      { word: "today", reading: "tu-dei", meaningId: "hari ini" },
      { word: "Let's practice", reading: "lets prek-tis", meaningId: "Mari kita berlatih" },
      { word: "from the basics", reading: "from dhe bei-siks", meaningId: "dari dasar" },
      { word: "please repeat", reading: "plis ri-pit", meaningId: "tolong ulangi" },
      { word: "after me:", reading: "af-ter mi", meaningId: "setelah saya:" },
      { word: "Thank you", reading: "thengk yu", meaningId: "Terima kasih" },
      { word: "for having me", reading: "for he-ving mi", meaningId: "sudah menerima/mengundang saya" },
    ],
    repeatDrillSteps: [
      {
        stepNumber: 1,
        stageLabel: "Tahap 1 · Ulangi Sapaan Profesional",
        coachInstructionId:
          "Ulangi ungkapan terima kasih standar saat memulai rapat atau wawancara kerja.",
        targetPhrase: "Thank you for having me today. It is a pleasure to meet you.",
        phonetic: "Thengk yu for he-ving mi tu-dei. It is e ple-zher tu mit yu.",
        translationId: "Terima kasih telah mengundang saya hari ini. Suatu kehormatan bertemu Anda.",
        wordBreakdown: [
          { word: "Thank you", reading: "thengk yu", meaningId: "Terima kasih" },
          { word: "for having me", reading: "for he-ving mi", meaningId: "telah mengundang/menerima saya" },
          { word: "today", reading: "tu-dei", meaningId: "hari ini" },
          { word: "It is", reading: "it is", meaningId: "Ini adalah" },
          { word: "a pleasure", reading: "e ple-zher", meaningId: "suatu kesenangan/kehormatan" },
          { word: "to meet you", reading: "tu mit yu", meaningId: "bertemu Anda" },
        ],
      },
      {
        stepNumber: 2,
        stageLabel: "Tahap 2 · Ulangi Kalimat Perkenalan Peran",
        coachInstructionId:
          "Ulangi cara menjelaskan bidang pekerjaan Anda saat ini secara natural.",
        targetPhrase: "I currently work in digital marketing and project management.",
        phonetic: "Ai ka-rent-li werk in di-ji-tel mar-ke-ting end pro-jekt me-nej-ment.",
        translationId: "Saat ini saya bekerja di bidang pemasaran digital dan manajemen proyek.",
        wordBreakdown: [
          { word: "I currently", reading: "ai ka-rent-li", meaningId: "Saya saat ini" },
          { word: "work in", reading: "werk in", meaningId: "bekerja di bidang" },
          { word: "digital marketing", reading: "di-ji-tel mar-ke-ting", meaningId: "pemasaran digital" },
          { word: "and", reading: "end", meaningId: "dan" },
          { word: "project management", reading: "pro-jekt me-nej-ment", meaningId: "manajemen proyek" },
        ],
      },
      {
        stepNumber: 3,
        stageLabel: "Tahap 3 · Ulangi Kalimat Kelebihan Diri",
        coachInstructionId:
          "Ulangi kalimat untuk menyampaikan kekuatan utama Anda dalam bekerja bersama tim.",
        targetPhrase: "My main strength is solving problems calmly with the team.",
        phonetic: "Mai mein strength is sol-ving prob-lems kam-li widh dhe tim.",
        translationId: "Kekuatan utama saya adalah menyelesaikan masalah dengan tenang bersama tim.",
        wordBreakdown: [
          { word: "My main strength", reading: "mai mein strength", meaningId: "Kekuatan utama saya" },
          { word: "is", reading: "is", meaningId: "adalah" },
          { word: "solving problems", reading: "sol-ving prob-lems", meaningId: "menyelesaikan masalah" },
          { word: "calmly", reading: "kam-li", meaningId: "dengan tenang" },
          { word: "with the team", reading: "widh dhe tim", meaningId: "bersama tim" },
        ],
      },
    ],
    milestones: [
      "Mengulangi sapaan pembuka 'Thank you for having me today' dengan lancar",
      "Menjelaskan latar belakang atau pekerjaan saat ini dengan preposisi yang tepat",
      "Menyebutkan satu kekuatan utama (strength) atau alasan tertarik pada posisi ini",
    ],
    suggestedPrompts: [
      {
        target: "Thank you for having me today. I am excited to learn more about this role.",
        phonetic: "Thengk yu for he-ving mi tu-dei. Ai em ik-sai-ted tu lern mor e-baut dhis roul.",
        translation: "Terima kasih telah mengundang saya hari ini. Saya antusias mempelajari peran ini lebih lanjut.",
        intent: "Latihan 1 · Sapaan pembuka wawancara",
        wordBreakdown: [
          { word: "Thank you", reading: "thengk yu", meaningId: "Terima kasih" },
          { word: "for having me", reading: "for he-ving mi", meaningId: "telah mengundang saya" },
          { word: "today", reading: "tu-dei", meaningId: "hari ini" },
          { word: "I am excited", reading: "ai em ik-sai-ted", meaningId: "Saya sangat antusias" },
          { word: "to learn more", reading: "tu lern mor", meaningId: "mempelajari lebih banyak" },
          { word: "about this role", reading: "e-baut dhis roul", meaningId: "tentang posisi/peran ini" },
        ],
      },
      {
        target: "In my previous job, I was responsible for managing client communication.",
        phonetic: "In mai pri-vi-es job, ai wos ri-spon-si-bel for me-ne-jing klai-ent ke-myu-ni-kei-shen.",
        translation: "Di pekerjaan sebelumnya, saya bertanggung jawab mengelola komunikasi klien.",
        intent: "Latihan 2 · Jelaskan tanggung jawab kerja",
        wordBreakdown: [
          { word: "In my previous job", reading: "in mai pri-vi-es job", meaningId: "Di pekerjaan saya sebelumnya" },
          { word: "I was responsible", reading: "ai wos ri-spon-si-bel", meaningId: "saya bertanggung jawab" },
          { word: "for managing", reading: "for me-ne-jing", meaningId: "untuk mengelola" },
          { word: "client communication", reading: "klai-ent ke-myu-ni-kei-shen", meaningId: "komunikasi klien" },
        ],
      },
      {
        target: "Could you tell me more about the team culture here?",
        phonetic: "Kud yu tel mi mor e-baut dhe tim kal-cher hir?",
        translation: "Bolehkah Anda ceritakan lebih lanjut tentang budaya tim di sini?",
        intent: "Latihan 3 · Ajukan pertanyaan balik",
        wordBreakdown: [
          { word: "Could you", reading: "kud yu", meaningId: "Bolehkah Anda" },
          { word: "tell me more", reading: "tel mi mor", meaningId: "menceritakan lebih banyak kepada saya" },
          { word: "about", reading: "e-baut", meaningId: "tentang" },
          { word: "the team culture", reading: "dhe tim kal-cher", meaningId: "budaya kerja tim" },
          { word: "here?", reading: "hir", meaningId: "di sini?" },
        ],
      },
    ],
    starterVocabulary: [
      {
        term: "Thank you for having me",
        readingOrPhonetic: "thengk yu for he-ving mi",
        translation: "Terima kasih sudah mengundang/meluangkan waktu untuk saya",
        exampleSentence: "Thank you for having me at the interview today.",
        partOfSpeech: "Phrase",
      },
      {
        term: "Responsible for (+ Verb-ing)",
        readingOrPhonetic: "ri-spon-si-bel for",
        translation: "Bertanggung jawab atas... (diikuti kata benda atau Verb-ing)",
        exampleSentence: "I am responsible for leading the design team.",
        partOfSpeech: "Grammar Pattern",
      },
      {
        term: "Previous experience",
        readingOrPhonetic: "pri-vi-es ik-spi-ri-ens",
        translation: "Pengalaman sebelumnya",
        exampleSentence: "My previous experience helped me adapt quickly.",
        partOfSpeech: "Noun",
      },
    ],
    motifType: "studio",
  },
  {
    id: "tokyo-izakaya",
    title: "Bahasa Jepang Dasar: Memesan Makanan di Izakaya Tokyo",
    language: "Japanese",
    languageCode: "ja-JP",
    defaultCefr: "A1 Beginner",
    cityAndLocation: "Tokyo · Shibuya-ku",
    partnerName: "Kenji Takahashi",
    partnerRole: "Master Chef & Pelatih Bahasa Jepang",
    defaultVoice: "Zephyr",
    settingDescription:
      "Anda duduk di meja kayu izakaya di Tokyo. Chef Kenji akan menuntun Anda dari dasar: meminta Anda mengulangi sapaan dan cara memesan makanan dalam Bahasa Jepang serta mengoreksi partikel atau pilihan kata yang kurang tepat.",
    culturalNote:
      "Di Jepang, gunakan 'Onegaishimasu' (tolong/mohon) saat memesan makanan, bukan hanya menyebut nama makanannya saja.",
    openingCoachGuideId:
      "Mulai dari dasar! Dengarkan Chef Kenji, pelajari arti per kata Bahasa Indonesianya, lalu ulangi kalimat pesanan pertama.",
    openingLineTarget:
      "いらっしゃいませ！まずは私の言葉を繰り返してください：「お水を一つお願いします」",
    openingLinePhonetic:
      "Irasshaimase! Mazu wa watashi no kotoba o kurikaeshite kudasai: 'Omizu o hitotsu onegaishimasu'",
    openingLineTranslation:
      "Selamat datang! Pertama-tama, tolong ulangi kata-kata saya: 'Tolong air putihnya satu'",
    openingWordBreakdown: [
      { word: "いらっしゃいませ", reading: "irasshaimase", meaningId: "Selamat datang (di toko/restoran)" },
      { word: "まずは", reading: "mazu wa", meaningId: "Pertama-tama" },
      { word: "私の言葉を", reading: "watashi no kotoba o", meaningId: "kata-kata saya" },
      { word: "繰り返してください", reading: "kurikaeshite kudasai", meaningId: "tolong ulangi" },
      { word: "お水を", reading: "omizu o", meaningId: "air putih (objek)" },
      { word: "一つ", reading: "hitotsu", meaningId: "satu buah/gelas" },
      { word: "お願いします", reading: "onegaishimasu", meaningId: "tolong / mohon (saat memesan)" },
    ],
    repeatDrillSteps: [
      {
        stepNumber: 1,
        stageLabel: "Tahap 1 · Ulangi Cara Memesan Minuman",
        coachInstructionId:
          "Ulangi kalimat dasar memesan satu gelas air putih dengan sopan.",
        targetPhrase: "お水を一つお願いします。",
        phonetic: "Omizu o hitotsu onegaishimasu.",
        translationId: "Tolong air putihnya satu gelas.",
        wordBreakdown: [
          { word: "お水", reading: "omizu", meaningId: "air putih (sopan)" },
          { word: "を", reading: "o", meaningId: "partikel penanda objek" },
          { word: "一つ", reading: "hitotsu", meaningId: "satu (satuan umum)" },
          { word: "お願いします", reading: "onegaishimasu", meaningId: "tolong / saya pesan ini" },
        ],
      },
      {
        stepNumber: 2,
        stageLabel: "Tahap 2 · Ulangi Menanyakan Menu Rekomendasi",
        coachInstructionId:
          "Ulangi kalimat untuk bertanya apa menu rekomendasi hari ini.",
        targetPhrase: "今日のおすすめは何ですか？",
        phonetic: "Kyō no osusume wa nan desu ka?",
        translationId: "Apa menu rekomendasi hari ini?",
        wordBreakdown: [
          { word: "今日", reading: "kyō", meaningId: "hari ini" },
          { word: "の", reading: "no", meaningId: "partikel kepemilikan (dari)" },
          { word: "おすすめ", reading: "osusume", meaningId: "rekomendasi" },
          { word: "は", reading: "wa", meaningId: "partikel topik" },
          { word: "何", reading: "nan", meaningId: "apa" },
          { word: "ですか？", reading: "desu ka?", meaningId: "apakah? (kalimat tanya sopan)" },
        ],
      },
      {
        stepNumber: 3,
        stageLabel: "Tahap 3 · Ulangi Meminta Tagihan (Bill)",
        coachInstructionId:
          "Ulangi kalimat sopan saat ingin membayar di kasir.",
        targetPhrase: "すみません、お会計をお願いします。",
        phonetic: "Sumimasen, okaikei o onegaishimasu.",
        translationId: "Permisi, tolong minta tagihannya (bill).",
        wordBreakdown: [
          { word: "すみません", reading: "sumimasen", meaningId: "permisi / maaf" },
          { word: "お会計", reading: "okaikei", meaningId: "perhitungan tagihan / bill" },
          { word: "を", reading: "o", meaningId: "partikel objek" },
          { word: "お願いします", reading: "onegaishimasu", meaningId: "tolong / mohon" },
        ],
      },
    ],
    milestones: [
      "Mengulangi kalimat memesan minuman dengan 'Onegaishimasu'",
      "Menanyakan menu rekomendasi hari ini ('Kyō no osusume wa nan desu ka?')",
      "Meminta bon/tagihan dengan kata 'Okaikei o onegaishimasu'",
    ],
    suggestedPrompts: [
      {
        target: "お水を一つお願いします。今日のおすすめは何ですか？",
        phonetic: "Omizu o hitotsu onegaishimasu. Kyō no osusume wa nan desu ka?",
        translation: "Tolong air putih satu. Apa menu rekomendasi hari ini?",
        intent: "Latihan 1 · Pesan minum & tanya rekomendasi",
        wordBreakdown: [
          { word: "お水を", reading: "omizu o", meaningId: "air putih" },
          { word: "一つ", reading: "hitotsu", meaningId: "satu" },
          { word: "お願いします", reading: "onegaishimasu", meaningId: "tolong" },
          { word: "今日の", reading: "kyō no", meaningId: "hari ini punya" },
          { word: "おすすめは", reading: "osusume wa", meaningId: "rekomendasinya" },
          { word: "何ですか？", reading: "nan desu ka", meaningId: "apa?" },
        ],
      },
      {
        target: "焼き鳥を二つください。とても美味しそうですね！",
        phonetic: "Yakitori o futatsu kudasai. Totemo oishisō desu ne!",
        translation: "Tolong sate ayam (yakitori) dua porsi. Kelihatannya sangat lezat ya!",
        intent: "Latihan 2 · Pesan yakitori & memuji",
        wordBreakdown: [
          { word: "焼き鳥を", reading: "yakitori o", meaningId: "sate ayam Jepang" },
          { word: "二つ", reading: "futatsu", meaningId: "dua buah/porsi" },
          { word: "ください", reading: "kudasai", meaningId: "tolong berikan" },
          { word: "とても", reading: "totemo", meaningId: "sangat" },
          { word: "美味しそう", reading: "oishisō", meaningId: "terlihat enak" },
          { word: "ですね", reading: "desu ne", meaningId: "ya kan!" },
        ],
      },
      {
        target: "ごちそうさまでした。お会計をお願いします。",
        phonetic: "Gochisōsama deshita. Okaikei o onegaishimasu.",
        translation: "Terima kasih atas hidangannya. Tolong minta tagihannya.",
        intent: "Latihan 3 · Selesai makan & minta bill",
        wordBreakdown: [
          { word: "ごちそうさまでした", reading: "gochisōsama deshita", meaningId: "terima kasih atas makanannya" },
          { word: "お会計を", reading: "okaikei o", meaningId: "tagihan/pembayaran" },
          { word: "お願いします", reading: "onegaishimasu", meaningId: "tolong diproses" },
        ],
      },
    ],
    starterVocabulary: [
      {
        term: "お願いします (Onegaishimasu)",
        readingOrPhonetic: "o-ne-gai-shi-ma-su",
        translation: "Tolong / mohon (digunakan saat memesan atau meminta bantuan)",
        exampleSentence: "緑茶を一つお願いします。",
        partOfSpeech: "Expression",
      },
      {
        term: "おすすめ (Osusume)",
        readingOrPhonetic: "o-su-su-me",
        translation: "Rekomendasi / menu andalan",
        exampleSentence: "今日のおすすめは何ですか？",
        partOfSpeech: "Noun",
      },
      {
        term: "お会計 (Okaikei)",
        readingOrPhonetic: "o-kai-kei",
        translation: "Tagihan / pembayaran kasir",
        exampleSentence: "すみません、お会計をお願いします。",
        partOfSpeech: "Noun",
      },
    ],
    motifType: "izakaya",
  },
  {
    id: "seoul-market",
    title: "Bahasa Korea Dasar: Jajan Kuliner Malam di Pasar Gwangjang",
    language: "Korean",
    languageCode: "ko-KR",
    defaultCefr: "A1 Beginner",
    cityAndLocation: "Seoul · Jongno-gu",
    partnerName: "Jiyeon Park",
    partnerRole: "Pemilik Kedai & Pelatih Bahasa Korea",
    defaultVoice: "Kore",
    settingDescription:
      "Anda berada di pasar kuliner Gwangjang, Seoul. Jiyeon mengajak Anda mengulangi sapaan dan cara memesan makanan dalam Bahasa Korea yang sopan (-요 / -yo) serta mengoreksi kata yang kurang pas.",
    culturalNote:
      "Panggil pemilik kedai dengan sopan menggunakan '사장님 (Sajangnim)' dan akhiri kalimat pesanan dengan '주세요 (Juseyo - tolong berikan)'.",
    openingCoachGuideId:
      "Mari belajar Bahasa Korea dari dasar! Tirukan kalimat pertama Jiyeon dan lihat arti per katanya dalam Bahasa Indonesia.",
    openingLineTarget:
      "어서 오세요! 먼저 저를 따라 말해 보세요: 김밥 한 줄 주세요.",
    openingLinePhonetic:
      "Eoseo oseyo! Meonjeo jeoreul ttara malhae boseyo: Gimbap han jul juseyo.",
    openingLineTranslation:
      "Selamat datang! Pertama-tama coba ikuti ucapan saya: Tolong berikan satu gulung gimbap.",
    openingWordBreakdown: [
      { word: "어서 오세요", reading: "eoseo oseyo", meaningId: "Selamat datang" },
      { word: "먼저", reading: "meonjeo", meaningId: "pertama-tama" },
      { word: "저를 따라", reading: "jeoreul ttara", meaningId: "mengikuti saya" },
      { word: "말해 보세요", reading: "malhae boseyo", meaningId: "coba ucapkan" },
      { word: "김밥", reading: "gimbap", meaningId: "nasi gulung rumput laut (gimbap)" },
      { word: "한 줄", reading: "han jul", meaningId: "satu gulung/lonjor" },
      { word: "주세요", reading: "juseyo", meaningId: "tolong berikan" },
    ],
    repeatDrillSteps: [
      {
        stepNumber: 1,
        stageLabel: "Tahap 1 · Ulangi Cara Memesan dengan 'Juseyo'",
        coachInstructionId:
          "Ulangi kalimat dasar untuk memesan satu gulung gimbap.",
        targetPhrase: "사장님, 김밥 한 줄 주세요.",
        phonetic: "Sajangnim, gimbap han jul juseyo.",
        translationId: "Pak/Bu Bos, tolong berikan satu gulung gimbap.",
        wordBreakdown: [
          { word: "사장님", reading: "sajangnim", meaningId: "Pemilik toko / Bos (panggilan sopan)" },
          { word: "김밥", reading: "gimbap", meaningId: "gimbap" },
          { word: "한 줄", reading: "han jul", meaningId: "satu gulung" },
          { word: "주세요", reading: "juseyo", meaningId: "tolong berikan" },
        ],
      },
      {
        stepNumber: 2,
        stageLabel: "Tahap 2 · Ulangi Menanyakan Rasa Pedas",
        coachInstructionId:
          "Ulangi kalimat untuk bertanya apakah makanannya pedas.",
        targetPhrase: "이거 많이 매워요?",
        phonetic: "Igeo mani maewoyo?",
        translationId: "Apakah makanan ini sangat pedas?",
        wordBreakdown: [
          { word: "이거", reading: "igeo", meaningId: "ini (benda/makanan ini)" },
          { word: "많이", reading: "mani", meaningId: "sangat / banyak" },
          { word: "매워요?", reading: "maewoyo?", meaningId: "apakah pedas?" },
        ],
      },
      {
        stepNumber: 3,
        stageLabel: "Tahap 3 · Ulangi Menanyakan Harga",
        coachInstructionId:
          "Ulangi kalimat sopan untuk menanyakan total harga belanjaan.",
        targetPhrase: "정말 맛있어요! 전부 얼마예요?",
        phonetic: "Jeongmal masisseoyo! Jeonbu eolmayeyo?",
        translationId: "Benar-benar enak! Semuanya berapa harganya?",
        wordBreakdown: [
          { word: "정말", reading: "jeongmal", meaningId: "benar-benar / sangat" },
          { word: "맛있어요", reading: "masisseoyo", meaningId: "enak / lezat" },
          { word: "전부", reading: "jeonbu", meaningId: "semuanya / total" },
          { word: "얼마예요?", reading: "eolmayeyo?", meaningId: "berapa harganya?" },
        ],
      },
    ],
    milestones: [
      "Mengulangi pesanan makanan menggunakan kata '주세요 (juseyo)'",
      "Menanyakan apakah saus atau makanannya pedas ('매워요?')",
      "Memuji rasa makanan dan menanyakan harga total ('얼마예요?')",
    ],
    suggestedPrompts: [
      {
        target: "사장님, 여기서 먹고 갈게요. 김밥 한 줄 주세요.",
        phonetic: "Sajangnim, yeogiseo meokgo galgeyo. Gimbap han jul juseyo.",
        translation: "Bu Bos, saya makan di sini. Tolong gimbap satu gulung.",
        intent: "Latihan 1 · Makan di sini & pesan gimbap",
        wordBreakdown: [
          { word: "사장님", reading: "sajangnim", meaningId: "Pak/Bu pemilik kedai" },
          { word: "여기서", reading: "yeogiseo", meaningId: "di sini" },
          { word: "먹고 갈게요", reading: "meokgo galgeyo", meaningId: "akan makan lalu pergi (dine-in)" },
          { word: "김밥 한 줄", reading: "gimbap han jul", meaningId: "satu gulung gimbap" },
          { word: "주세요", reading: "juseyo", meaningId: "tolong berikan" },
        ],
      },
      {
        target: "이 소스는 많이 매워요? 안 매운 걸로 주세요.",
        phonetic: "I soseuneun mani maewoyo? An maeun geollo juseyo.",
        translation: "Apakah saus ini sangat pedas? Tolong berikan yang tidak pedas.",
        intent: "Latihan 2 · Tanya level pedas",
        wordBreakdown: [
          { word: "이 소스는", reading: "i soseuneun", meaningId: "saus ini" },
          { word: "많이", reading: "mani", meaningId: "sangat" },
          { word: "매워요?", reading: "maewoyo?", meaningId: "pedas?" },
          { word: "안 매운 걸로", reading: "an maeun geollo", meaningId: "yang tidak pedas" },
          { word: "주세요", reading: "juseyo", meaningId: "tolong berikan" },
        ],
      },
      {
        target: "정말 맛있어요! 전부 얼마예요?",
        phonetic: "Jeongmal masisseoyo! Jeonbu eolmayeyo?",
        translation: "Sungguh enak! Total semuanya berapa?",
        intent: "Latihan 3 · Puji makanan & tanya harga",
        wordBreakdown: [
          { word: "정말", reading: "jeongmal", meaningId: "sungguh / benar-benar" },
          { word: "맛있어요", reading: "masisseoyo", meaningId: "enak / lezat" },
          { word: "전부", reading: "jeonbu", meaningId: "semuanya" },
          { word: "얼마예요?", reading: "eolmayeyo?", meaningId: "berapa harganya?" },
        ],
      },
    ],
    starterVocabulary: [
      {
        term: "주세요 (Juseyo)",
        readingOrPhonetic: "ju-se-yo",
        translation: "Tolong berikan... (diletakkan setelah nama barang/makanan)",
        exampleSentence: "물 좀 주세요. (Tolong berikan air.)",
        partOfSpeech: "Expression",
      },
      {
        term: "얼마예요? (Eolmayeyo?)",
        readingOrPhonetic: "eol-ma-ye-yo",
        translation: "Berapa harganya?",
        exampleSentence: "이거 얼마예요?",
        partOfSpeech: "Phrase",
      },
      {
        term: "맛있어요 (Masisseoyo)",
        readingOrPhonetic: "ma-si-sseo-yo",
        translation: "Enak / lezat",
        exampleSentence: "김밥이 정말 맛있어요!",
        partOfSpeech: "Adjective",
      },
    ],
    motifType: "market",
  },
  {
    id: "paris-bistro",
    title: "Bahasa Prancis Dasar: Sarapan Kafe & Tiket Kereta di Paris",
    language: "French",
    languageCode: "fr-FR",
    defaultCefr: "A1 Beginner",
    cityAndLocation: "Paris · 10e Arrondissement",
    partnerName: "Camille Moreau",
    partnerRole: "Pelayan Bistro & Pelatih Bahasa Prancis",
    defaultVoice: "Kore",
    settingDescription:
      "Anda duduk di teras kafe Paris. Camille membimbing Anda dari dasar dengan meminta Anda mengulangi sapaan sopan dan kalimat pesanan dalam Bahasa Prancis serta mengoreksi kata yang kurang tepat.",
    culturalNote:
      "Selalu awali percakapan di Prancis dengan 'Bonjour' dan gunakan 'Je voudrais' (Saya ingin - sopan) diikuti 's'il vous plaît'.",
    openingCoachGuideId:
      "Camille akan memandu Anda dari kata dasar Bahasa Prancis. Dengarkan dan ulangi kalimat pertama di bawah.",
    openingLineTarget:
      "Bonjour ! Répétez après moi, s'il vous plaît : Bonjour, je voudrais un café et un croissant, s'il vous plaît.",
    openingLinePhonetic:
      "Bohn-zhoor! Reh-peh-teh ah-preh mwah, seel voo pleh: Bohn-zhoor, zhuh voo-dreh uhn kah-feh eh uhn krwah-sahn, seel voo pleh.",
    openingLineTranslation:
      "Halo/Selamat pagi! Tolong ulangi setelah saya: Selamat pagi, saya ingin memesan satu kopi dan satu croissant, tolong.",
    openingWordBreakdown: [
      { word: "Bonjour", reading: "bohn-zhoor", meaningId: "Selamat pagi / Halo" },
      { word: "Répétez", reading: "reh-peh-teh", meaningId: "Ulangi" },
      { word: "après moi", reading: "ah-preh mwah", meaningId: "setelah saya" },
      { word: "je voudrais", reading: "zhuh voo-dreh", meaningId: "saya ingin (sopan)" },
      { word: "un café", reading: "uhn kah-feh", meaningId: "satu kopi espresso" },
      { word: "et", reading: "eh", meaningId: "dan" },
      { word: "un croissant", reading: "uhn krwah-sahn", meaningId: "satu roti croissant" },
      { word: "s'il vous plaît", reading: "seel voo pleh", meaningId: "tolong / silakan (formal)" },
    ],
    repeatDrillSteps: [
      {
        stepNumber: 1,
        stageLabel: "Tahap 1 · Ulangi Sapaan & Pesanan Dasar",
        coachInstructionId:
          "Ulangi kalimat sopan untuk memesan kopi dan croissant di Paris.",
        targetPhrase: "Bonjour, je voudrais un café et un croissant, s'il vous plaît.",
        phonetic: "Bohn-zhoor, zhuh voo-dreh uhn kah-feh eh uhn krwah-sahn, seel voo pleh.",
        translationId: "Selamat pagi, saya ingin satu kopi dan satu croissant, tolong.",
        wordBreakdown: [
          { word: "Bonjour", reading: "bohn-zhoor", meaningId: "Selamat pagi" },
          { word: "je voudrais", reading: "zhuh voo-dreh", meaningId: "saya ingin (sopan)" },
          { word: "un café", reading: "uhn kah-feh", meaningId: "satu kopi" },
          { word: "et", reading: "eh", meaningId: "dan" },
          { word: "un croissant", reading: "uhn krwah-sahn", meaningId: "satu croissant" },
          { word: "s'il vous plaît", reading: "seel voo pleh", meaningId: "tolong" },
        ],
      },
      {
        stepNumber: 2,
        stageLabel: "Tahap 2 · Ulangi Meminta Tagihan (L'addition)",
        coachInstructionId:
          "Ulangi kalimat untuk meminta bill/tagihan setelah selesai sarapan.",
        targetPhrase: "L'addition, s'il vous plaît. Merci beaucoup !",
        phonetic: "Lah-dee-syohn, seel voo pleh. Mehr-see boh-koo!",
        translationId: "Minta tagihannya, tolong. Terima kasih banyak!",
        wordBreakdown: [
          { word: "L'addition", reading: "lah-dee-syohn", meaningId: "Tagihan / bon makan" },
          { word: "s'il vous plaît", reading: "seel voo pleh", meaningId: "tolong" },
          { word: "Merci", reading: "mehr-see", meaningId: "Terima kasih" },
          { word: "beaucoup", reading: "boh-koo", meaningId: "banyak" },
        ],
      },
    ],
    milestones: [
      "Mengulangi sapaan 'Bonjour' dan memesan dengan 'Je voudrais...'",
      "Menanyakan atau meminta air putih / Wi-Fi dengan sopan",
      "Meminta tagihan menggunakan kata 'L'addition, s'il vous plaît'",
    ],
    suggestedPrompts: [
      {
        target: "Bonjour Camille ! Je voudrais un café et un croissant, s'il vous plaît.",
        phonetic: "Bohn-zhoor Kah-meey! Zhuh voo-dreh uhn kah-feh eh uhn krwah-sahn, seel voo pleh.",
        translation: "Selamat pagi Camille! Saya ingin satu kopi dan satu croissant, tolong.",
        intent: "Latihan 1 · Sapa & pesan sarapan",
        wordBreakdown: [
          { word: "Bonjour", reading: "bohn-zhoor", meaningId: "Selamat pagi" },
          { word: "Je voudrais", reading: "zhuh voo-dreh", meaningId: "Saya ingin (sopan)" },
          { word: "un café", reading: "uhn kah-feh", meaningId: "satu kopi" },
          { word: "et un croissant", reading: "eh uhn krwah-sahn", meaningId: "dan satu croissant" },
          { word: "s'il vous plaît", reading: "seel voo pleh", meaningId: "tolong" },
        ],
      },
      {
        target: "L'addition, s'il vous plaît. Merci beaucoup !",
        phonetic: "Lah-dee-syohn, seel voo pleh. Mehr-see boh-koo!",
        translation: "Tolong tagihannya. Terima kasih banyak!",
        intent: "Latihan 2 · Minta tagihan",
        wordBreakdown: [
          { word: "L'addition", reading: "lah-dee-syohn", meaningId: "Tagihan" },
          { word: "s'il vous plaît", reading: "seel voo pleh", meaningId: "tolong" },
          { word: "Merci beaucoup", reading: "mehr-see boh-koo", meaningId: "Terima kasih banyak" },
        ],
      },
    ],
    starterVocabulary: [
      {
        term: "Je voudrais...",
        readingOrPhonetic: "zhuh voo-dreh",
        translation: "Saya ingin... (bentuk sopan dari 'Je veux')",
        exampleSentence: "Je voudrais un thé chaud, s'il vous plaît.",
        partOfSpeech: "Phrase",
      },
      {
        term: "S'il vous plaît",
        readingOrPhonetic: "seel voo pleh",
        translation: "Tolong / silakan (sopan)",
        exampleSentence: "Un verre d'eau, s'il vous plaît.",
        partOfSpeech: "Expression",
      },
    ],
    motifType: "bistro",
  },
  {
    id: "madrid-apartment",
    title: "Bahasa Spanyol Dasar: Mencari Apartemen & Menyapa di Madrid",
    language: "Spanish",
    languageCode: "es-ES",
    defaultCefr: "A1 Beginner",
    cityAndLocation: "Madrid · Barrio de Malasaña",
    partnerName: "Mateo Serrano",
    partnerRole: "Pemilik Apartemen & Pelatih Bahasa Spanyol",
    defaultVoice: "Puck",
    settingDescription:
      "Anda sedang melihat apartemen di Madrid bersama Mateo. Ia menuntun Anda mengulangi kalimat dasar Bahasa Spanyol dan mengoreksi jika ada pilihan kata atau gender kata benda yang kurang tepat.",
    culturalNote:
      "Dalam Bahasa Spanyol, kata sifat harus menyesuaikan gender kata benda (misal: 'el piso bonito' untuk maskulin, 'la casa bonita' untuk feminin).",
    openingCoachGuideId:
      "Mulai dari dasar bersama Mateo! Dengarkan dan ulangi kalimat pertama Bahasa Spanyol di bawah.",
    openingLineTarget:
      "¡Hola! Bienvenido a Madrid. Primero, repite conmigo por favor: Me gusta mucho este apartamento.",
    openingLinePhonetic:
      "Oh-lah! Byen-beh-nee-doh ah Mah-dreed. Pree-meh-roh, reh-pee-teh kohn-mee-goh por fah-vor: Meh goos-tah moo-choh es-teh ah-par-tah-men-toh.",
    openingLineTranslation:
      "Halo! Selamat datang di Madrid. Pertama, tolong ulangi bersama saya: Saya sangat menyukai apartemen ini.",
    openingWordBreakdown: [
      { word: "¡Hola!", reading: "oh-lah", meaningId: "Halo!" },
      { word: "Bienvenido", reading: "byen-beh-nee-doh", meaningId: "Selamat datang" },
      { word: "Primero", reading: "pree-meh-roh", meaningId: "Pertama-tama" },
      { word: "repite conmigo", reading: "reh-pee-teh kohn-mee-goh", meaningId: "ulangi bersama saya" },
      { word: "por favor", reading: "por fah-vor", meaningId: "tolong" },
      { word: "Me gusta mucho", reading: "meh goos-tah moo-choh", meaningId: "Saya sangat menyukai" },
      { word: "este apartamento", reading: "es-teh ah-par-tah-men-toh", meaningId: "apartemen ini" },
    ],
    repeatDrillSteps: [
      {
        stepNumber: 1,
        stageLabel: "Tahap 1 · Ulangi Ungkapan Menyukai Sesuatu",
        coachInstructionId:
          "Ulangi kalimat dasar menggunakan 'Me gusta' (Saya suka).",
        targetPhrase: "Hola Mateo, me gusta mucho este apartamento.",
        phonetic: "Oh-lah Mah-teh-oh, meh goos-tah moo-choh es-teh ah-par-tah-men-toh.",
        translationId: "Halo Mateo, saya sangat menyukai apartemen ini.",
        wordBreakdown: [
          { word: "Hola", reading: "oh-lah", meaningId: "Halo" },
          { word: "me gusta", reading: "meh goos-tah", meaningId: "saya menyukai" },
          { word: "mucho", reading: "moo-choh", meaningId: "sangat / banyak" },
          { word: "este", reading: "es-teh", meaningId: "ini (maskulin)" },
          { word: "apartamento", reading: "ah-par-tah-men-toh", meaningId: "apartemen" },
        ],
      },
      {
        stepNumber: 2,
        stageLabel: "Tahap 2 · Ulangi Menanyakan Harga Sewa",
        coachInstructionId:
          "Ulangi kalimat untuk menanyakan berapa biaya sewa per bulan.",
        targetPhrase: "¿Cuánto cuesta el alquiler al mes?",
        phonetic: "Kwahn-toh kwes-tah el ahl-kee-lehr ahl mehs?",
        translationId: "Berapa harga sewanya per bulan?",
        wordBreakdown: [
          { word: "¿Cuánto cuesta", reading: "kwahn-toh kwes-tah", meaningId: "Berapa harganya" },
          { word: "el alquiler", reading: "el ahl-kee-lehr", meaningId: "biaya sewa" },
          { word: "al mes?", reading: "ahl mehs", meaningId: "per bulan?" },
        ],
      },
    ],
    milestones: [
      "Mengulangi kalimat 'Me gusta mucho este apartamento'",
      "Menanyakan harga sewa bulanan ('¿Cuánto cuesta el alquiler?')",
      "Menanyakan apakah biaya air dan listrik sudah termasuk",
    ],
    suggestedPrompts: [
      {
        target: "Hola Mateo, me gusta mucho este apartamento. Tiene mucha luz.",
        phonetic: "Oh-lah Mah-teh-oh, meh goos-tah moo-choh es-teh ah-par-tah-men-toh. Tyeh-neh moo-chah loos.",
        translation: "Halo Mateo, saya sangat suka apartemen ini. Cahayanya sangat terang.",
        intent: "Latihan 1 · Ulangi kesan pertama",
        wordBreakdown: [
          { word: "Me gusta mucho", reading: "meh goos-tah moo-choh", meaningId: "Saya sangat suka" },
          { word: "este apartamento", reading: "es-teh ah-par-tah-men-toh", meaningId: "apartemen ini" },
          { word: "Tiene", reading: "tyeh-neh", meaningId: "Memiliki / ada" },
          { word: "mucha luz", reading: "moo-chah loos", meaningId: "banyak cahaya" },
        ],
      },
      {
        target: "¿Cuánto cuesta el alquiler al mes? ¿Incluye el agua?",
        phonetic: "Kwahn-toh kwes-tah el ahl-kee-lehr ahl mehs? Een-kloo-yeh el ah-gwah?",
        translation: "Berapa biaya sewanya per bulan? Apakah sudah termasuk air?",
        intent: "Latihan 2 · Tanya harga sewa",
        wordBreakdown: [
          { word: "¿Cuánto cuesta", reading: "kwahn-toh kwes-tah", meaningId: "Berapa harganya" },
          { word: "el alquiler", reading: "el ahl-kee-lehr", meaningId: "sewa" },
          { word: "al mes?", reading: "ahl mehs", meaningId: "per bulan?" },
          { word: "¿Incluye", reading: "een-kloo-yeh", meaningId: "Apakah termasuk" },
          { word: "el agua?", reading: "el ah-gwah", meaningId: "air?" },
        ],
      },
    ],
    starterVocabulary: [
      {
        term: "Me gusta...",
        readingOrPhonetic: "meh goos-tah",
        translation: "Saya menyukai... (harfiah: itu menyenangkan bagi saya)",
        exampleSentence: "Me gusta mucho la habitación.",
        partOfSpeech: "Phrase",
      },
      {
        term: "¿Cuánto cuesta...?",
        readingOrPhonetic: "kwahn-toh kwes-tah",
        translation: "Berapa harganya...?",
        exampleSentence: "¿Cuánto cuesta este libro?",
        partOfSpeech: "Phrase",
      },
    ],
    motifType: "apartment",
  },
  {
    id: "berlin-studio",
    title: "Bahasa Jerman Dasar: Perkenalan & Diskusi di Studio Berlin",
    language: "German",
    languageCode: "de-DE",
    defaultCefr: "A1 Beginner",
    cityAndLocation: "Berlin · Kreuzberg",
    partnerName: "Lukas Weber",
    partnerRole: "Desainer Produk & Pelatih Bahasa Jerman",
    defaultVoice: "Fenrir",
    settingDescription:
      "Anda bertemu Lukas di studio desain Berlin. Ia memandu Anda mengulangi kalimat dasar Bahasa Jerman mulai dari sapaan hingga menyampaikan pendapat, serta mengoreksi susunan kata (urutan kata kerja).",
    culturalNote:
      "Dalam Bahasa Jerman, kata kerja (verb) pada kalimat berita selalu berada di posisi kedua.",
    openingCoachGuideId:
      "Ikuti panduan Lukas dari dasar! Ulangi kalimat perkenalan Bahasa Jerman di bawah.",
    openingLineTarget:
      "Hallo! Willkommen in Berlin. Bitte sprich mir zuerst nach: Guten Tag, es freut mich sehr!",
    openingLinePhonetic:
      "Ha-lo! Vil-ko-men in Ber-lin. Bi-te shprikh mir tsu-erst nakh: Gu-ten Tak, es froyt mikh zer!",
    openingLineTranslation:
      "Halo! Selamat datang di Berlin. Tolong ulangi ucapan saya terlebih dahulu: Selamat siang, senang sekali bertemu Anda!",
    openingWordBreakdown: [
      { word: "Hallo!", reading: "ha-lo", meaningId: "Halo!" },
      { word: "Willkommen", reading: "vil-ko-men", meaningId: "Selamat datang" },
      { word: "Bitte", reading: "bi-te", meaningId: "Tolong / silakan" },
      { word: "sprich mir nach", reading: "shprikh mir nakh", meaningId: "ulangi ucapan saya" },
      { word: "Guten Tag", reading: "gu-ten tak", meaningId: "Selamat siang" },
      { word: "es freut mich sehr", reading: "es froyt mikh zer", meaningId: "saya sangat senang (bertemu Anda)" },
    ],
    repeatDrillSteps: [
      {
        stepNumber: 1,
        stageLabel: "Tahap 1 · Ulangi Sapaan Perkenalan",
        coachInstructionId:
          "Ulangi sapaan sopan saat baru bertemu rekan kerja di Jerman.",
        targetPhrase: "Guten Tag Lukas, es freut mich sehr!",
        phonetic: "Gu-ten Tak Lu-kas, es froyt mikh zer!",
        translationId: "Selamat siang Lukas, senang sekali bertemu Anda!",
        wordBreakdown: [
          { word: "Guten Tag", reading: "gu-ten tak", meaningId: "Selamat siang" },
          { word: "es freut mich", reading: "es froyt mikh", meaningId: "senang bertemu" },
          { word: "sehr", reading: "zer", meaningId: "sangat / sekali" },
        ],
      },
      {
        stepNumber: 2,
        stageLabel: "Tahap 2 · Ulangi Meminta Bantuan / Penjelasan Pelan",
        coachInstructionId:
          "Ulangi kalimat penting saat ingin lawan bicara berbicara lebih pelan.",
        targetPhrase: "Können Sie bitte etwas langsamer sprechen?",
        phonetic: "Koe-nen Zi bi-te et-vas lang-za-mer shpre-khen?",
        translationId: "Bisakah Anda tolong berbicara sedikit lebih pelan?",
        wordBreakdown: [
          { word: "Können Sie", reading: "koe-nen zi", meaningId: "Bisakah Anda" },
          { word: "bitte", reading: "bi-te", meaningId: "tolong" },
          { word: "etwas langsamer", reading: "et-vas lang-za-mer", meaningId: "sedikit lebih pelan" },
          { word: "sprechen?", reading: "shpre-khen", meaningId: "berbicara?" },
        ],
      },
    ],
    milestones: [
      "Mengulangi sapaan 'Guten Tag, es freut mich sehr!'",
      "Menyampaikan pendapat sederhana menggunakan 'Ich finde...'",
      "Menanyakan jadwal pertemuan berikutnya",
    ],
    suggestedPrompts: [
      {
        target: "Guten Tag Lukas, es freut mich sehr! Das Design sieht super aus.",
        phonetic: "Gu-ten Tak Lu-kas, es froyt mikh zer! Das di-zain zit zu-per aus.",
        translation: "Selamat siang Lukas, senang sekali bertemu! Desainnya terlihat bagus sekali.",
        intent: "Latihan 1 · Sapa & puji desain",
        wordBreakdown: [
          { word: "Guten Tag", reading: "gu-ten tak", meaningId: "Selamat siang" },
          { word: "es freut mich sehr", reading: "es froyt mikh zer", meaningId: "senang sekali bertemu" },
          { word: "Das Design", reading: "das di-zain", meaningId: "Desain itu" },
          { word: "sieht super aus", reading: "zit zu-per aus", meaningId: "terlihat sangat bagus" },
        ],
      },
    ],
    starterVocabulary: [
      {
        term: "Es freut mich",
        readingOrPhonetic: "es froyt mikh",
        translation: "Senang bertemu dengan Anda",
        exampleSentence: "Hallo, ich bin Anna. Es freut mich!",
        partOfSpeech: "Phrase",
      },
    ],
    motifType: "studio",
  },
];
