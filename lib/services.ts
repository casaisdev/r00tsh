import { C2_ADDRESS, LORE } from "./lore";

export type ServiceName =
  | "sshd"
  | "nginx"
  | "mysql"
  | "redis"
  | "cron"
  | "beacon"
  | "watchdog"
  | "c2-relay";

export interface ServiceState {
  name: ServiceName;
  description: string;
  active: boolean;
  enabled: boolean;
  pid?: number;
  port?: number;
  log: string[];
}

export type ServiceTable = Record<ServiceName, ServiceState>;

export const createSeedServices = (): ServiceTable => ({
  sshd: {
    name: "sshd",
    description: "OpenSSH server daemon",
    active: true,
    enabled: true,
    pid: 312,
    port: 22,
    log: [`Jan 15 03:59:41 ${LORE.hostname} sshd[312]: Accepted publickey for root from ${LORE.torOperatorIp}`],
  },
  nginx: {
    name: "nginx",
    description: "high performance web server",
    active: true,
    enabled: true,
    pid: 419,
    port: 80,
    log: [`Jan 15 03:59:00 ${LORE.hostname} systemd[1]: Started nginx.`],
  },
  mysql: {
    name: "mysql",
    description: "MySQL database server",
    active: true,
    enabled: true,
    pid: 889,
    port: 3306,
    log: [`Jan 15 03:58:00 ${LORE.hostname} mysqld[889]: ready for connections`],
  },
  redis: {
    name: "redis",
    description: "Redis in-memory data store",
    active: true,
    enabled: true,
    pid: 2201,
    port: 6379,
    log: [`Jan 15 03:58:11 ${LORE.hostname} redis[2201]: Ready to accept connections`],
  },
  cron: {
    name: "cron",
    description: "regular background task scheduler",
    active: true,
    enabled: true,
    pid: 2049,
    log: [`Jan 15 04:00:00 ${LORE.hostname} CRON[2049]: running ${LORE.beaconPath}`],
  },
  beacon: {
    name: "beacon",
    description: "unauthorized outbound beacon",
    active: true,
    enabled: true,
    pid: 1024,
    port: LORE.c2Port,
    log: [`Jan 15 04:00:04 ${LORE.hostname} beacon[1024]: POST http://${C2_ADDRESS}/api/beacon 200`],
  },
  watchdog: {
    name: "watchdog",
    description: "malicious persistence watchdog",
    active: true,
    enabled: true,
    pid: 1337,
    log: [`Jan 15 04:00:05 ${LORE.hostname} watchdog[1337]: monitoring beacon service`],
  },
  "c2-relay": {
    name: "c2-relay",
    description: "reverse relay to dropzone",
    active: true,
    enabled: true,
    pid: 31337,
    port: LORE.c2Port,
    log: [`Jan 15 04:00:08 ${LORE.hostname} c2-relay[31337]: tunnel established to ${C2_ADDRESS}`],
  },
});

let services: ServiceTable = createSeedServices();

export const getServices = (): ServiceTable => services;

export const setServices = (next: ServiceTable): void => {
  services = next;
};

export const resetServices = (): void => {
  services = createSeedServices();
};

export const serviceNames = (): ServiceName[] =>
  Object.keys(services) as ServiceName[];

export const isServiceActive = (name: ServiceName): boolean =>
  Boolean(services[name]?.active);

export const serviceStatus = (name?: string): string[] => {
  if (!name) {
    return [
      "UNIT       LOAD   ACTIVE SUB     DESCRIPTION",
      ...serviceNames().map((serviceName) => {
        const service = services[serviceName];
        return `${service.name.padEnd(10)} loaded ${service.active ? "active" : "inactive"} ${service.active ? "running" : "dead"}  ${service.description}`;
      }),
    ];
  }

  const service = services[name as ServiceName];
  if (!service) return [`Unit ${name}.service could not be found.`];
  return [
    `* ${service.name}.service - ${service.description}`,
    `     Loaded: loaded (/etc/systemd/system/${service.name}.service; ${service.enabled ? "enabled" : "disabled"})`,
    `     Active: ${service.active ? "active (running)" : "inactive (dead)"} since Thu 2026-01-15 04:00:00 UTC`,
    service.pid ? `   Main PID: ${service.pid} (${service.name})` : "   Main PID: -",
    ...service.log.slice(-3).map((line) => `     ${line}`),
  ];
};

export const changeService = (
  action: "start" | "stop" | "restart",
  name: string,
): string[] => {
  const service = services[name as ServiceName];
  if (!service) return [`${name}: unrecognized service`];

  if (action === "stop") {
    service.active = false;
    service.log.push(`Jan 15 04:01:00 ${LORE.hostname} systemd[1]: Stopped ${service.name}.service.`);
    if (service.name === "beacon" && services.watchdog.active) {
      service.active = true;
      service.log.push(`Jan 15 04:01:02 ${LORE.hostname} watchdog[1337]: restarted beacon.service`);
      return [
        "Stopped beacon.service.",
        "watchdog: beacon.service respawned after 2s",
      ];
    }
    return [`Stopped ${service.name}.service.`];
  }

  service.active = true;
  service.pid = service.pid ?? Math.floor(3000 + Math.random() * 30000);
  service.log.push(`Jan 15 04:01:00 ${LORE.hostname} systemd[1]: ${action === "restart" ? "Restarted" : "Started"} ${service.name}.service.`);
  return [`${action === "restart" ? "Restarted" : "Started"} ${service.name}.service.`];
};

export const journalLines = (unit?: string): string[] => {
  if (unit) {
    const normalized = unit.replace(/\.service$/, "");
    const service = services[normalized as ServiceName];
    if (!service) return [`-- No entries for unit ${unit}.service --`];
    return [`-- Logs begin at Thu 2026-01-15 03:00:00 UTC --`, ...service.log];
  }
  return [
    "-- Logs begin at Thu 2026-01-15 03:00:00 UTC --",
    ...serviceNames().flatMap((name) => services[name].log),
  ].sort();
};

