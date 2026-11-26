/**
 * Turning folders a user drops or picks into the files inside them.
 *
 * A dropped folder reaches `DataTransfer.files` as one extension-less entry
 * that no upload accepts, so the files have to be read out of its directory
 * entry instead. Hidden entries inside a folder (`.DS_Store`, `.git`) are left
 * out: nobody meant to attach them, and listing them as refused is noise.
 */

/** Stops a dropped tree like `node_modules` from being walked to the end; few files can be sent anyway. */
const MAX_FOLDER_FILES = 1000;

const isHidden = (name: string) => name.startsWith('.');

const byPath = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true });

function isDirectory(entry: FileSystemEntry): entry is FileSystemDirectoryEntry {
  return entry.isDirectory;
}

function isFile(entry: FileSystemEntry): entry is FileSystemFileEntry {
  return entry.isFile;
}

/** Every entry in a directory: `readEntries` returns them a batch at a time until it returns none. */
async function readAll(directory: FileSystemDirectoryEntry): Promise<FileSystemEntry[]> {
  const reader = directory.createReader();
  const entries: FileSystemEntry[] = [];
  for (;;) {
    const batch = await new Promise<FileSystemEntry[]>((resolve, reject) =>
      reader.readEntries(resolve, reject)
    );
    if (batch.length === 0) return entries;
    entries.push(...batch);
  }
}

/** The visible files under `directory`, at most `room` of them. */
async function walk(
  directory: FileSystemDirectoryEntry,
  room: number
): Promise<FileSystemFileEntry[]> {
  const found: FileSystemFileEntry[] = [];
  const pending = [directory];
  while (pending.length > 0 && found.length < room) {
    let entries: FileSystemEntry[];
    try {
      entries = await readAll(pending.pop()!);
    } catch {
      // A folder the browser may not read; the rest still count.
      continue;
    }
    for (const entry of entries) {
      if (isHidden(entry.name)) continue;
      if (isDirectory(entry)) pending.push(entry);
      else if (isFile(entry) && found.length < room) found.push(entry);
    }
  }
  return found;
}

const fileOf = (entry: FileSystemFileEntry) =>
  new Promise<File>((resolve, reject) => entry.file(resolve, reject));

/**
 * The files a drop carries, with dropped folders opened up. Call it in the
 * drop handler itself: the drop's items are readable only during the event.
 * Resolves to the drop's own files when it holds no folder.
 */
export function droppedFiles(dataTransfer: DataTransfer): Promise<File[]> {
  const files = Array.from(dataTransfer.files);
  const entries = Array.from(dataTransfer.items ?? [])
    .filter((item) => item.kind === 'file' && typeof item.webkitGetAsEntry === 'function')
    .map((item) => item.webkitGetAsEntry())
    .filter((entry): entry is FileSystemEntry => entry != null);
  if (!entries.some(isDirectory)) return Promise.resolve(files);
  return filesUnder(entries);
}

async function filesUnder(entries: FileSystemEntry[]): Promise<File[]> {
  // Files dropped beside the folders come first, as the user picked each of them.
  const picked = entries.filter(isFile);
  const inFolders: FileSystemFileEntry[] = [];
  for (const directory of entries.filter(isDirectory)) {
    const room = MAX_FOLDER_FILES - inFolders.length;
    if (room <= 0) break;
    inFolders.push(...(await walk(directory, room)));
  }
  inFolders.sort((a, b) => byPath(a.fullPath, b.fullPath));
  const read = await Promise.allSettled([...picked, ...inFolders].map(fileOf));
  // A file moved or deleted since the drop is skipped rather than failing the rest.
  return read.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []));
}

/** The files of a folder picked with a `webkitdirectory` input, hidden ones left out. */
export function pickedFolderFiles(files: readonly File[]): File[] {
  return files
    .filter((file) =>
      // The first segment is the folder the user chose, hidden or not.
      file.webkitRelativePath
        .split('/')
        .slice(1)
        .every((segment) => !isHidden(segment))
    )
    .sort((a, b) => byPath(a.webkitRelativePath, b.webkitRelativePath))
    .slice(0, MAX_FOLDER_FILES);
}

/** Whether this browser can pick a folder through a file input. */
export function canPickFolders(): boolean {
  return typeof document !== 'undefined' && 'webkitdirectory' in document.createElement('input');
}
