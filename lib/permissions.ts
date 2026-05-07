import { FsNode } from "./filesystem";

export interface OsUser {
  uid: number;
  gid: number;
  name: string;
  primaryGroup: string;
  groups: string[];
  home: string;
  shell: string;
  sudo: boolean;
}

export const USERS: Record<string, OsUser> = {
  root: {
    uid: 0,
    gid: 0,
    name: "root",
    primaryGroup: "root",
    groups: ["root", "sudo", "adm"],
    home: "/root",
    shell: "/bin/bash",
    sudo: true,
  },
  operator: {
    uid: 1000,
    gid: 1000,
    name: "operator",
    primaryGroup: "operator",
    groups: ["operator", "ops"],
    home: "/home/operator",
    shell: "/bin/bash",
    sudo: true,
  },
  ghost: {
    uid: 1337,
    gid: 1337,
    name: "ghost",
    primaryGroup: "ghost",
    groups: ["ghost"],
    home: "/home/ghost",
    shell: "/bin/bash",
    sudo: false,
  },
  "www-data": {
    uid: 33,
    gid: 33,
    name: "www-data",
    primaryGroup: "www-data",
    groups: ["www-data"],
    home: "/var/www",
    shell: "/usr/sbin/nologin",
    sudo: false,
  },
};

export type PermissionKind = "read" | "write" | "execute";

const bitFor = (kind: PermissionKind): number => {
  if (kind === "read") return 4;
  if (kind === "write") return 2;
  return 1;
};

const modeDigit = (node: FsNode, offset: number): number => {
  const digit = node.mode.match(/[0-7]{3,4}$/)?.[0]?.slice(-3)[offset];
  if (digit) return Number(digit);

  const symbolic = node.mode.slice(1);
  const segment = symbolic.slice(offset * 3, offset * 3 + 3);
  return (
    (segment.includes("r") ? 4 : 0) +
    (segment.includes("w") ? 2 : 0) +
    (segment.includes("x") || segment.includes("s") ? 1 : 0)
  );
};

export const canAccess = (
  user: string,
  groups: string[],
  node: FsNode,
  kind: PermissionKind,
): boolean => {
  if (user === "root") return true;
  const bit = bitFor(kind);
  if (node.owner === user) return (modeDigit(node, 0) & bit) === bit;
  if (groups.includes(node.group)) return (modeDigit(node, 1) & bit) === bit;
  return (modeDigit(node, 2) & bit) === bit;
};

export const userIdLine = (userName: string): string => {
  const user = USERS[userName] ?? USERS.root;
  const groups = user.groups
    .map((group, index) => `${index === 0 ? user.gid : 100 + index}(${group})`)
    .join(",");
  return `uid=${user.uid}(${user.name}) gid=${user.gid}(${user.primaryGroup}) groups=${groups}`;
};

