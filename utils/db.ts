import { openDB, IDBPDatabase } from 'idb';
import { Project, MediaAsset } from '../types/video';

const DB_NAME = 'video-editor-db';
const PROJECT_STORE = 'projects';
const ASSET_STORE = 'assets';

export async function getDB(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, 1, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(PROJECT_STORE)) {
        db.createObjectStore(PROJECT_STORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(ASSET_STORE)) {
        db.createObjectStore(ASSET_STORE, { keyPath: 'id' });
      }
    },
  });
}

export async function saveProject(project: Project) {
  const db = await getDB();
  return db.put(PROJECT_STORE, project);
}

export async function loadProject(id: string): Promise<Project | undefined> {
  const db = await getDB();
  return db.get(PROJECT_STORE, id);
}

export async function listProjects(): Promise<Project[]> {
  const db = await getDB();
  return db.getAll(PROJECT_STORE);
}

export async function deleteProject(id: string) {
  const db = await getDB();
  return db.delete(PROJECT_STORE, id);
}

export async function saveAsset(asset: MediaAsset) {
  const db = await getDB();
  // We don't save the File object directly in all browsers, 
  // but IndexedDB in modern Chrome handles it.
  return db.put(ASSET_STORE, asset);
}

export async function loadAssets(): Promise<MediaAsset[]> {
  const db = await getDB();
  return db.getAll(ASSET_STORE);
}
