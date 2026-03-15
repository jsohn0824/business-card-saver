# 📇 Business Card Saver

A cross-platform iOS & Android app built with **Expo (React Native)** that scans business cards using the camera, extracts contact info with **Google ML Kit OCR** (on-device, free, no API key), and saves everything locally with timestamp and GPS location.

---

## ✨ Features

- 📷 **Dual-side capture** — scan both front and back of a card
- 🔍 **On-device OCR** — Google ML Kit extracts text instantly, no internet needed
- ✏️ **Editable fields** — review and correct extracted info before saving
- 📝 **Notes field** — add free-form context about where/when you met someone
- 📍 **Auto-location** — saves GPS coordinates + reverse-geocoded address
- 🕐 **Timestamp** — exact date & time recorded on every save
- 🔎 **Search** — search across name, company, title, and notes
- 🗑️ **Delete** — swipe or tap to remove cards
- ☁️ **Cloud-ready** — storage layer abstracted for easy Firebase migration

---

## 🗂 Project Structure

```
03.businessCardSaver/
├── App.js                        # Root component + navigation
├── app.json                      # Expo config (permissions, bundle IDs)
├── package.json                  # Dependencies
├── babel.config.js
└── src/
    ├── constants/
    │   └── theme.js              # Colors, spacing, radius constants
    ├── screens/
    │   ├── HomeScreen.js         # Card list with search
    │   ├── CaptureScreen.js      # Camera (front → back flow)
    │   ├── ReviewScreen.js       # Review/edit extracted fields + notes
    │   └── CardDetailScreen.js   # Full card view with tap-to-action
    ├── components/
    │   └── BusinessCardItem.js   # List item component
    └── utils/
        ├── storage.js            # AsyncStorage CRUD (cloud-ready)
        └── ocrParser.js          # ML Kit text → structured fields
```

---

## 🚀 Setup & Installation

> ⚠️ This app uses `@react-native-ml-kit/text-recognition` which requires a **custom development build** (not Expo Go). You'll need Xcode (iOS) or Android Studio (Android).

### Prerequisites

- Node.js 18+
- Expo CLI: `npm install -g expo-cli`
- EAS CLI: `npm install -g eas-cli`
- For iOS: macOS + Xcode 15+
- For Android: Android Studio + SDK

### 1. Install dependencies

```bash
cd 03.businessCardSaver
npm install
```

### 2. Configure bundle IDs (optional)

Open `app.json` and update:
```json
"ios": { "bundleIdentifier": "com.yourname.businesscardsaver" },
"android": { "package": "com.yourname.businesscardsaver" }
```

### 3. Run locally with a dev build

**iOS (macOS only):**
```bash
npx expo run:ios
```

**Android:**
```bash
npx expo run:android
```

### 4. Build for distribution (EAS Build)

```bash
eas login
eas build:configure
eas build --platform ios       # or android, or all
```

---

## 📱 App Flow

```
HomeScreen (card list)
    └─ FAB (+) ──→ CaptureScreen
                      ├─ Scan FRONT → scan BACK (or skip)
                      └─ Auto OCR ──→ ReviewScreen
                                         ├─ Edit extracted fields
                                         ├─ Add notes
                                         ├─ Location + time auto-attached
                                         └─ Save ──→ CardDetailScreen
```

---

## ☁️ Adding Cloud Sync (Firebase)

The storage layer (`src/utils/storage.js`) is designed to be swapped. To add Firebase:

1. Install: `npm install firebase @react-native-firebase/app @react-native-firebase/firestore`
2. Create `src/utils/cloudStorage.js` implementing the same API:
   - `saveCard(cardData)`, `getCard(id)`, `getAllCards()`
   - `updateCard(id, updates)`, `deleteCard(id)`, `searchCards(query)`
3. In `storage.js`, replace the AsyncStorage implementation with Firestore calls — or combine both for offline-first with cloud backup.

---

## 🔐 Permissions Required

| Permission | Purpose |
|---|---|
| Camera | Taking photos of business cards |
| Location (When In Use) | Tagging where you met the person |

---

## 📦 Key Dependencies

| Package | Purpose |
|---|---|
| `expo-camera` | Camera viewfinder & capture |
| `@react-native-ml-kit/text-recognition` | On-device OCR (Google ML Kit) |
| `expo-location` | GPS + reverse geocoding |
| `@react-native-async-storage/async-storage` | Local card storage |
| `expo-image-manipulator` | Resize images before OCR |
| `@react-navigation/native-stack` | Screen navigation |
| `react-native-uuid` | Unique card IDs |

---

## 🛠 Customization Tips

- **Add more extracted fields**: Edit the `FIELDS` array in `ReviewScreen.js`
- **Tune OCR parsing**: Edit `src/utils/ocrParser.js` — add patterns or keyword lists
- **Change theme**: Edit `src/constants/theme.js`
- **Export to CSV / contacts**: Add an export button in `CardDetailScreen.js` using `expo-sharing`
