import type { LocalizedText } from './types.js';

export const monthNames: { english: string[]; amharic: string[]; gregorian: string[] } = {
  english: [
    "Meskerem",
    "Tikimt",
    "Hidar",
    "Tahsas",
    "Tir",
    "Yekatit",
    "Megabit",
    "Miazia",
    "Ginbot",
    "Sene",
    "Hamle",
    "Nehase",
    "Pagume",
  ],
  amharic: [
    "መስከረም",
    "ጥቅምት",
    "ህዳር",
    "ታህሳስ",
    "ጥር",
    "የካቲት",
    "መጋቢት",
    "ሚያዝያ",
    "ግንቦት",
    "ሰኔ",
    "ሀምሌ",
    "ነሐሴ",
    "ጳጉሜ",
  ],
  gregorian: [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ],
};

export const daysOfWeek: { english: string[]; amharic: string[] } = {
  english: [
    "Sunday",
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
  ],
  amharic: ["እሑድ", "ሰኞ", "ማክሰኞ", "ረቡዕ", "ሐሙስ", "ዓርብ", "ቅዳሜ"],
};

export const HolidayTags = {
  PUBLIC: "public",
  RELIGIOUS: "religious",
  CHRISTIAN: "christian",
  MUSLIM: "muslim",
  STATE: "state",
  CULTURAL: "cultural",
  // Commemorated nationally but not a day off (Proclamation No. 1334/2024).
  MEMORIAL: "memorial",
  // A calculated date (from the Islamic calendar) that has not been confirmed
  // against the date Ethiopia actually observed; it may be off by a day.
  ESTIMATED: "estimated",
  // Islamic observances (not holidays): notable days and nights, and period
  // start/end markers such as the start of Ramadan.
  OBSERVANCE: "observance",
  // Voluntary (Sunnah) fast days in Islam.
  SUNNAH_FAST: "sunnah-fast",
  // Optional fasts, kept mainly by monastics and the devout (e.g. Tsome Tsige).
  OPTIONAL: "optional",
  OTHER: "other",
} as const;

export const keyToTewsakMap: Record<string, string> = {
  nineveh: "NINEVEH",
  abiyTsome: "ABIY_TSOME",
  debreZeit: "DEBRE_ZEIT",
  hosanna: "HOSANNA",
  siklet: "SIKLET",
  fasika: "TINSAYE",
  rikbeKahnat: "RIKBE_KAHNAT",
  erget: "ERGET",
  paraclete: "PARACLETE",
  tsomeHawaryat: "TSOME_HAWARYAT",
  tsomeDihnet: "TSOME_DIHENET",
};

export const PERIOD_LABELS: { day: string; night: string } = {
  day: "ጠዋት",
  night: "ማታ",
};

