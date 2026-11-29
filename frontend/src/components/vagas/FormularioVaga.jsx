import { useId, useState } from 'react';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Stack, TextField } from '@mui/material';
import CamposLocalidade from './CamposLocalidade';
import Escolaridade from './Escolaridade';
import { salvarVaga } from '../../services/vagas';
import { extrairMensagemErro } from '../../services/erros';

export default function FormularioVaga({ vaga, onSalvar, onFechar }) {
    const id = useId();
    const [localidade, setLocalidade] = useState({ uf: vaga.uf ?? '', cidade: vaga.cidade ?? '' });
    const [erro, setErro] = useState('');
    const [salvando, setSalvando] = useState(false);

    async function enviar(evento) {
        evento.preventDefault();
        if (salvando) return;
        const dados = Object.fromEntries(
            Array.from(new FormData(evento.currentTarget), ([campo, valor]) => [campo, valor.trim() || null]),
        );
        if (!dados.url_candidatura && !dados.contato_candidatura) {
            setErro('Informe um link ou um contato para candidatura.');
            return;
        }

        setErro('');
        setSalvando(true);
        try {
            const { data } = await salvarVaga(vaga.id, { ...dados, ativa: vaga.ativa ?? true });
            onSalvar(data);
        } catch (falha) {
            setErro(extrairMensagemErro(falha));
        } finally {
            setSalvando(false);
        }
    }

    return (
        <Dialog open onClose={salvando ? undefined : onFechar} aria-labelledby={id} fullWidth maxWidth="sm">
            <DialogTitle id={id}>{vaga.id ? 'Editar vaga' : 'Cadastrar vaga'}</DialogTitle>
            <form onSubmit={enviar}>
                <DialogContent>
                    <Stack spacing={2} sx={{ pt: 1 }}>
                        {erro && <Alert severity="error">{erro}</Alert>}
                        {[
                            ['titulo', 'Título', 300],
                            ['empresa', 'Empresa', 200],
                            ['area_trabalho', 'Área de trabalho', 120],
                        ].map(([campo, rotulo, maxLength]) => (
                            <TextField
                                key={campo}
                                name={campo}
                                label={rotulo}
                                defaultValue={vaga[campo] ?? ''}
                                required
                                disabled={salvando}
                                slotProps={{ htmlInput: { maxLength } }}
                            />
                        ))}
                        <Stack direction="row" spacing={2}>
                            <CamposLocalidade
                                {...localidade}
                                obrigatorio
                                desabilitado={salvando}
                                onChange={(valores) => setLocalidade((atual) => ({ ...atual, ...valores }))}
                            />
                        </Stack>
                        <Escolaridade defaultValue={vaga.escolaridade_minima ?? ''} disabled={salvando} />
                        <TextField
                            name="inscricoes_ate"
                            label="Inscrições até"
                            type="date"
                            defaultValue={vaga.inscricoes_ate ?? ''}
                            disabled={salvando}
                            slotProps={{ inputLabel: { shrink: true } }}
                        />
                        <TextField
                            name="url_candidatura"
                            label="Link para candidatura"
                            type="url"
                            defaultValue={vaga.url_candidatura ?? ''}
                            disabled={salvando}
                            slotProps={{ htmlInput: { maxLength: 2083 } }}
                        />
                        <TextField
                            name="contato_candidatura"
                            label="Contato para candidatura"
                            defaultValue={vaga.contato_candidatura ?? ''}
                            disabled={salvando}
                            slotProps={{ htmlInput: { maxLength: 500 } }}
                        />
                    </Stack>
                </DialogContent>
                <DialogActions>
                    <Button onClick={onFechar} disabled={salvando}>Cancelar</Button>
                    <Button type="submit" variant="contained" disabled={salvando}>
                        {salvando ? 'Salvando…' : 'Salvar vaga'}
                    </Button>
                </DialogActions>
            </form>
        </Dialog>
    );
}
