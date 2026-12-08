import {
    MeldekortbehandlingSkjemaContext,
    MeldekortDagSkjema,
    MeldeperiodeSkjema,
} from '~/lib/meldekort/meldekortbehandling/context/MeldekortbehandlingContextTyper';
import {
    MeldekortbehandlingDagStatus,
    MeldekortbehandlingProps,
} from '~/lib/meldekort/typer/Meldekortbehandling';
import { isNonNullish } from '~/utils/object';
import { SakProps } from '~/lib/sak/SakTyper';
import { hentMeldeperiodekjede } from '~/lib/sak/sakUtils';
import { erMeldekortbehandlingGodkjent } from '~/lib/meldekort/utils/meldekortbehandlingUtils';
import { MeldeperiodeKjedeId } from '~/lib/meldekort/typer/Meldeperiodekjede';
import {
    PRIORITERING_MANGLER_BEGRUNNELSE,
    prioriteringManglerBegrunnelse,
} from '~/lib/_felles/prioritering/prioriteringUtils';
import { Dato } from '~/types/DatoTid';

export type MeldekortDagValideringsfeil = {
    dato: Dato;
    feil: string;
};

const validerMeldekortDagSkjema = (
    dag: MeldekortDagSkjema,
    behandling: MeldekortbehandlingProps,
): MeldekortDagValideringsfeil | null => {
    if (erMeldekortbehandlingGodkjent(behandling)) {
        return null;
    }

    if (dag.status === MeldekortbehandlingDagStatus.IkkeBesvart) {
        return { dato: dag.dato, feil: 'Status må besvares' };
    }

    return null;
};

export type MeldeperiodeSkjemaValideringsfeil = {
    kjedeId: MeldeperiodeKjedeId;
    dagerFeil: MeldekortDagValideringsfeil[];
    overordnedeFeil: string[];
};

export const validerMeldeperiodeSkjema = (
    skjema: MeldeperiodeSkjema,
    behandling: MeldekortbehandlingProps,
    sak: SakProps,
): MeldeperiodeSkjemaValideringsfeil | null => {
    if (erMeldekortbehandlingGodkjent(behandling)) {
        return null;
    }

    const { kjedeId, dager } = skjema;

    const { sisteMeldeperiode } = hentMeldeperiodekjede(sak, kjedeId);
    const maksAntallDager = sisteMeldeperiode.antallDager;

    const overordnedeFeil: string[] = [];

    const dagerFeil = dager
        .map((dag) => validerMeldekortDagSkjema(dag, behandling))
        .filter(isNonNullish);

    const antallDager = dager.filter((dag) => deltattEllerFraværStatus.has(dag.status)).length;

    if (antallDager > maksAntallDager) {
        overordnedeFeil.push(
            `For mange dager med deltatt eller fravær. ${antallDager} dager utfylt, ${maksAntallDager} er maks for meldeperioden.`,
        );
    }

    if (dagerFeil.length === 0 && overordnedeFeil.length === 0) {
        return null;
    }

    return {
        kjedeId,
        dagerFeil,
        overordnedeFeil,
    };
};

export const INGEN_MELDEPERIODER = 'Behandlingen må ha minst én meldeperiode';

export type MeldekortbehandlingSkjemaValideringsfeil = {
    meldeperioderFeil: MeldeperiodeSkjemaValideringsfeil[];
    overordnedeFeil: string[];
};

export const validerMeldekortbehandlingSkjema = (
    skjema: MeldekortbehandlingSkjemaContext,
    behandling: MeldekortbehandlingProps,
    sak: SakProps,
): MeldekortbehandlingSkjemaValideringsfeil | null => {
    if (erMeldekortbehandlingGodkjent(behandling)) {
        return null;
    }

    const overordnedeFeil: string[] = [];

    if (skjema.meldeperioder.length === 0) {
        overordnedeFeil.push(INGEN_MELDEPERIODER);
    }

    if (skjema.skalJournalføreNotat && !skjema.begrunnelse.getValue()) {
        overordnedeFeil.push('Begrunnelsen må være utfylt når notatet skal journalføres');
    }

    if (
        prioriteringManglerBegrunnelse(
            skjema.erPrioritert,
            skjema.prioriteringBegrunnelse.getValue(),
        )
    ) {
        overordnedeFeil.push(PRIORITERING_MANGLER_BEGRUNNELSE);
    }

    const meldeperioderFeil = skjema.meldeperioder
        .map((mpSkjema) => validerMeldeperiodeSkjema(mpSkjema, behandling, sak))
        .filter(isNonNullish);

    if (meldeperioderFeil.length === 0 && overordnedeFeil.length === 0) {
        return null;
    }

    return {
        meldeperioderFeil,
        overordnedeFeil,
    };
};

const deltattEllerFraværStatus: ReadonlySet<MeldekortbehandlingDagStatus> = new Set([
    MeldekortbehandlingDagStatus.DeltattUtenLønnITiltaket,
    MeldekortbehandlingDagStatus.DeltattMedLønnITiltaket,
    MeldekortbehandlingDagStatus.FraværSyk,
    MeldekortbehandlingDagStatus.FraværSyktBarn,
    MeldekortbehandlingDagStatus.FraværSterkeVelferdsgrunnerEllerJobbintervju,
    MeldekortbehandlingDagStatus.FraværGodkjentAvNav,
    MeldekortbehandlingDagStatus.FraværAnnet,
]);