// Renamed from holidayNames and restructured for i18n
export const holidayInfo: Record<string, { name: LocalizedText; description: LocalizedText }> = {
  enkutatash: {
    name: { amharic: "እንቁጣጣሽ", english: "Ethiopian New Year (Enkutatash)" },
    description: {
      amharic: "የኢትዮጵያ አዲስ ዓመት መጀመሪያ፤ የዝናብ ወቅት ማብቃቱን እና ዳግም መታደስን ያመለክታል።",
      english:
        "Marks the start of the Ethiopian year; symbolizes renewal and the end of the rainy season.",
    },
  },
  meskel: {
    name: { amharic: "መስቀል", english: "Finding of the True Cross (Meskel)" },
    description: {
      amharic: "በ4ኛው መቶ ክፍለ ዘመን በንግሥት እሌኒ አማካኝነት የጌታችን መስቀል መገኘቱን ያከብራል።",
      english:
        "Commemorates the discovery of the True Cross by Empress Helena in the 4th century.",
    },
  },
  beherbehereseb: {
    name: {
      amharic: "የብሔር ብሔረሰቦች ቀን",
      english: "Nations, Nationalities, and Peoples' Day",
    },
    description: {
      amharic:
        "የኢትዮጵያ ብሔር ብሔረሰቦችን ልዩነት የሚያከብር፣ እኩል መብታቸውን የሚያረጋግጥ እና በባህልና ቋንቋ አንድነትን የሚያጠናክር በዓል ነው።",
      english:
        "Acknowledges and celebrates the diversity of Ethiopia's ethnic groups, affirming their equal rights and fostering unity.",
    },
  },
  gena: {
    name: { amharic: "ገና", english: "Ethiopian Christmas (Genna)" },
    description: {
      amharic: "የኢየሱስ ክርስቶስን ልደት የሚያከብር የኢትዮጵያ ኦርቶዶክስ ተዋሕዶ ቤተ ክርስቲያን በዓል።",
      english:
        "Ethiopian Orthodox Christmas celebrating the birth of Jesus Christ.",
    },
  },
  timket: {
    name: { amharic: "ጥምቀት", english: "Ethiopian Epiphany (Timket)" },
    description: {
      amharic: "የኢየሱስ ክርስቶስን በዮርዳኖስ ወንዝ መጠመቁን ያከብራል።",
      english: "Commemorates the baptism of Jesus in the Jordan River.",
    },
  },
  martyrsDay: {
    name: { amharic: "የሰማዕታት ቀን", english: "Martyrs' Day" },
    description: {
      amharic: "ለኢትዮጵያ ነፃነትና ክብር ሕይወታቸውን የሠዉ ሰማዕታትን ያስባል።",
      english:
        "Honors those who sacrificed their lives for Ethiopia’s freedom and independence.",
    },
  },
  adwa: {
    name: { amharic: "የአድዋ ድል በዓል", english: "Victory of Adwa" },
    description: {
      amharic: "በ1896 ዓ.ም. ኢትዮጵያ በጣሊያን ቅኝ ገዥዎች ላይ የተቀዳጀችውን ድል ያከብራል።",
      english: "Celebrates Ethiopia’s victory over Italian colonizers in 1896.",
    },
  },
  labour: {
    name: { amharic: "የሰራተኞች ቀን", english: "International Labour Day" },
    description: {
      amharic: "ዓለም አቀፍ የሠራተኞችና የሥራ መብቶች ቀን ነው።",
      english: "A global celebration of workers and labor rights.",
    },
  },
  dergDownfall: {
    name: { amharic: "ደርግ የወደቀበት ቀን", english: "Downfall of the Derg" },
    description: {
      amharic: "የደርግ መንግሥት ግንቦት 20 ቀን 1983 ዓ.ም. መውደቁን ያስታውሳል።",
      english:
        "Marks the fall of the Derg regime on May 28, 1991. A public holiday until Proclamation No. 1334/2024.",
    },
  },
  patriots: {
    name: { amharic: "የአርበኞች ቀን", english: "Patriots' Victory Day" },
    description: {
      amharic: "የጣሊያን ወረራን የተቋቋሙ ኢትዮጵያውያን አርበኞችን ድል ያስባል።",
      english:
        "Honors Ethiopian resistance fighters who defeated Italian occupation.",
    },
  },
  nineveh: {
    name: { amharic: "ጾመ ነነዌ", english: "Fast of Nineveh" },
    description: {
      amharic: "የነነዌ ሰዎች ንስሐ መግባታቸውን የሚያስታውስ የሦስት ቀን ጾም ነው።",
      english:
        "A three-day fast commemorating the repentance of the people of Nineveh.",
    },
  },
  abiyTsome: {
    name: { amharic: "ዐቢይ ጾም", english: "Great Lent" },
    description: {
      amharic: "ከፋሲካ በፊት የሚጾም የ55 ቀናት የጾም ወቅት ነው።",
      english: "The Great Lent, a 55-day fasting period before Easter.",
    },
  },
  debreZeit: {
    name: { amharic: "ደብረ ዘይት", english: "Mid-Lent Sunday" },
    description: {
      amharic: "ኢየሱስ በደብረ ዘይት ተራራ ያስተማረውን ትምህርት የሚያስታውስ የዐቢይ ጾም አጋማሽ እሑድ።",
      english:
        "Mid-Lent Sunday, commemorating Jesus's sermon on the Mount of Olives.",
    },
  },
  hosanna: {
    name: { amharic: "ሆሳዕና", english: "Palm Sunday" },
    description: {
      amharic: "ኢየሱስ በክብር ወደ ኢየሩሳሌም መግባቱን የሚያስታውስ በዓል።",
      english:
        "Palm Sunday, commemorating Jesus's triumphal entry into Jerusalem.",
    },
  },
  siklet: {
    name: { amharic: "ስቅለት", english: "Good Friday" },
    description: {
      amharic: "የኢየሱስ ክርስቶስን ስቅለት የሚያስታውስ ነው።",
      english: "Marks the crucifixion of Jesus Christ.",
    },
  },
  fasika: {
    name: { amharic: "ፋሲካ", english: "Ethiopian Easter" },
    description: {
      amharic:
        "የኢየሱስ ክርስቶስን ከሙታን መነሣት ያከብራል። በኢትዮጵያ ውስጥ ካሉ ክርስቲያናዊ በዓላት አንዱና ዋነኛው ነው።",
      english:
        "Celebrates the resurrection of Jesus Christ. One of the most important Christian holidays in Ethiopia.",
    },
  },
  rikbeKahnat: {
    name: { amharic: "ርክበ ካህናት", english: "Meeting of the Priests" },
    description: {
      amharic: "ከፋሲካ 24 ቀናት በኋላ የሚከበር የካህናት መሰባሰብ በዓል ነው።",
      english: "The Meeting of the Priests, 24 days after Easter.",
    },
  },
  erget: {
    name: { amharic: "ዕርገት", english: "Ascension" },
    description: {
      amharic: "ከፋሲካ 40 ቀናት በኋላ ኢየሱስ ወደ ሰማይ ማረጉን ያከብራል።",
      english: "The Ascension of Jesus into heaven, 40 days after Easter.",
    },
  },
  paraclete: {
    name: { amharic: "ጰራቅሊጦስ", english: "Pentecost" },
    description: {
      amharic: "መንፈስ ቅዱስ በሐዋርያት ላይ መውረዱን የሚያከብር በዓል፣ ከፋሲካ 50 ቀናት በኋላ።",
      english:
        "Pentecost, celebrating the descent of the Holy Spirit upon the Apostles, 50 days after Easter.",
    },
  },
  tsomeHawaryat: {
    name: { amharic: "ጾመ ሐዋርያት", english: "Apostles' Fast" },
    description: {
      amharic: "ከጰራቅሊጦስ ማግስት የሚጀምር የሐዋርያት ጾም ነው።",
      english:
        "The Fast of the Apostles, which begins the day after Pentecost.",
    },
  },
  tsomeDihnet: {
    name: { amharic: "ጾመ ድኅነት", english: "Fast of Salvation" },
    description: {
      amharic: "በየሳምንቱ ረቡዕ እና ዓርብ የሚጾም የድኅነት ጾም ነው።",
      english: "The Fast of Salvation, observed on Wednesdays and Fridays.",
    },
  },
  eidFitr: {
    name: { amharic: "ዒድ አል ፈጥር", english: "Eid al-Fitr" },
    description: {
      amharic: "የረመዳን ጾም ወር መገባደድን የሚያመለክት በዓል።",
      english: "Marks the end of Ramadan, the month of fasting for Muslims.",
    },
  },
  eidAdha: {
    name: { amharic: "ዒድ አል አድሐ", english: "Eid al-Adha" },
    description: {
      amharic: "አብርሃም ለእግዚአብሔር በመታዘዝ ልጁን ለመሠዋት ፈቃደኝነቱን የሚያስታውስ በዓል።",
      english:
        "Commemorates Abraham’s willingness to sacrifice his son as an act of obedience to God.",
    },
  },
  moulid: {
    name: { amharic: "መውሊድ", english: "Birth of the Prophet" },
    description: {
      amharic: "የነቢዩ ሙሐመድን የልደት በዓል ያከብራል።",
      english: "Celebrates the birthday of the Prophet Mohammed.",
    },
  },

  jummah: {
    name: { amharic: "ጁምዓ", english: "Jummah" },
    description: {
      amharic: "ሳምንታዊ የሙስሊሞች የጋራ ስግደት።",
      english: "The weekly Muslim congregational prayer."
    }
  }
};

