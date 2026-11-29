import { TextField } from '@mui/material';

const escolaridades = {
    sem_exigencia: 'Sem exigência',
    fundamental_incompleto: 'Ensino fundamental incompleto',
    fundamental_completo: 'Ensino fundamental completo',
    medio_incompleto: 'Ensino médio incompleto',
    medio_completo: 'Ensino médio completo',
    superior_incompleto: 'Ensino superior incompleto',
    superior_completo: 'Ensino superior completo',
};

export function rotuloEscolaridade(valor) {
    return escolaridades[valor] ?? 'Não informada';
}

export default function Escolaridade({ filtro = false, ...props }) {
    return (
        <TextField
            name="escolaridade_minima"
            label="Escolaridade mínima"
            select
            fullWidth
            slotProps={{ select: { native: true }, inputLabel: { shrink: true } }}
            {...props}
        >
            <option value="">{filtro ? 'Todas' : 'Não informada'}</option>
            {filtro && <option value="desconhecida">Não informada</option>}
            {Object.entries(escolaridades).map(([valor, rotulo]) => (
                <option key={valor} value={valor}>{rotulo}</option>
            ))}
        </TextField>
    );
}
