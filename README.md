<div align="center">
  <img src="./assets/notesai-logo.png" alt="Notes AI Logo" width="88" />
  <h1>Notes AI</h1>
  <p><strong>Capture textbook and blackboard pages — generate realistic handwritten study registers in PDF and DOCX.</strong></p>

  <p>
    <img src="https://img.shields.io/badge/Expo-58.1-000020?style=for-the-badge&logo=expo&logoColor=white" alt="Expo" />
    <img src="https://img.shields.io/badge/React_Native-0.88-61DAFB?style=for-the-badge&logo=react&logoColor=111" alt="React Native" />
    <img src="https://img.shields.io/badge/React-19.3-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React" />
    <img src="https://img.shields.io/badge/iOS_%26_Android-Cross--Platform-2B4A8B?style=for-the-badge&logo=apple&logoColor=white" alt="iOS & Android" />
  </p>
</div>

---

## Overview

**Notes AI** is a mobile-first Expo / React Native study companion built for students. Snap or import up to **10 textbook or lecture pages** in a batch, organize pages and topic metadata, choose a handwriting style, paper ruling, ink tone, and note density, and export crisp, notebook-styled **PDF** and **DOCX** registers directly on your phone.

### Key Capabilities

- **Multi-Page Capture & Import**: Live camera viewfinder (`expo-camera`) and multi-select gallery picker (`expo-image-picker`) supporting up to 10 pages per conversion.
- **Page Review Workspace**: Inspect captured pages, rotate orientations, retake or remove pages, add extra sheets, and assign topic titles before conversion.
- **Customizable Notebook Presets**:
  - **Handwriting Styles**: *Neat (Standard)* (`Kalam`), *Rounded Print* (`Patrick Hand`), and *Quick Lecture Cursive* (`Caveat`).
  - **Paper Types**: *Ruled Register* (with red margin), *Plain Sheet*, and *Square Grid*.
  - **Ink Tones**: *Blue-black ink* (`#1F3A8A`) and *Classic black* (`#1E2430`).
  - **Note Density**: *Full notes*, *Summary*, and *Q&A Sheet*.
- **Live Processing & Register Library**: Track multi-stage conversion progress, browse notes grouped by subject/topic, search and filter by ink, and preview or share exported PDF/DOCX documents.

---

## Tech Stack