// Stable keys for holidays to avoid hardcoded strings in user code
export const HolidayNames: Readonly<Record<string, string>> = Object.freeze(
  Object.keys(holidayInfo).reduce((acc: Record<string, string>, key) => {
    acc[key] = key;
    return acc;
  }, {})
);

// Bahire Hasab related constants
export const evangelistNames: { english: Record<number, string>; amharic: Record<number, string> } = {
  english: { 1: "Matthew", 2: "Mark", 3: "Luke", 0: "John" },
  amharic: { 1: "ማቴዎስ", 2: "ማርቆስ", 3: "ሉቃስ", 0: "ዮሐንስ" },
};

export const tewsakMap: Record<string, number> = {
  Sunday: 7,
  Monday: 6,
  Tuesday: 5,
  Wednesday: 4,
  Thursday: 3,
  Friday: 2,
  Saturday: 8,
};

export const movableHolidayTewsak: Record<string, number> = {
  NINEVEH: 0,
  ABIY_TSOME: 14,
  DEBRE_ZEIT: 41,
  HOSANNA: 62,
  SIKLET: 67,
  TINSAYE: 69,
  RIKBE_KAHNAT: 93,
  ERGET: 108,
  PARACLETE: 118,
  TSOME_HAWARYAT: 119,
  TSOME_DIHENET: 121,
};

