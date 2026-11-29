import React, { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import { Alert, Box, Button, Chip, CircularProgress, Grid, Paper, Snackbar, Typography } from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import HourglassTopIcon from '@mui/icons-material/HourglassTop';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import Paginacao from '../components/common/Paginacao';
import DialogoConfirmacao from '../components/common/DialogoConfirmacao';
import CartaoLicenciando from '../components/licenciandos/CartaoLicenciando';
import { LICENCIANDOS_POR_PAGINA, listarLicenciandos } from '../services/licenciandos';
import { listarPedidosAtivos, solicitarApoio } from '../services/solicitacoes';
import { extrairMensagemErro } from '../services/erros';

// Ação do cartão conforme o pedido ativo do estudante com este licenciando.
function AcaoDoCartao({ licenciando, estado, carregandoPedidos, onSolicitar }) {
    if (estado === 'pendente') {
        return (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
                <Chip
                    icon={<HourglassTopIcon />}
                    label="Pedido enviado, aguardando resposta"
                    color="warning"
                    variant="outlined"
                />
                <Button component={RouterLink} to="/solicitacoes" variant="text">
                    Ver minhas solicitações
                </Button>
            </Box>
        );
    }

    if (estado === 'aceita') {
        return (
            <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
                <Chip icon={<CheckCircleIcon />} label="Apoio aceito" color="success" variant="outlined" />
                <Button
                    component={RouterLink}
                    to="/solicitacoes"
                    variant="contained"
                    aria-label={`Ver o contato de ${licenciando.nome_exibicao} em Minhas Solicitações`}
                >
                    Ver contato
                </Button>
            </Box>
        );
    }

    return (
        <Button
            variant="contained"
            endIcon={<SendIcon />}
            disabled={carregandoPedidos}
            onClick={() => onSolicitar(licenciando)}
            aria-label={`Solicitar apoio de ${licenciando.nome_exibicao}`}
        >
            Solicitar apoio
        </Button>
    );
}

export default function LicenciandosPage() {
    const [pagina, setPagina] = useState(0);
    const [licenciandos, setLicenciandos] = useState([]);
    const [total, setTotal] = useState(0);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState('');
    const [tentativa, setTentativa] = useState(0);

    const [pedidosAtivos, setPedidosAtivos] = useState({});
    const [carregandoPedidos, setCarregandoPedidos] = useState(true);
    const [tentativaPedidos, setTentativaPedidos] = useState(0);
    // A seleção fica guardada depois de fechar para o título não sumir durante a animação.
    const [selecionado, setSelecionado] = useState(null);
    const [dialogoAberto, setDialogoAberto] = useState(false);
    const [enviando, setEnviando] = useState(false);
    const [erroEnvio, setErroEnvio] = useState('');
    const [confirmacao, setConfirmacao] = useState('');

    useEffect(() => {
        let ativo = true;
        setCarregando(true);
        setErro('');
        listarLicenciandos({ pagina })
            .then((resultado) => {
                if (ativo) {
                    setLicenciandos(resultado.licenciandos);
                    setTotal(resultado.total);
                }
            })
            .catch((error) => {
                if (ativo) {
                    setLicenciandos([]);
                    setTotal(0);
                    setErro(extrairMensagemErro(error ?? {}));
                }
            })
            .finally(() => {
                if (ativo) {
                    setCarregando(false);
                }
            });
        return () => {
            ativo = false;
        };
    }, [pagina, tentativa]);

    useEffect(() => {
        let ativo = true;
        setCarregandoPedidos(true);
        listarPedidosAtivos()
            .then((pedidos) => {
                if (ativo) {
                    setPedidosAtivos(pedidos);
                }
            })
            .catch(() => {})
            .finally(() => {
                if (ativo) {
                    setCarregandoPedidos(false);
                }
            });
        return () => {
            ativo = false;
        };
    }, [tentativa, tentativaPedidos]);

    const mudarPagina = (novaPagina) => {
        setPagina(novaPagina);
        window.scrollTo?.({ top: 0, behavior: 'smooth' });
    };

    const abrirConfirmacao = (licenciando) => {
        setErroEnvio('');
        setSelecionado(licenciando);
        setDialogoAberto(true);
    };

    const confirmarPedido = async () => {
        setEnviando(true);
        setErroEnvio('');
        try {
            await solicitarApoio(selecionado.id);
            setPedidosAtivos((atuais) => ({ ...atuais, [selecionado.id]: 'pendente' }));
            setConfirmacao(
                `Pedido enviado para ${selecionado.nome_exibicao}. Acompanhe a resposta em “Minhas Solicitações”.`,
            );
            setDialogoAberto(false);
        } catch (error) {
            if (error?.response?.status === 409) {
                setErroEnvio(
                    `Você já tem um pedido pendente ou aceito com ${selecionado.nome_exibicao}. Veja em “Minhas Solicitações”.`,
                );
                setTentativaPedidos((n) => n + 1);
            } else {
                setErroEnvio(extrairMensagemErro(error ?? {}));
            }
        } finally {
            setEnviando(false);
        }
    };

    const nomeSelecionado = selecionado?.nome_exibicao;

    return (
        <Box>
            <Paper elevation={1} sx={{ p: { xs: 3, md: 4 }, mb: 3 }}>
                <Typography variant="h2" component="h1" gutterBottom>
                    Orientadores Acadêmicos (Licenciandos)
                </Typography>
                <Typography variant="body1" color="text.secondary">
                    Licenciandos são estudantes de cursos de licenciatura que oferecem orientação gratuita por e-mail.
                    Escolha quem atua na disciplina em que você precisa de ajuda e clique em “Solicitar apoio”. O
                    contato por e-mail é liberado depois que o licenciando aceitar.
                </Typography>
            </Paper>

            <Box aria-live="polite" aria-busy={carregando}>
                {carregando && (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                        <CircularProgress aria-label="Carregando orientadores" />
                    </Box>
                )}

                {!carregando && erro && (
                    <Alert
                        severity="error"
                        role="alert"
                        action={
                            <Button color="inherit" onClick={() => setTentativa((n) => n + 1)}>
                                Tentar novamente
                            </Button>
                        }
                    >
                        {erro}
                    </Alert>
                )}

                {!carregando && !erro && licenciandos.length === 0 && (
                    <Alert severity="info">Nenhum orientador cadastrado no momento. Volte mais tarde.</Alert>
                )}

                {!carregando && !erro && licenciandos.length > 0 && (
                    <>
                        <Typography variant="body1" sx={{ mb: 2 }}>
                            {`${total.toLocaleString('pt-BR')} ${total === 1 ? 'orientador disponível' : 'orientadores disponíveis'}`}
                        </Typography>
                        <Grid container spacing={2} component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
                            {licenciandos.map((licenciando) => (
                                <Grid key={licenciando.id} size={{ xs: 12, sm: 6, md: 4 }} component="li">
                                    <CartaoLicenciando
                                        licenciando={licenciando}
                                        acoes={
                                            <AcaoDoCartao
                                                licenciando={licenciando}
                                                estado={pedidosAtivos[licenciando.id]}
                                                carregandoPedidos={carregandoPedidos}
                                                onSolicitar={abrirConfirmacao}
                                            />
                                        }
                                    />
                                </Grid>
                            ))}
                        </Grid>
                    </>
                )}
            </Box>

            {!erro && (
                <Paginacao
                    pagina={pagina}
                    totalPaginas={Math.ceil(total / LICENCIANDOS_POR_PAGINA)}
                    onMudar={mudarPagina}
                    desabilitada={carregando}
                    rotulo="Paginação dos orientadores"
                />
            )}

            <DialogoConfirmacao
                aberto={dialogoAberto}
                titulo={`Enviar pedido de apoio para ${nomeSelecionado}?`}
                texto={`${nomeSelecionado} verá o seu nome e poderá aceitar ou recusar o pedido. Se aceitar, o e-mail de vocês dois aparece em “Minhas Solicitações” para combinarem a orientação.`}
                rotuloConfirmar="Enviar pedido"
                iconeConfirmar={<SendIcon />}
                enviando={enviando}
                erro={erroEnvio}
                onConfirmar={confirmarPedido}
                onFechar={() => setDialogoAberto(false)}
            />

            <Snackbar
                open={Boolean(confirmacao)}
                autoHideDuration={8000}
                onClose={() => setConfirmacao('')}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            >
                <Alert severity="success" variant="filled" onClose={() => setConfirmacao('')} sx={{ width: '100%' }}>
                    {confirmacao}
                </Alert>
            </Snackbar>
        </Box>
    );
}
