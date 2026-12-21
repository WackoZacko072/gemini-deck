# Gemini Deck

A sleek, Google Sans membership & loyalty card wallet web app inspired by Gradebook. Sign in with Google via Firebase to sync your cards across devices, generate real scannable barcodes & QR codes from member numbers, or upload front/back card photos.

## Features
- **Google Sign-In & Cloud Sync**: Firebase Authentication + Cloud Firestore with real-time syncing and local guest mode fallback.
- **Scannable Barcode & QR Generator**: Enter any barcode or member number and automatically generate a crisp, scanner-ready **Code 128, UPC-A, EAN-13, EAN-8, Code 39, ITF, or QR Code** on a high-contrast white card.
- **Card Photo Support**: Upload a photo of your physical card as the main card (plus optional back photo), auto-compressed client-side for fast cloud sync.
- **Checkout Scan Mode**: Tap any card for a bright, scanner-friendly view with Screen Wake Lock, one-tap copy, and flip between barcode & photo.
- **Search, Filter, Pin & Sort**: Instant search, category pills, favorites/pinned Quick Access panel, Grid/List view toggle, and JSON backup export/import.
- **Light & Google Dark Mode**: Uses official Google Sans typography and Gradebook's light/dark Material 3 palette.

## Local Development
```bash
npm install
cp .env.example .env.local   # Add your Firebase config keys
npm run dev
```

## Replacing the Logo
Replace `public/logo.svg` (or update the `<link rel="icon">` in `index.html` and `<img src="/logo.svg">` in `src/components/Header.tsx`) whenever you're ready with your custom logo.
