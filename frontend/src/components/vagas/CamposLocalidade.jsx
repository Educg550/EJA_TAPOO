import { useEffect, useId, useState } from 'react';
import { TextField } from '@mui/material';
import api from '../../services/api';

export default function CamposLocalidade({ uf, cidade, onChange, obrigatorio = false, desabilitado = false }) {
    const id = useId();
    const [ufs, setUfs] = useState([]);
    const [municipios, setMunicipios] = useState([]);

    useEffect(() => {
        const requisicao = new AbortController();
        api.get('/localidades/ufs', { signal: requisicao.signal })
            .then(({ data }) => {
                if (!requisicao.signal.aborted) setUfs(data);
            })
            .catch(() => {}); // A digitação continua disponível se o IBGE falhar.
        return () => requisicao.abort();
    }, []);

    useEffect(() => {
        setMunicipios([]);
        if (!/^[A-Z]{2}$/.test(uf)) return;
        const requisicao = new AbortController();
        api.get(`/localidades/ufs/${uf}/municipios`, { signal: requisicao.signal })
            .then(({ data }) => {
                if (!requisicao.signal.aborted) setMunicipios(data);
            })
            .catch(() => {}); // A digitação continua disponível se o IBGE falhar.
        return () => requisicao.abort();
    }, [uf]);

    return (
        <>
            <TextField
                label="UF"
                name="uf"
                value={uf}
                onChange={(e) => onChange({ uf: e.target.value.toUpperCase(), cidade: '' })}
                required={obrigatorio}
                disabled={desabilitado}
                slotProps={{ htmlInput: { list: `${id}-ufs`, maxLength: 2, pattern: '[A-Z]{2}' } }}
                sx={{ width: 110 }}
            />
            <datalist id={`${id}-ufs`}>
                {ufs.map((estado) => <option key={estado.id} value={estado.sigla}>{estado.nome}</option>)}
            </datalist>
            <TextField
                label="Município"
                name="cidade"
                value={cidade}
                onChange={(e) => onChange({ cidade: e.target.value })}
                required={obrigatorio}
                disabled={desabilitado}
                slotProps={{ htmlInput: { list: `${id}-municipios`, maxLength: 120 } }}
                sx={{ flex: '1 1 200px' }}
            />
            <datalist id={`${id}-municipios`}>
                {municipios.map((municipio) => <option key={municipio.id} value={municipio.nome} />)}
            </datalist>
        </>
    );
}
