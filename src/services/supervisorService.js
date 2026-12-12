/**
 * Supervisor Service
 * Fetches, filters, and resolves supervisor mappings per sub-office (e.g. ILIGAN SET A/B from stl-ldn-api.com).
 */
import { proxyFetch } from './proxyClient.js';

// ─── ILIGAN SET B ────────────────────────────────────────────────────────────
export const ILIGAN_ALLOWED_SUPERVISORS = [
  "jasonmabini@gfldn",
  "jessentpizon@gfldn",
  "jacksonslimpangog@gfldn",
  "rielmpizon@gfldn",
  "ianjohnmbalala@gfldn",
  "ivankennethg.agcopra@gfldn",
  "coor@gfldn"
];

// ─── ILIGAN SET A ────────────────────────────────────────────────────────────
// Whitelist of authorized ILIGAN SET A supervisors (from ?id=5 and ?id=8)
export const ILIGAN_SET_A_ALLOWED_SUPERVISORS = [
  // From supervisor?id=8
  "edmondgonzaga@gfldn",
  "steverodriguez@gfldn",
  // From supervisor?id=5
  "camilojayminoza@gfldn",
  "cristianagaton@gfldn",
  "clintdarylbalansag@gfldn",
  "edgardocainglesjr@gfldn",
  "jasonamen@gfldn",
  "erluarboladura@gfldn",
  "frexyniesbacalso@gfldn",
  "hectorcandole@gfldn",
  "isaganipaculba@gfldn",
  "jesustitodonato@gfldn",
  "jetmichaeldonato@gfldn",
  "joelordona@gfldn",
  "junriemorales@gfldn",
  "patrickchiong@gfldn",
  "johnstephgorres@gfldn",
  "arnoldabitona@gfldn",
  "navexyrilhotilla@gfldn",
  "regiemorales@gfldn",
  "marlontautoan@gfldn",
  "annesumile@gfldn",
  "mubaraktomanor@gfldn",
  "amirodingmaba@gfldn"
];

// ─── LALA OFFICE (id=2) ──────────────────────────────────────────────────────
export const LALA_OFFICE_ALLOWED_SUPERVISORS = [
  "archiefernandez@gfldn",
  "melvinlimbaga@gfldn",
  "noelordonez@gfldn",
  "jasongaudiano@gfldn",
  "jetpepito@gfldn",
  "roelluab@gfldn",
  "alindaalingan@gfldn",
  "odencampong@gfldn",
  "alancaralos@gfldn",
  "jovanfernandez@gfldn",
  "marjohndelacerna@gfldn",
  "rutherdelacerna@gfldn",
  "andyvicabias@gfldn",
  "jeffreybaguio@gfldn",
  "daveasidor@gfldn",
  "nadermasauna@gfldn",
  "faisalmacabato@gfldn",
  "froilanbuhisan@gfldn",
  "jamesmarlonlucot@gfldn",
  "jovenillodayle@gfldn",
  "dextheralandroque@gfldn",
  "labador@gfldn",
  "honeyclearlumantas@gfldn",
  "kissiemontero@gfldn"
];
// ─── BALOI OFFICE (id=6) ─────────────────────────────────────────────────────
export const BALOI_OFFICE_ALLOWED_SUPERVISORS = [
  "jaysalac@gfldn",
  "mapantasmala@gfldn",
  "alisamagondacan@gfldn",
  "acmadpalo@gfldn",
  "fatimamarieobillos@gfldn",
  "ivankennethagcopra@gfldn",
  "agentsundercoor@gfldn",
  "ianjohnbalala@gfldn",
  "rielpizon@gfldn",
  "jacksonlimpangog@gfldn"
];

// ─── LANDASAN OFFICE ─────────────────────────────────────────────────────────
export const LANDASAN_ALLOWED_SUPERVISORS = [
  "parang-spvr-nelson"
];

/**
 * Checks if a supervisor belongs to LANDASAN OFFICE.
 * Strictly allows only supervisor PARANG-SPVR-NELSON.
 * @param {string|Object} itemOrKey
 * @returns {boolean}
 */
export function isLandasanOfficeAllowedSupervisor(itemOrKey) {
  if (!itemOrKey) return false;

  const candidates = typeof itemOrKey === 'object'
    ? [
      itemOrKey.supervisor,
      itemOrKey.username,
      itemOrKey.user,
      itemOrKey.supervisor_name,
      itemOrKey.supervisorName,
      itemOrKey.spvr
    ].filter(Boolean).map(s => String(s).toLowerCase().trim())
    : [String(itemOrKey).toLowerCase().trim()];

  return candidates.some(clean => {
    return LANDASAN_ALLOWED_SUPERVISORS.some(allowed => {
      const a = allowed.toLowerCase();
      const prefix = a.split('@')[0];
      return clean === a ||
        clean === prefix ||
        clean.startsWith(prefix) ||
        clean.includes('parang-spvr-nelson') ||
        clean.includes('spvr-nelson') ||
        (clean.includes('nelson') && clean.includes('parang')) ||
        clean === 'nelson';
    });
  });
}

// ─── PARANG SUB OFFICE ───────────────────────────────────────────────────────
export const PARANG_ALLOWED_SUPERVISORS = [
  "parang-spvr-rodelito",
  "parang-spvr-reymark",
  "parang-spvr-jonathan"
];

/**
 * Checks if a supervisor belongs to PARANG SUB OFFICE.
 * Strictly allows only supervisors PARANG-SPVR-RODELITO, PARANG-SPVR-REYMARK, PARANG-SPVR-JONATHAN.
 * @param {string|Object} itemOrKey
 * @returns {boolean}
 */
export function isParangOfficeAllowedSupervisor(itemOrKey) {
  if (!itemOrKey) return false;

  const candidates = typeof itemOrKey === 'object'
    ? [
      itemOrKey.supervisor,
      itemOrKey.username,
      itemOrKey.user,
      itemOrKey.supervisor_name,
      itemOrKey.supervisorName,
      itemOrKey.spvr
    ].filter(Boolean).map(s => String(s).toLowerCase().trim())
    : [String(itemOrKey).toLowerCase().trim()];

  return candidates.some(clean => {
    return PARANG_ALLOWED_SUPERVISORS.some(allowed => {
      const a = allowed.toLowerCase();
      const prefix = a.split('@')[0];
      const namePart = prefix.replace(/^parang-spvr-/, '').replace(/^spvr-/, '');
      return clean === a ||
        clean === prefix ||
        clean.startsWith(prefix) ||
        clean.includes(prefix) ||
        clean.includes(`spvr-${namePart}`) ||
        (clean.includes(namePart) && clean.includes('parang')) ||
        clean === namePart;
    });
  });
}

// ─── N-KABUNTALAN SUB OFFICE ─────────────────────────────────────────────────
export const NKABUNTALAN_ALLOWED_SUPERVISORS = [
  "nkabuntalan-spvr-rowel"
];

/**
 * Checks if a supervisor belongs to N-KABUNTALAN SUB OFFICE.
 * Strictly allows only supervisor NKABUNTALAN-SPVR-ROWEL.
 * @param {string|Object} itemOrKey
 * @returns {boolean}
 */
export function isNKabuntalanOfficeAllowedSupervisor(itemOrKey) {
  if (!itemOrKey) return false;

  const candidates = typeof itemOrKey === 'object'
    ? [
      itemOrKey.supervisor,
      itemOrKey.username,
      itemOrKey.user,
      itemOrKey.supervisor_name,
      itemOrKey.supervisorName,
      itemOrKey.spvr
    ].filter(Boolean).map(s => String(s).toLowerCase().trim())
    : [String(itemOrKey).toLowerCase().trim()];

  return candidates.some(clean => {
    return NKABUNTALAN_ALLOWED_SUPERVISORS.some(allowed => {
      const a = allowed.toLowerCase();
      const prefix = a.split('@')[0];
      return clean === a ||
        clean === prefix ||
        clean.startsWith(prefix) ||
        clean.includes('nkabuntalan-spvr-rowel') ||
        clean.includes('n-kabuntalan-spvr-rowel') ||
        clean.includes('spvr-rowel') ||
        (clean.includes('rowel') && (clean.includes('kabuntalan') || clean.includes('nkabuntalan') || clean.includes('n-kabuntalan'))) ||
        clean === 'rowel';
    });
  });
}

// ─── NORTH UPI SUB OFFICE ────────────────────────────────────────────────────
export const NORTH_UPI_ALLOWED_SUPERVISORS = [
  "upi-spvr-joevert",
  "upi-spvr-livelo",
  "upi-spvr-armando",
  "upi-spvr-wilboren",
  "upi-spvr-pasawiran",
  "dbs-spvr-kinimi-ago",
  "dbs-spvr-ago",
  "upi-spvr-mosher/bai",
  "upi-spvr-mosher-bai",
  "upi-spvr-mosher",
  "upi-spvr-ken",
  "upi-spvr-galinato",
  "upi-spvr-cedric"
];

/**
 * Checks if a supervisor belongs to NORTH UPI SUB OFFICE.
 * Strictly allows only North Upi supervisors (Joevert, Livelo, Armando, Wilboren, Pasawiran, Kinimi-Ago, Ago, Mosher/Bai, Ken, Galinato, Cedric).
 * @param {string|Object} itemOrKey
 * @returns {boolean}
 */
export function isNorthUpiOfficeAllowedSupervisor(itemOrKey) {
  if (!itemOrKey) return false;

  const candidates = typeof itemOrKey === 'object'
    ? [
      itemOrKey.supervisor,
      itemOrKey.username,
      itemOrKey.user,
      itemOrKey.supervisor_name,
      itemOrKey.supervisorName,
      itemOrKey.spvr
    ].filter(Boolean).map(s => String(s).toLowerCase().trim())
    : [String(itemOrKey).toLowerCase().trim()];

  return candidates.some(clean => {
    return NORTH_UPI_ALLOWED_SUPERVISORS.some(allowed => {
      const a = allowed.toLowerCase();
      const prefix = a.split('@')[0];
      const namePart = prefix.replace(/^upi-spvr-/, '').replace(/^dbs-spvr-/, '').replace(/^spvr-/, '');
      return clean === a ||
        clean === prefix ||
        clean.startsWith(prefix) ||
        clean.includes(prefix) ||
        clean.includes(`spvr-${namePart}`) ||
        (clean.includes(namePart) && (clean.includes('upi') || clean.includes('dbs'))) ||
        clean === namePart;
    });
  });
}

// ─── SOUTH UPI SUB OFFICE ────────────────────────────────────────────────────
export const SOUTH_UPI_ALLOWED_SUPERVISORS = [
  "upi-spvr-guiamad",
  "southupi-spvr-asrap",
  "spvr-valdez-southupi",
  "southupi-spvr-lu",
  "southupi-spvr-roland",
  "southupi-spvr-mark",
  "southupi-spvr-rommel"
];

/**
 * Checks if a supervisor belongs to SOUTH UPI SUB OFFICE.
 * Strictly allows only South Upi supervisors (Guiamad, Asrap, Valdez, Lu, Roland, Mark, Rommel).
 * @param {string|Object} itemOrKey
 * @returns {boolean}
 */
export function isSouthUpiOfficeAllowedSupervisor(itemOrKey) {
  if (!itemOrKey) return false;

  const candidates = typeof itemOrKey === 'object'
    ? [
      itemOrKey.supervisor,
      itemOrKey.username,
      itemOrKey.user,
      itemOrKey.supervisor_name,
      itemOrKey.supervisorName,
      itemOrKey.spvr
    ].filter(Boolean).map(s => String(s).toLowerCase().trim())
    : [String(itemOrKey).toLowerCase().trim()];

  return candidates.some(clean => {
    return SOUTH_UPI_ALLOWED_SUPERVISORS.some(allowed => {
      const a = allowed.toLowerCase();
      const prefix = a.split('@')[0];
      const namePart = prefix
        .replace(/^southupi-spvr-/, '')
        .replace(/^upi-spvr-/, '')
        .replace(/^spvr-/, '')
        .replace(/-southupi$/, '');
      return clean === a ||
        clean === prefix ||
        clean.startsWith(prefix) ||
        clean.includes(prefix) ||
        clean.includes(`spvr-${namePart}`) ||
        (clean.includes(namePart) && (clean.includes('upi') || clean.includes('south'))) ||
        clean === namePart;
    });
  });
}

// ─── DOS/AWANG OFFICE ────────────────────────────────────────────────────────
export const DOS_AWANG_ALLOWED_SUPERVISORS = [
  "dos/awang-spvr-ramsie",
  "dos-awang-spvr-ramsie",
  "dos/awang-spvr-norodin",
  "dos-awang-spvr-norodin",
  "dos/awang-spvr-jonny",
  "dos-awang-spvr-jonny",
  "dos/awang-spvr-marlon",
  "dos-awang-spvr-marlon",
  "dos/awang-spvr-harif",
  "dos-awang-spvr-harif"
];

/**
 * Checks if a supervisor belongs to DOS/AWANG OFFICE.
 * Strictly allows only Dos/Awang supervisors:
 * DOS/AWANG-SPVR-RAMSIE, DOS/AWANG-SPVR-NORODIN, DOS/AWANG-SPVR-JONNY, DOS/AWANG-SPVR-MARLON, DOS/AWANG-SPVR-HARIF.
 * @param {string|Object} itemOrKey
 * @returns {boolean}
 */
export function isDosAwangOfficeAllowedSupervisor(itemOrKey) {
  if (!itemOrKey) return false;

  const candidates = typeof itemOrKey === 'object'
    ? [
      itemOrKey.supervisor,
      itemOrKey.username,
      itemOrKey.user,
      itemOrKey.supervisor_name,
      itemOrKey.supervisorName,
      itemOrKey.spvr
    ].filter(Boolean).map(s => String(s).toLowerCase().trim())
    : [String(itemOrKey).toLowerCase().trim()];

  return candidates.some(clean => {
    // Prevent collision with Baloi/Iligan supervisors (Marlon Tautoan, James Marlon Lucot)
    if (clean.includes('tautoan') || clean.includes('lucot')) return false;

    return DOS_AWANG_ALLOWED_SUPERVISORS.some(allowed => {
      const a = allowed.toLowerCase();
      const prefix = a.split('@')[0];
      const namePart = prefix
        .replace(/^dos\/awang-spvr-/, '')
        .replace(/^dos-awang-spvr-/, '')
        .replace(/^awang-spvr-/, '')
        .replace(/^spvr-/, '');
      return clean === a ||
        clean === prefix ||
        clean.startsWith(prefix) ||
        clean.includes(prefix) ||
        clean.includes(`spvr-${namePart}`) ||
        (clean.includes(namePart) && (clean.includes('awang') || clean.includes('dos'))) ||
        clean === namePart ||
        (namePart === 'jonny' && (clean === 'johnny' || clean.includes('spvr-johnny')));
    });
  });
}