export const movableHolidays: Record<string, { tags: string[] }> = {
  nineveh: { tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN] },
  abiyTsome: { tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN] },
  debreZeit: { tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN] },
  hosanna: { tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN] },
  siklet: { tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN, HolidayTags.PUBLIC] },
  fasika: {
    tags: [HolidayTags.PUBLIC, HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN],
  },
  rikbeKahnat: { tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN] },
  erget: { tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN] },
  paraclete: { tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN] },
  tsomeHawaryat: { tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN] },
  tsomeDihnet: { tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN] },
  eidFitr: {
    tags: [HolidayTags.PUBLIC, HolidayTags.RELIGIOUS, HolidayTags.MUSLIM],
  },
  eidAdha: {
    tags: [HolidayTags.PUBLIC, HolidayTags.RELIGIOUS, HolidayTags.MUSLIM],
  },
  moulid: {
    tags: [HolidayTags.PUBLIC, HolidayTags.RELIGIOUS, HolidayTags.MUSLIM],
  },
};

// Canonical fasting keys and list to avoid hardcoded strings
export const FastingKeys = {
  ABIY_TSOME: 'ABIY_TSOME',
  TSOME_HAWARYAT: 'TSOME_HAWARYAT',
  TSOME_NEBIYAT: 'TSOME_NEBIYAT',
  NINEVEH: 'NINEVEH',
  FILSETA: 'FILSETA',
  RAMADAN: 'RAMADAN',
  TSOME_DIHENET: 'TSOME_DIHENET',
  GAHAD: 'GAHAD',
  GAHAD_GENNA: 'GAHAD_GENNA',
  TSOME_HIRKAL: 'TSOME_HIRKAL',
  TSOME_ARBA: 'TSOME_ARBA',
  HIMAMAT: 'HIMAMAT',
  TSOME_TSIGE: 'TSOME_TSIGE',
} as const;

