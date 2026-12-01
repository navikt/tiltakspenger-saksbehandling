import { Nullable } from '~/types/UtilTypes';
import { Søknadstype } from '~/lib/søknad/søknadTyper';
import { SøknadsbehandlingResultat } from '~/lib/rammebehandling/typer/Søknadsbehandling';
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
import { Tidspunkt } from '~/types/DatoTid';
import { Periode } from '~/types/Periode';

type BenkSøknadsbehandlingProps = {
    type: BenkBehandlingstype.SØKNADSBEHANDLING;
    id: RammebehandlingId;
    status: BenkBehandlingsstatus;
    søknadstype: Søknadstype;
    kravtidspunkt: Tidspunkt;
    resultat: Nullable<SøknadsbehandlingResultat>;
    /** null fram til saksbehandler har valgt vedtaksperioden */
    vedtaksperiode: Nullable<Periode>;
    prioritering: Nullable<Prioritering>;
    gyldigeKommandoer: SaksbehandlerBehandlingKommando[];
};

export type BenkSøknadsbehandling = BenkBehandlingBase<BenkSøknadsbehandlingProps>;
export type BenkSøknadsbehandlingMedTilgang =
    BenkBehandlingMedTilgangBase<BenkSøknadsbehandlingProps>;

export const BenkSøknaderKolonne = {
    ...benkFellesKolonner,
    søknadstype: 'søknadstype',
    kravtidspunkt: 'kravtidspunkt',
    resultat: 'resultat',
    vedtaksperiode: 'vedtaksperiode',
    beslutter: 'beslutter',
} as const;

export type BenkSøknaderKolonne = (typeof BenkSøknaderKolonne)[keyof typeof BenkSøknaderKolonne];

export type BenkSøknaderFilter = BenkGlobaltFilter &
    BenkBeskyttelsesfilter & {
        saksbehandler: BenkSaksbehandlerFilter;
        status: Nullable<BenkBehandlingsstatus>;
        resultat: Nullable<SøknadsbehandlingResultat>;
        søknadstype: Nullable<Søknadstype>;
    };