// ─── MAGSUR OFFICE ───────────────────────────────────────────────────────────
export const MAGSUR_ALLOWED_SUPERVISORS = [
  "ampatuan-spvr-bai",
  "ampatuan-spvr-utto",
  "ampatuan-spvr-teddy",
  "datupiang-spvr-pots3",
  "das-spvr-brito",
  "ampatuan-spvr-kauran",
  "das-spvr-jerao",
  "das-spvr-jerao-2",
  "ampatuan-spvr-kapinpilan",
  "datupiang-spvr-pots",
  "shariffaguak-spvr-nasrin",
  "paglas-spvr-castaños",
  "paglas-spvr-castanos",
  "dos-spvr-albaser",
  "paglas-spvr-madidis",
  "paglas-spvr-suit",
  "datuhoffer-spvr-limpongo",
  "montawal-spvr-pots",
  "pagalungan-spvr-pots",
  "shariffaguak-spvr-resty",
  "shariffaguak-spvr-mike",
  "shariffaguak-spvr-madz",
  "shariffaguak-spvr-bai",
  "dalican-spvr-guiaman",
  "das-spvr-utto",
  "paglas-spvr-salbo",
  "das-spvr-bai",
  "mamasapano-spvr-bai",
  "mamasapano-spvr-alonto",
  "buluan-spvr-bai",
  "buluan-spvr-jay",
  "rajahbuayan-spvr-mamasahid",
  "rajahbuayan-spvr-bai",
  "ampatuan-spvr-poblacion",
  "datusaudi-spvr mahid-2",
  "datusaudi-spvr-mahid-2",
  "datusaudi-spvr mahid",
  "datusaudi-spvr-mahid",
  "datupiang-spvr-padjero",
  "saidona-spvr-dali"
];

/**
 * Checks if a supervisor belongs to MAGSUR OFFICE.
 * Strictly allows only the 37 Magsur supervisors.
 * @param {string|Object} itemOrKey
 * @returns {boolean}
 */
export function isMagsurOfficeAllowedSupervisor(itemOrKey) {
  if (!itemOrKey) return false;

  const candidates = typeof itemOrKey === 'object'
    ? [
      itemOrKey.supervisor,
      itemOrKey.username,
      itemOrKey.user,
      itemOrKey.supervisor_name,
      itemOrKey.supervisorName,
      itemOrKey.spvr
    ].filter(Boolean).map(s => String(s).toLowerCase().trim())
    : [String(itemOrKey).toLowerCase().trim()];

  return candidates.some(clean => {
    const cleanNorm = clean.replace(/\s+/g, '-').replace(/ñ/g, 'n');

    return MAGSUR_ALLOWED_SUPERVISORS.some(allowed => {
      const a = allowed.toLowerCase();
      const aNorm = a.replace(/\s+/g, '-').replace(/ñ/g, 'n');
      const prefix = a.split('@')[0];
      const prefixNorm = aNorm.split('@')[0];

      return clean === a ||
        clean === prefix ||
        cleanNorm === aNorm ||
        cleanNorm === prefixNorm ||
        clean.startsWith(prefix) ||
        cleanNorm.startsWith(prefixNorm) ||
        clean.includes(prefix) ||
        cleanNorm.includes(prefixNorm);
    });
  });
}

// ─── MANDAUE SUB OFFICE ──────────────────────────────────────────────────────
export const MANDAUE_ALLOWED_SUPERVISORS = [
  "spvr-arlfred",
  "spvr-raffy",
  "spvr-roel",
  "spvr-michael",
  "spvr-joel",
  "spvr-eya",
  "spvr-carl",
  "spvr-jed",
  "spvr-nyor",
  "spvr-jason",
  "spvr-molly",
  "spvr-apple",
  "21", "22", "23", "24", "25", "26", "27", "28", "29", "30", "31"
];

/**
 * Checks if a supervisor belongs to MANDAUE.
 * @param {string|Object} itemOrKey
 * @returns {boolean}
 */
export function isMandaueOfficeAllowedSupervisor(itemOrKey) {
  if (!itemOrKey) return false;

  const candidates = typeof itemOrKey === 'object'
    ? [
      itemOrKey.supervisor,
      itemOrKey.username,
      itemOrKey.user,
      itemOrKey.supervisor_name,
      itemOrKey.supervisorName,
      itemOrKey.spvr
    ].filter(Boolean).map(s => String(s).toLowerCase().trim())
    : [String(itemOrKey).toLowerCase().trim()];

  return candidates.some(clean => {
    // Collision protection against Iligan/Lala supervisors sharing first names (e.g. Jason Mabini/Amen, Joel Ordona, Roel Luab)
    if (clean.includes('mabini') || clean.includes('amen') || clean.includes('gaudiano') || clean.includes('ordona') || clean.includes('luab') || clean.includes('donato')) {
      return false;
    }

    return MANDAUE_ALLOWED_SUPERVISORS.some(allowed => {
      const a = allowed.toLowerCase();
      const prefix = a.split('@')[0];
      const namePart = prefix.replace(/^spvr-/, '');
      return clean === a ||
        clean === prefix ||
        clean.startsWith(prefix) ||
        clean.includes(prefix) ||
        clean.includes(`spvr-${namePart}`) ||
        clean === namePart;
    });
  });
}

// ─── COTABATO OFFICE ALLOWED SUPERVISORS (stl-cotabato-api.com) ──────────────
export const COTABATO_OFFICE_ALLOWED_SUPERVISORS = [
  "spvr-cesar-cotabato",
  "spvr-sailani-cotabato",
  "spvr-felipe-cotabato",
  "spvr-robertson-cotabato",
  "spvr-allan-cotabato",
  "spvr-jonas-cotabato",
  "spvr-mackleen-cotabato",
  "spvr-faisal-cotabato",
  "spvr-howard-cotabato",
  "spvr-liza-cotabato",
  "spvr-jo-ud-cotabato",
  "spvr-jonathan-cotabato",
  "spvr-majid-cotabato",
  "spvr-tano-cotabato",
  "spvr-jessie-cotabato"
];

/**
 * Checks if a supervisor belongs to COTABATO OFFICE (Imperial / stl-cotabato-api.com).
 * @param {string|Object} itemOrKey
 * @returns {boolean}
 */
export function isCotabatoOfficeAllowedSupervisor(itemOrKey) {
  if (!itemOrKey) return false;
  const candidates = typeof itemOrKey === 'object'
    ? [
      itemOrKey.supervisor,
      itemOrKey.username,
      typeof itemOrKey.user === 'object' ? (itemOrKey.user?.supervisor || itemOrKey.user?.username || itemOrKey.user?.name) : itemOrKey.user,
      itemOrKey.supervisor_name,
      itemOrKey.supervisorName,
      itemOrKey.spvr
    ].filter(v => v !== undefined && v !== null && typeof v !== 'object')
     .map(s => String(s).toLowerCase().trim())
     .filter(Boolean)
    : [String(itemOrKey).toLowerCase().trim()].filter(Boolean);

  return candidates.some(clean => {
    if (clean.includes('-cotabato') || clean.endsWith('cotabato')) return true;
    const cleanAlpha = clean.replace(/[^a-z0-9]/g, '');
    if (COTABATO_STATIC_SUPERVISORS[clean] || COTABATO_STATIC_SUPERVISORS[clean.split('@')[0]]) {
      return true;
    }
    const staticVals = Object.values(COTABATO_STATIC_SUPERVISORS).map(v => v.toLowerCase());
    if (staticVals.includes(clean) || staticVals.some(v => v.replace(/[^a-z0-9]/g, '') === cleanAlpha)) {
      return true;
    }
    return COTABATO_OFFICE_ALLOWED_SUPERVISORS.some(allowed => {
      const a = allowed.toLowerCase();
      return clean === a || clean.startsWith(a);
    });
  });
}

/**
 * Checks if a supervisor belongs to ANY recognized sub-office whitelist.
 * Restricts all unrelated supervisors across the entire system.
 * @param {string|Object} itemOrKey
 * @returns {boolean}
 */
export function isAnyAllowedSupervisor(itemOrKey) {
  if (!itemOrKey) return false;
  return isCotabatoOfficeAllowedSupervisor(itemOrKey) ||
    isLandasanOfficeAllowedSupervisor(itemOrKey) ||
    isParangOfficeAllowedSupervisor(itemOrKey) ||
    isNKabuntalanOfficeAllowedSupervisor(itemOrKey) ||
    isNorthUpiOfficeAllowedSupervisor(itemOrKey) ||
    isSouthUpiOfficeAllowedSupervisor(itemOrKey) ||
    isDosAwangOfficeAllowedSupervisor(itemOrKey) ||
    isMagsurOfficeAllowedSupervisor(itemOrKey) ||
    isBaloiOfficeAllowedSupervisor(itemOrKey) ||
    isLalaOfficeAllowedSupervisor(itemOrKey) ||
    isIliganSetAAllowedSupervisor(itemOrKey) ||
    isIliganAllowedSupervisor(itemOrKey) ||
    isMandaueOfficeAllowedSupervisor(itemOrKey);
}

// ─── Sub-Office Normalizer ──────────────────────────────────────────────────
/**
 * Normalizes any sub-office string or alias into a canonical sub-office key.
 * @param {string} office
 * @returns {string}
 */
export function normalizeSubOfficeName(office = '') {
  const off = String(office || '').toLowerCase().trim();
  if (!off || off === 'all' || off === 'central office') return 'ALL';
  if (off.includes('mandaue')) return 'MANDAUE';
  if (off.includes('lala')) return 'LALA';
  if (off.includes('baloi')) return 'BALOI';
  if (off.includes('set a')) return 'ILIGAN_SET_A';
  if (off.includes('set b')) return 'ILIGAN_SET_B';
  if (off.includes('iligan') || off.includes('ldn')) return 'ILIGAN';
  if (off.includes('landasan')) return 'LANDASAN';
  if (off.includes('parang')) return 'PARANG';
  if (off.includes('kabuntalan')) return 'NKABUNTALAN';
  if ((off.includes('south') && off.includes('upi')) || off.includes('southupi')) return 'SOUTH_UPI';
  if (off.includes('north') && off.includes('upi') || off.includes('northupi') || off.includes('upi')) return 'NORTH_UPI';
  if (off.includes('awang') || off.includes('dos')) return 'DOS_AWANG';
  if (off.includes('magsur') || (off.includes('maguindanao') && off.includes('sur'))) return 'MAGSUR';
  if (off.includes('cotabato')) return 'COTABATO';
  return off.toUpperCase();
}

// ─── Partitioned Sub-Office Static Fallback Maps ────────────────────────────

export const MANDAUE_STATIC_SUPERVISORS = {
  "spvr-arlfred": "ARLFRED SABERON",
  "spvr-raffy": "RAFFY BAGUIO",
  "spvr-roel": "ROEL CATALAN",
  "spvr-michael": "MICHAEL DE GUZMAN",
  "spvr-joel": "JOEL ESTORCO",
  "spvr-eya": "HARRY EYA",
  "spvr-carl": "CARL MANGRUBAN",
  "spvr-jed": "JED MELENDREZ",
  "spvr-nyor": "NYOR SESALDO",
  "spvr-jason": "NARCISO TAGUD JR.",
  "spvr-molly": "MOLLY BATUBALANOS",
  "spvr-apple": "COORDINATOR - APPLEGROUP",
  "21": "RAFFY BAGUIO",
  "22": "ARLFRED SABERON",
  "23": "ROEL CATALAN",
  "24": "MICHAEL DE GUZMAN",
  "25": "JOEL ESTORCO",
  "26": "HARRY EYA",
  "27": "CARL MANGRUBAN",
  "28": "JED MELENDREZ",
  "29": "NYOR SESALDO",
  "30": "NARCISO TAGUD JR.",
  "31": "MOLLY BATUBALANOS"
};

export const ILIGAN_SET_A_STATIC_SUPERVISORS = {
  "32": "EDGARDO CAINGLES JR.",
  "35": "FREXYNIES BACALSO",
  "36": "HECTOR CANDOLE",
  "40": "JOEL ORDONA",
  "41": "JUNRIE MORALES",
  "45": "EDMOND GONZAGA",
  "46": "STEVE RODRIGUEZ",
  "58": "NAVE XYRIL HOTILLA",
  "steverodriguez@gfldn": "STEVE RODRIGUEZ",
  "steverodriguez": "STEVE RODRIGUEZ",
  "joelordona@gfldn": "JOEL ORDONA",
  "joelordona": "JOEL ORDONA",
  "hectorcandole@gfldn": "HECTOR CANDOLE",
  "hectorcandole": "HECTOR CANDOLE",
  "navexyrilhotilla@gfldn": "NAVE XYRIL HOTILLA",
  "navexyrilhotilla": "NAVE XYRIL HOTILLA",
  "frexyniesbacalso@gfldn": "FREXYNIES BACALSO",
  "frexyniesbacalso": "FREXYNIES BACALSO",
  "junriemorales@gfldn": "JUNRIE MORALES",
  "junriemorales": "JUNRIE MORALES",
  "cristianagaton@gfldn": "CRISTIAN AGATON",
  "cristianagaton": "CRISTIAN AGATON",
  "camilojayminoza@gfldn": "CAMILO JAY MINOZA",
  "camilojayminoza": "CAMILO JAY MINOZA",
  "edmondgonzaga@gfldn": "EDMOND GONZAGA",
  "edmondgonzaga": "EDMOND GONZAGA",
  "clintdarylbalansag@gfldn": "CLINT DARYL BALANSAG",
  "edgardocainglesjr@gfldn": "EDGARDO CAINGLES JR.",
  "jasonamen@gfldn": "JASON AMEN",
  "erluarboladura@gfldn": "ERLU ARBOLADURA",
  "isaganipaculba@gfldn": "ISAGANI S. PACULBA",
  "jesustitodonato@gfldn": "JESUS TITO DONATO",
  "jetmichaeldonato@gfldn": "JET MICHAEL DONATO",
  "patrickchiong@gfldn": "PATRICK CHIONG",
  "johnstephgorres@gfldn": "JOHN STEPH GORRES",
  "arnoldabitona@gfldn": "ARNOLD ABITONA",
  "regiemorales@gfldn": "REGIE MORALES",
  "marlontautoan@gfldn": "MARLON TAUTOAN",
  "annesumile@gfldn": "ANNE SUMILE",
  "mubaraktomanor@gfldn": "MUBARAK RAMPAT TOMANOR",
  "amirodingmaba@gfldn": "AMIRODING MABA"
};

export const ILIGAN_SET_B_STATIC_SUPERVISORS = {
  "jasonmabini@gfldn": "JASON F. MABINI",
  "jasonmabini": "JASON F. MABINI",
  "jessentpizon@gfldn": "JESSENT M. PIZON",
  "jessentpizon": "JESSENT M. PIZON",
  "jacksonslimpangog@gfldn": "JACKSON S. LIMPANGOG",
  "jacksonslimpangog": "JACKSON S. LIMPANGOG",
  "rielmpizon@gfldn": "RIEL M. PIZON",
  "rielmpizon": "RIEL M. PIZON",
  "ianjohnmbalala@gfldn": "IAN JOHN M. BALALA",
  "ianjohnmbalala": "IAN JOHN M. BALALA",
  "ivankennethg.agcopra@gfldn": "IVAN KENNETH G. AGCOPRA",
  "ivankennethg.agcopra": "IVAN KENNETH G. AGCOPRA",
  "coor@gfldn": "AGENTS UNDER COORDINATOR",
  "coor": "AGENTS UNDER COORDINATOR"
};