// Fasting metadata similar to holidayInfo, with i18n-friendly names and descriptions
export const fastingInfo: Record<string, { name: LocalizedText; description: LocalizedText; tags: string[] }> = {
  ABIY_TSOME: {
    name: { amharic: "ዐቢይ ጾም (ሁዳዴ)", english: "Great Lent (Abiy Tsome)" },
    description: {
      amharic: "ከፋሲካ በፊት የሚጾም 55 ቀናት የጾም ወቅት ነው።",
      english: "A 55-day fasting season observed before Easter in the Ethiopian Orthodox Church.",
    },
    tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN],
  },
  NINEVEH: {
    name: { amharic: "ጾመ ነነዌ", english: "Fast of Nineveh" },
    description: {
      amharic: "የነነዌ ሰዎች ለሰሩት ሐጢያት የእግዚአብሔርን ምህረትና ይቅርታ ለመጠየቅ የፆሙትን ለማስታወስ ነው።",
      english: "A three-day fast commemorating the repentance of the people of Nineveh.",
    },
    tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN],
  },
  TSOME_HAWARYAT: {
    name: { amharic: "ጾመ ሐዋርያት", english: "Apostles' Fast (Tsome Hawaryat)" },
    description: {
      amharic: "ክርስቶስ ከሙታን ተለይቶ ከተነሳ በሃላ ቅዱሳን ሀዋርያት ሰማያዊ ተልእኮ ስለተሰማቸው ከ50ቀን በሃላ በበአለ ጰራቅሊጦስ ማግስት መፆም ጀመሩ።",
      english: "Begins after Pentecost and lasts until Hamle 4 in the Ethiopian calendar.",
    },
    tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN],
  },
  TSOME_NEBIYAT: {
    name: { amharic: "የገና-ፆም (ጾመ ነቢያት)", english: "Fast of the Prophets (Tsome Nebiyat)" },
    description: {
      amharic: "ከህዳር 15 እስከ ገና ዋዜማ (ታሕሳስ 28) ድረስ የሚጠበቅ የቋሚ ጾም ነው።",
      english: "A fixed fast observed from Hidar 15 to the eve of Genna (Tahsas 28, or Tahsas 27 in the year after a leap year).",
    },
    tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN],
  },
  FILSETA: {
    name: { amharic: "ፍልሰታ", english: "Filseta" },
    description: {
      amharic: "ፆመ ፍልሰታ /ከነሐሴ 1 እስከ ነሐሴ 15 ቀን/ የእመቤታችን ዕረፍት፣ ትንሣኤና ዕርገቷ የሚታሰብበት ወቅት ነው፡፡",
      english: "A fixed 15-day fast (Nehase 1-15) before the Feast of the Assumption on Nehase 16, commemorating the Dormition, Resurrection, and Assumption of the Virgin Mary; a season of prayer and intercession.",
    },
    tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN],
  },
  RAMADAN: {
    name: { amharic: "ረመዳን", english: "Ramadan" },
    description: {
      amharic: "ረመዳን በሂጅራ አቆጣጠር ዘጠነኛው ወር እና በሙስሊሞች ዘንድ የጾም፣ ጸሎት ወር ነው",
      english: "The Islamic month of fasting from dawn to sunset; a time of prayer, reflection, and charity.",
    },
    tags: [HolidayTags.RELIGIOUS, HolidayTags.MUSLIM],
  },
  TSOME_DIHENET: {
    name: { amharic: "ጾመ ድኅነት (ረቡእ·ዓርብ)", english: "Fast of Salvation (Wed & Fri)" },
    description: {
      amharic: "ከበአለ ሀምሳ ውጭ በሳምንት ረቡእ እና አርብ የምንፆመው ነው።",
      english: "A fast observed on Wednesdays and Fridays outside of the 50 days after Easter.",
    },
    tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN],
  },
  GAHAD: {
    name: { amharic: "ገሀድ (የጥምቀት ዋዜማ)", english: "Gahad (Eve of Timket)" },
    description: {
      amharic: "የጥምቀት ዋዜማ (ጥር 10) በየዓመቱ የሚጾም ጾም ነው።",
      english: "The eve of Timket (Tir 10), kept as a fast day every year.",
    },
    tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN],
  },
  GAHAD_GENNA: {
    name: { amharic: "ገሀድ (የገና ዋዜማ)", english: "Gahad (Eve of Genna)" },
    description: {
      amharic: "የገና ዋዜማ (ታሕሳስ 28፤ ከዘመነ ሉቃስ በኋላ ባለው ዓመት ታሕሳስ 27) የሚጾም ሲሆን የጾመ ነቢያት የመጨረሻ ቀን ነው።",
      english: "The eve of Genna (Tahsas 28, or Tahsas 27 in the year after a leap year), kept as a fast day every year; it is also the last day of Tsome Nebiyat.",
    },
    tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN],
  },
  TSOME_HIRKAL: {
    name: { amharic: "ጾመ ሕርቃል", english: "Tsome Hirkal (first 8 days of Great Lent)" },
    description: {
      amharic: "የዐቢይ ጾም የመጀመሪያዎቹ 8 ቀናት ናቸው።",
      english: "The first eight days of Great Lent, kept in memory of Emperor Heraclius.",
    },
    tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN],
  },
  TSOME_ARBA: {
    name: { amharic: "ጾመ አርባ", english: "Tsome Arba (the 40 days of Great Lent)" },
    description: {
      amharic: "ከጾመ ሕርቃል ቀጥሎ ያሉት የዐቢይ ጾም 40 ቀናት ናቸው።",
      english: "The forty days of Great Lent after Tsome Hirkal, remembering Christ's forty-day fast.",
    },
    tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN],
  },
  HIMAMAT: {
    name: { amharic: "ሕማማት", english: "Himamat (Holy Week)" },
    description: {
      amharic: "ከሆሳዕና እስከ ቅዳሜ ሥዑር ያሉት የዐቢይ ጾም የመጨረሻዎቹ 7 ቀናት ናቸው።",
      english: "The last seven days of Great Lent, from Hosanna to the Saturday before Fasika.",
    },
    tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN],
  },
  TSOME_TSIGE: {
    name: { amharic: "ጾመ ጽጌ", english: "Tsome Tsige (Fast of Flowers)" },
    description: {
      amharic: "ከመስከረም 26 እስከ ኅዳር 6 በፈቃድ የሚጾም የጽጌ ጾም ነው።",
      english: "An optional fast from Meskerem 26 to Hidar 6, kept mostly by monastics and the devout, remembering the Holy Family's flight to Egypt.",
    },
    tags: [HolidayTags.RELIGIOUS, HolidayTags.CHRISTIAN, HolidayTags.OPTIONAL],
  },
};

