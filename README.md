# UK Flood Watch - Support to Civil Authorities

A React web application that uses the Environment Agency **Flood Monitoring API** to show live flood
warnings and river levels. UNCLASSIFIED: it uses open data only.

**Defence context:** during major floods the armed forces can be asked to support the civil authorities
(Military Aid to the Civil Authorities, MACA). Planners need a quick shared picture of where flooding is,
how severe it is, and whether rivers are still rising. This tool gives that picture and a copy-and-paste
situation report. It is a teaching tool and is not for safety-critical use.

## What it does (and the API calls it makes)

1. **National situation** - one call to `/id/floods` loads every current warning. The page counts them by severity and builds the county list.
2. **Filter** - changing the county or severity makes a new call, e.g. `/id/floods?county=Devon&min-severity=2`.
3. **Drill down** - choosing a warning calls `/id/floodAreas/{id}` for its location, then `/id/stations?lat=..&long=..&dist=15&parameter=level` for nearby river stations.
4. **Search** - alternatively, search stations by river or town with `/id/stations?search=..`.
5. **River levels** - choosing a station calls `/id/stations/{id}?_view=full`, then `/id/measures/{id}/readings?_sorted&since=..` for the period selected (24 h, 48 h or 7 days). It draws a chart with the typical range and shows latest value, range and trend.
6. **Situation report** - builds a plain-text SITREP of what is on screen, with a copy button.

No API key, back-end or database is needed. Nothing is stored.

**Coverage:** the Environment Agency service covers England only. Scotland (SEPA), Wales (Natural Resources Wales) and Northern Ireland (DfI Rivers) publish their own flood data, so a fully UK-wide version would combine those services.

## Run it

```bash
npm install
npm run dev      # development server
npm run build    # production build in /dist
npm test         # unit tests for the helper functions
```

Requires Node.js 18 or newer.

## Built with

- React 18 (open source, MIT licence) and Vite (open source, MIT licence)
- Plain CSS in three sections: base, layout and components, responsive and print
- No chart library: the chart is hand-drawn SVG

## Project layout

```
src/api.js          all calls to the Flood Monitoring API
src/utils.js        pure helper functions (tested)
src/hooks.js        useAsync hook (loading, error, cancel old requests)
src/App.jsx         page layout and state
src/components/     SeveritySummary, Filters, WarningList, AreaPanel,
                    StationSearch, StationDetail, LevelChart, Sitrep, Status
tests/              unit tests (node --test)
```

## Accessibility and usability

Skip link, labelled form fields, keyboard-operable buttons, severity shown by text and icon as well as colour,
live regions for loading and errors, responsive layout from phone to desktop, and a print style.

## Data licence

Contains Environment Agency flood and river level data from the real-time data API (Beta), licensed under the
Open Government Licence v3.0. The service has no service-level guarantee and must not be used for safety-critical decisions.
For official warnings use https://www.gov.uk/check-for-flooding
