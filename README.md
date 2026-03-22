# GoPDF.fyi - Free & Private Online PDF Tools

**GoPDF.fyi** is a professional-grade, browser-native PDF processing platform built for convenience and perfected for privacy. Every tool runs 100% locally in your browser — your documents never touch a server.

![GoPDF Logo](file:///Users/albert.li/.gemini/antigravity/brain/13c1fe1b-40e1-439d-9e1b-8bf6fcb2657b/gopdf_logo_minimalist_v2_1774151049261.png)

## 🚀 Key Features
- **100% Native**: Powered by `pdf-lib` and `pdfjs-dist` for client-side processing.
- **Privacy First**: No file uploads. No server-side storage. Purely local data handling.
- **Massive Inventory**: 17 existing tools and 34+ proposed advanced tools.
- **Global Support**: Fully internationalized (i18n) with 11 supported locales.
- **Technical Rigor**: 56 standardized RFCs documenting every planned and implemented function.

## 🏗️ Architecture (Monorepo)
The project is structured as a Turborepo-managed monorepo for maximum scalability and code reuse:
- **`apps/web`**: The main Next.js 15 application.
- **`packages/ui`**: Shared React components and design system (Tailwind).
- **`packages/i18n`**: Shared routing and locale management.

## 🛠️ Technical Stack
- **Framework**: [Next.js 15](https://nextjs.org/) (App Router, Server Components)
- **Styling**: Tailwind CSS
- **i18n**: `next-intl`
- **PDF Engine**: `@pdf-lib/pdf-lib` & `pdfjs-dist`
- **Package Manager**: `pnpm`
- **Build System**: `Turbo`

## 🏁 Getting Started

### Prerequisites
- Node.js 18+
- pnpm 8+

### Installation
```bash
pnpm install
```

### Development
Start all workspaces in development mode:
```bash
pnpm dev
```

### Build
Build all workspaces for production:
```bash
pnpm build
```

## 📚 Documentation
- **Technical RFCs**: See `docs/rfc/` for 56 standardized tool specifications.
- **Walkthrough**: See `walkthrough.md` for a summary of recent major updates.

---
Built with ❤️ for Convenience. Perfected for You.