export const LALA_STATIC_SUPERVISORS = {
  "archiefernandez@gfldn": "ARCHIE FERNANDEZ",
  "archiefernandez": "ARCHIE FERNANDEZ",
  "melvinlimbaga@gflfn": "MELVIN LIMBAGA",
  "melvinlimbaga@gfldn": "MELVIN LIMBAGA",
  "melvinlimbaga": "MELVIN LIMBAGA",
  "noelordonez@gfldn": "NOEL ORDONEZ",
  "noelordonez": "NOEL ORDONEZ",
  "jasongaudiano@gfldn": "JASON GAUDIANO",
  "jasongaudiano": "JASON GAUDIANO",
  "jetpepito@gfldn": "JET PEPITO",
  "jetpepito": "JET PEPITO",
  "roelluab@gfldn": "ROEL LUAB",
  "roelluab": "ROEL LUAB",
  "alindaalingan@gfldn": "ALINDA ALINGAN",
  "alindaalingan": "ALINDA ALINGAN",
  "odencampong@gfldn": "ODEN CAMPONG",
  "odencampong": "ODEN CAMPONG",
  "alancaralos@gfldn": "ALAN CARALOS",
  "alancaralos": "ALAN CARALOS",
  "jovanfernandez@gfldn": "JOVAN FERNANDEZ",
  "jovanfernandez": "JOVAN FERNANDEZ",
  "marjohndelacerna@gfldn": "MARJOHN DELA CERNA",
  "marjohndelacerna": "MARJOHN DELA CERNA",
  "rutherdelacerna@gfldn": "RUTHER DELA CERNA",
  "rutherdelacerna": "RUTHER DELA CERNA",
  "andyvicabias@gfldn": "ANDY VIC ABIAS",
  "andyvicabias": "ANDY VIC ABIAS",
  "jeffreybaguio@gfldn": "JEFFREY BAGUIO",
  "jeffreybaguio": "JEFFREY BAGUIO",
  "daveasidor@gfldn": "DAVE ASIDOR",
  "daveasidor": "DAVE ASIDOR",
  "nadermasauna@gfldn": "NADER MASAUNA",
  "nadermasauna": "NADER MASAUNA",
  "faisalmacabato@gfldn": "FAISAL MACABATO",
  "faisalmacabato": "FAISAL MACABATO",
  "froilanbuhisan@gfldn": "FROILAN BUHISAN",
  "froilanbuhisan": "FROILAN BUHISAN",
  "jamesmarlonlucot@gfldn": "JAMES MARLON LUCOT",
  "jamesmarlonlucot": "JAMES MARLON LUCOT",
  "jovenillodayle@gfldn": "JOVENILLO DAYLE",
  "jovenillodayle": "JOVENILLO DAYLE",
  "dextheralandroque@gfldn": "DEXTHER ALANDROQUE",
  "dextheralandroque": "DEXTHER ALANDROQUE",
  "labador@gfldn": "CRESELYE B. LABADOR",
  "labador": "CRESELYE B. LABADOR",
  "honeyclearlumantas@gfldn": "HONEY CLEAR LUMANTAS",
  "honeyclearlumantas": "HONEY CLEAR LUMANTAS",
  "kissiemontero@gfldn": "KISSIE MONTERO",
  "kissiemontero": "KISSIE MONTERO"
};

export const BALOI_STATIC_SUPERVISORS = {
  "jaysalac@gfldn": "JAY SALAC",
  "jaysalac": "JAY SALAC",
  "mapantasmala@gfldn": "MAPANTAS MALA",
  "mapantasmala": "MAPANTAS MALA",
  "alisamagondacan@gfldn": "ALISA MAGONDACAN",
  "alisamagondacan": "ALISA MAGONDACAN",
  "acmadpalo@gfldn": "ACMAD PALO",
  "acmadpalo": "ACMAD PALO",
  "fatimamarieobillos@gfldn": "IVAN KENNETH G. AGCOPRA",
  "fatimamarieobillos": "IVAN KENNETH G. AGCOPRA",
  "ivankennethagcopra@gfldn": "IVAN KENNETH G. AGCOPRA",
  "ivankennethagcopra": "IVAN KENNETH G. AGCOPRA",
  "agentsundercoor@gfldn": "AGENTS UNDER COORDINATOR",
  "agentsundercoor": "AGENTS UNDER COORDINATOR",
  "ianjohnbalala@gfldn": "IAN JOHN M. BALALA",
  "ianjohnbalala": "IAN JOHN M. BALALA",
  "rielpizon@gfldn": "RIEL M. PIZON",
  "rielpizon": "RIEL M. PIZON",
  "jacksonlimpangog@gfldn": "JACKSON S. LIMPANGOG",
  "jacksonlimpangog": "JACKSON S. LIMPANGOG"
};

export const LANDASAN_STATIC_SUPERVISORS = {
  "parang-spvr-nelson": "PARANG-SPVR-NELSON",
  "parang-spvr-nelson@gfldn": "PARANG-SPVR-NELSON",
  "spvr-nelson": "PARANG-SPVR-NELSON",
  "nelson": "PARANG-SPVR-NELSON"
};

export const PARANG_STATIC_SUPERVISORS = {
  "parang-spvr-rodelito": "PARANG-SPVR-RODELITO",
  "parang-spvr-rodelito@gfldn": "PARANG-SPVR-RODELITO",
  "spvr-rodelito": "PARANG-SPVR-RODELITO",
  "rodelito": "PARANG-SPVR-RODELITO",
  "parang-spvr-reymark": "PARANG-SPVR-REYMARK",
  "parang-spvr-reymark@gfldn": "PARANG-SPVR-REYMARK",
  "spvr-reymark": "PARANG-SPVR-REYMARK",
  "reymark": "PARANG-SPVR-REYMARK",
  "parang-spvr-jonathan": "PARANG-SPVR-JONATHAN",
  "parang-spvr-jonathan@gfldn": "PARANG-SPVR-JONATHAN",
  "spvr-jonathan": "PARANG-SPVR-JONATHAN",
  "jonathan": "PARANG-SPVR-JONATHAN"
};

export const NKABUNTALAN_STATIC_SUPERVISORS = {
  "nkabuntalan-spvr-rowel": "NKABUNTALAN-SPVR-ROWEL",
  "nkabuntalan-spvr-rowel@gfldn": "NKABUNTALAN-SPVR-ROWEL",
  "n-kabuntalan-spvr-rowel": "NKABUNTALAN-SPVR-ROWEL",
  "n-kabuntalan-spvr-rowel@gfldn": "NKABUNTALAN-SPVR-ROWEL",
  "spvr-rowel": "NKABUNTALAN-SPVR-ROWEL",
  "rowel": "NKABUNTALAN-SPVR-ROWEL"
};

export const NORTH_UPI_STATIC_SUPERVISORS = {
  "upi-spvr-joevert": "UPI-SPVR-JOEVERT",
  "upi-spvr-joevert@gfldn": "UPI-SPVR-JOEVERT",
  "spvr-joevert": "UPI-SPVR-JOEVERT",
  "joevert": "UPI-SPVR-JOEVERT",
  "upi-spvr-livelo": "UPI-SPVR-LIVELO",
  "upi-spvr-livelo@gfldn": "UPI-SPVR-LIVELO",
  "spvr-livelo": "UPI-SPVR-LIVELO",
  "livelo": "UPI-SPVR-LIVELO",
  "upi-spvr-armando": "UPI-SPVR-ARMANDO",
  "upi-spvr-armando@gfldn": "UPI-SPVR-ARMANDO",
  "spvr-armando": "UPI-SPVR-ARMANDO",
  "armando": "UPI-SPVR-ARMANDO",
  "upi-spvr-wilboren": "UPI-SPVR-WILBOREN",
  "upi-spvr-wilboren@gfldn": "UPI-SPVR-WILBOREN",
  "spvr-wilboren": "UPI-SPVR-WILBOREN",
  "wilboren": "UPI-SPVR-WILBOREN",
  "upi-spvr-pasawiran": "UPI-SPVR-PASAWIRAN",
  "upi-spvr-pasawiran@gfldn": "UPI-SPVR-PASAWIRAN",
  "spvr-pasawiran": "UPI-SPVR-PASAWIRAN",
  "pasawiran": "UPI-SPVR-PASAWIRAN",
  "dbs-spvr-kinimi-ago": "DBS-SPVR-KINIMI-AGO",
  "dbs-spvr-kinimi-ago@gfldn": "DBS-SPVR-KINIMI-AGO",
  "spvr-kinimi-ago": "DBS-SPVR-KINIMI-AGO",
  "kinimi-ago": "DBS-SPVR-KINIMI-AGO",
  "dbs-spvr-ago": "DBS-SPVR-AGO",
  "dbs-spvr-ago@gfldn": "DBS-SPVR-AGO",
  "spvr-ago": "DBS-SPVR-AGO",
  "ago": "DBS-SPVR-AGO",
  "upi-spvr-mosher/bai": "UPI-SPVR-MOSHER/BAI",
  "upi-spvr-mosher/bai@gfldn": "UPI-SPVR-MOSHER/BAI",
  "upi-spvr-mosher-bai": "UPI-SPVR-MOSHER/BAI",
  "upi-spvr-mosher-bai@gfldn": "UPI-SPVR-MOSHER/BAI",
  "upi-spvr-mosher": "UPI-SPVR-MOSHER/BAI",
  "spvr-mosher": "UPI-SPVR-MOSHER/BAI",
  "mosher/bai": "UPI-SPVR-MOSHER/BAI",
  "mosher-bai": "UPI-SPVR-MOSHER/BAI",
  "mosher": "UPI-SPVR-MOSHER/BAI",
  "upi-spvr-ken": "UPI-SPVR-KEN",
  "upi-spvr-ken@gfldn": "UPI-SPVR-KEN",
  "spvr-ken": "UPI-SPVR-KEN",
  "ken": "UPI-SPVR-KEN",
  "upi-spvr-galinato": "UPI-SPVR-GALINATO",
  "upi-spvr-galinato@gfldn": "UPI-SPVR-GALINATO",
  "spvr-galinato": "UPI-SPVR-GALINATO",
  "galinato": "UPI-SPVR-GALINATO",
  "upi-spvr-cedric": "UPI-SPVR-CEDRIC",
  "upi-spvr-cedric@gfldn": "UPI-SPVR-CEDRIC",
  "spvr-cedric": "UPI-SPVR-CEDRIC",
  "cedric": "UPI-SPVR-CEDRIC"
};

export const SOUTH_UPI_STATIC_SUPERVISORS = {
  "upi-spvr-guiamad": "UPI-SPVR-GUIAMAD",
  "upi-spvr-guiamad@gfldn": "UPI-SPVR-GUIAMAD",
  "southupi-spvr-guiamad": "UPI-SPVR-GUIAMAD",
  "spvr-guiamad": "UPI-SPVR-GUIAMAD",
  "guiamad": "UPI-SPVR-GUIAMAD",
  "southupi-spvr-asrap": "SOUTHUPI-SPVR-ASRAP",
  "southupi-spvr-asrap@gfldn": "SOUTHUPI-SPVR-ASRAP",
  "upi-spvr-asrap": "SOUTHUPI-SPVR-ASRAP",
  "spvr-asrap": "SOUTHUPI-SPVR-ASRAP",
  "asrap": "SOUTHUPI-SPVR-ASRAP",
  "spvr-valdez-southupi": "SPVR-VALDEZ-SOUTHUPI",
  "spvr-valdez-southupi@gfldn": "SPVR-VALDEZ-SOUTHUPI",
  "southupi-spvr-valdez": "SPVR-VALDEZ-SOUTHUPI",
  "valdez-southupi": "SPVR-VALDEZ-SOUTHUPI",
  "spvr-valdez": "SPVR-VALDEZ-SOUTHUPI",
  "valdez": "SPVR-VALDEZ-SOUTHUPI",
  "southupi-spvr-lu": "SOUTHUPI-SPVR-LU",
  "southupi-spvr-lu@gfldn": "SOUTHUPI-SPVR-LU",
  "upi-spvr-lu": "SOUTHUPI-SPVR-LU",
  "spvr-lu": "SOUTHUPI-SPVR-LU",
  "lu": "SOUTHUPI-SPVR-LU",
  "southupi-spvr-roland": "SOUTHUPI-SPVR-ROLAND",
  "southupi-spvr-roland@gfldn": "SOUTHUPI-SPVR-ROLAND",
  "upi-spvr-roland": "SOUTHUPI-SPVR-ROLAND",
  "spvr-roland": "SOUTHUPI-SPVR-ROLAND",
  "roland": "SOUTHUPI-SPVR-ROLAND",
  "southupi-spvr-mark": "SOUTHUPI-SPVR-MARK",
  "southupi-spvr-mark@gfldn": "SOUTHUPI-SPVR-MARK",
  "upi-spvr-mark": "SOUTHUPI-SPVR-MARK",
  "spvr-mark": "SOUTHUPI-SPVR-MARK",
  "mark": "SOUTHUPI-SPVR-MARK",
  "southupi-spvr-rommel": "SOUTHUPI-SPVR-ROMMEL",
  "southupi-spvr-rommel@gfldn": "SOUTHUPI-SPVR-ROMMEL",
  "upi-spvr-rommel": "SOUTHUPI-SPVR-ROMMEL",
  "spvr-rommel": "SOUTHUPI-SPVR-ROMMEL",
  "rommel": "SOUTHUPI-SPVR-ROMMEL"
};