| Category | Technology | Role |
|---|---|---|
| **Framework** | ![Expo](https://img.shields.io/badge/Expo-~58.1-000020?style=flat-square&logo=expo&logoColor=white) ![React Native](https://img.shields.io/badge/React_Native-0.88.1-61DAFB?style=flat-square&logo=react&logoColor=111) ![React](https://img.shields.io/badge/React-19.3.0-20232A?style=flat-square&logo=react&logoColor=61DAFB) | Cross-platform mobile runtime & UI |
| **Navigation** | ![React Navigation](https://img.shields.io/badge/React_Navigation-v7-6B52AE?style=flat-square&logo=react&logoColor=white) | Native Stack + Bottom Tabs (`Home`, `Library`, `Profile`) |
| **Camera & Media** | ![Expo Camera](https://img.shields.io/badge/expo--camera-~58.0-000020?style=flat-square&logo=expo&logoColor=white) ![Image Picker](https://img.shields.io/badge/expo--image--picker-~58.0-000020?style=flat-square&logo=expo&logoColor=white) | Photo capture and multi-image gallery import |
| **Files & Sharing** | ![File System](https://img.shields.io/badge/expo--file--system-~58.0-000020?style=flat-square&logo=expo&logoColor=white) ![Sharing](https://img.shields.io/badge/expo--sharing-~58.0-000020?style=flat-square&logo=expo&logoColor=white) | Local PDF/DOCX download caching & native share sheet |
| **Document Preview** | ![WebView](https://img.shields.io/badge/react--native--webview-14.0-4B5563?style=flat-square&logo=html5&logoColor=white) | Embedded PDF (`pdf.js` on Android / native on iOS) & DOCX HTML preview |
| **Typography & Icons** | ![Google Fonts](https://img.shields.io/badge/Expo_Google_Fonts-4285F4?style=flat-square&logo=googlefonts&logoColor=white) ![Material Icons](https://img.shields.io/badge/Material_Icons-@expo/vector--icons-757575?style=flat-square&logo=materialdesign&logoColor=white) | `Public Sans` UI font + `Kalam`, `Patrick Hand`, `Caveat` handwriting fonts |
| **Storage** | ![SecureStore](https://img.shields.io/badge/expo--secure--store-~58.0-000020?style=flat-square&logo=expo&logoColor=white) | Encrypted on-device persistence |
| **Tooling & Build** | ![ESLint](https://img.shields.io/badge/ESLint-9-4B32C3?style=flat-square&logo=eslint&logoColor=white) ![TypeScript](https://img.shields.io/badge/TypeScript-Check-3178C6?style=flat-square&logo=typescript&logoColor=white) ![EAS](https://img.shields.io/badge/EAS_Build-Expo-000020?style=flat-square&logo=expo&logoColor=white) | Linting, static checks, and cloud builds (`eas.json`) |

---

## Design System

Notes AI uses a warm academic stationery aesthetic defined in [`src/theme/tokens.js`](./src/theme/tokens.js), pairing a parchment-like canvas with deep fountain-pen navy ink and brass accents.

### Color Palette

| Token | Hex / Value | Usage |
|---|---|---|
| `canvasBg` | `#F6F3EC` | Warm paper app canvas background |
| `surface` / `surfaceContainerLowest` | `#F9F9FF` / `#FFFFFF` | Cards, elevated sheets, and modal containers |
| `surfaceContainerLow` / `surfaceContainer` | `#F1F3FF` / `#E8EEFE` | Subtle tinted cards and active selection fills |
| `primary` | `#0D3273` | Deep academic navy headlines & primary ink |
| `primaryContainer` | `#2B4A8B` | Primary CTAs, active tab tint, brand icon fill |
| `secondary` | `#585F6C` | Muted metadata, subtitles, inactive tab icons |
| `tertiary` / `tertiaryFixed` | `#6A5E2A` / `#F4E2A2` | Warm brass badges and highlight chips |
| `error` / `errorContainer` | `#BA1A1A` / `#FFDAD6` | Validation errors and destructive feedback |
| `optimalGreen` | `#2F6B4F` | Ready / optimal quality status indicators |
| `cameraViewport` | `#15181E` | Dark camera capture frame |

#### Notebook & Stationery Domain Tokens

| Token | Hex | Preview Meaning |
|---|---|---|
| `inkBlue` | `#1F3A8A` | Reynolds / Cello blue-black fountain ink |
| `inkBlack` | `#1E2430` | Classic archival black ink |
| `paperRuledBg` | `#FAFAF8` | Ruled register sheet surface |
| `paperPlainBg` | `#FFFDF8` | Plain drawing / clean paper surface |
| `paperGridBg` | `#F8FAF9` | Square grid maths / graph paper surface |
| `ruledBlue` | `#BBD2EC` | Horizontal notebook rule lines |
| `marginRed` | `#E05252` | Vertical left-hand red register margin |

### Typography Scale

UI typography uses **Public Sans** (`PublicSans_400Regular`, `500Medium`, `600SemiBold`, `700Bold`) while handwriting previews use **Kalam**, **Patrick Hand**, and **Caveat**:

| Token | Font Family | Size / Line Height | Letter Spacing |
|---|---|---|---|
| `displayLg` | `PublicSans_700Bold` | `30px` / `38px` | `-0.6` |
| `displayLgMobile` | `PublicSans_700Bold` | `26px` / `34px` | `-0.26` |
| `headlineMd` | `PublicSans_600SemiBold` | `22px` / `30px` | `-0.22` |
| `headlineSm` | `PublicSans_600SemiBold` | `18px` / `26px` | `0` |
| `labelLg` | `PublicSans_600SemiBold` | `16px` / `22px` | `0.16` |
| `bodyLg` | `PublicSans_400Regular` | `16px` / `24px` | `0` |
| `bodyMd` | `PublicSans_400Regular` | `15px` / `22px` | `0` |
| `labelMd` | `PublicSans_600SemiBold` | `14px` / `20px` | `0.28` |
| `bodySm` | `PublicSans_400Regular` | `14px` / `20px` | `0.14` |
| `labelSm` / `caption` | `PublicSans_500Medium` / `400Regular` | `14px` / `18px` | `0.28` |

### Spacing, Radii & Elevation

- **Spacing (`SPACING`)**: `xs: 4`, `sm: 8`, `gutterMobile: 12`, `md: 16`, `lg: 20`, `marginMobile: 20`, `xl: 24`.
- **Radii (`RADII`)**: `sm: 4`, `md: 8`, `btn: 10`, `lg: 12`, `xl: 16`, `full: 9999`.
- **Elevation (`SHADOWS`)**: Soft ambient shadows tuned for light paper surfaces across `card`, `header`, `bottomDock`, `tabBar`, and `viewport`.

---

## Navigation & Screen Flow

```mermaid
flowchart LR
    T["MainTabs (Home · Library · Profile)"] -->|"Take photos"| CAM["CameraScreen"]
    T -->|"Choose from gallery"| REV["PageReviewScreen"]
    T -->|"Open saved note"| VIEW["DocumentViewerScreen"]
    CAM -->|"Done capturing"| REV
    REV -->|"Continue"| OPT["ConvertOptionsScreen"]
    OPT -->|"View generated note"| VIEW
```

| Screen | Purpose |
|---|---|
| `HomeScreen` | Greeting, quick actions (camera capture / gallery import), active draft resume, and recent notes |
| `LibraryScreen` | Searchable register archive filtered by ink/topic with note management |
| `ProfileScreen` | Study preferences, conversion usage summary, and local preferences |
| `CameraScreen` | Full-screen capture workflow with batch page counter (`max 10`) |
| `PageReviewScreen` | Page strip inspection, rotation, retake/delete, topic tagging, and batch additions |
| `ConvertOptionsScreen` | Metadata header, handwriting/paper/ink/density selectors, and live conversion progress |
| `DocumentViewerScreen` | In-app PDF & DOCX preview, structured text editing, re-render, and native file sharing |

---

## Project Structure

```text
NotesAI/
├── App.js                        # Root font loader, SafeArea, NotesProvider & NavigationContainer
├── app.json                      # Expo config, permissions, icons & build properties
├── eas.json                      # EAS development, preview & production APK/build profiles
├── assets/                       # App icon, splash icon, header banner & logo
└── src/
    ├── api/client.js             # HTTP client & option mapping
    ├── components/
    │   ├── AppHeader.js          # Branded top header component
    │   └── NoteThumbnailPreview.js
    ├── context/NotesContext.js   # Batch capture, conversion state, library & export actions
    ├── data/mockNotes.js         # Style presets (handwriting, paper, ink, density) & asset refs
    ├── navigation/RootNavigator.js
    ├── screens/                  # All 7 application screens
    └── theme/tokens.js           # Design system tokens (COLORS, SPACING, RADII, FONTS, TYPOGRAPHY, SHADOWS)
```

---

## Getting Started

### Prerequisites

- **Node.js** 20+
- **Expo Go** or an iOS Simulator / Android Emulator (or EAS development client)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Create a `.env` file in the project root with your backend URL:

```env
EXPO_PUBLIC_API_URL=https://your-backend-url.example.com
```

### 3. Run Locally

```bash
npx expo start
```

Platform shortcuts:

```bash
npm run android
npm run ios
npm run web
```

### 4. Lint & Typecheck

```bash
npx expo lint
npx tsc --noEmit
```

### 5. Build with EAS

```bash
# Preview internal Android APK
npx eas-cli@latest build --profile preview --platform android

# Production build
npx eas-cli@latest build --profile production --platform android
```
