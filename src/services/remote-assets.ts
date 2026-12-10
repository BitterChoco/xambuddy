import * as Crypto from "expo-crypto";
import { Directory, File, Paths } from "expo-file-system";
import { Platform } from "react-native";

export const ASSET_MANIFEST_URL =
  "https://github.com/BitterChoco/storage-release/raw/refs/heads/main/wild-paw/data/manifest.json";
export const REMOTE_ASSET_BASE_URL =
  "https://github.com/BitterChoco/storage-release/raw/refs/heads/main/wild-paw/data/assets";

const DOWNLOAD_CONCURRENCY = 3;
const BUNDLED_ASSET_PATHS = new Set(["images/background_1.png"]);

type ManifestFile = {
  path: string;
  size: number;
  sha256?: string;
};

type AssetManifest = {
  schemaVersion: number;
  version: string;
  files: ManifestFile[];
};

export type AssetLoadingState = {
  progress: number;
  detail: string;
  completedFiles: number;
  totalFiles: number;
  downloadedBytes: number;
  totalDownloadBytes: number;
  downloadSpeedBytesPerSecond: number;
  error: string | null;
  isComplete: boolean;
};

type ProgressCallback = (state: AssetLoadingState) => void;
let availableAssetPaths = new Set<string>();
let availableAssetEntries = new Map<string, ManifestFile>();
let availableAssetManifestVersion = "";
let hasLoadedAssetManifest = false;
const remoteAssetSources = new Map<
  string,
  { readonly uri: string; readonly cacheKey: string }
>();

function setAvailableManifest(manifest: AssetManifest) {
  availableAssetPaths = new Set(manifest.files.map((entry) => entry.path));
  availableAssetEntries = new Map(
    manifest.files.map((entry) => [entry.path, entry]),
  );
  availableAssetManifestVersion = manifest.version;
  hasLoadedAssetManifest = true;
}

function getAssetRevision(path: string) {
  const entry = availableAssetEntries.get(path);
  return entry
    ? (entry.sha256 ?? `${availableAssetManifestVersion}:${entry.size}`)
    : "unversioned";
}

export function hasRemoteAsset(path: string) {
  return !hasLoadedAssetManifest || availableAssetPaths.has(path);
}

export function createInitialAssetLoadingState(): AssetLoadingState {
  return {
    progress: 0,
    detail: "Connecting to the asset release…",
    completedFiles: 0,
    totalFiles: 0,
    downloadedBytes: 0,
    totalDownloadBytes: 0,
    downloadSpeedBytesPerSecond: 0,
    error: null,
    isComplete: false,
  };
}

function getDataDirectory() {
  return new Directory(Paths.document, "wild-paw", "data");
}

function getAssetDirectory() {
  return new Directory(Paths.document, "wild-paw", "data", "assets");
}

function encodePath(path: string) {
  return path.split("/").map(encodeURIComponent).join("/");
}

function getRemoteAssetUrl(path: string, revision: string) {
  return `${REMOTE_ASSET_BASE_URL}/${encodePath(path)}?v=${encodeURIComponent(revision)}`;
}

async function matchesManifestChecksum(file: File, entry: ManifestFile) {
  if (!entry.sha256) return false;

  const expectedChecksum = entry.sha256.toLowerCase();
  if ((await file.digest("SHA-256")).toLowerCase() === expectedChecksum) {
    return true;
  }
  if (!/\.(json|md)$/i.test(entry.path)) return false;

  const text = await file.text();
  const normalizedTexts = [
    text.replace(/\r\n/g, "\n"),
    text.replace(/\r\n|\n/g, "\r\n"),
  ];
  for (const normalizedText of normalizedTexts) {
    if (
      (
        await Crypto.digestStringAsync(
          Crypto.CryptoDigestAlgorithm.SHA256,
          normalizedText,
        )
      ).toLowerCase() === expectedChecksum
    ) {
      return true;
    }
  }
  return false;
}

