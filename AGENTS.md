# AGENTS.md — tiltakspenger-saksbehandling

Dette repoet følger monorepo-konvensjonene i AGENTS.md og TypeScript/React-frontendkonvensjonene i AGENTS-frontend.md — begge i metarepoet `tiltakspenger` (ligger som `..` når repoet er klonet inn i monorepoet, eller som `../tiltakspenger` når dette repoet er klonet for seg selv). Les disse først.

## Pakkehåndtering

- Repoet bruker **pnpm** (det finnes `pnpm-lock.yaml`). Bruk `pnpm add` / `pnpm remove`, ikke `npm install`.
- `devDependencies` låses til **eksakte versjoner** (uten `^`). Følg samme mønster når du legger til nye.
- Ikke legg til avhengigheter som ikke brukes i `src/`. Oppdater lockfilen når `package.json` endres.

## Testing

Repoet bruker Jest. Rene logikk-tester (`*.test.ts`) kjører i node-miljøet og importerer `{ test, expect } from '@jest/globals'`.

For React-komponenttester (`*.test.tsx`) med `@testing-library/react`:

For e2e tester (`*.spec.ts`) bruker vi `playwright`.

- Sett jsdom-miljø **per fil** med docblocken `/** @jest-environment jsdom */` øverst — ikke endre den globale Jest-konfigurasjonen.
- Importer matchers via `@testing-library/jest-dom/jest-globals` (ikke `@testing-library/jest-dom`), slik at `toBeInTheDocument` m.fl. typer riktig sammen med `expect` fra `@jest/globals`.
- jsdom mangler `<dialog>`, som Aksel sin `Modal` bruker. Polyfill i `beforeAll`:
  `HTMLDialogElement.prototype.showModal`/`close` må settes, og `showModal` bør sette `this.open = true` slik at innholdet regnes som synlig for `getByRole`.
- Aksel `Modal` med `portal` rendres i `document.body`, ikke i `container` fra `render(...)`. Hent f.eks. `<form>` via `document.querySelector('form')`.
- `jest.mock(...)` hoister ikke pålitelig i dette oppsettet (next/jest + SWC), heller ikke via path-alias (`~/...`). Foretrekk å drive den ekte flyten: stub `global.fetch` (evt. demp forventet `console.error`) og bruk `findBy*`/`waitFor`, i stedet for å mocke hooks/moduler.

## Delte modal-komponenter

- `src/lib/_felles/modaler/avbryt/AvbrytBehandlingModal` er delt mellom flere flyter (rammebehandling, klage, meldekort). Feiltekster og titler i delte komponenter skal være **generelle**, ikke flyt-spesifikke.
- Ikke stol på `useSak()`-konteksten i delte komponenter: klageflyten bruker `KlageProvider`, ikke `SakProvider`. Send heller inn det du trenger (f.eks. `saksnummer`) som prop.
- Sett `type="submit"` eksplisitt på submit-knapper i modaler, i stedet for å lene deg på `Button`-komponentens standardverdi.

## Feilhåndtering mot API

- 404 og 409 behandles som **terminale feil**: et nytt forsøk vil aldri lykkes. Da viser vi lenke til personoversikten og lar ikke saksbehandler sende inn på nytt. Andre feil (f.eks. 500) kan prøves på nytt.
- `errorFraApiResponse` (`src/utils/fetch/fetch.ts`) beholder `res.status` også når responsen ikke kan tolkes som JSON, med en nøytral feilmelding — slik at terminal-logikken (404/409) fungerer uavhengig av body.
- Server-side kall mot backend har tidsavbrudd (`fetch-server.ts`). Tidsavbrudd, nettverksfeil og feilet OBO-utveksling gjøres om til `FetcherError` med kode `tidsavbrudd` (504), `nettverksfeil` (502) og `innlogging_feilet` (401). Api-proxyen svarer med samme kode og status som JSON.
- Feil i `getServerSideProps` fanges i `pageWithAuthentication` og vises som `Feilside` (`src/lib/_felles/feilside/`) via `pageProps.feil`, med en kort forklaring og teknisk informasjon (inkl. trace-id) som kan kopieres. Det holder å la feilen kastes fra `getServerSideProps`. Ved klientnavigering (`x-nextjs-data`) beholdes status 200, ellers prøver Next på nytt og laster hele siden.

