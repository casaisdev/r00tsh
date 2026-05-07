import { FileSystem, FsNode } from "./filesystem";
import { C2_ADDRESS, LORE } from "./lore";
import { rememberHost } from "./osState";
import { isServiceActive } from "./services";
import { ShellContext } from "./shell";

const dir = (
  mode = "drwxr-xr-x",
  owner = "root",
  group = "root",
  mtime = "Jan 15 04:00",
): FsNode => ({
  type: "directory",
  mode,
  owner,
  group,
  mtime,
});

const file = (
  content: string[],
  options: Partial<
    Pick<FsNode, "mode" | "owner" | "group" | "mtime" | "size" | "binary">
  > = {},
): FsNode => ({
  type: "file",
  mode: options.mode ?? "-rw-r--r--",
  owner: options.owner ?? "root",
  group: options.group ?? "root",
  mtime: options.mtime ?? "Jan 15 04:00",
  size: options.size ?? content.join("\n").length,
  content,
  binary: options.binary,
});

const envFor = (
  user: string,
  home: string,
  hostname: string,
): Record<string, string> => ({
  HOME: home,
  HOSTNAME: hostname,
  LOGNAME: user,
  PATH: "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin",
  PWD: home,
  SHELL: "/bin/bash",
  TERM: "xterm-256color",
  USER: user,
});

interface RemoteHost {
  ip: string;
  hostname: string;
  user: string;
  home: string;
  filesystem: FileSystem;
  banner: string[];
}

const c2Fs: FileSystem = {
  "/": dir(),
  "/etc": dir(),
  "/home": dir(),
  "/home/operator": dir("drwx------", "operator", "operator"),
  "/home/operator/.ssh": dir("drwx------", "operator", "operator"),
  "/srv": dir(),
  "/srv/c2": dir("drwx------", "operator", "operator"),
  "/srv/c2/drops": dir("drwx------", "operator", "operator"),
  "/tmp": dir("drwxrwxrwt"),
  "/var": dir(),
  "/var/log": dir(),
  "/etc/hostname": file([LORE.operators.torRelay]),
  "/etc/hosts": file([
    "127.0.0.1 localhost",
    `${LORE.torOperatorIp} ${LORE.operators.torRelay}`,
    `${LORE.c2Host} drop-relay`,
  ]),
  "/home/operator/.bash_history": file(
    [
      `ssh root@${LORE.thisBoxIp}`,
      `curl -s http://${C2_ADDRESS}/api/beacon`,
      "tail -f /srv/c2/c2.log",
      `grep ${LORE.hostname} /srv/c2/drops/manifest.ndjson`,
    ],
    { mode: "-rw-------", owner: "operator", group: "operator" },
  ),
  "/home/operator/.ssh/authorized_keys": file(
    ["ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIC2OperatorKey operator@atlas"],
    { mode: "-rw-------", owner: "operator", group: "operator" },
  ),
  "/srv/c2/config.json": file(
    [
      "{",
      `  "listen": "${LORE.c2Host}:${LORE.c2Port}",`,
      `  "campaign": "${LORE.hostname}",`,
      `  "key": "${LORE.passphrase}",`,
      '  "modules": ["beacon", "drop", "tasking"]',
      "}",
    ],
    { mode: "-rw-------", owner: "operator", group: "operator" },
  ),
  "/srv/c2/c2.log": file(
    [
      `2026-01-15T03:59:59Z beacon host=${LORE.hostname} ip=${LORE.thisBoxIp} pid=1024`,
      `2026-01-15T04:00:04Z drop accepted bytes=1701642 from=${LORE.thisBoxIp}`,
      `2026-01-15T04:00:08Z task queued host=${LORE.hostname} action=cleanup timer="${LORE.timerUtc}"`,
    ],
    { mode: "-rw-------", owner: "operator", group: "operator" },
  ),
  "/srv/c2/drops/manifest.ndjson": file(
    [
      `{"host":"${LORE.hostname}","source":"${LORE.thisBoxIp}","drop":"${C2_ADDRESS}","files":3}`,
      `{"host":"zetacorp-wks-15","source":"10.0.0.15","drop":"${C2_ADDRESS}","files":1}`,
    ],
    { mode: "-rw-------", owner: "operator", group: "operator" },
  ),
  "/var/log/auth.log": file(
    [
      `Jan 15 03:58:55 ${LORE.operators.torRelay} sshd[992]: Accepted publickey for operator from 127.0.0.1 port 49220 ssh2`,
    ],
    { mode: "-rw-r-----", group: "adm" },
  ),
};