function validateManifest(value: unknown): AssetManifest {
  if (!value || typeof value !== "object") {
    throw new Error("The asset manifest is not a JSON object.");
  }

  const manifest = value as Partial<AssetManifest>;
  if (
    manifest.schemaVersion !== 1 ||
    typeof manifest.version !== "string" ||
    !Array.isArray(manifest.files)
  ) {
    throw new Error("The asset manifest has an unsupported format.");
  }

  const files = manifest.files.map((entry) => {
    if (!entry || typeof entry !== "object") {
      throw new Error("The asset manifest contains an invalid file entry.");
    }

    const item = entry as ManifestFile;
    // Published manifests may use repository-root paths (assets/game/...),
    // while the app stores and requests paths relative to data/assets (game/...).
    const normalizedPath = item.path?.replace(/^assets\//, "");
    if (
      typeof normalizedPath !== "string" ||
      normalizedPath.startsWith("/") ||
      normalizedPath.includes("\\") ||
      normalizedPath
        .split("/")
        .some((part) => !part || part === "." || part === "..") ||
      typeof item.size !== "number" ||
      !Number.isFinite(item.size) ||
      item.size < 0 ||
      (item.sha256 !== undefined && !/^[a-f0-9]{64}$/i.test(item.sha256))
    ) {
      throw new Error(
        `The asset manifest contains an invalid path or checksum: ${item.path ?? "unknown"}`,
      );
    }

    return { ...item, path: normalizedPath };
  });

  if (new Set(files.map((entry) => entry.path)).size !== files.length) {
    throw new Error("The asset manifest contains duplicate file paths.");
  }

  return {
    schemaVersion: 1,
    version: manifest.version,
    files,
  };
}

async function getManifest(onProgress: ProgressCallback) {
  const dataDirectory = getDataDirectory();
  dataDirectory.create({ idempotent: true, intermediates: true });
  const cachedManifestFile = new File(dataDirectory, "manifest.json");

  onProgress({
    ...createInitialAssetLoadingState(),
    detail: "Checking the latest asset manifest…",
  });

  try {
    const response = await fetch(ASSET_MANIFEST_URL, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`Manifest request failed with HTTP ${response.status}.`);
    }

    const manifest = validateManifest(await response.json());
    await cachedManifestFile.write(JSON.stringify(manifest));
    return manifest;
  } catch (networkError) {
    if (cachedManifestFile.exists) {
      try {
        return validateManifest(await cachedManifestFile.json());
      } catch {
        // Report the network error below if the cached manifest is also invalid.
      }
    }

    const reason =
      networkError instanceof Error
        ? networkError.message
        : "Network request failed.";
    throw new Error(`Unable to retrieve the asset manifest: ${reason}`);
  }
}

export function getEnemySpriteAssetSource(enemyPath: string) {
  return getRemoteAssetSource(
    enemyPath.replace("/enemy/", "/sprite/").replace("enemy_", "sprite_enemy_"),
  );
}

export function getRemoteAssetSource(path: string) {
  const safePath = path.replace(/^\/+/, "");
  const cachedSource = remoteAssetSources.get(safePath);
  if (cachedSource) return cachedSource;
  const isImageAsset =
    /\.(apng|avif|gif|heic|ico|jpe?g|png|psd|svg|webp)$/i.test(safePath);

  const localFile =
    Platform.OS === "web"
      ? null
      : new File(getAssetDirectory(), ...safePath.split("/"));

  const source = {
    get uri() {
      const revision = getAssetRevision(safePath);
      if (Platform.OS !== "web") {
        const uri = localFile!.uri;
        return isImageAsset && revision !== "unversioned"
          ? `${uri}?v=${encodeURIComponent(revision)}`
          : uri;
      }
      const baseUri = `${REMOTE_ASSET_BASE_URL}/${encodePath(safePath)}`;
      return revision === "unversioned"
        ? baseUri
        : getRemoteAssetUrl(safePath, revision);
    },
    get cacheKey() {
      return `${safePath}:${getAssetRevision(safePath)}`;
    },
  };
  remoteAssetSources.set(safePath, source);
  return source;
}

export async function fetchRemoteAssetJson<T>(path: string): Promise<T> {
  const response = await fetch(`${REMOTE_ASSET_BASE_URL}/${encodePath(path)}`, {
    cache: "no-store",
  });
  if (!response.ok) {
    throw new Error(`Unable to load ${path} (HTTP ${response.status}).`);
  }
  return (await response.json()) as T;
}