## Sladdede verdier fra backenden

Backenden sladder personopplysninger og fritekster for brukere uten fagrolle, og sender slike felter som
`{ verdi, erSladdet }` (`SladdbarVerdi<T>` i backenden). Frontend speiler dette med `SladdbarVerdi<T>`
(`src/types/SladdetVerdi.ts`), med hjelpefunksjonene i `src/utils/sladdetVerdi.ts`. Bruk
`sladdbarTekst`/`formaterSladdbarVerdi` for visning (sladdede verdier vises som `SLADDET_TEKST`),
`sladdbarTekstEllerNull` når tomt skal skilles fra utfylt, `hentVerdi` når verdien skal brukes i logikk,
og `erSladdet` når flyten må hoppe over verdien.

Selve feltet er aldri `null`: en verdi som mangler er `{ verdi: null, erSladdet: false }`. Speil derfor backendens
`SladdbarVerdi<String?>` som `SladdbarVerdi<Nullable<string>>`, ikke som `Nullable<SladdbarVerdi<string>>`.
Vær obs på at slike felter alltid er truthy — sjekk `sladdbarTekst(...)`/`hentVerdi(...)` i stedet for feltet selv.

Request-DTO-er skal aldri bruke `SladdbarVerdi` (se f.eks. `OppdaterBarnetilleggDTO` og `BrevtekstDTO`). Testdata som
etterligner API-responser bygges med `ikkeSladdet(...)`/`sladdet` fra `~test/sladdetVerdi` (`test/`-katalogen er
kun for testkode og importeres aldri fra appkoden).

Sladdebanneret øverst på siden styres direkte av feltet `sladdes` fra saksbehandler-endepunktet.

## Dev-siden (`/dev`)

- Siden kaller backendens lokale dev-ruter (`/dev/...`) og er bare tilgjengelig under `next dev` (`process.env.NODE_ENV === 'development'`).
- Komponentene ligger i `src/dev/` og lastes kun via `next/dynamic` bak `process.env.NODE_ENV === 'development'` i page-filene under `src/pages/dev/`. Siden variabelen inlines ved bygg, blir de ikke med i prod-bygget. Sjekken må stå inline i hver page-fil (ikke importert), og `~/dev` skal ikke importeres andre steder, ellers havner koden i bygget igjen. Dette håndheves av ESLint (`no-restricted-imports` for statiske og `no-restricted-syntax` for dynamiske importer) i `eslint.config.ts`.

## Lokal testdata

- For å teste mot ekte behandlinger lokalt kan du generere testdata med scriptene i [`scripts/testdata/` i sb-api](https://github.com/navikt/tiltakspenger-saksbehandling-api/tree/main/scripts/testdata). Kjør `../tiltakspenger-saksbehandling-api/scripts/testdata/opprett-alt-digital.sh` (digital søknad) eller `../tiltakspenger-saksbehandling-api/scripts/testdata/opprett-alt-papir.sh` (papirsøknad) for å opprette en sak med innvilget vedtak, en meldekortbehandling og en klagebehandling. Scriptene skriver ut et saksnummer du kan søke opp i frontend.
- Krever at `LokalMain` i `tiltakspenger-saksbehandling-api` kjører på `http://localhost:8080`.
- Full forklaring av stegene (scripts, curl og GUI fra A til Å) ligger i [`docs/opprette-behandlinger-lokalt.md`](docs/opprette-behandlinger-lokalt.md).