export const DOS_AWANG_STATIC_SUPERVISORS = {
  "dos/awang-spvr-ramsie": "DOS/AWANG-SPVR-RAMSIE",
  "dos-awang-spvr-ramsie": "DOS/AWANG-SPVR-RAMSIE",
  "dos/awang-spvr-ramsie@gfldn": "DOS/AWANG-SPVR-RAMSIE",
  "dos-awang-spvr-ramsie@gfldn": "DOS/AWANG-SPVR-RAMSIE",
  "spvr-ramsie": "DOS/AWANG-SPVR-RAMSIE",
  "ramsie": "DOS/AWANG-SPVR-RAMSIE",
  "dos/awang-spvr-norodin": "DOS/AWANG-SPVR-NORODIN",
  "dos-awang-spvr-norodin": "DOS/AWANG-SPVR-NORODIN",
  "dos/awang-spvr-norodin@gfldn": "DOS/AWANG-SPVR-NORODIN",
  "dos-awang-spvr-norodin@gfldn": "DOS/AWANG-SPVR-NORODIN",
  "spvr-norodin": "DOS/AWANG-SPVR-NORODIN",
  "norodin": "DOS/AWANG-SPVR-NORODIN",
  "dos/awang-spvr-jonny": "DOS/AWANG-SPVR-JONNY",
  "dos-awang-spvr-jonny": "DOS/AWANG-SPVR-JONNY",
  "dos/awang-spvr-jonny@gfldn": "DOS/AWANG-SPVR-JONNY",
  "dos-awang-spvr-jonny@gfldn": "DOS/AWANG-SPVR-JONNY",
  "dos/awang-spvr-johnny": "DOS/AWANG-SPVR-JONNY",
  "dos-awang-spvr-johnny": "DOS/AWANG-SPVR-JONNY",
  "spvr-jonny": "DOS/AWANG-SPVR-JONNY",
  "spvr-johnny": "DOS/AWANG-SPVR-JONNY",
  "jonny": "DOS/AWANG-SPVR-JONNY",
  "johnny": "DOS/AWANG-SPVR-JONNY",
  "dos/awang-spvr-marlon": "DOS/AWANG-SPVR-MARLON",
  "dos-awang-spvr-marlon": "DOS/AWANG-SPVR-MARLON",
  "dos/awang-spvr-marlon@gfldn": "DOS/AWANG-SPVR-MARLON",
  "dos-awang-spvr-marlon@gfldn": "DOS/AWANG-SPVR-MARLON",
  "spvr-marlon": "DOS/AWANG-SPVR-MARLON",
  "dos/awang-spvr-harif": "DOS/AWANG-SPVR-HARIF",
  "dos-awang-spvr-harif": "DOS/AWANG-SPVR-HARIF",
  "dos/awang-spvr-harif@gfldn": "DOS/AWANG-SPVR-HARIF",
  "dos-awang-spvr-harif@gfldn": "DOS/AWANG-SPVR-HARIF",
  "spvr-harif": "DOS/AWANG-SPVR-HARIF",
  "harif": "DOS/AWANG-SPVR-HARIF"
};

export const MAGSUR_STATIC_SUPERVISORS = {
  "ampatuan-spvr-bai": "AMPATUAN-SPVR-BAI",
  "ampatuan-spvr-bai@gfldn": "AMPATUAN-SPVR-BAI",
  "ampatuan-spvr-utto": "AMPATUAN-SPVR-UTTO",
  "ampatuan-spvr-utto@gfldn": "AMPATUAN-SPVR-UTTO",
  "ampatuan-spvr-teddy": "AMPATUAN-SPVR-TEDDY",
  "ampatuan-spvr-teddy@gfldn": "AMPATUAN-SPVR-TEDDY",
  "datupiang-spvr-pots3": "DATUPIANG-SPVR-POTS3",
  "datupiang-spvr-pots3@gfldn": "DATUPIANG-SPVR-POTS3",
  "das-spvr-brito": "DAS-SPVR-BRITO",
  "das-spvr-brito@gfldn": "DAS-SPVR-BRITO",
  "ampatuan-spvr-kauran": "AMPATUAN-SPVR-KAURAN",
  "ampatuan-spvr-kauran@gfldn": "AMPATUAN-SPVR-KAURAN",
  "das-spvr-jerao": "DAS-SPVR-JERAO",
  "das-spvr-jerao@gfldn": "DAS-SPVR-JERAO",
  "das-spvr-jerao-2": "DAS-SPVR-JERAO-2",
  "das-spvr-jerao-2@gfldn": "DAS-SPVR-JERAO-2",
  "ampatuan-spvr-kapinpilan": "AMPATUAN-SPVR-KAPINPILAN",
  "ampatuan-spvr-kapinpilan@gfldn": "AMPATUAN-SPVR-KAPINPILAN",
  "datupiang-spvr-pots": "DATUPIANG-SPVR-POTS",
  "datupiang-spvr-pots@gfldn": "DATUPIANG-SPVR-POTS",
  "shariffaguak-spvr-nasrin": "SHARIFFAGUAK-SPVR-NASRIN",
  "shariffaguak-spvr-nasrin@gfldn": "SHARIFFAGUAK-SPVR-NASRIN",
  "paglas-spvr-castaños": "PAGLAS-SPVR-CASTAÑOS",
  "paglas-spvr-castaños@gfldn": "PAGLAS-SPVR-CASTAÑOS",
  "paglas-spvr-castanos": "PAGLAS-SPVR-CASTAÑOS",
  "paglas-spvr-castanos@gfldn": "PAGLAS-SPVR-CASTAÑOS",
  "dos-spvr-albaser": "DOS-SPVR-ALBASER",
  "dos-spvr-albaser@gfldn": "DOS-SPVR-ALBASER",
  "paglas-spvr-madidis": "PAGLAS-SPVR-MADIDIS",
  "paglas-spvr-madidis@gfldn": "PAGLAS-SPVR-MADIDIS",
  "paglas-spvr-suit": "PAGLAS-SPVR-SUIT",
  "paglas-spvr-suit@gfldn": "PAGLAS-SPVR-SUIT",
  "datuhoffer-spvr-limpongo": "DATUHOFFER-SPVR-LIMPONGO",
  "datuhoffer-spvr-limpongo@gfldn": "DATUHOFFER-SPVR-LIMPONGO",
  "montawal-spvr-pots": "MONTAWAL-SPVR-POTS",
  "montawal-spvr-pots@gfldn": "MONTAWAL-SPVR-POTS",
  "pagalungan-spvr-pots": "PAGALUNGAN-SPVR-POTS",
  "pagalungan-spvr-pots@gfldn": "PAGALUNGAN-SPVR-POTS",
  "shariffaguak-spvr-resty": "SHARIFFAGUAK-SPVR-RESTY",
  "shariffaguak-spvr-resty@gfldn": "SHARIFFAGUAK-SPVR-RESTY",
  "shariffaguak-spvr-mike": "SHARIFFAGUAK-SPVR-MIKE",
  "shariffaguak-spvr-mike@gfldn": "SHARIFFAGUAK-SPVR-MIKE",
  "shariffaguak-spvr-madz": "SHARIFFAGUAK-SPVR-MADZ",
  "shariffaguak-spvr-madz@gfldn": "SHARIFFAGUAK-SPVR-MADZ",
  "shariffaguak-spvr-bai": "SHARIFFAGUAK-SPVR-BAI",
  "shariffaguak-spvr-bai@gfldn": "SHARIFFAGUAK-SPVR-BAI",
  "dalican-spvr-guiaman": "DALICAN-SPVR-GUIAMAN",
  "dalican-spvr-guiaman@gfldn": "DALICAN-SPVR-GUIAMAN",
  "das-spvr-utto": "DAS-SPVR-UTTO",
  "das-spvr-utto@gfldn": "DAS-SPVR-UTTO",
  "paglas-spvr-salbo": "PAGLAS-SPVR-SALBO",
  "paglas-spvr-salbo@gfldn": "PAGLAS-SPVR-SALBO",
  "das-spvr-bai": "DAS-SPVR-BAI",
  "das-spvr-bai@gfldn": "DAS-SPVR-BAI",
  "mamasapano-spvr-bai": "MAMASAPANO-SPVR-BAI",
  "mamasapano-spvr-bai@gfldn": "MAMASAPANO-SPVR-BAI",
  "mamasapano-spvr-alonto": "MAMASAPANO-SPVR-ALONTO",
  "mamasapano-spvr-alonto@gfldn": "MAMASAPANO-SPVR-ALONTO",
  "buluan-spvr-bai": "BULUAN-SPVR-BAI",
  "buluan-spvr-bai@gfldn": "BULUAN-SPVR-BAI",
  "buluan-spvr-jay": "BULUAN-SPVR-JAY",
  "buluan-spvr-jay@gfldn": "BULUAN-SPVR-JAY",
  "rajahbuayan-spvr-mamasahid": "RAJAHBUAYAN-SPVR-MAMASAHID",
  "rajahbuayan-spvr-mamasahid@gfldn": "RAJAHBUAYAN-SPVR-MAMASAHID",
  "rajahbuayan-spvr-bai": "RAJAHBUAYAN-SPVR-BAI",
  "rajahbuayan-spvr-bai@gfldn": "RAJAHBUAYAN-SPVR-BAI",
  "ampatuan-spvr-poblacion": "AMPATUAN-SPVR-POBLACION",
  "ampatuan-spvr-poblacion@gfldn": "AMPATUAN-SPVR-POBLACION",
  "datusaudi-spvr mahid-2": "DATUSAUDI-SPVR MAHID-2",
  "datusaudi-spvr-mahid-2": "DATUSAUDI-SPVR MAHID-2",
  "datusaudi-spvr-mahid-2@gfldn": "DATUSAUDI-SPVR MAHID-2",
  "datusaudi-spvr mahid": "DATUSAUDI-SPVR MAHID",
  "datusaudi-spvr-mahid": "DATUSAUDI-SPVR MAHID",
  "datusaudi-spvr-mahid@gfldn": "DATUSAUDI-SPVR MAHID",
  "datupiang-spvr-padjero": "DATUPIANG-SPVR-PADJERO",
  "datupiang-spvr-padjero@gfldn": "DATUPIANG-SPVR-PADJERO",
  "saidona-spvr-dali": "SAIDONA-SPVR-DALI",
  "saidona-spvr-dali@gfldn": "SAIDONA-SPVR-DALI"
};

export const COTABATO_STATIC_SUPERVISORS = {
  "spvr-cesar-cotabato": "CESAR RAGADIO",
  "spvr-sailani-cotabato": "SAILANI CAWASATIG",
  "spvr-felipe-cotabato": "FELIPE PANUNTUNGAN",
  "spvr-robertson-cotabato": "ROBERTSON BASALO",
  "spvr-allan-cotabato": "ALLAN DIMATINGKAL",
  "spvr-jonas-cotabato": "JONAS GUIAMAD",
  "spvr-mackleen-cotabato": "NOV-MACKLEEN L. SIBAL",
  "spvr-faisal-cotabato": "FAISAL ABPI",
  "spvr-howard-cotabato": "HOWARD WYNN OMANDAM",
  "spvr-liza-cotabato": "LIZA C. REYES",
  "spvr-jo-ud-cotabato": "JONATHAN/MAS-UD",
  "spvr-jonathan-cotabato": "JONATHAN STA. CRUZ",
  "spvr-majid-cotabato": "MAJID A. UNDAN",
  "spvr-tano-cotabato": "JM TANO",
  "spvr-jessie-cotabato": "JESSIE ASTROLOGO"
};

/**
 * Returns static supervisor name map strictly for a given sub-office.
 * @param {string} subOffice
 * @returns {Object}
 */
export function getStaticSupervisorsForSubOffice(subOffice = '') {
  const norm = normalizeSubOfficeName(subOffice);
  switch (norm) {
    case 'MANDAUE':
      return MANDAUE_STATIC_SUPERVISORS;
    case 'ILIGAN_SET_A':
      return ILIGAN_SET_A_STATIC_SUPERVISORS;
    case 'ILIGAN_SET_B':
      return ILIGAN_SET_B_STATIC_SUPERVISORS;
    case 'ILIGAN':
      return { ...ILIGAN_SET_A_STATIC_SUPERVISORS, ...ILIGAN_SET_B_STATIC_SUPERVISORS };
    case 'LALA':
      return LALA_STATIC_SUPERVISORS;
    case 'BALOI':
      return BALOI_STATIC_SUPERVISORS;
    case 'LANDASAN':
      return LANDASAN_STATIC_SUPERVISORS;
    case 'PARANG':
      return PARANG_STATIC_SUPERVISORS;
    case 'NKABUNTALAN':
      return NKABUNTALAN_STATIC_SUPERVISORS;
    case 'NORTH_UPI':
      return NORTH_UPI_STATIC_SUPERVISORS;
    case 'SOUTH_UPI':
      return SOUTH_UPI_STATIC_SUPERVISORS;
    case 'DOS_AWANG':
      return DOS_AWANG_STATIC_SUPERVISORS;
    case 'MAGSUR':
      return MAGSUR_STATIC_SUPERVISORS;
    case 'COTABATO':
      return COTABATO_STATIC_SUPERVISORS;
    default:
      return DEFAULT_SUPERVISOR_NAMES;
  }
}

// ─── Default name map (static fallback across all offices) ───────────────────
export const DEFAULT_SUPERVISOR_NAMES = {
  ...MANDAUE_STATIC_SUPERVISORS,
  ...ILIGAN_SET_A_STATIC_SUPERVISORS,
  ...ILIGAN_SET_B_STATIC_SUPERVISORS,
  ...LALA_STATIC_SUPERVISORS,
  ...BALOI_STATIC_SUPERVISORS,
  ...LANDASAN_STATIC_SUPERVISORS,
  ...PARANG_STATIC_SUPERVISORS,
  ...NKABUNTALAN_STATIC_SUPERVISORS,
  ...NORTH_UPI_STATIC_SUPERVISORS,
  ...SOUTH_UPI_STATIC_SUPERVISORS,
  ...DOS_AWANG_STATIC_SUPERVISORS,
  ...MAGSUR_STATIC_SUPERVISORS,
  ...COTABATO_STATIC_SUPERVISORS
};

/**
 * Checks if a supervisor is allowed for a specific sub-office.
 * If office is not specified or 'ALL', checks if allowed in ANY recognized whitelist.
 * Restricts all unrelated supervisors.
 * @param {string|Object} itemOrKey
 * @param {string} officeName
 * @returns {boolean}
 */
export function isAllowedSupervisorForOffice(itemOrKey, officeName = '') {
  if (!itemOrKey) return false;
  const off = String(officeName || '').toLowerCase().trim();

  const candidates = typeof itemOrKey === 'object' && itemOrKey !== null
    ? [
      itemOrKey.supervisor,
      itemOrKey.username,
      typeof itemOrKey.user === 'object' ? (itemOrKey.user?.supervisor || itemOrKey.user?.username || itemOrKey.user?.name) : itemOrKey.user,
      itemOrKey.supervisor_name,
      itemOrKey.supervisorName,
      itemOrKey.name,
      itemOrKey.spvr
    ].filter(v => v !== undefined && v !== null && typeof v !== 'object')
     .map(s => String(s).toLowerCase().trim())
     .filter(Boolean)
    : [String(itemOrKey || '').toLowerCase().trim()].filter(Boolean);

  const norm = normalizeSubOfficeName(officeName);
  if (norm !== 'ALL') {
    const staticDict = getStaticSupervisorsForSubOffice(norm);
    if (staticDict) {
      const vals = Object.values(staticDict).map(v => String(v).toLowerCase().trim());
      const alphaVals = vals.map(v => v.replace(/[^a-z0-9]/g, ''));

      for (const clean of candidates) {
        const cleanAlpha = clean.replace(/[^a-z0-9]/g, '');
        const prefix = clean.split('@')[0];
        if (staticDict[clean] || staticDict[prefix]) return true;
        if (vals.includes(clean)) return true;
        if (alphaVals.includes(cleanAlpha)) return true;
      }
    }
  }

  if (off.includes('magsur') || (off.includes('maguindanao') && off.includes('sur'))) {
    return isMagsurOfficeAllowedSupervisor(itemOrKey);
  }
  if (off.includes('awang') || off.includes('dos')) {
    return isDosAwangOfficeAllowedSupervisor(itemOrKey);
  }
  if ((off.includes('south') && off.includes('upi')) || off.includes('southupi')) {
    return isSouthUpiOfficeAllowedSupervisor(itemOrKey);
  }
  if (off.includes('north') && off.includes('upi')) {
    return isNorthUpiOfficeAllowedSupervisor(itemOrKey);
  }
  if (off.includes('upi')) {
    return isNorthUpiOfficeAllowedSupervisor(itemOrKey);
  }
  if (off.includes('kabuntalan')) {
    return isNKabuntalanOfficeAllowedSupervisor(itemOrKey);
  }
  if (off.includes('landasan')) {
    return isLandasanOfficeAllowedSupervisor(itemOrKey);
  }
  if (off.includes('parang')) {
    return isParangOfficeAllowedSupervisor(itemOrKey);
  }
  if (off.includes('baloi')) {
    return isBaloiOfficeAllowedSupervisor(itemOrKey);
  }
  if (off.includes('lala')) {
    return isLalaOfficeAllowedSupervisor(itemOrKey);
  }
  if (off.includes('set a')) {
    return isIliganSetAAllowedSupervisor(itemOrKey);
  }
  if (off.includes('set b')) {
    return isIliganAllowedSupervisor(itemOrKey);
  }
  if (off.includes('iligan') || off.includes('ldn')) {
    return isIliganAllowedSupervisor(itemOrKey) || isIliganSetAAllowedSupervisor(itemOrKey);
  }
  if (off.includes('mandaue')) {
    return isMandaueOfficeAllowedSupervisor(itemOrKey);
  }
  if (off.includes('cotabato')) {
    return isCotabatoOfficeAllowedSupervisor(itemOrKey);
  }

  // If sub-office is unknown, composite, or 'ALL', item must belong to AT LEAST ONE allowed office
  return isAnyAllowedSupervisor(itemOrKey);
}
/**
 * Checks if a supervisor username/key belongs to the allowed ILIGAN SET B supervisors
 * @param {string} key
 * @returns {boolean}
 */
