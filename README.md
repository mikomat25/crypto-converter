# Crypto Converter

A modern cryptocurrency converter built with Next.js, TypeScript, and Tailwind CSS. Features real-time conversion rates via CoinGecko API and a dark-mode UI using shadcn/ui components.

## Features

- 🎨 Modern dark theme UI with shadcn/ui components
- 💱 Real-time cryptocurrency conversion
- 📊 Support for 50+ top cryptocurrencies
- 🌐 10 major fiat currencies
- 🚀 Fast local MCP server with caching
- 📱 Responsive design

## Prerequisites

- Node.js 18 or later
- npm or pnpm

## Quick Start

1. Clone the repository:
   ```bash
   git clone https://github.com/yourusername/crypto-converter.git
   cd crypto-converter
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the development server:
   ```bash
   npm run dev
   ```

This will start:
- Next.js frontend on http://localhost:3000
- MCP server on http://localhost:4000

## Project Structure

```
crypto-converter/
├── app/                  # Next.js app routes
├── components/          # React components
│   ├── ui/             # shadcn/ui components
│   └── CryptoConverter # Main converter component
├── lib/                # Utilities and API clients
├── server/             # MCP server (Express + TS)
└── styles/             # Global styles and Tailwind
```

## Development Workflow

1. Create a new branch for your feature:
   ```bash
   git checkout -b feature/your-feature-name
   ```

2. Make your changes and commit them:
   ```bash
   git add .
   git commit -m "feat: describe your changes"
   ```

3. Push your branch and create a PR:
   ```bash
   git push -u origin feature/your-feature-name
   ```

4. Open a Pull Request on GitHub

## Branch Naming Convention

- `feature/*` - New features
- `fix/*` - Bug fixes
- `chore/*` - Maintenance tasks
- `docs/*` - Documentation updates

## Commit Message Format

Follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

- `feat:` - New features
- `fix:` - Bug fixes
- `docs:` - Documentation changes
- `style:` - Code style changes
- `refactor:` - Code refactoring
- `test:` - Adding or modifying tests
- `chore:` - Maintenance tasks

## Available Scripts

- `npm run dev` - Start development servers
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint

## Contributing

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

## License

MIT License - feel free to use and modify for your own projects.