const gatewayFs: FileSystem = {
  "/": dir(),
  "/etc": dir(),
  "/home": dir(),
  "/home/admin": dir("drwxr-x---", "admin", "netops"),
  "/tmp": dir("drwxrwxrwt"),
  "/var": dir(),
  "/var/log": dir(),
  "/etc/hostname": file(["ztc-gw-01"]),
  "/etc/hosts": file([
    "127.0.0.1 localhost",
    `${LORE.gatewayIp} ztc-gw-01`,
    `${LORE.thisBoxIp} ${LORE.hostname}`,
    "10.0.0.15 zetacorp-wks-15",
  ]),
  "/home/admin/README": file(
    [
      "Restricted gateway shell.",
      "Only route inspection is available from this account.",
    ],
    { owner: "admin", group: "netops" },
  ),
  "/var/log/auth.log": file(
    [
      `Jan 15 03:59:40 ztc-gw-01 sshd[441]: root login observed from ${LORE.torOperatorIp} to ${LORE.thisBoxIp}`,
    ],
    { mode: "-rw-r-----", group: "adm" },
  ),
  "/var/log/routes.log": file([
    `default via 10.0.0.254 dev wan0`,
    `${LORE.networkCidr} dev lan0 src ${LORE.gatewayIp}`,
    `${LORE.c2Host} via 10.0.0.254 dev wan0 mark suspicious`,
  ]),
};

const workstationFs: FileSystem = {
  "/": dir(),
  "/etc": dir(),
  "/home": dir(),
  "/home/analyst": dir("drwx------", "analyst", "analyst"),
  "/home/analyst/documents": dir("drwx------", "analyst", "analyst"),
  "/tmp": dir("drwxrwxrwt"),
  "/var": dir(),
  "/var/log": dir(),
  "/etc/hostname": file(["zetacorp-wks-15"]),
  "/etc/hosts": file([
    "127.0.0.1 localhost",
    "10.0.0.15 zetacorp-wks-15",
    `${LORE.thisBoxIp} ${LORE.hostname}`,
  ]),
  "/home/analyst/.bash_history": file(
    [
      "ssh zeta_admin@zetacorp-srv-04",
      "scp report.csv zetacorp-srv-04:/tmp/",
      `curl http://${LORE.thisBoxIp}/api/v2/reports`,
    ],
    { mode: "-rw-------", owner: "analyst", group: "analyst" },
  ),
  "/home/analyst/documents/ticket-4182.txt": file(
    [
      `Observed ${LORE.hostname} contacting ${C2_ADDRESS}.`,
      `Escalated before ${LORE.timerUtc}.`,
    ],
    { owner: "analyst", group: "analyst" },
  ),
  "/tmp/report.csv": file(
    ["id,status,owner", "4182,open,analyst", "4183,blocked,soc"],
    { owner: "analyst", group: "analyst" },
  ),
  "/var/log/auth.log": file(
    [
      `Jan 15 03:21:44 zetacorp-wks-15 sshd[771]: Accepted publickey for analyst from ${LORE.thisBoxIp} port 60214 ssh2`,
    ],
    { mode: "-rw-r-----", group: "adm" },
  ),
};

