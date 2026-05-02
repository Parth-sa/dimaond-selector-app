import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getShopifyConfig } from "@/lib/shopify/config";

export interface ShopifyInstallation {
  shop: string;
  accessToken: string;
  scope: string[];
  source: "env" | "token-exchange" | "oauth";
  createdAt: string;
  updatedAt: string;
  expiresAt: string | null;
  refreshToken: string | null;
  refreshTokenExpiresAt: string | null;
}

interface InstallationFileShape {
  installations: Record<string, ShopifyInstallation>;
}

const installationFilePath = path.join(process.cwd(), "data", "shopify-installations.json");

function getStaticInstallation(): ShopifyInstallation | null {
  const config = getShopifyConfig();

  if (!config.staticStoreDomain || !config.staticAdminAccessToken) {
    return null;
  }

  return {
    shop: config.staticStoreDomain,
    accessToken: config.staticAdminAccessToken,
    scope: config.scopes,
    source: "env",
    createdAt: new Date(0).toISOString(),
    updatedAt: new Date(0).toISOString(),
    expiresAt: null,
    refreshToken: null,
    refreshTokenExpiresAt: null
  };
}

async function readInstallationFile(): Promise<InstallationFileShape> {
  try {
    const raw = await readFile(installationFilePath, "utf8");
    const parsed = JSON.parse(raw) as InstallationFileShape;

    return {
      installations: parsed.installations ?? {}
    };
  } catch {
    return { installations: {} };
  }
}

async function writeInstallationFile(payload: InstallationFileShape) {
  await mkdir(path.dirname(installationFilePath), { recursive: true });
  await writeFile(installationFilePath, JSON.stringify(payload, null, 2), "utf8");
}

export async function listInstallations() {
  const fileData = await readInstallationFile();
  const staticInstallation = getStaticInstallation();
  const installations = Object.values(fileData.installations);

  if (!staticInstallation) {
    return installations;
  }

  return [
    staticInstallation,
    ...installations.filter((installation) => installation.shop !== staticInstallation.shop)
  ];
}

export async function getInstallation(shop?: string | null) {
  const installations = await listInstallations();

  if (shop) {
    return installations.find((installation) => installation.shop === shop) ?? null;
  }

  return installations.length === 1 ? installations[0] : null;
}

export async function upsertInstallation(installation: ShopifyInstallation) {
  if (installation.source === "env") {
    return installation;
  }

  const fileData = await readInstallationFile();
  fileData.installations[installation.shop] = installation;
  await writeInstallationFile(fileData);
  return installation;
}

export async function deleteInstallation(shop: string) {
  const fileData = await readInstallationFile();

  if (!fileData.installations[shop]) {
    return;
  }

  delete fileData.installations[shop];
  await writeInstallationFile(fileData);
}

export function summarizeInstallation(installation: ShopifyInstallation) {
  return {
    shop: installation.shop,
    scope: installation.scope,
    source: installation.source,
    createdAt: installation.createdAt,
    updatedAt: installation.updatedAt,
    expiresAt: installation.expiresAt,
    hasRefreshToken: Boolean(installation.refreshToken)
  };
}