export function isIliganAllowedSupervisor(itemOrKey) {
  if (!itemOrKey) return false;
  const candidates = typeof itemOrKey === 'object'
    ? [
      itemOrKey.supervisor,
      itemOrKey.username,
      itemOrKey.user,
      itemOrKey.supervisor_name,
      itemOrKey.supervisorName,
      itemOrKey.spvr
    ].filter(Boolean).map(s => String(s).toLowerCase().trim())
    : [String(itemOrKey).toLowerCase().trim()];

  return candidates.some(clean => {
    return ILIGAN_ALLOWED_SUPERVISORS.some(allowed => {
      const a = allowed.toLowerCase();
      const prefix = a.split('@')[0];
      return clean === a || clean === prefix || clean.startsWith(prefix) || a.includes(clean);
    });
  });
}

/**
 * Checks if a supervisor belongs to ILIGAN SET A.
 * If ILIGAN_SET_A_ALLOWED_SUPERVISORS is empty, all supervisors from the API are accepted.
 * @param {string|Object} itemOrKey
 * @returns {boolean}
 */
export function isIliganSetAAllowedSupervisor(itemOrKey) {
  if (!itemOrKey) return false;
  if (ILIGAN_SET_A_ALLOWED_SUPERVISORS.length === 0) return true;
  const candidates = typeof itemOrKey === 'object'
    ? [
      itemOrKey.supervisor,
      itemOrKey.username,
      itemOrKey.user,
      itemOrKey.supervisor_name,
      itemOrKey.supervisorName,
      itemOrKey.spvr
    ].filter(Boolean).map(s => String(s).toLowerCase().trim())
    : [String(itemOrKey).toLowerCase().trim()];

  return candidates.some(clean => {
    return ILIGAN_SET_A_ALLOWED_SUPERVISORS.some(allowed => {
      const a = allowed.toLowerCase();
      const prefix = a.split('@')[0];
      return clean === a || clean === prefix || clean.startsWith(prefix) || a.includes(clean);
    });
  });
}

/**
 * Checks if a supervisor belongs to LALA OFFICE.
 * @param {string|Object} itemOrKey
 * @returns {boolean}
 */
export function isLalaOfficeAllowedSupervisor(itemOrKey) {
  if (!itemOrKey) return false;
  if (LALA_OFFICE_ALLOWED_SUPERVISORS.length === 0) return true;
  const candidates = typeof itemOrKey === 'object'
    ? [
      itemOrKey.supervisor,
      itemOrKey.username,
      itemOrKey.user,
      itemOrKey.supervisor_name,
      itemOrKey.supervisorName,
      itemOrKey.spvr
    ].filter(Boolean).map(s => String(s).toLowerCase().trim())
    : [String(itemOrKey).toLowerCase().trim()];

  return candidates.some(clean => {
    return LALA_OFFICE_ALLOWED_SUPERVISORS.some(allowed => {
      const a = allowed.toLowerCase();
      const prefix = a.split('@')[0];
      return clean === a || clean === prefix || clean.startsWith(prefix) || a.includes(clean);
    });
  });
}

/**
 * Checks if a supervisor belongs to BALOI OFFICE.
 * @param {string|Object} itemOrKey
 * @returns {boolean}
 */
export function isBaloiOfficeAllowedSupervisor(itemOrKey) {
  if (!itemOrKey) return false;
  if (BALOI_OFFICE_ALLOWED_SUPERVISORS.length === 0) return true;
  const candidates = typeof itemOrKey === 'object'
    ? [
      itemOrKey.supervisor,
      itemOrKey.username,
      itemOrKey.user,
      itemOrKey.supervisor_name,
      itemOrKey.supervisorName,
      itemOrKey.spvr
    ].filter(Boolean).map(s => String(s).toLowerCase().trim())
    : [String(itemOrKey).toLowerCase().trim()];

  return candidates.some(clean => {
    return BALOI_OFFICE_ALLOWED_SUPERVISORS.some(allowed => {
      const a = allowed.toLowerCase();
      const prefix = a.split('@')[0];
      return clean === a || clean === prefix || clean.startsWith(prefix) || a.includes(clean);
    });
  });
}

// In-memory cache keyed by sub-office label
const supervisorCache = new Map();
const inFlightPromises = new Map();

/**
 * Clear supervisor cache when gateway endpoints or settings change.
 */
export function clearSupervisorCache() {
  supervisorCache.clear();
  supervisorUrlCache.clear();
}

/**
 * Resolve the Bearer auth header from gateway endpoints.
 * Only returns a token if an endpoint is explicitly configured for Iligan / LDN.
 * Does NOT fall back to other office tokens (e.g. Mandaue) to avoid 401 Unauthorized errors.
 */
function getIliganAuthHeader(gatewayEndpoints = []) {
  const eps = (gatewayEndpoints || []).filter(e => e && e.is_active !== false);

  // Look strictly for an endpoint configured for Iligan / LDN
  const ep = eps.find(e => {
    const sub = (e.sub_office || e.name || '').toLowerCase();
    const url = (e.baseUrl || '').toLowerCase();
    return sub.includes('iligan') || url.includes('stl-ldn-api') || sub.includes('ldn');
  });

  if (!ep || !ep.token) {
    return '';
  }

  const rawToken = ep.token.trim();
  return rawToken
    ? (rawToken.toLowerCase().startsWith('bearer ') ? rawToken : `Bearer ${rawToken}`)
    : '';
}

// 10-Minute in-memory cache for supervisor endpoints
const supervisorUrlCache = new Map();
const supervisorUrlInFlight = new Map();
const SUPERVISOR_CACHE_TTL = 10 * 60 * 1000;

/**
 * Helper to fetch and parse supervisor data from a list of candidate URLs
 * @param {Array<string>} urls
 * @param {string} authHeader
 * @param {Function|null} allowFn - (username: string) => boolean, or null to accept all
 * @returns {Promise<Object>}
 */
async function fetchSupervisorsFromUrls(urls, authHeader, allowFn = null) {
  // If requesting LDN supervisors without an active LDN token, skip to avoid 401 Unauthorized
  if (!authHeader && urls.some(u => u.includes('stl-ldn-api.com'))) {
    return {};
  }

  const headers = {
    'Accept': 'application/json, text/plain, */*',
    'Content-Type': 'application/json'
  };
  if (authHeader) {
    headers['Authorization'] = authHeader;
  }

  const merged = {};
  const now = Date.now();

  const applyRawList = (rawList) => {
    (rawList || []).forEach(item => {
      if (!item) return;
      const name = (
        item.name || item.fullName || item.full_name ||
        item.supervisor_name || item.username || ''
      ).trim().toUpperCase();

      const username = (item.username || item.email || '').trim().toLowerCase();

      if (allowFn) {
        const allowed = allowFn(item) || (username ? allowFn(username) : false) || (name ? allowFn(name) : false);
        if (!allowed) return;
      }

      if (name) {
        if (item.id !== undefined && item.id !== null) {
          merged[String(item.id).toLowerCase()] = name;
        }
        if (username) {
          merged[username] = name;
          merged[username.split('@')[0]] = name;
        }
        if (item.code) {
          merged[String(item.code).toLowerCase()] = name;
        }
      }
    });
  };

  await Promise.all(
    urls.map(async (url) => {
      const cacheKey = `${url}::${authHeader || ''}`;
      try {
        const cached = supervisorUrlCache.get(cacheKey);
        if (cached && (now - cached.timestamp) < SUPERVISOR_CACHE_TTL) {
          applyRawList(cached.data);
          return;
        }

        let inFlight = supervisorUrlInFlight.get(cacheKey);
        if (!inFlight) {
          inFlight = (async () => {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 6000);
            try {
              const res = await proxyFetch(url, { method: 'GET', headers, signal: controller.signal });
              clearTimeout(timeoutId);

              if (!res.ok) {
                // Cache empty result on 401/403/errors to prevent repeated API flooding
                supervisorUrlCache.set(cacheKey, { timestamp: Date.now(), data: [] });
                return [];
              }

              const json = await res.json();
              const rawList = Array.isArray(json)
                ? json
                : Array.isArray(json?.data)
                  ? json.data
                  : Array.isArray(json?.supervisors)
                    ? json.supervisors
                    : json?.data && typeof json.data === 'object'
                      ? [json.data]
                      : [];

              supervisorUrlCache.set(cacheKey, { timestamp: Date.now(), data: rawList });
              return rawList;
            } catch {
              clearTimeout(timeoutId);
              // Cache error state with timestamp so failed URLs are not constantly hammered
              supervisorUrlCache.set(cacheKey, { timestamp: Date.now(), data: [] });
              return [];
            } finally {
              supervisorUrlInFlight.delete(cacheKey);
            }
          })();
          supervisorUrlInFlight.set(cacheKey, inFlight);
        }

        const rawList = await inFlight;
        applyRawList(rawList);
      } catch {
        supervisorUrlCache.set(cacheKey, { timestamp: Date.now(), data: [] });
      }
    })
  );

  return merged;
}

// ─── ILIGAN SET B (id=7) ─────────────────────────────────────────────────────

/**
 * Fetch supervisors for ILIGAN SET B (supervisor?id=7)
 * @param {Array} gatewayEndpoints
 * @returns {Promise<Object>}
 */
export async function fetchIliganSupervisors(gatewayEndpoints = []) {
  const cacheKey = 'ILIGAN_SET_B';
  if (supervisorCache.has(cacheKey)) return supervisorCache.get(cacheKey);

  const authHeader = getIliganAuthHeader(gatewayEndpoints);
  if (!authHeader) return {};

  const result = await fetchSupervisorsFromUrls(
    ['https://stl-ldn-api.com/api/accountant/supervisor?id=7'],
    authHeader,
    isIliganAllowedSupervisor
  );

  supervisorCache.set(cacheKey, result);
  return result;
}

// ─── ILIGAN SET A (id=5 + id=8) ──────────────────────────────────────────────

/**
 * Fetch supervisors for ILIGAN SET A (supervisor?id=5 and supervisor?id=8).
 * Results from both endpoints are merged into a single map.
 * @param {Array} gatewayEndpoints
 * @returns {Promise<Object>}
 */
export async function fetchIliganSetASupervisors(gatewayEndpoints = []) {
  const cacheKey = 'ILIGAN_SET_A';
  if (supervisorCache.has(cacheKey)) return supervisorCache.get(cacheKey);

  const authHeader = getIliganAuthHeader(gatewayEndpoints);
  if (!authHeader) return {};

  const result = await fetchSupervisorsFromUrls(
    [
      'https://stl-ldn-api.com/api/accountant/supervisor?id=5',
      'https://stl-ldn-api.com/api/accountant/supervisor?id=8'
    ],
    authHeader,
    ILIGAN_SET_A_ALLOWED_SUPERVISORS.length > 0 ? isIliganSetAAllowedSupervisor : null
  );

  supervisorCache.set(cacheKey, result);
  return result;
}

// ─── LALA OFFICE (id=2) ──────────────────────────────────────────────────────

/**
 * Fetch supervisors for LALA OFFICE (supervisor?id=2).
 * @param {Array} gatewayEndpoints
 * @returns {Promise<Object>}
 */
export async function fetchLalaOfficeSupervisors(gatewayEndpoints = []) {
  const cacheKey = 'LALA_OFFICE';
  if (supervisorCache.has(cacheKey)) return supervisorCache.get(cacheKey);

  const authHeader = getIliganAuthHeader(gatewayEndpoints);
  if (!authHeader) return {};

  const result = await fetchSupervisorsFromUrls(
    ['https://stl-ldn-api.com/api/accountant/supervisor?id=2'],
    authHeader,
    LALA_OFFICE_ALLOWED_SUPERVISORS.length > 0 ? isLalaOfficeAllowedSupervisor : null
  );

  supervisorCache.set(cacheKey, result);
  return result;
}

// ─── BALOI OFFICE (id=6) ─────────────────────────────────────────────────────

/**
 * Fetch supervisors for BALOI OFFICE (supervisor?id=6).
 * @param {Array} gatewayEndpoints
 * @returns {Promise<Object>}
 */
export async function fetchBaloiOfficeSupervisors(gatewayEndpoints = []) {
  const cacheKey = 'BALOI_OFFICE';
  if (supervisorCache.has(cacheKey)) return supervisorCache.get(cacheKey);

  const authHeader = getIliganAuthHeader(gatewayEndpoints);
  if (!authHeader) return {};

  const result = await fetchSupervisorsFromUrls(
    ['https://stl-ldn-api.com/api/accountant/supervisor?id=6'],
    authHeader,
    BALOI_OFFICE_ALLOWED_SUPERVISORS.length > 0 ? isBaloiOfficeAllowedSupervisor : null
  );

  supervisorCache.set(cacheKey, result);
  return result;
}

// ─── MANDAUE (id=7) ─────────────────────────────────────────────────────────

/**
 * Fetch supervisors for Mandaue Central (supervisor?id=7)
 * @param {Array} gatewayEndpoints
 * @returns {Promise<Object>}
 */