const hosts: Record<string, RemoteHost> = {
  [LORE.torOperatorIp]: {
    ip: LORE.torOperatorIp,
    hostname: LORE.operators.torRelay,
    user: "operator",
    home: "/home/operator",
    filesystem: c2Fs,
    banner: [
      "Unauthorized access prohibited.",
      "C2 relay console restricted to operator key.",
    ],
  },
  [LORE.gatewayIp]: {
    ip: LORE.gatewayIp,
    hostname: "ztc-gw-01",
    user: "admin",
    home: "/home/admin",
    filesystem: gatewayFs,
    banner: [
      "ZetaCorp gateway restricted shell.",
      "Route table access is logged.",
    ],
  },
  "10.0.0.15": {
    ip: "10.0.0.15",
    hostname: "zetacorp-wks-15",
    user: "analyst",
    home: "/home/analyst",
    filesystem: workstationFs,
    banner: [
      "ZetaCorp workstation recovery mode.",
      "Analyst profile mounted read/write.",
    ],
  },
};

export const knownSshTargets = (): string[] => Object.keys(hosts);

export const networkHosts = () => [
  { ip: LORE.gatewayIp, name: "gateway.internal.zetacorp.com", role: "gateway" },
  { ip: LORE.thisBoxIp, name: LORE.hostname, role: "this host" },
  { ip: "10.0.0.15", name: "zetacorp-wks-15", role: "workstation" },
  { ip: LORE.torOperatorIp, name: LORE.operators.torRelay, role: "attacker C2" },
  { ip: LORE.c2Host, name: "dropzone.tor-relay.invalid", role: "dropzone" },
];

