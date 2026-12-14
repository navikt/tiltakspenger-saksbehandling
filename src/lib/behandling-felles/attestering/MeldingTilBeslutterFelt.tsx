import { Textarea } from '@navikt/ds-react';

type Props = {
    verdi: string;
    onChange: (verdi: string) => void;
};

export const MeldingTilBeslutterFelt = ({ verdi, onChange }: Props) => {
    return (
        <Textarea
            label={'Melding til beslutter (valgfri)'}
            description={'Meldingen vises for beslutter og journalføres ikke.'}
            value={verdi}
            onChange={(event) => onChange(event.target.value)}
            minRows={3}
            resize={'vertical'}
        />
    );
};
