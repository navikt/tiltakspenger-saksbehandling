import { AkselColor } from '@navikt/ds-react/types/theme';
import { Nullable } from '~/types/UtilTypes';
import { BenkBehandlingsstatus, BenkBeskyttelse, BenkOppsummering } from '../typer/felles';
import { BenkKlageStatus } from '../typer/klage';
import {
    BenkMeldekortInnsendingstype,
    BenkMeldekortStatus,
    BenkMeldekortType,
    BenkMeldekortTypefilter,
    benkMeldekortTyper,
} from '../typer/meldekort';
import { BenkTilbakekrevingKilde, BenkTilbakekrevingStatus } from '../typer/tilbakekreving';

export const benkBehandlingsstatusTekst: Record<BenkBehandlingsstatus, string> = {
    [BenkBehandlingsstatus.UNDER_AUTOMATISK_BEHANDLING]: 'Under automatisk behandling',
    [BenkBehandlingsstatus.KLAR_TIL_BEHANDLING]: 'Klar til behandling',
    [BenkBehandlingsstatus.UNDER_BEHANDLING]: 'Under behandling',
    [BenkBehandlingsstatus.KLAR_TIL_BESLUTNING]: 'Klar til beslutning',
    [BenkBehandlingsstatus.UNDER_BESLUTNING]: 'Under beslutning',
} as const;

export const benkMeldekortStatusTekst: Record<BenkMeldekortStatus, string> = {
    [BenkBehandlingsstatus.KLAR_TIL_BEHANDLING]:
        benkBehandlingsstatusTekst[BenkBehandlingsstatus.KLAR_TIL_BEHANDLING],
    [BenkBehandlingsstatus.UNDER_BEHANDLING]:
        benkBehandlingsstatusTekst[BenkBehandlingsstatus.UNDER_BEHANDLING],
    [BenkBehandlingsstatus.KLAR_TIL_BESLUTNING]:
        benkBehandlingsstatusTekst[BenkBehandlingsstatus.KLAR_TIL_BESLUTNING],
    [BenkBehandlingsstatus.UNDER_BESLUTNING]:
        benkBehandlingsstatusTekst[BenkBehandlingsstatus.UNDER_BESLUTNING],
} as const;

export const benkBeskyttelseTekst: Record<BenkBeskyttelse, string> = {
    [BenkBeskyttelse.ADRESSEBESKYTTET_ELLER_SKJERMET]: 'Adressebeskyttet eller skjermet',
} as const;

export const benkBehandlingsstatusColor: Record<BenkBehandlingsstatus, AkselColor> = {
    [BenkBehandlingsstatus.KLAR_TIL_BEHANDLING]: 'success',
    [BenkBehandlingsstatus.KLAR_TIL_BESLUTNING]: 'meta-lime',
    [BenkBehandlingsstatus.UNDER_BEHANDLING]: 'info',
    [BenkBehandlingsstatus.UNDER_BESLUTNING]: 'info',
    [BenkBehandlingsstatus.UNDER_AUTOMATISK_BEHANDLING]: 'info',
} as const;

export const benkKlageStatusTekst: Record<BenkKlageStatus, string> = {
    [BenkKlageStatus.KLAR_TIL_BEHANDLING]: 'Klar til behandling',
    [BenkKlageStatus.UNDER_BEHANDLING]: 'Under behandling',
    [BenkKlageStatus.KLAR_TIL_FERDIGSTILLING]: 'Klar til ferdigstilling',
} as const;

export const benkKlageStatusColor: Record<BenkKlageStatus, AkselColor> = {
    [BenkKlageStatus.KLAR_TIL_BEHANDLING]: 'success',
    [BenkKlageStatus.UNDER_BEHANDLING]: 'info',
    [BenkKlageStatus.KLAR_TIL_FERDIGSTILLING]: 'success',
} as const;

export const benkTilbakekrevingStatusTekst: Record<BenkTilbakekrevingStatus, string> = {
    [BenkTilbakekrevingStatus.OPPRETTET]: 'Opprettet',
    [BenkTilbakekrevingStatus.TIL_FORHÅNDSVARSEL]: 'Til forhåndsvarsel',
    [BenkTilbakekrevingStatus.UNDER_FORHÅNDSVARSLING]: 'Under forhåndsvarsling',
    [BenkTilbakekrevingStatus.TIL_BEHANDLING]: 'Til behandling',
    [BenkTilbakekrevingStatus.UNDER_BEHANDLING]: 'Under behandling',
    [BenkTilbakekrevingStatus.TIL_GODKJENNING]: 'Til godkjenning',
    [BenkTilbakekrevingStatus.UNDER_GODKJENNING]: 'Under godkjenning',
} as const;