const normalizeTarget = (target: string): string => {
  const withoutUser = target.includes("@")
    ? (target.split("@").pop() ?? target)
    : target;
  return withoutUser.replace(/^https?:\/\//, "").split(/[/:]/)[0];
};

export const connectSsh = (
  target: string,
): { output: string[]; context?: ShellContext } => {
  const host = hosts[normalizeTarget(target)];
  if (!host) {
    return {
      output: [`ssh: connect to host ${target} port 22: Connection timed out`],
    };
  }

  rememberHost(host.ip);
  return {
    output: [
      `Warning: Permanently added '${host.ip}' (ED25519) to known hosts.`,
      `Last login: Thu Jan 15 04:00:00 2026 from ${LORE.thisBoxIp}`,
      ...host.banner,
    ],
    context: {
      id: `ssh:${host.ip}`,
      cwd: host.home,
      currentUser: host.user,
      hostname: host.hostname,
      home: host.home,
      env: envFor(host.user, host.home, host.hostname),
      filesystem: host.filesystem,
    },
  };
};

export const pingHost = (target: string): string[] => {
  const host = hosts[normalizeTarget(target)];
  const ip = host?.ip ?? normalizeTarget(target);
  const loss = ip === "10.0.0.15" ? 25 : host ? 0 : 100;
  const base =
    ip === LORE.torOperatorIp ? 87 : ip.startsWith("10.0.0.") ? 1.4 : 42;
  const output = [`PING ${target} (${ip}) 56(84) bytes of data.`];

  for (let seq = 1; seq <= 4; seq += 1) {
    if (loss === 100 || (loss === 25 && seq === 3)) continue;
    output.push(
      `64 bytes from ${ip}: icmp_seq=${seq} ttl=${ip.startsWith("10.") ? 64 : 49} time=${(base + seq * 0.37).toFixed(2)} ms`,
    );
  }

  const received = loss === 100 ? 0 : loss === 25 ? 3 : 4;
  output.push(
    "",
    `--- ${target} ping statistics ---`,
    `4 packets transmitted, ${received} received, ${loss}% packet loss, time 3004ms`,
  );
  if (received)
    output.push(
      `rtt min/avg/max/mdev = ${base.toFixed(2)}/${(base + 0.74).toFixed(2)}/${(base + 1.48).toFixed(2)}/0.32 ms`,
    );
  return output;
};

export const curlUrl = (args: string[]): string[] => {
  const url = args.find((arg) => !arg.startsWith("-")) ?? "";
  if (!url) return ["curl: try 'curl --help' for more information"];

  if (url.includes(C2_ADDRESS) || url.includes(LORE.c2Host)) {
    return [
      "HTTP/1.1 200 OK",
      "Server: nginx/1.22.1",
      "Content-Type: application/json",
      "X-Relay: atlas-shadow-09",
      "",
      `{"status":"ok","c2":"${C2_ADDRESS}","host":"${LORE.hostname}","beacon":"active","timer":"${LORE.timerUtc}"}`,
    ];
  }

  if (url.includes(LORE.thisBoxIp) || url.includes(LORE.hostname)) {
    return [
      "HTTP/1.1 200 OK",
      "Server: nginx/1.22.1",
      "Content-Type: text/html; charset=utf-8",
      "",
      "<html><title>ZetaCorp Reporting</title><body>internal reporting portal</body></html>",
    ];
  }

  return [
    "HTTP/1.1 403 Forbidden",
    "Server: squid/4.15",
    "Content-Type: text/plain",
    "",
    "egress denied by perimeter proxy",
  ];
};

export const netstatAn = (): string[] => [
  ...[
  "Active Internet connections (servers and established)",
  "Proto Recv-Q Send-Q Local Address           Foreign Address         State",
  ],
  ...(isServiceActive("sshd") ? ["tcp        0      0 0.0.0.0:22              0.0.0.0:*               LISTEN"] : []),
  ...(isServiceActive("nginx") ? ["tcp        0      0 0.0.0.0:80              0.0.0.0:*               LISTEN", "tcp        0      0 0.0.0.0:443             0.0.0.0:*               LISTEN"] : []),
  ...(isServiceActive("mysql") ? ["tcp        0      0 0.0.0.0:3306            0.0.0.0:*               LISTEN"] : []),
  ...(isServiceActive("redis") ? ["tcp        0      0 127.0.0.1:6379         0.0.0.0:*               LISTEN"] : []),
  ...(isServiceActive("beacon") || isServiceActive("c2-relay")
    ? [`tcp        0      0 ${LORE.thisBoxIp}:54231          ${C2_ADDRESS}     ESTABLISHED`]
    : []),
  ...(isServiceActive("sshd") ? [`tcp        0      0 ${LORE.thisBoxIp}:22             ${LORE.torOperatorIp}:39201     ESTABLISHED`] : []),
  "udp        0      0 0.0.0.0:53              0.0.0.0:*",
];

export const arpTable = (): string[] => [
  "? (10.0.0.1) at 00:16:3e:aa:00:01 [ether] on eth0",
  "? (10.0.0.15) at 00:16:3e:aa:00:15 [ether] on eth0",
  "? (10.0.0.23) at 00:16:3e:aa:00:23 [ether] on eth0",
];

export const routeTable = (): string[] => [
  "Kernel IP routing table",
  "Destination     Gateway         Genmask         Flags Metric Ref    Use Iface",
  "0.0.0.0         10.0.0.1        0.0.0.0         UG    100    0        0 eth0",
  "10.0.0.0        0.0.0.0         255.255.255.0   U     100    0        0 eth0",
];

export const traceRoute = (host: string): string[] => [
  `traceroute to ${host}, 30 hops max, 60 byte packets`,
  ` 1  ${LORE.gatewayIp} (10.0.0.1)  0.421 ms  0.388 ms  0.401 ms`,
  host.includes("185.220") || host.includes(LORE.c2Host)
    ? " 2  tor-egress-7 (172.19.0.9)  41.220 ms  42.002 ms  42.110 ms"
    : " 2  zeta-core.internal (10.0.0.254)  1.812 ms  1.766 ms  1.790 ms",
  ` 3  ${host} (${host})  87.337 ms  86.912 ms  87.105 ms`,
];

export const dnsLookup = (host: string): string[] => {
  const record = networkHosts().find((entry) => entry.name === host || entry.ip === host);
  const ip = record?.ip ?? (host.includes("drop") ? LORE.c2Host : LORE.thisBoxIp);
  return [
    "Server: 10.0.0.2",
    "Address: 10.0.0.2#53",
    "",
    `Name: ${host}`,
    `Address: ${ip}`,
  ];
};
