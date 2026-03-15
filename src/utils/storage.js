/**
 * storage.js
 * ──────────────────────────────────────────────────────────────────
 * Cloud-ready storage abstraction layer for business cards.
 *
 * Currently backed by AsyncStorage (local-only).
 * To add Firebase/cloud sync later, implement the same interface in
 * a "cloudProvider" and swap it in here without touching screens.
 *
 * Card schema:
 * {
 *   id:            string       (uuid)
 *   name:          string
 *   position:      string
 *   affiliation:   string
 *   department:    string
 *   email:         string
 *   phone:         string
 *   website:       string
 *   address:       string
 *   notes:         string
 *   rawText:       string       (original OCR output)
 *   frontPhotoUri: string | null
 *   backPhotoUri:  string | null
 *   savedAt:       ISO 8601 string
 *   location: {
 *     latitude:  number
 *     longitude: number
 *     address:   string | null
 *   } | null
 * }
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import uuid from 'react-native-uuid';

const STORAGE_KEY = '@BusinessCardSaver:cards';

// ──────────────────────────────────────────────────────────────────
// INTERNAL HELPERS
// ──────────────────────────────────────────────────────────────────

/** Read the entire cards map from storage. Returns {} on error. */
async function _readStore() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (err) {
    console.error('[storage] _readStore error:', err);
    return {};
  }
}

/** Write the entire cards map back to storage. */
async function _writeStore(store) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch (err) {
    console.error('[storage] _writeStore error:', err);
    throw err;
  }
}

// ──────────────────────────────────────────────────────────────────
// PUBLIC API  (cloud-ready interface)
// ──────────────────────────────────────────────────────────────────

/**
 * Save a new business card. Assigns a new uuid and returns the saved card.
 */
export async function saveCard(cardData) {
  const store = await _readStore();
  const id = uuid.v4();
  const card = { ...cardData, id };
  store[id] = card;
  await _writeStore(store);
  return card;
}

/**
 * Retrieve a single card by id. Returns null if not found.
 */
export async function getCard(id) {
  const store = await _readStore();
  return store[id] || null;
}

/**
 * Retrieve all saved cards as an array.
 */
export async function getAllCards() {
  const store = await _readStore();
  return Object.values(store);
}

/**
 * Update an existing card (partial patch).
 * Returns the updated card or null if not found.
 */
export async function updateCard(id, updates) {
  const store = await _readStore();
  if (!store[id]) return null;
  store[id] = { ...store[id], ...updates, id };
  await _writeStore(store);
  return store[id];
}

/**
 * Delete a card by id.
 */
export async function deleteCard(id) {
  const store = await _readStore();
  delete store[id];
  await _writeStore(store);
}

/**
 * Search cards by a free-text query across key fields.
 * Returns a filtered array sorted by savedAt desc.
 */
export async function searchCards(query) {
  const all = await getAllCards();
  const q = query.toLowerCase().trim();
  if (!q) return all;

  return all
    .filter((c) =>
      ['name', 'position', 'affiliation', 'email', 'phone', 'notes', 'address'].some(
        (key) => c[key]?.toLowerCase().includes(q)
      )
    )
    .sort((a, b) => new Date(b.savedAt) - new Date(a.savedAt));
}

/**
 * Delete ALL cards (useful for testing / reset).
 */
export async function clearAllCards() {
  await AsyncStorage.removeItem(STORAGE_KEY);
}

// ──────────────────────────────────────────────────────────────────
// FUTURE CLOUD INTEGRATION GUIDE
// ──────────────────────────────────────────────────────────────────
//
// To add Firebase Firestore sync, create `src/utils/cloudStorage.js`
// that exports the same functions (saveCard, getCard, getAllCards,
// updateCard, deleteCard, searchCards). Then either:
//
// Option A — Replace entirely:
//   export * from './cloudStorage';
//
// Option B — Mirror (write local + cloud):
//   export async function saveCard(cardData) {
//     const local = await localSaveCard(cardData);
//     await cloudSaveCard(local); // fire-and-forget
//     return local;
//   }
//
// Option C — Provider pattern:
//   const provider = config.useCloud ? cloudStorage : localStorage;
//   export const saveCard = provider.saveCard;
