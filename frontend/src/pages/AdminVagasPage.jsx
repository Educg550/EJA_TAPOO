import { useState } from 'react';
import { Alert, Box, Button, Paper, Typography } from '@mui/material';
import DialogoConfirmacao from '../components/common/DialogoConfirmacao';
import FormularioVaga from '../components/vagas/FormularioVaga';
import ListaVagas from '../components/vagas/ListaVagas';
import { encerrarVaga } from '../services/vagas';
import { extrairMensagemErro } from '../services/erros';

export default function AdminVagasPage() {
    const [formulario, setFormulario] = useState(null);
    const [vagaParaEncerrar, setVagaParaEncerrar] = useState(null);
    const [encerrando, setEncerrando] = useState(false);
    const [erro, setErro] = useState('');
    const [mensagem, setMensagem] = useState('');
    const [revisao, setRevisao] = useState(0);

    function atualizarLista(texto) {
        setMensagem(texto);
        setRevisao((anterior) => anterior + 1);
    }

    async function confirmarEncerramento() {
        if (encerrando) return;
        setEncerrando(true);
        setErro('');
        try {
            await encerrarVaga(vagaParaEncerrar.id);
            atualizarLista(`Vaga “${vagaParaEncerrar.titulo}” encerrada.`);
            setVagaParaEncerrar(null);
        } catch (falha) {
            setErro(extrairMensagemErro(falha));
        } finally {
            setEncerrando(false);
        }
    }

    return (
        <Box>
            <Paper sx={{ p: { xs: 2, md: 4 }, mb: 3 }}>
                <Typography variant="h2" component="h1" gutterBottom>Gestão Administrativa de Vagas</Typography>
                <Button variant="contained" onClick={() => setFormulario({})}>Cadastrar vaga</Button>
            </Paper>
            {mensagem && <Alert severity="success" sx={{ mb: 2 }}>{mensagem}</Alert>}
            <ListaVagas administracao revisao={revisao} acoes={(vaga) => (
                <>
                    <Button aria-label={`Editar vaga ${vaga.titulo}`} onClick={() => setFormulario(vaga)}>
                        Editar
                    </Button>
                    {vaga.ativa && (
                        <Button
                            color="error"
                            aria-label={`Encerrar vaga ${vaga.titulo}`}
                            onClick={() => {
                                setErro('');
                                setVagaParaEncerrar(vaga);
                            }}
                        >
                            Encerrar
                        </Button>
                    )}
                </>
            )} />
            {formulario && (
                <FormularioVaga
                    vaga={formulario}
                    onFechar={() => setFormulario(null)}
                    onSalvar={(vaga) => {
                        const acao = formulario.id ? 'atualizada' : 'cadastrada';
                        atualizarLista(`Vaga “${vaga.titulo}” ${acao}.`);
                        setFormulario(null);
                    }}
                />
            )}
            <DialogoConfirmacao
                aberto={Boolean(vagaParaEncerrar)}
                titulo={`Encerrar a vaga “${vagaParaEncerrar?.titulo}”?`}
                texto="A vaga sairá do catálogo público e ficará disponível no histórico administrativo."
                rotuloConfirmar="Encerrar vaga"
                rotuloEnviando="Encerrando…"
                corConfirmar="error"
                enviando={encerrando}
                erro={erro}
                onConfirmar={confirmarEncerramento}
                onFechar={() => setVagaParaEncerrar(null)}
            />
        </Box>
    );
}
