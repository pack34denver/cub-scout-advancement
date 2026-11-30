# Cub Scout Advancement Reporting

A browser-based Vite and React web application that converts Scoutbook custom advancement CSV exports into printable US Letter PDF reports for individual Scouts and full Dens. All CSV parsing and PDF generation run locally in the browser.

## What It Does

- **Parses Scoutbook CSV exports:** Reads CSV files using `papaparse` and groups Scouts by Den (`nextRank`) into **In Progress** (with numbered requirements and QR codes), **Available Electives** (with QR codes), and **Completed** adventures.
- **Generates individual Scout PDFs:** Builds a US Letter (`8.5" x 11"`, `0.5"` margins) PDF per Scout with den and adventure emblems, requirement text, and QR links.
- **Builds even-page Den PDFs for double-sided printing:** Merges all Scouts in a Den into a single PDF and appends a blank page to any Scout whose report has an odd page count so each Scout starts cleanly on a new front page.

## Development

### Prerequisites and Setup

Install dependencies:

```bash
npm install
```

### Available Scripts

| Command             | Description                                                        |
| :------------------ | :----------------------------------------------------------------- |
| `npm run dev`       | Start the Vite development server                                  |
| `npm run build`     | Type-check with `tsc -b` and build the production bundle with Vite |
| `npm run preview`   | Preview the production build locally                               |
| `npm run test`      | Run unit and component tests with Vitest                           |
| `npm run lint`      | Lint the codebase with `oxlint`                                    |
| `npm run fmt`       | Format code with `oxfmt`                                           |
| `npm run fmt:check` | Verify formatting with `oxfmt --check`                             |