export async function fetchMandaueSupervisors(gatewayEndpoints = []) {
  const cacheKey = 'MANDAUE_SUPERVISORS';
  if (supervisorCache.has(cacheKey)) return supervisorCache.get(cacheKey);

  const eps = (gatewayEndpoints || []).filter(e => e && e.is_active !== false);
  const mandaueEp = eps.find(e => {
    const sub = (e.sub_office || e.name || '').toLowerCase();
    const url = (e.baseUrl || '').toLowerCase();
    return sub.includes('mandaue') || url.includes('stl-mandaue') || sub === 'all';
  });
  const authHeader = mandaueEp?.token ? (mandaueEp.token.startsWith('Bearer ') ? mandaueEp.token : `Bearer ${mandaueEp.token}`) : '';

  const result = await fetchSupervisorsFromUrls(
    [
      'https://stl-mandaue-api.com/api/accountant/supervisor?id=2',
      'https://stl-mandaue-api.com/api/accountant/supervisor?id=7'
    ],
    authHeader,
    isMandaueOfficeAllowedSupervisor
  );

  supervisorCache.set(cacheKey, result);
  return result;
}

// ─── LANDASAN OFFICE SUPERVISORS ─────────────────────────────────────────────

/**
 * Fetch supervisors for LANDASAN OFFICE.
 * @param {Array} gatewayEndpoints
 * @returns {Promise<Object>}
 */
export async function fetchLandasanOfficeSupervisors(gatewayEndpoints = []) {
  const cacheKey = 'LANDASAN_OFFICE';
  if (supervisorCache.has(cacheKey)) return supervisorCache.get(cacheKey);

  const eps = (gatewayEndpoints || []).filter(e => e && e.is_active !== false);
  const landasanEp = eps.find(e => {
    const sub = (e.sub_office || e.name || '').toLowerCase();
    const url = (e.baseUrl || '').toLowerCase();
    return sub.includes('landasan') || url.includes('landasan');
  });

  let dynamicMap = {};
  if (landasanEp && landasanEp.baseUrl && landasanEp.token) {
    const authHeader = landasanEp.token.startsWith('Bearer ') ? landasanEp.token : `Bearer ${landasanEp.token}`;
    const baseUrl = landasanEp.baseUrl.replace(/\/+$/, '');
    dynamicMap = await fetchSupervisorsFromUrls(
      [
        `${baseUrl}/api/accountant/supervisor?id=1`,
        `${baseUrl}/api/accountant/supervisor?id=2`,
        `${baseUrl}/api/accountant/supervisor?id=3`,
        `${baseUrl}/api/accountant/supervisor?id=4`,
        `${baseUrl}/api/accountant/supervisor?id=5`,
        `${baseUrl}/api/accountant/supervisor?id=6`,
        `${baseUrl}/api/accountant/supervisor?id=7`,
        `${baseUrl}/api/accountant/supervisor?id=8`
      ],
      authHeader,
      isLandasanOfficeAllowedSupervisor
    );
  }

  const staticLandasanMap = {
    "parang-spvr-nelson": "PARANG-SPVR-NELSON",
    "parang-spvr-nelson@gfldn": "PARANG-SPVR-NELSON",
    "spvr-nelson": "PARANG-SPVR-NELSON",
    "nelson": "PARANG-SPVR-NELSON"
  };

  const result = { ...staticLandasanMap, ...dynamicMap };
  supervisorCache.set(cacheKey, result);
  return result;
}

// ─── PARANG SUB OFFICE SUPERVISORS ───────────────────────────────────────────

/**
 * Fetch supervisors for PARANG SUB OFFICE.
 * Strictly fetches/allows only: PARANG-SPVR-RODELITO, PARANG-SPVR-REYMARK, PARANG-SPVR-JONATHAN.
 * @param {Array} gatewayEndpoints
 * @returns {Promise<Object>}
 */
export async function fetchParangOfficeSupervisors(gatewayEndpoints = []) {
  const cacheKey = 'PARANG_OFFICE';
  if (supervisorCache.has(cacheKey)) return supervisorCache.get(cacheKey);

  const eps = (gatewayEndpoints || []).filter(e => e && e.is_active !== false);
  const parangEp = eps.find(e => {
    const sub = (e.sub_office || e.name || '').toLowerCase();
    const url = (e.baseUrl || '').toLowerCase();
    return sub.includes('parang') || url.includes('parang');
  });

  let dynamicMap = {};
  if (parangEp && parangEp.baseUrl && parangEp.token) {
    const authHeader = parangEp.token.startsWith('Bearer ') ? parangEp.token : `Bearer ${parangEp.token}`;
    const baseUrl = parangEp.baseUrl.replace(/\/+$/, '');
    dynamicMap = await fetchSupervisorsFromUrls(
      [
        `${baseUrl}/api/accountant/supervisor?id=1`,
        `${baseUrl}/api/accountant/supervisor?id=2`,
        `${baseUrl}/api/accountant/supervisor?id=3`,
        `${baseUrl}/api/accountant/supervisor?id=4`,
        `${baseUrl}/api/accountant/supervisor?id=5`,
        `${baseUrl}/api/accountant/supervisor?id=6`,
        `${baseUrl}/api/accountant/supervisor?id=7`,
        `${baseUrl}/api/accountant/supervisor?id=8`
      ],
      authHeader,
      isParangOfficeAllowedSupervisor
    );
  }

  const staticParangMap = {
    "parang-spvr-rodelito": "PARANG-SPVR-RODELITO",
    "parang-spvr-rodelito@gfldn": "PARANG-SPVR-RODELITO",
    "spvr-rodelito": "PARANG-SPVR-RODELITO",
    "rodelito": "PARANG-SPVR-RODELITO",

    "parang-spvr-reymark": "PARANG-SPVR-REYMARK",
    "parang-spvr-reymark@gfldn": "PARANG-SPVR-REYMARK",
    "spvr-reymark": "PARANG-SPVR-REYMARK",
    "reymark": "PARANG-SPVR-REYMARK",

    "parang-spvr-jonathan": "PARANG-SPVR-JONATHAN",
    "parang-spvr-jonathan@gfldn": "PARANG-SPVR-JONATHAN",
    "spvr-jonathan": "PARANG-SPVR-JONATHAN",
    "jonathan": "PARANG-SPVR-JONATHAN"
  };

  const result = { ...staticParangMap, ...dynamicMap };
  supervisorCache.set(cacheKey, result);
  return result;
}

// ─── N-KABUNTALAN SUB OFFICE SUPERVISORS ──────────────────────────────────────

/**
 * Fetch supervisors for N-KABUNTALAN SUB OFFICE.
 * Strictly fetches/allows only: NKABUNTALAN-SPVR-ROWEL.
 * @param {Array} gatewayEndpoints
 * @returns {Promise<Object>}
 */
export async function fetchNKabuntalanOfficeSupervisors(gatewayEndpoints = []) {
  const cacheKey = 'NKABUNTALAN_OFFICE';
  if (supervisorCache.has(cacheKey)) return supervisorCache.get(cacheKey);

  const eps = (gatewayEndpoints || []).filter(e => e && e.is_active !== false);
  const nkabuntalanEp = eps.find(e => {
    const sub = (e.sub_office || e.name || '').toLowerCase();
    const url = (e.baseUrl || '').toLowerCase();
    return sub.includes('kabuntalan') || url.includes('kabuntalan');
  });

  let dynamicMap = {};
  if (nkabuntalanEp && nkabuntalanEp.baseUrl && nkabuntalanEp.token) {
    const authHeader = nkabuntalanEp.token.startsWith('Bearer ') ? nkabuntalanEp.token : `Bearer ${nkabuntalanEp.token}`;
    const baseUrl = nkabuntalanEp.baseUrl.replace(/\/+$/, '');
    dynamicMap = await fetchSupervisorsFromUrls(
      [
        `${baseUrl}/api/accountant/supervisor?id=1`,
        `${baseUrl}/api/accountant/supervisor?id=2`,
        `${baseUrl}/api/accountant/supervisor?id=3`,
        `${baseUrl}/api/accountant/supervisor?id=4`,
        `${baseUrl}/api/accountant/supervisor?id=5`,
        `${baseUrl}/api/accountant/supervisor?id=6`,
        `${baseUrl}/api/accountant/supervisor?id=7`,
        `${baseUrl}/api/accountant/supervisor?id=8`
      ],
      authHeader,
      isNKabuntalanOfficeAllowedSupervisor
    );
  }

  const staticNKabuntalanMap = {
    "nkabuntalan-spvr-rowel": "NKABUNTALAN-SPVR-ROWEL",
    "nkabuntalan-spvr-rowel@gfldn": "NKABUNTALAN-SPVR-ROWEL",
    "n-kabuntalan-spvr-rowel": "NKABUNTALAN-SPVR-ROWEL",
    "n-kabuntalan-spvr-rowel@gfldn": "NKABUNTALAN-SPVR-ROWEL",
    "spvr-rowel": "NKABUNTALAN-SPVR-ROWEL",
    "rowel": "NKABUNTALAN-SPVR-ROWEL"
  };

  const result = { ...staticNKabuntalanMap, ...dynamicMap };
  supervisorCache.set(cacheKey, result);
  return result;
}

// ─── NORTH UPI SUB OFFICE SUPERVISORS ────────────────────────────────────────

/**
 * Fetch supervisors for NORTH UPI SUB OFFICE.
 * Strictly fetches/allows only: Joevert, Livelo, Armando, Wilboren, Pasawiran, Kinimi-Ago, Ago, Mosher/Bai, Ken, Galinato, Cedric.
 * @param {Array} gatewayEndpoints
 * @returns {Promise<Object>}
 */
export async function fetchNorthUpiOfficeSupervisors(gatewayEndpoints = []) {
  const cacheKey = 'NORTH_UPI_OFFICE';
  if (supervisorCache.has(cacheKey)) return supervisorCache.get(cacheKey);

  const eps = (gatewayEndpoints || []).filter(e => e && e.is_active !== false);
  const upiEp = eps.find(e => {
    const sub = (e.sub_office || e.name || '').toLowerCase();
    const url = (e.baseUrl || '').toLowerCase();
    return sub.includes('upi') || url.includes('upi');
  });

  let dynamicMap = {};
  if (upiEp && upiEp.baseUrl && upiEp.token) {
    const authHeader = upiEp.token.startsWith('Bearer ') ? upiEp.token : `Bearer ${upiEp.token}`;
    const baseUrl = upiEp.baseUrl.replace(/\/+$/, '');
    dynamicMap = await fetchSupervisorsFromUrls(
      [
        `${baseUrl}/api/accountant/supervisor?id=1`,
        `${baseUrl}/api/accountant/supervisor?id=2`,
        `${baseUrl}/api/accountant/supervisor?id=3`,
        `${baseUrl}/api/accountant/supervisor?id=4`,
        `${baseUrl}/api/accountant/supervisor?id=5`,
        `${baseUrl}/api/accountant/supervisor?id=6`,
        `${baseUrl}/api/accountant/supervisor?id=7`,
        `${baseUrl}/api/accountant/supervisor?id=8`
      ],
      authHeader,
      isNorthUpiOfficeAllowedSupervisor
    );
  }

  const staticNorthUpiMap = {
    "upi-spvr-joevert": "UPI-SPVR-JOEVERT",
    "upi-spvr-joevert@gfldn": "UPI-SPVR-JOEVERT",
    "spvr-joevert": "UPI-SPVR-JOEVERT",
    "joevert": "UPI-SPVR-JOEVERT",

    "upi-spvr-livelo": "UPI-SPVR-LIVELO",
    "upi-spvr-livelo@gfldn": "UPI-SPVR-LIVELO",
    "spvr-livelo": "UPI-SPVR-LIVELO",
    "livelo": "UPI-SPVR-LIVELO",

    "upi-spvr-armando": "UPI-SPVR-ARMANDO",
    "upi-spvr-armando@gfldn": "UPI-SPVR-ARMANDO",
    "spvr-armando": "UPI-SPVR-ARMANDO",
    "armando": "UPI-SPVR-ARMANDO",

    "upi-spvr-wilboren": "UPI-SPVR-WILBOREN",
    "upi-spvr-wilboren@gfldn": "UPI-SPVR-WILBOREN",
    "spvr-wilboren": "UPI-SPVR-WILBOREN",
    "wilboren": "UPI-SPVR-WILBOREN",

    "upi-spvr-pasawiran": "UPI-SPVR-PASAWIRAN",
    "upi-spvr-pasawiran@gfldn": "UPI-SPVR-PASAWIRAN",
    "spvr-pasawiran": "UPI-SPVR-PASAWIRAN",
    "pasawiran": "UPI-SPVR-PASAWIRAN",

    "dbs-spvr-kinimi-ago": "DBS-SPVR-KINIMI-AGO",
    "dbs-spvr-kinimi-ago@gfldn": "DBS-SPVR-KINIMI-AGO",
    "spvr-kinimi-ago": "DBS-SPVR-KINIMI-AGO",
    "kinimi-ago": "DBS-SPVR-KINIMI-AGO",

    "dbs-spvr-ago": "DBS-SPVR-AGO",
    "dbs-spvr-ago@gfldn": "DBS-SPVR-AGO",
    "spvr-ago": "DBS-SPVR-AGO",
    "ago": "DBS-SPVR-AGO",

    "upi-spvr-mosher/bai": "UPI-SPVR-MOSHER/BAI",
    "upi-spvr-mosher/bai@gfldn": "UPI-SPVR-MOSHER/BAI",
    "upi-spvr-mosher-bai": "UPI-SPVR-MOSHER/BAI",
    "upi-spvr-mosher-bai@gfldn": "UPI-SPVR-MOSHER/BAI",
    "upi-spvr-mosher": "UPI-SPVR-MOSHER/BAI",
    "spvr-mosher": "UPI-SPVR-MOSHER/BAI",
    "mosher/bai": "UPI-SPVR-MOSHER/BAI",
    "mosher-bai": "UPI-SPVR-MOSHER/BAI",
    "mosher": "UPI-SPVR-MOSHER/BAI",

    "upi-spvr-ken": "UPI-SPVR-KEN",
    "upi-spvr-ken@gfldn": "UPI-SPVR-KEN",
    "spvr-ken": "UPI-SPVR-KEN",
    "ken": "UPI-SPVR-KEN",

    "upi-spvr-galinato": "UPI-SPVR-GALINATO",
    "upi-spvr-galinato@gfldn": "UPI-SPVR-GALINATO",
    "spvr-galinato": "UPI-SPVR-GALINATO",
    "galinato": "UPI-SPVR-GALINATO",

    "upi-spvr-cedric": "UPI-SPVR-CEDRIC",
    "upi-spvr-cedric@gfldn": "UPI-SPVR-CEDRIC",
    "spvr-cedric": "UPI-SPVR-CEDRIC",
    "cedric": "UPI-SPVR-CEDRIC"
  };

  const result = { ...staticNorthUpiMap, ...dynamicMap };
  supervisorCache.set(cacheKey, result);
  return result;
}

// ─── SOUTH UPI SUB OFFICE SUPERVISORS ────────────────────────────────────────

/**
 * Fetch supervisors for SOUTH UPI SUB OFFICE.
 * Strictly fetches/allows only: Guiamad, Asrap, Valdez, Lu, Roland, Mark, Rommel.
 * @param {Array} gatewayEndpoints
 * @returns {Promise<Object>}
 */
