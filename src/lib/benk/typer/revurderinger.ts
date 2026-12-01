import { Nullable } from '~/types/UtilTypes';
import { RevurderingResultat } from '~/lib/rammebehandling/typer/Revurdering';
import { SaksbehandlerBehandlingKommando } from '~/lib/behandling-felles/typer/BehandlingFelles';
import {
    BenkBehandlingBase,
    BenkBehandlingMedTilgangBase,
    BenkBehandlingsstatus,
    BenkBehandlingstype,
    BenkGlobaltFilter,
    BenkSaksbehandlerFilter,
    benkFellesKolonner,
    BenkBeskyttelsesfilter,
} from './felles';
import { RammebehandlingId } from '~/lib/rammebehandling/typer/Rammebehandling';
import { Prioritering } from '~/lib/_felles/prioritering/prioriteringTyper';
import { Periode } from '~/types/Periode';

type BenkRevurderingProps = {
    type: BenkBehandlingstype.REVURDERING;
    id: RammebehandlingId;
    status: BenkBehandlingsstatus;
    resultat: Nullable<RevurderingResultat>;
    vedtaksperiode: Nullable<Periode>;
    prioritering: Nullable<Prioritering>;
    gyldigeKommandoer: SaksbehandlerBehandlingKommando[];
};

export type BenkRevurdering = BenkBehandlingBase<BenkRevurderingProps>;
export type BenkRevurderingMedTilgang = BenkBehandlingMedTilgangBase<BenkRevurderingProps>;

export const BenkRevurderingerKolonne = {
    ...benkFellesKolonner,
    resultat: 'resultat',
    vedtaksperiode: 'vedtaksperiode',
    startet: 'startet',
    beslutter: 'beslutter',
} as const;

export type BenkRevurderingerKolonne =
    (typeof BenkRevurderingerKolonne)[keyof typeof BenkRevurderingerKolonne];

export type BenkRevurderingerFilter = BenkGlobaltFilter &
    BenkBeskyttelsesfilter & {
        saksbehandler: BenkSaksbehandlerFilter;
        status: Nullable<BenkBehandlingsstatus>;
        resultat: Nullable<RevurderingResultat>;
    };