/**
 * Islamic holiday dates Ethiopia actually observed (Gregorian, YYYY-MM-DD).
 * They replace the calculated Islamic-calendar date, which can be a day off
 * because the real date depends on moon sighting. Source: python-holidays'
 * confirmed Ethiopian dates (2018-2025), cross-checked with published
 * Ethiopian holiday lists.
 */
export const confirmedIslamicHolidays: Readonly<Record<string, readonly string[]>> = Object.freeze({
  eidFitr: [
    '2018-06-15', '2019-06-04', '2020-05-24', '2021-05-13',
    '2022-05-02', '2023-04-21', '2024-04-10', '2025-03-30',
  ],
  eidAdha: [
    '2018-08-22', '2019-08-11', '2020-07-31', '2021-07-20',
    '2022-07-09', '2023-06-28', '2024-06-16', '2025-06-06',
  ],
  moulid: [
    '2018-11-21', '2019-11-10', '2020-10-29', '2021-10-18',
    '2022-10-08', '2023-09-27', '2024-09-15', '2025-09-05',
  ],
});

/** Names and descriptions of the Islamic observances shown in Muslim mode (see getIslamicObservances). */
export const islamicObservanceInfo: Record<string, { name: LocalizedText; description: LocalizedText }> = {
  islamicNewYear: {
    name: { amharic: "የሂጅራ አዲስ ዓመት", english: "Islamic New Year" },
    description: {
      amharic: "የሂጅራ ዓመት መጀመሪያ (ሙሐረም 1)።",
      english: "The first day of the Hijri year (1 Muharram).",
    },
  },
  tasua: {
    name: { amharic: "ታሱዓ", english: "Tasu'a" },
    description: {
      amharic: "ሙሐረም 9፤ ከዓሹራ ጋር የሚጾም የሱና ጾም።",
      english: "The 9th of Muharram, a Sunnah fast kept together with Ashura.",
    },
  },
  ashura: {
    name: { amharic: "ዓሹራ", english: "Ashura" },
    description: {
      amharic: "ሙሐረም 10፤ የሱና ጾም ቀን።",
      english: "The 10th of Muharram, a recommended (Sunnah) fast day.",
    },
  },
  israMiraj: {
    name: { amharic: "ኢስራእ ወል ሚዕራጅ", english: "Isra and Mi'raj" },
    description: {
      amharic: "ረጀብ 27፤ የነቢዩ ሙሐመድ የሌሊት ጉዞ እና ዕርገት የሚታሰብበት ሌሊት።",
      english: "The night of 27 Rajab, remembering the Prophet's night journey and ascension. Observed from the evening before.",
    },
  },
  midShaban: {
    name: { amharic: "የሻዕባን አጋማሽ ሌሊት", english: "Mid-Sha'ban" },
    description: {
      amharic: "የሻዕባን 15 ሌሊት (ለይለቱል በራኣ)።",
      english: "The night of 15 Sha'ban (Laylat al-Bara'ah). Observed from the evening before.",
    },
  },
  ramadanStart: {
    name: { amharic: "የረመዳን ጾም መጀመሪያ", english: "Ramadan begins" },
    description: {
      amharic: "የረመዳን ወር የመጀመሪያ የጾም ቀን።",
      english: "The first day of fasting in the month of Ramadan.",
    },
  },
  laylatAlQadr: {
    name: { amharic: "ለይለቱል ቀድር", english: "Laylat al-Qadr" },
    description: {
      amharic: "የረመዳን 27 ሌሊት (የቀድር ሌሊት)።",
      english: "The Night of Power, commonly observed on the night of 27 Ramadan (from the evening before).",
    },
  },
  ramadanEnd: {
    name: { amharic: "የረመዳን ጾም መጨረሻ", english: "Ramadan ends" },
    description: {
      amharic: "የረመዳን የመጨረሻ የጾም ቀን፤ በማግስቱ ዒድ አል ፈጥር ነው።",
      english: "The last day of fasting in Ramadan; Eid al-Fitr is the next day.",
    },
  },
  shawwalSixStart: {
    name: { amharic: "የሸዋል ስድስት ቀናት ጾም መጀመሪያ", english: "Six days of Shawwal begin" },
    description: {
      amharic: "ከዒድ አል ፈጥር በኋላ የሚጾሙ ስድስት የሱና ቀናት (በወሩ ውስጥ በማንኛውም ቀን መጾም ይቻላል)።",
      english: "Six Sunnah fast days after Eid al-Fitr; shown from the day after Eid, though they may be kept on any days of Shawwal.",
    },
  },
  shawwalSixEnd: {
    name: { amharic: "የሸዋል ስድስት ቀናት ጾም መጨረሻ", english: "Six days of Shawwal end" },
    description: {
      amharic: "የሸዋል ስድስት የሱና ጾም ቀናት መጨረሻ።",
      english: "The last of the six Sunnah fast days after Eid al-Fitr, when kept straight after Eid.",
    },
  },
  dhulHijjahStart: {
    name: { amharic: "የዙልሒጃ አሥሩ ቀናት መጀመሪያ", english: "First ten days of Dhul Hijjah begin" },
    description: {
      amharic: "የዙልሒጃ የመጀመሪያዎቹ አሥር ቀናት መጀመሪያ፤ ከ1 እስከ 9 መጾም ይወደዳል።",
      english: "The start of the first ten days of Dhul Hijjah; fasting days 1-9 is recommended.",
    },
  },
  dhulHijjahEnd: {
    name: { amharic: "የዙልሒጃ አሥሩ ቀናት መጨረሻ", english: "First ten days of Dhul Hijjah end" },
    description: {
      amharic: "የዙልሒጃ አሥሩ ቀናት መጨረሻ (ዒድ አል አድሐ)።",
      english: "The tenth day of Dhul Hijjah, Eid al-Adha.",
    },
  },
  arafah: {
    name: { amharic: "የዓረፋ ቀን", english: "Day of Arafah" },
    description: {
      amharic: "ዙልሒጃ 9፤ ከዒድ አል አድሐ በፊት ያለው ቀን፤ የሱና ጾም ቀን።",
      english: "The 9th of Dhul Hijjah, the day before Eid al-Adha; a recommended fast for those not on Hajj.",
    },
  },
  ayyamAlBid: {
    name: { amharic: "አያሙል ቢድ", english: "Ayyam al-Bid (White Days)" },
    description: {
      amharic: "የእያንዳንዱ የሂጅራ ወር 13ኛ፣ 14ኛ እና 15ኛ ቀናት የሱና ጾም።",
      english: "The 13th, 14th and 15th of each Hijri month, recommended (Sunnah) fast days.",
    },
  },
  mondayThursdayFast: {
    name: { amharic: "የሰኞ እና የሐሙስ ጾም", english: "Monday and Thursday fast" },
    description: {
      amharic: "ሰኞ እና ሐሙስ የሚጾም የሱና ጾም።",
      english: "A recommended (Sunnah) fast on Mondays and Thursdays.",
    },
  },
};