export async function fetchSouthUpiOfficeSupervisors(gatewayEndpoints = []) {
  const cacheKey = 'SOUTH_UPI_OFFICE';
  if (supervisorCache.has(cacheKey)) return supervisorCache.get(cacheKey);

  const eps = (gatewayEndpoints || []).filter(e => e && e.is_active !== false);
  const southUpiEp = eps.find(e => {
    const sub = (e.sub_office || e.name || '').toLowerCase();
    const url = (e.baseUrl || '').toLowerCase();
    const isSouth = sub.includes('south') || url.includes('south');
    const isUpi = sub.includes('upi') || url.includes('upi');
    return isSouth && isUpi;
  });

  let dynamicMap = {};
  if (southUpiEp && southUpiEp.baseUrl && southUpiEp.token) {
    const authHeader = southUpiEp.token.startsWith('Bearer ') ? southUpiEp.token : `Bearer ${southUpiEp.token}`;
    const baseUrl = southUpiEp.baseUrl.replace(/\/+$/, '');
    dynamicMap = await fetchSupervisorsFromUrls(
      [
        `${baseUrl}/api/accountant/supervisor?id=1`,
        `${baseUrl}/api/accountant/supervisor?id=2`,
        `${baseUrl}/api/accountant/supervisor?id=3`,
        `${baseUrl}/api/accountant/supervisor?id=4`,
        `${baseUrl}/api/accountant/supervisor?id=5`,
        `${baseUrl}/api/accountant/supervisor?id=6`,
        `${baseUrl}/api/accountant/supervisor?id=7`,
        `${baseUrl}/api/accountant/supervisor?id=8`
      ],
      authHeader,
      isSouthUpiOfficeAllowedSupervisor
    );
  }

  const staticSouthUpiMap = {
    "upi-spvr-guiamad": "UPI-SPVR-GUIAMAD",
    "upi-spvr-guiamad@gfldn": "UPI-SPVR-GUIAMAD",
    "southupi-spvr-guiamad": "UPI-SPVR-GUIAMAD",
    "spvr-guiamad": "UPI-SPVR-GUIAMAD",
    "guiamad": "UPI-SPVR-GUIAMAD",

    "southupi-spvr-asrap": "SOUTHUPI-SPVR-ASRAP",
    "southupi-spvr-asrap@gfldn": "SOUTHUPI-SPVR-ASRAP",
    "upi-spvr-asrap": "SOUTHUPI-SPVR-ASRAP",
    "spvr-asrap": "SOUTHUPI-SPVR-ASRAP",
    "asrap": "SOUTHUPI-SPVR-ASRAP",

    "spvr-valdez-southupi": "SPVR-VALDEZ-SOUTHUPI",
    "spvr-valdez-southupi@gfldn": "SPVR-VALDEZ-SOUTHUPI",
    "southupi-spvr-valdez": "SPVR-VALDEZ-SOUTHUPI",
    "valdez-southupi": "SPVR-VALDEZ-SOUTHUPI",
    "spvr-valdez": "SPVR-VALDEZ-SOUTHUPI",
    "valdez": "SPVR-VALDEZ-SOUTHUPI",

    "southupi-spvr-lu": "SOUTHUPI-SPVR-LU",
    "southupi-spvr-lu@gfldn": "SOUTHUPI-SPVR-LU",
    "upi-spvr-lu": "SOUTHUPI-SPVR-LU",
    "spvr-lu": "SOUTHUPI-SPVR-LU",
    "lu": "SOUTHUPI-SPVR-LU",

    "southupi-spvr-roland": "SOUTHUPI-SPVR-ROLAND",
    "southupi-spvr-roland@gfldn": "SOUTHUPI-SPVR-ROLAND",
    "upi-spvr-roland": "SOUTHUPI-SPVR-ROLAND",
    "spvr-roland": "SOUTHUPI-SPVR-ROLAND",
    "roland": "SOUTHUPI-SPVR-ROLAND",

    "southupi-spvr-mark": "SOUTHUPI-SPVR-MARK",
    "southupi-spvr-mark@gfldn": "SOUTHUPI-SPVR-MARK",
    "upi-spvr-mark": "SOUTHUPI-SPVR-MARK",
    "spvr-mark": "SOUTHUPI-SPVR-MARK",
    "mark": "SOUTHUPI-SPVR-MARK",

    "southupi-spvr-rommel": "SOUTHUPI-SPVR-ROMMEL",
    "southupi-spvr-rommel@gfldn": "SOUTHUPI-SPVR-ROMMEL",
    "upi-spvr-rommel": "SOUTHUPI-SPVR-ROMMEL",
    "spvr-rommel": "SOUTHUPI-SPVR-ROMMEL",
    "rommel": "SOUTHUPI-SPVR-ROMMEL"
  };

  const result = { ...staticSouthUpiMap, ...dynamicMap };
  supervisorCache.set(cacheKey, result);
  return result;
}

/**
 * Fetches supervisors for DOS/AWANG OFFICE.
 * @param {Array} gatewayEndpoints
 * @returns {Promise<Object>}
 */
export async function fetchDosAwangOfficeSupervisors(gatewayEndpoints = []) {
  const cacheKey = 'DOS_AWANG_OFFICE';
  if (supervisorCache.has(cacheKey)) return supervisorCache.get(cacheKey);

  const eps = (gatewayEndpoints || []).filter(e => e && e.is_active !== false);
  const dosAwangEp = eps.find(e => {
    const sub = (e.sub_office || e.name || '').toLowerCase();
    const url = (e.baseUrl || '').toLowerCase();
    return sub.includes('awang') || sub.includes('dos') || url.includes('awang') || url.includes('dos');
  });

  let dynamicMap = {};
  if (dosAwangEp && dosAwangEp.baseUrl && dosAwangEp.token) {
    const authHeader = dosAwangEp.token.startsWith('Bearer ') ? dosAwangEp.token : `Bearer ${dosAwangEp.token}`;
    const baseUrl = dosAwangEp.baseUrl.replace(/\/+$/, '');
    dynamicMap = await fetchSupervisorsFromUrls(
      [
        `${baseUrl}/api/accountant/supervisor?id=1`,
        `${baseUrl}/api/accountant/supervisor?id=2`,
        `${baseUrl}/api/accountant/supervisor?id=3`,
        `${baseUrl}/api/accountant/supervisor?id=4`,
        `${baseUrl}/api/accountant/supervisor?id=5`,
        `${baseUrl}/api/accountant/supervisor?id=6`,
        `${baseUrl}/api/accountant/supervisor?id=7`,
        `${baseUrl}/api/accountant/supervisor?id=8`
      ],
      authHeader,
      isDosAwangOfficeAllowedSupervisor
    );
  }

  const staticDosAwangMap = {
    "dos/awang-spvr-ramsie": "DOS/AWANG-SPVR-RAMSIE",
    "dos-awang-spvr-ramsie": "DOS/AWANG-SPVR-RAMSIE",
    "dos/awang-spvr-ramsie@gfldn": "DOS/AWANG-SPVR-RAMSIE",
    "dos-awang-spvr-ramsie@gfldn": "DOS/AWANG-SPVR-RAMSIE",
    "spvr-ramsie": "DOS/AWANG-SPVR-RAMSIE",
    "ramsie": "DOS/AWANG-SPVR-RAMSIE",

    "dos/awang-spvr-norodin": "DOS/AWANG-SPVR-NORODIN",
    "dos-awang-spvr-norodin": "DOS/AWANG-SPVR-NORODIN",
    "dos/awang-spvr-norodin@gfldn": "DOS/AWANG-SPVR-NORODIN",
    "dos-awang-spvr-norodin@gfldn": "DOS/AWANG-SPVR-NORODIN",
    "spvr-norodin": "DOS/AWANG-SPVR-NORODIN",
    "norodin": "DOS/AWANG-SPVR-NORODIN",

    "dos/awang-spvr-jonny": "DOS/AWANG-SPVR-JONNY",
    "dos-awang-spvr-jonny": "DOS/AWANG-SPVR-JONNY",
    "dos/awang-spvr-jonny@gfldn": "DOS/AWANG-SPVR-JONNY",
    "dos-awang-spvr-jonny@gfldn": "DOS/AWANG-SPVR-JONNY",
    "dos/awang-spvr-johnny": "DOS/AWANG-SPVR-JONNY",
    "dos-awang-spvr-johnny": "DOS/AWANG-SPVR-JONNY",
    "spvr-jonny": "DOS/AWANG-SPVR-JONNY",
    "spvr-johnny": "DOS/AWANG-SPVR-JONNY",
    "jonny": "DOS/AWANG-SPVR-JONNY",
    "johnny": "DOS/AWANG-SPVR-JONNY",

    "dos/awang-spvr-marlon": "DOS/AWANG-SPVR-MARLON",
    "dos-awang-spvr-marlon": "DOS/AWANG-SPVR-MARLON",
    "dos/awang-spvr-marlon@gfldn": "DOS/AWANG-SPVR-MARLON",
    "dos-awang-spvr-marlon@gfldn": "DOS/AWANG-SPVR-MARLON",
    "spvr-marlon": "DOS/AWANG-SPVR-MARLON",

    "dos/awang-spvr-harif": "DOS/AWANG-SPVR-HARIF",
    "dos-awang-spvr-harif": "DOS/AWANG-SPVR-HARIF",
    "dos/awang-spvr-harif@gfldn": "DOS/AWANG-SPVR-HARIF",
    "dos-awang-spvr-harif@gfldn": "DOS/AWANG-SPVR-HARIF",
    "spvr-harif": "DOS/AWANG-SPVR-HARIF",
    "harif": "DOS/AWANG-SPVR-HARIF"
  };

  const result = { ...staticDosAwangMap, ...dynamicMap };
  supervisorCache.set(cacheKey, result);
  return result;
}

/**
 * Fetches supervisors for MAGSUR OFFICE.
 * @param {Array} gatewayEndpoints
 * @returns {Promise<Object>}
 */
export async function fetchMagsurOfficeSupervisors(gatewayEndpoints = []) {
  const cacheKey = 'MAGSUR_OFFICE';
  if (supervisorCache.has(cacheKey)) return supervisorCache.get(cacheKey);

  const eps = (gatewayEndpoints || []).filter(e => e && e.is_active !== false);
  const magsurEp = eps.find(e => {
    const sub = (e.sub_office || e.name || '').toLowerCase();
    const url = (e.baseUrl || '').toLowerCase();
    return sub.includes('magsur') || (sub.includes('maguindanao') && sub.includes('sur')) ||
      url.includes('magsur') || (url.includes('maguindanao') && url.includes('sur'));
  });

  let dynamicMap = {};
  if (magsurEp && magsurEp.baseUrl && magsurEp.token) {
    const authHeader = magsurEp.token.startsWith('Bearer ') ? magsurEp.token : `Bearer ${magsurEp.token}`;
    const baseUrl = magsurEp.baseUrl.replace(/\/+$/, '');
    dynamicMap = await fetchSupervisorsFromUrls(
      [
        `${baseUrl}/api/accountant/supervisor?id=1`,
        `${baseUrl}/api/accountant/supervisor?id=2`,
        `${baseUrl}/api/accountant/supervisor?id=3`,
        `${baseUrl}/api/accountant/supervisor?id=4`,
        `${baseUrl}/api/accountant/supervisor?id=5`,
        `${baseUrl}/api/accountant/supervisor?id=6`,
        `${baseUrl}/api/accountant/supervisor?id=7`,
        `${baseUrl}/api/accountant/supervisor?id=8`
      ],
      authHeader,
      isMagsurOfficeAllowedSupervisor
    );
  }

  const staticMagsurMap = {
    "ampatuan-spvr-bai": "AMPATUAN-SPVR-BAI",
    "ampatuan-spvr-bai@gfldn": "AMPATUAN-SPVR-BAI",

    "ampatuan-spvr-utto": "AMPATUAN-SPVR-UTTO",
    "ampatuan-spvr-utto@gfldn": "AMPATUAN-SPVR-UTTO",

    "ampatuan-spvr-teddy": "AMPATUAN-SPVR-TEDDY",
    "ampatuan-spvr-teddy@gfldn": "AMPATUAN-SPVR-TEDDY",

    "datupiang-spvr-pots3": "DATUPIANG-SPVR-POTS3",
    "datupiang-spvr-pots3@gfldn": "DATUPIANG-SPVR-POTS3",

    "das-spvr-brito": "DAS-SPVR-BRITO",
    "das-spvr-brito@gfldn": "DAS-SPVR-BRITO",

    "ampatuan-spvr-kauran": "AMPATUAN-SPVR-KAURAN",
    "ampatuan-spvr-kauran@gfldn": "AMPATUAN-SPVR-KAURAN",

    "das-spvr-jerao": "DAS-SPVR-JERAO",
    "das-spvr-jerao@gfldn": "DAS-SPVR-JERAO",

    "das-spvr-jerao-2": "DAS-SPVR-JERAO-2",
    "das-spvr-jerao-2@gfldn": "DAS-SPVR-JERAO-2",

    "ampatuan-spvr-kapinpilan": "AMPATUAN-SPVR-KAPINPILAN",
    "ampatuan-spvr-kapinpilan@gfldn": "AMPATUAN-SPVR-KAPINPILAN",

    "datupiang-spvr-pots": "DATUPIANG-SPVR-POTS",
    "datupiang-spvr-pots@gfldn": "DATUPIANG-SPVR-POTS",

    "shariffaguak-spvr-nasrin": "SHARIFFAGUAK-SPVR-NASRIN",
    "shariffaguak-spvr-nasrin@gfldn": "SHARIFFAGUAK-SPVR-NASRIN",

    "paglas-spvr-castaños": "PAGLAS-SPVR-CASTAÑOS",
    "paglas-spvr-castaños@gfldn": "PAGLAS-SPVR-CASTAÑOS",
    "paglas-spvr-castanos": "PAGLAS-SPVR-CASTAÑOS",
    "paglas-spvr-castanos@gfldn": "PAGLAS-SPVR-CASTAÑOS",

    "dos-spvr-albaser": "DOS-SPVR-ALBASER",
    "dos-spvr-albaser@gfldn": "DOS-SPVR-ALBASER",

    "paglas-spvr-madidis": "PAGLAS-SPVR-MADIDIS",
    "paglas-spvr-madidis@gfldn": "PAGLAS-SPVR-MADIDIS",

    "paglas-spvr-suit": "PAGLAS-SPVR-SUIT",
    "paglas-spvr-suit@gfldn": "PAGLAS-SPVR-SUIT",

    "datuhoffer-spvr-limpongo": "DATUHOFFER-SPVR-LIMPONGO",
    "datuhoffer-spvr-limpongo@gfldn": "DATUHOFFER-SPVR-LIMPONGO",

    "montawal-spvr-pots": "MONTAWAL-SPVR-POTS",
    "montawal-spvr-pots@gfldn": "MONTAWAL-SPVR-POTS",

    "pagalungan-spvr-pots": "PAGALUNGAN-SPVR-POTS",
    "pagalungan-spvr-pots@gfldn": "PAGALUNGAN-SPVR-POTS",

    "shariffaguak-spvr-resty": "SHARIFFAGUAK-SPVR-RESTY",
    "shariffaguak-spvr-resty@gfldn": "SHARIFFAGUAK-SPVR-RESTY",

    "shariffaguak-spvr-mike": "SHARIFFAGUAK-SPVR-MIKE",
    "shariffaguak-spvr-mike@gfldn": "SHARIFFAGUAK-SPVR-MIKE",

    "shariffaguak-spvr-madz": "SHARIFFAGUAK-SPVR-MADZ",
    "shariffaguak-spvr-madz@gfldn": "SHARIFFAGUAK-SPVR-MADZ",

    "shariffaguak-spvr-bai": "SHARIFFAGUAK-SPVR-BAI",
    "shariffaguak-spvr-bai@gfldn": "SHARIFFAGUAK-SPVR-BAI",

    "dalican-spvr-guiaman": "DALICAN-SPVR-GUIAMAN",
    "dalican-spvr-guiaman@gfldn": "DALICAN-SPVR-GUIAMAN",

    "das-spvr-utto": "DAS-SPVR-UTTO",
    "das-spvr-utto@gfldn": "DAS-SPVR-UTTO",

    "paglas-spvr-salbo": "PAGLAS-SPVR-SALBO",
    "paglas-spvr-salbo@gfldn": "PAGLAS-SPVR-SALBO",

    "das-spvr-bai": "DAS-SPVR-BAI",
    "das-spvr-bai@gfldn": "DAS-SPVR-BAI",

    "mamasapano-spvr-bai": "MAMASAPANO-SPVR-BAI",
    "mamasapano-spvr-bai@gfldn": "MAMASAPANO-SPVR-BAI",

    "mamasapano-spvr-alonto": "MAMASAPANO-SPVR-ALONTO",
    "mamasapano-spvr-alonto@gfldn": "MAMASAPANO-SPVR-ALONTO",

    "buluan-spvr-bai": "BULUAN-SPVR-BAI",
    "buluan-spvr-bai@gfldn": "BULUAN-SPVR-BAI",

    "buluan-spvr-jay": "BULUAN-SPVR-JAY",
    "buluan-spvr-jay@gfldn": "BULUAN-SPVR-JAY",

    "rajahbuayan-spvr-mamasahid": "RAJAHBUAYAN-SPVR-MAMASAHID",
    "rajahbuayan-spvr-mamasahid@gfldn": "RAJAHBUAYAN-SPVR-MAMASAHID",

    "rajahbuayan-spvr-bai": "RAJAHBUAYAN-SPVR-BAI",
    "rajahbuayan-spvr-bai@gfldn": "RAJAHBUAYAN-SPVR-BAI",

    "ampatuan-spvr-poblacion": "AMPATUAN-SPVR-POBLACION",
    "ampatuan-spvr-poblacion@gfldn": "AMPATUAN-SPVR-POBLACION",

    "datusaudi-spvr mahid-2": "DATUSAUDI-SPVR MAHID-2",
    "datusaudi-spvr-mahid-2": "DATUSAUDI-SPVR MAHID-2",
    "datusaudi-spvr-mahid-2@gfldn": "DATUSAUDI-SPVR MAHID-2",

    "datusaudi-spvr mahid": "DATUSAUDI-SPVR MAHID",
    "datusaudi-spvr-mahid": "DATUSAUDI-SPVR MAHID",
    "datusaudi-spvr-mahid@gfldn": "DATUSAUDI-SPVR MAHID",

    "datupiang-spvr-padjero": "DATUPIANG-SPVR-PADJERO",
    "datupiang-spvr-padjero@gfldn": "DATUPIANG-SPVR-PADJERO",

    "saidona-spvr-dali": "SAIDONA-SPVR-DALI",
    "saidona-spvr-dali@gfldn": "SAIDONA-SPVR-DALI"
  };

  const result = { ...staticMagsurMap, ...dynamicMap };
  supervisorCache.set(cacheKey, result);
  return result;
}

