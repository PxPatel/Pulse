# Pulse 📊

A Chrome extension that tracks changes in your Webull portfolio between visits, showing you exactly which positions moved and by how much.

![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=flat&logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=flat&logo=react&logoColor=61DAFB)
![Plasmo](https://img.shields.io/badge/Plasmo-Framework-blue)

## What It Does

- 🔍 **Automatic Tracking**: Captures your portfolio snapshot every time you visit Webull
- 📈 **Delta Calculation**: Shows price changes for each position since your last check
- ⏱️ **Smart Cooldown**: 2-minute cooldown prevents excessive scraping
- 🎨 **Clean UI**: Color-coded gains (green) and losses (red) in popup

## Quick Start

### Prerequisites

- Node.js 16+
- Chrome browser

### Installation

1. Clone the repo

```bash
git clone github.com/pxpatel/pulse
cd pulse
```

2. Install dependencies

```bash
npm install
# or
pnpm install
```

3. Build the extension

```bash
npm run build
# or
pnpm build
```

4. Load in Chrome
   - Open `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the `build/chrome-mv3-prod` folder

### Usage

1. Visit your Webull portfolio at `https://app.webull.com/account`
2. Extension automatically captures your positions
3. Click the extension icon to see changes since your last visit

## Tech Stack

- **Framework**: [Plasmo](https://www.plasmo.com/) - Modern Chrome extension framework
- **Language**: TypeScript
- **UI**: React
- **Storage**: Chrome Storage API
- **Target**: Webull web platform

## Features

- ✅ Scrapes portfolio data from Webull DOM
- ✅ Stores snapshots in local Chrome storage
- ✅ Calculates position-level deltas
- ✅ Visual popup showing changes
- ✅ Cooldown mechanism (2 min default)
- ✅ Runs on tab visibility change

## Development

```bash
# Run in development mode (hot reload)
pnpm dev

# Build for production
pnpm build
```

## License

MIT

---

**Note**: This extension is for personal use. Not affiliated with Webull.