export const benkTilbakekrevingStatusColor: Record<BenkTilbakekrevingStatus, AkselColor> = {
    [BenkTilbakekrevingStatus.OPPRETTET]: 'info',
    [BenkTilbakekrevingStatus.TIL_FORHÅNDSVARSEL]: 'info',
    [BenkTilbakekrevingStatus.UNDER_FORHÅNDSVARSLING]: 'warning',
    [BenkTilbakekrevingStatus.TIL_BEHANDLING]: 'success',
    [BenkTilbakekrevingStatus.UNDER_BEHANDLING]: 'info',
    [BenkTilbakekrevingStatus.TIL_GODKJENNING]: 'meta-lime',
    [BenkTilbakekrevingStatus.UNDER_GODKJENNING]: 'info',
} as const;

// TODO: Midlertidig kategori, fjernes når alle meldekortene er kontrollert.
const meldekortTilEtterkontrollTekst = 'Meldekort til etterkontroll (midlertidig)';

/** Radtypen i meldekortfanen vises som radens kategori */
export const benkMeldekortTypeTekst: Record<BenkMeldekortType, string> = {
    [benkMeldekortTyper.MELDEKORTBEHANDLING]: 'Meldekortbehandling',
    [benkMeldekortTyper.UBEHANDLET_MELDEKORT]: 'Ubehandlet meldekort',
    [benkMeldekortTyper.MELDEKORT_TIL_ETTERKONTROLL]: meldekortTilEtterkontrollTekst,
} as const;

/** Fargene er valgt slik at de ikke forveksles med statusene eller innsendingstypene */
export const benkMeldekortTypeColor: Record<BenkMeldekortType, AkselColor> = {
    [benkMeldekortTyper.MELDEKORTBEHANDLING]: 'brand-magenta',
    [benkMeldekortTyper.UBEHANDLET_MELDEKORT]: 'brand-beige',
    [benkMeldekortTyper.MELDEKORT_TIL_ETTERKONTROLL]: 'accent',
} as const;

export const benkMeldekortInnsendingstypeTekst: Record<BenkMeldekortInnsendingstype, string> = {
    [BenkMeldekortInnsendingstype.FØRSTE_INNSENDING]: 'Førstegang',
    [BenkMeldekortInnsendingstype.KORRIGERING]: 'Korrigering',
} as const;

export const benkMeldekortTypefilterTekst: Record<BenkMeldekortTypefilter, string> = {
    ...benkMeldekortInnsendingstypeTekst,
    [BenkMeldekortInnsendingstype.FØRSTE_INNSENDING]: 'Førstegangsbehandling',
    [benkMeldekortTyper.MELDEKORT_TIL_ETTERKONTROLL]: meldekortTilEtterkontrollTekst,
} as const;

export const benkMeldekortInnsendingstypeColor: Record<BenkMeldekortInnsendingstype, AkselColor> = {
    [BenkMeldekortInnsendingstype.FØRSTE_INNSENDING]: 'meta-lime',
    [BenkMeldekortInnsendingstype.KORRIGERING]: 'meta-purple',
} as const;

export const benkTilbakekrevingKildeTekst: Record<BenkTilbakekrevingKilde, string> = {
    [BenkTilbakekrevingKilde.MELDEKORT]: 'Meldekort',
    [BenkTilbakekrevingKilde.RAMMEVEDTAK]: 'Rammevedtak',
} as const;

/**
 * Kort oppsummering av radene på siden.
 * Markørene settes bare på rader uten tilgang, så de vises som underkategorier med «herav».
 * En flat oppramsing ville sett ut som om tallene kom i tillegg til hverandre.
 * Har alle rader tilgang, har oppsummeringen ingenting å fortelle, og linja skal ikke vises.
 */
export const benkOppsummeringTekst = (oppsummering: BenkOppsummering): Nullable<string> => {
    if (oppsummering.antallUtenTilgang === 0) {
        return null;
    }

    const markører = [
        { antall: oppsummering.antallSkjermet, tekst: 'skjermet' },
        { antall: oppsummering.antallKode6, tekst: 'med strengt fortrolig adresse' },
        { antall: oppsummering.antallKode7, tekst: 'med fortrolig adresse' },
    ]
        .filter(({ antall }) => antall > 0)
        .map(({ antall, tekst }) => `${antall} ${tekst}`);

    const utenTilgang = `${oppsummering.antallUtenTilgang} uten tilgang`;

    return markører.length === 0 ? utenTilgang : `${utenTilgang} (herav ${markører.join(', ')})`;
};