// ─── COTABATO OFFICE SUPERVISORS (stl-cotabato-api.com) ──────────────────────

/**
 * Fetch supervisors for COTABATO OFFICE (supervisor?id=2).
 * @param {Array} gatewayEndpoints
 * @returns {Promise<Object>}
 */
export async function fetchCotabatoOfficeSupervisors(gatewayEndpoints = []) {
  const cacheKey = 'COTABATO_OFFICE';
  if (supervisorCache.has(cacheKey)) return supervisorCache.get(cacheKey);

  const eps = (gatewayEndpoints || []).filter(e => e && e.is_active !== false);
  const cotabatoEp = eps.find(e => {
    const sub = (e.sub_office || e.name || '').toLowerCase();
    const url = (e.baseUrl || '').toLowerCase();
    return sub.includes('cotabato') || url.includes('stl-cotabato-api');
  });

  let dynamicMap = {};
  if (cotabatoEp && cotabatoEp.baseUrl && cotabatoEp.token) {
    const authHeader = cotabatoEp.token.startsWith('Bearer ') ? cotabatoEp.token : `Bearer ${cotabatoEp.token}`;
    const baseUrl = cotabatoEp.baseUrl.replace(/\/+$/, '');
    dynamicMap = await fetchSupervisorsFromUrls(
      [`${baseUrl}/api/accountant/supervisor?id=2`],
      authHeader,
      isCotabatoOfficeAllowedSupervisor
    );
  }

  const result = { ...COTABATO_STATIC_SUPERVISORS, ...dynamicMap };
  supervisorCache.set(cacheKey, result);
  return result;
}

/**
 * Fetch all supervisors (Mandaue + SET A + SET B + LALA + BALOI + LANDASAN + PARANG + N-KABUNTALAN + NORTH UPI + SOUTH UPI + DOS/AWANG + MAGSUR + COTABATO) merged into one map.
 * @param {Array} gatewayEndpoints
 * @returns {Promise<Object>}
 */
export async function fetchAllIliganSupervisors(gatewayEndpoints = []) {
  const cacheKey = 'ALL_SUPERVISORS';
  if (supervisorCache.has(cacheKey)) return supervisorCache.get(cacheKey);

  if (inFlightPromises.has(cacheKey)) {
    return inFlightPromises.get(cacheKey);
  }

  const promise = (async () => {
    try {
      const [mandaue, setA, setB, lala, baloi, landasan, parang, nkabuntalan, northUpi, southUpi, dosAwang, magsur, cotabato] = await Promise.all([
        fetchMandaueSupervisors(gatewayEndpoints),
        fetchIliganSetASupervisors(gatewayEndpoints),
        fetchIliganSupervisors(gatewayEndpoints),
        fetchLalaOfficeSupervisors(gatewayEndpoints),
        fetchBaloiOfficeSupervisors(gatewayEndpoints),
        fetchLandasanOfficeSupervisors(gatewayEndpoints),
        fetchParangOfficeSupervisors(gatewayEndpoints),
        fetchNKabuntalanOfficeSupervisors(gatewayEndpoints),
        fetchNorthUpiOfficeSupervisors(gatewayEndpoints),
        fetchSouthUpiOfficeSupervisors(gatewayEndpoints),
        fetchDosAwangOfficeSupervisors(gatewayEndpoints),
        fetchMagsurOfficeSupervisors(gatewayEndpoints),
        fetchCotabatoOfficeSupervisors(gatewayEndpoints)
      ]);
      const merged = { ...mandaue, ...setB, ...setA, ...lala, ...baloi, ...landasan, ...parang, ...nkabuntalan, ...northUpi, ...southUpi, ...dosAwang, ...magsur, ...cotabato };
      supervisorCache.set(cacheKey, merged);
      return merged;
    } finally {
      inFlightPromises.delete(cacheKey);
    }
  })();

  inFlightPromises.set(cacheKey, promise);
  return promise;
}

/**
 * Fetch supervisors scoped strictly to a specific sub-office.
 * Avoids cross-office endpoint requests and prevents numeric ID collisions.
 * @param {string} subOffice - Sub-office name or alias
 * @param {Array} gatewayEndpoints - Active gateway endpoints
 * @returns {Promise<Object>}
 */
export async function fetchSupervisorsForSubOffice(subOffice = '', gatewayEndpoints = []) {
  const norm = normalizeSubOfficeName(subOffice);
  switch (norm) {
    case 'MANDAUE':
      return fetchMandaueSupervisors(gatewayEndpoints);
    case 'ILIGAN_SET_A':
      return fetchIliganSetASupervisors(gatewayEndpoints);
    case 'ILIGAN_SET_B':
      return fetchIliganSupervisors(gatewayEndpoints);
    case 'ILIGAN': {
      const [setA, setB] = await Promise.all([
        fetchIliganSetASupervisors(gatewayEndpoints),
        fetchIliganSupervisors(gatewayEndpoints)
      ]);
      return { ...setB, ...setA };
    }
    case 'LALA':
      return fetchLalaOfficeSupervisors(gatewayEndpoints);
    case 'BALOI':
      return fetchBaloiOfficeSupervisors(gatewayEndpoints);
    case 'LANDASAN':
      return fetchLandasanOfficeSupervisors(gatewayEndpoints);
    case 'PARANG':
      return fetchParangOfficeSupervisors(gatewayEndpoints);
    case 'NKABUNTALAN':
      return fetchNKabuntalanOfficeSupervisors(gatewayEndpoints);
    case 'NORTH_UPI':
      return fetchNorthUpiOfficeSupervisors(gatewayEndpoints);
    case 'SOUTH_UPI':
      return fetchSouthUpiOfficeSupervisors(gatewayEndpoints);
    case 'DOS_AWANG':
      return fetchDosAwangOfficeSupervisors(gatewayEndpoints);
    case 'MAGSUR':
      return fetchMagsurOfficeSupervisors(gatewayEndpoints);
    case 'COTABATO':
      return fetchCotabatoOfficeSupervisors(gatewayEndpoints);
    case 'ALL':
    default:
      return fetchAllIliganSupervisors(gatewayEndpoints);
  }
}

// ─── Display Name Resolution ──────────────────────────────────────────────────

/**
 * Resolve display name for a supervisor key, optionally scoped to a sub-office.
 * When subOffice is supplied, prevents cross-office supervisor leakage and ID collisions.
 * @param {string} key - Supervisor username, ID, or handle
 * @param {Object} dynamicMap - Fetched supervisor dictionary for this office
 * @param {string} subOffice - Sub-office name
 * @returns {string}
 */
export function resolveSupervisorDisplayName(key, dynamicMap = {}, subOffice = '') {
  if (!key) return 'N/A';
  const cleanKey = String(key).trim().toLowerCase();
  const prefix = cleanKey.split('@')[0];
  const withoutSpvr = cleanKey.replace(/^spvr-/, '');
  const withSpvr = `spvr-${withoutSpvr}`;
  const normOffice = normalizeSubOfficeName(subOffice);
  const staticMap = getStaticSupervisorsForSubOffice(normOffice);

  const lookupCandidate = (map) => {
    if (!map || typeof map !== 'object') return null;
    return map[cleanKey] || map[prefix] || map[withoutSpvr] || map[withSpvr] || null;
  };

  // 1. Dynamic Map check (from live gateway API endpoints for this office)
  let candidate = lookupCandidate(dynamicMap);

  // If candidate was found in dynamicMap, verify it belongs to this sub-office
  if (candidate && normOffice !== 'ALL') {
    if (!isAllowedSupervisorForOffice(candidate, normOffice)) {
      // Foreign or clobbered supervisor entry in dynamicMap, ignore it!
      candidate = null;
    }
  }

  // 2. Static Map check strictly for this sub-office
  if (!candidate) {
    candidate = lookupCandidate(staticMap);
  }

  // 3. Validation: If candidate found and subOffice is specified, verify it belongs to this sub-office
  if (candidate && normOffice !== 'ALL') {
    if (isAllowedSupervisorForOffice(candidate, normOffice)) {
      return candidate;
    }
    // Block foreign supervisor from another sub-office
    candidate = null;
  }

  if (candidate) return candidate;

  // 4. Global fallback ONLY if sub-office is 'ALL' or unknown
  if (normOffice === 'ALL') {
    const globalMatch = lookupCandidate(DEFAULT_SUPERVISOR_NAMES);
    if (globalMatch) return globalMatch;
  }

  // 5. If key itself is already a formatted full name (not ID, not email, not spvr- handle)
  if (!/^\d+$/.test(cleanKey) && !cleanKey.includes('@') && !cleanKey.startsWith('spvr-')) {
    if (normOffice === 'ALL' || isAllowedSupervisorForOffice(key, normOffice)) {
      return String(key).toUpperCase();
    }
  }

  return String(key).toUpperCase();
}

/**
 * Robust resolution of Sales Supervisor for a ticket object, strictly scoped to the ticket's sub-office.
 * @param {Object} ticket - Ticket / record object
 * @param {Object} dynamicMap - Dynamic supervisors fetched for this office
 * @param {string} officeName - Optional override of ticket's sub-office
 * @returns {string|null}
 */
export function resolveSupervisorForTicket(ticket, dynamicMap = {}, officeName = '') {
  if (!ticket) return null;
  const subOffice = officeName || ticket.sub_office || ticket.subOffice || ticket.branch || '';

  const matchSupervisorKey = (val) => {
    if (!val) return null;
    const str = String(val).trim();
    if (!str || str.toLowerCase() === 'sales supervisor' || str.toLowerCase() === 'undefined' || str.toLowerCase() === 'null') {
      return null;
    }

    const resolved = resolveSupervisorDisplayName(str, dynamicMap, subOffice);
    if (resolved && resolved !== 'N/A' && !/^\d+$/.test(resolved) && !resolved.includes('@') && !resolved.toLowerCase().startsWith('spvr-')) {
      if (!subOffice || isAllowedSupervisorForOffice(resolved, subOffice)) {
        return resolved;
      }
    }

    // If str is already an explicit name (not numeric ID, not email, not spvr- handle)
    if (!/^\d+$/.test(str) && !str.includes('@') && !str.toLowerCase().startsWith('spvr-')) {
      if (!subOffice || isAllowedSupervisorForOffice(str, subOffice)) {
        return str.toUpperCase();
      }
    }

    return null;
  };

  // Candidate 1: ticket.supervisor (numeric ID e.g. 7, 21, 35, 46, or email)
  const supMatch = matchSupervisorKey(ticket.supervisor);
  if (supMatch) return supMatch;

  // Candidate 2: ticket.supervisor_name or ticket.supervisorName
  const nameMatch = matchSupervisorKey(ticket.supervisor_name || ticket.supervisorName);
  if (nameMatch) return nameMatch;

  // Candidate 3: ticket.username (in STL LDN / Mandaue, username is often the supervisor account)
  const usernameMatch = matchSupervisorKey(ticket.username);
  if (usernameMatch) return usernameMatch;

  // Candidate 4: ticket.user
  const userMatch = matchSupervisorKey(typeof ticket.user === 'object' ? (ticket.user?.supervisor || ticket.user?.username || ticket.user?.name) : ticket.user);
  if (userMatch) return userMatch;

  // Candidate 5: ticket.signatories?.supervisor
  const signatoriesMatch = matchSupervisorKey(ticket.signatories?.supervisor);
  if (signatoriesMatch) return signatoriesMatch;

  return null;
}
