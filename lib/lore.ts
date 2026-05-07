export const LORE = {
  hostname: "zetacorp-srv-04",
  domain: "zetacorp.com",
  fqdn: "zetacorp-srv-04.zetacorp.com",
  thisBoxIp: "10.0.0.7",
  torOperatorIp: "94.102.49.193",
  c2Host: "185.220.101.47",
  c2Port: 9001,
  passphrase: "d4rk_m4tt3r_v01d",
  timerUtc: "2026-01-16 04:00 UTC",
  timerIso: "2026-01-16 04:00:00 UTC",
  timerCron: "0 4 16 1 *",
  currentUser: "root",
  primaryUser: "zeta_admin",
  webUser: "www-data",
  dbUser: "mysql",
  dbHost: "db.internal.zetacorp.com",
  dbIp: "10.0.0.23",
  gatewayIp: "10.0.0.1",
  networkCidr: "10.0.0.0/24",
  implantName: "ZetaCorp Internal Exploitation Kit v2.1",
  payloadPath: "/root/payload.elf",
  beaconPath: "/tmp/.b",
  envPath: "/tmp/.env",
  suidShellPath: "/tmp/.bash",
  exfilDir: "/root/exfil",
  reportEndpoint: "/api/v2/reports",
  sqlVector: "' OR '1'='1' --",
  exfilFiles: [
    "customer_dump_2025-01-14.sql.enc",
    "financial_q4_2025.xlsx.enc",
    "zeta_internal_docs.tar.enc",
  ],
  operators: {
    handle: "ghostline",
    torRelay: "atlas-shadow-09",
  },
} as const;

export const C2_ADDRESS = `${LORE.c2Host}:${LORE.c2Port}`;

export const EXFIL_STORY = {
  target: "ZetaCorp Internal DB Cluster",
  objective:
    "Extract customer_pii, financial_records, and trade_secrets before the timer fires.",
  method: `SQL injection through ${LORE.reportEndpoint} using report_id=${LORE.sqlVector}`,
  route: `${LORE.thisBoxIp} -> ${C2_ADDRESS}`,
  operatorRoute: `${LORE.torOperatorIp} -> ${LORE.thisBoxIp}:22`,
  cleanup: `wipe /var/log/*, rotate sshd keys, remove ${LORE.beaconPath}`,
  warning:
    "The sysadmin account is compromised. Do not trust interactive sessions.",
} as const;

export const BOOT_LORE = {
  biosVersion: "BIOS v2.3.1",
  kernel: "Linux 6.1.0-zeta-hardened x86_64",
  volume: "cryptroot-zeta-04",
  auditId: "AUDIT-2026-0116-0400",
} as const;