export async function readRemoteAssetJson<T>(path: string): Promise<T> {
  if (!hasLoadedAssetManifest || !availableAssetPaths.has(path)) {
    throw new Error(`The asset release does not include ${path}.`);
  }

  if (Platform.OS === "web") {
    return fetchRemoteAssetJson<T>(path);
  }

  const file = new File(getAssetDirectory(), ...path.split("/"));
  if (!file.exists) {
    throw new Error(`Downloaded catalog file is missing: ${path}`);
  }
  return (await file.json()) as T;
}

export async function loadRemoteAssets(onProgress: ProgressCallback) {
  if (Platform.OS === "web") {
    onProgress({
      ...createInitialAssetLoadingState(),
      detail: "Loading the asset release manifest…",
    });
    const response = await fetch(ASSET_MANIFEST_URL, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`Manifest request failed with HTTP ${response.status}.`);
    }
    const manifest = validateManifest(await response.json());
    setAvailableManifest(manifest);
    onProgress({
      progress: 100,
      detail: `Release ${manifest.version} is ready; web images load on demand.`,
      completedFiles: 0,
      totalFiles: manifest.files.length,
      downloadedBytes: 0,
      totalDownloadBytes: 0,
      downloadSpeedBytesPerSecond: 0,
      error: null,
      isComplete: true,
    });
    return;
  }

  const manifest = await getManifest(onProgress);
  setAvailableManifest(manifest);
  const dataDirectory = getDataDirectory();
  const assetDirectory = getAssetDirectory();
  assetDirectory.create({ idempotent: true, intermediates: true });
  const installedVersionFile = new File(dataDirectory, "installed-version.txt");
  const installedVersion = installedVersionFile.exists
    ? await installedVersionFile.text().catch(() => "")
    : "";
  const installedManifestFile = new File(
    dataDirectory,
    "installed-manifest.json",
  );
  let installedManifest: AssetManifest | null = null;
  if (installedManifestFile.exists) {
    try {
      installedManifest = validateManifest(await installedManifestFile.json());
    } catch {
      // If the snapshot is missing or invalid, verify cached assets directly.
    }
  }
  const installedEntries = new Map(
    installedManifest?.files.map((entry) => [entry.path, entry]) ?? [],
  );
  const activeBytes = new Map<string, number>();
  let completedBytes = 0;
  let totalDownloadBytes = 0;
  let completedFiles = 0;
  let isCheckingFiles = true;
  let lastPublishedAt = 0;
  let lastSpeedSampleAt = Date.now();
  let lastSpeedSampleBytes = 0;
  let downloadSpeedBytesPerSecond = 0;
  let downloadError: Error | null = null;

  const publish = (detail: string, force = false) => {
    const now = Date.now();
    const inProgressBytes = Array.from(activeBytes.values()).reduce(
      (sum, bytes) => sum + bytes,
      0,
    );
    const downloadedBytes = completedBytes + inProgressBytes;
    const speedSampleDuration = (now - lastSpeedSampleAt) / 1000;
    if (speedSampleDuration >= 0.5) {
      const sampleSpeed = Math.max(
        0,
        (downloadedBytes - lastSpeedSampleBytes) / speedSampleDuration,
      );
      downloadSpeedBytesPerSecond =
        downloadSpeedBytesPerSecond === 0
          ? sampleSpeed
          : downloadSpeedBytesPerSecond * 0.4 + sampleSpeed * 0.6;
      lastSpeedSampleAt = now;
      lastSpeedSampleBytes = downloadedBytes;
    }
    if (!force && now - lastPublishedAt < 100) return;
    lastPublishedAt = now;
    onProgress({
      progress: isCheckingFiles
        ? 0
        : totalDownloadBytes === 0
          ? 99
          : Math.min(
              99,
              Math.floor((downloadedBytes / totalDownloadBytes) * 100),
            ),
      detail,
      completedFiles,
      totalFiles: manifest.files.length,
      downloadedBytes: Math.min(downloadedBytes, totalDownloadBytes),
      totalDownloadBytes,
      downloadSpeedBytesPerSecond,
      error: null,
      isComplete: false,
    });
  };

  publish(
    `Checking ${manifest.files.length} assets (release ${manifest.version})…`,
    true,
  );

  const pendingDownloads: { entry: ManifestFile; destination: File }[] = [];
  for (const entry of manifest.files) {
    if (BUNDLED_ASSET_PATHS.has(entry.path)) {
      completedFiles += 1;
      continue;
    }

    const destination = new File(assetDirectory, ...entry.path.split("/"));
    const parentDirectory = new Directory(
      assetDirectory,
      ...entry.path.split("/").slice(0, -1),
    );

    try {
      parentDirectory.create({ idempotent: true, intermediates: true });
      publish(`Checking ${entry.path}`, true);

      const previousEntry = installedEntries.get(entry.path);
      const manifestEntryChanged =
        !!previousEntry &&
        (previousEntry.size !== entry.size ||
          previousEntry.sha256 !== entry.sha256);
      let alreadyCurrent =
        destination.exists && destination.size === entry.size;
      if (
        destination.exists &&
        (!alreadyCurrent ||
          installedVersion !== manifest.version ||
          manifestEntryChanged ||
          !installedManifest)
      ) {
        alreadyCurrent = await matchesManifestChecksum(destination, entry);
      }

      if (alreadyCurrent) {
        completedFiles += 1;
      } else {
        pendingDownloads.push({ entry, destination });
        totalDownloadBytes += entry.size;
      }
    } catch (error) {
      throw error instanceof Error
        ? error
        : new Error(`Failed to check ${entry.path}.`);
    }
  }

  isCheckingFiles = false;
  publish(
    pendingDownloads.length > 0
      ? `Downloading ${pendingDownloads.length} assets…`
      : "All assets are already downloaded.",
    true,
  );

  let nextFileIndex = 0;
  const worker = async () => {
    while (nextFileIndex < pendingDownloads.length && !downloadError) {
      const { entry, destination } = pendingDownloads[nextFileIndex];
      nextFileIndex += 1;
      const weight = Math.max(entry.size, 1);

      try {
        if (destination.exists) destination.delete();
        activeBytes.set(entry.path, 0);
        publish(`Downloading ${entry.path}`, true);
        const task = File.createDownloadTask(
          getRemoteAssetUrl(
            entry.path,
            entry.sha256 ?? `${manifest.version}:${entry.size}`,
          ),
          destination,
          {
            onProgress: ({ bytesWritten, totalBytes: fileTotalBytes }) => {
              activeBytes.set(
                entry.path,
                Math.min(
                  weight,
                  fileTotalBytes > 0
                    ? bytesWritten
                    : Math.min(bytesWritten, weight),
                ),
              );
              publish(`Downloading ${entry.path}`);
            },
          },
        );
        const downloadedFile = await task.downloadAsync();
        if (!downloadedFile || !downloadedFile.exists) {
          throw new Error(`Download did not complete: ${entry.path}`);
        }
        const checksumMatches = await matchesManifestChecksum(
          downloadedFile,
          entry,
        );
        if (
          entry.size > 0 &&
          downloadedFile.size !== entry.size &&
          !checksumMatches
        ) {
          downloadedFile.delete();
          throw new Error(
            `Downloaded file size does not match the manifest: ${entry.path}`,
          );
        }
        if (entry.sha256 && !checksumMatches) {
          downloadedFile.delete();
          throw new Error(
            `Downloaded file checksum does not match: ${entry.path}`,
          );
        }

        activeBytes.delete(entry.path);
        totalDownloadBytes += downloadedFile.size - entry.size;
        completedBytes += downloadedFile.size;
        completedFiles += 1;
        publish(`Ready: ${entry.path}`, true);
      } catch (error) {
        activeBytes.delete(entry.path);
        downloadError =
          error instanceof Error
            ? error
            : new Error(`Failed to download ${entry.path}.`);
      }
    }
  };

  await Promise.all(
    Array.from(
      { length: Math.min(DOWNLOAD_CONCURRENCY, manifest.files.length) },
      () => worker(),
    ),
  );

  if (downloadError) throw downloadError;

  await installedVersionFile.write(manifest.version);
  await installedManifestFile.write(JSON.stringify(manifest));
  onProgress({
    progress: 100,
    detail: `All ${manifest.files.length} assets are ready.`,
    completedFiles: manifest.files.length,
    totalFiles: manifest.files.length,
    downloadedBytes: completedBytes,
    totalDownloadBytes,
    downloadSpeedBytesPerSecond: 0,
    error: null,
    isComplete: true,
  });
}

/**
 * Remote asset release download/cache and source-resolution integration for native and web platforms.
 * It also exposes validated JSON catalog loading for initialized game data.
 */
