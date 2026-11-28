import React, { useEffect, useState } from 'react';
import { Link as RouterLink } from 'react-router-dom';
import {
    Alert,
    Box,
    Button,
    Card,
    CardActions,
    CardContent,
    Chip,
    CircularProgress,
    Grid,
    Link,
    Paper,
    Snackbar,
    Typography,
} from '@mui/material';
import HourglassTopIcon from '@mui/icons-material/HourglassTop';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CancelIcon from '@mui/icons-material/Cancel';
import BlockIcon from '@mui/icons-material/Block';
import EmailIcon from '@mui/icons-material/Email';
import EventIcon from '@mui/icons-material/Event';
import Paginacao from '../components/common/Paginacao';
import DialogoConfirmacao from '../components/common/DialogoConfirmacao';
import { useAuth } from '../context/AuthContext';
import {
    SOLICITACOES_POR_PAGINA,
    listarSolicitacoes,
    obterContatos,
    responderSolicitacao,
} from '../services/solicitacoes';
import { extrairMensagemErro } from '../services/erros';

const ESTADOS = {
    pendente: { rotulo: 'Aguardando resposta', cor: 'warning', icone: <HourglassTopIcon /> },
    aceita: { rotulo: 'Aceita', cor: 'success', icone: <CheckCircleIcon /> },
    recusada: { rotulo: 'Recusada', cor: 'error', icone: <CancelIcon /> },
    cancelada: { rotulo: 'Cancelada', cor: 'default', icone: <BlockIcon /> },
};

// Texto de cada estado conforme quem está vendo: o estudante que pediu ou o licenciando que recebeu.
function explicacao(estado, ehEstudante, outro) {
    const textos = {
        pendente: ehEstudante
            ? `Aguardando a resposta de ${outro}.`
            : `${outro} pediu sua orientação. Se você aceitar, cada um verá o e-mail do outro.`,
        aceita: 'Pedido aceito. Combinem a orientação por e-mail.',
        recusada: ehEstudante
            ? `${outro} não pôde aceitar este pedido. Você pode procurar outro orientador ou pedir de novo.`
            : 'Você recusou este pedido.',
        cancelada: ehEstudante ? 'Você cancelou este pedido.' : `${outro} cancelou este pedido.`,
    };
    return textos[estado];
}

// Confirmação de cada ação: título, explicação e aparência do botão.
function configuracaoDaAcao(acao, outro) {
    const configuracoes = {
        cancelar: {
            titulo: `Cancelar o pedido para ${outro}?`,
            texto: `O pedido deixará de aguardar resposta. Se quiser, você pode enviar um novo pedido para ${outro} depois.`,
            rotulo: 'Cancelar pedido',
            cor: 'error',
            sucesso: `Pedido para ${outro} cancelado.`,
        },
        aceitar: {
            titulo: `Aceitar o pedido de ${outro}?`,
            texto: `Ao aceitar, ${outro} verá o seu e-mail e você verá o e-mail de ${outro}, para combinarem a orientação.`,
            rotulo: 'Aceitar pedido',
            cor: 'success',
            sucesso: `Pedido de ${outro} aceito. O e-mail de contato já está disponível.`,
        },
        recusar: {
            titulo: `Recusar o pedido de ${outro}?`,
            texto: `O pedido aparecerá como recusado para ${outro}, que poderá procurar outro orientador.`,
            rotulo: 'Recusar pedido',
            cor: 'error',
            sucesso: `Pedido de ${outro} recusado.`,
        },
    };
    return configuracoes[acao];
}

function formatarData(iso) {
    const data = new Date(iso);
    return Number.isNaN(data.getTime()) ? '' : data.toLocaleDateString('pt-BR');
}

function Contato({ outro, contato, onVerContato }) {
    if (contato?.email) {
        return (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <EmailIcon color="action" aria-hidden="true" />
                <Typography variant="body1">
                    <Box component="span" sx={{ fontWeight: 600 }}>
                        E-mail de {outro}:
                    </Box>{' '}
                    <Link href={`mailto:${contato.email}`}>{contato.email}</Link>
                </Typography>
            </Box>
        );
    }

    return (
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 1 }}>
            {contato?.erro && (
                <Alert severity="error" role="alert">
                    {contato.erro}
                </Alert>
            )}
            <Button
                variant="contained"
                startIcon={
                    contato?.carregando ? (
                        <CircularProgress size={20} color="inherit" aria-hidden="true" />
                    ) : (
                        <EmailIcon />
                    )
                }
                onClick={onVerContato}
                disabled={contato?.carregando}
                aria-label={`Ver o e-mail de ${outro}`}
            >
                {contato?.carregando ? 'Carregando…' : 'Ver e-mail de contato'}
            </Button>
        </Box>
    );
}

function CartaoSolicitacao({ solicitacao, ehEstudante, contato, onAcao, onVerContato }) {
    const outro = ehEstudante ? solicitacao.licenciando_nome : solicitacao.estudante_nome;
    const estado = ESTADOS[solicitacao.estado] ?? ESTADOS.cancelada;
    const pendente = solicitacao.estado === 'pendente';
    const data = formatarData(solicitacao.criada_em);

    let acoes = null;
    if (pendente && ehEstudante) {
        acoes = (
            <Button variant="outlined" color="error" onClick={() => onAcao(solicitacao, 'cancelar', outro)}>
                Cancelar pedido
            </Button>
        );
    } else if (pendente) {
        acoes = (
            <>
                <Button
                    variant="contained"
                    color="success"
                    onClick={() => onAcao(solicitacao, 'aceitar', outro)}
                    aria-label={`Aceitar o pedido de ${outro}`}
                >
                    Aceitar
                </Button>
                <Button
                    variant="outlined"
                    color="error"
                    onClick={() => onAcao(solicitacao, 'recusar', outro)}
                    aria-label={`Recusar o pedido de ${outro}`}
                >
                    Recusar
                </Button>
            </>
        );
    } else if (solicitacao.estado === 'aceita') {
        acoes = <Contato outro={outro} contato={contato} onVerContato={() => onVerContato(solicitacao)} />;
    } else if (solicitacao.estado === 'recusada' && ehEstudante) {
        acoes = (
            <Button component={RouterLink} to="/licenciandos" variant="text">
                Buscar outro orientador
            </Button>
        );
    }

    return (
        <Card variant="outlined" sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <CardContent sx={{ flexGrow: 1 }}>
                <Typography variant="body2" color="text.secondary">
                    {ehEstudante ? 'Pedido enviado para' : 'Pedido recebido de'}
                </Typography>
                <Typography variant="h6" component="h2" gutterBottom>
                    {outro}
                </Typography>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2 }}>
                    <Chip icon={estado.icone} label={estado.rotulo} color={estado.cor} variant="outlined" />
                    {data && <Chip icon={<EventIcon />} label={`Enviado em ${data}`} variant="outlined" />}
                </Box>
                <Typography variant="body1">{explicacao(solicitacao.estado, ehEstudante, outro)}</Typography>
            </CardContent>
            {acoes && <CardActions sx={{ p: 2, pt: 0, flexWrap: 'wrap', gap: 1 }}>{acoes}</CardActions>}
        </Card>
    );
}

export default function SolicitacoesPage() {
    const { usuario } = useAuth();
    const ehEstudante = usuario?.tipo === 'estudante';

    const [pagina, setPagina] = useState(0);
    const [solicitacoes, setSolicitacoes] = useState([]);
    const [total, setTotal] = useState(0);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState('');
    const [tentativa, setTentativa] = useState(0);

    // id da solicitação → { email, carregando, erro }
    const [contatos, setContatos] = useState({});
    // { solicitacao, acao, outro } da ação aguardando confirmação
    // Fica guardada depois de fechar para o texto não sumir durante a animação do diálogo.
    const [pendenteConfirmacao, setPendenteConfirmacao] = useState(null);
    const [dialogoAberto, setDialogoAberto] = useState(false);
    const [enviando, setEnviando] = useState(false);
    const [erroAcao, setErroAcao] = useState('');
    const [mensagem, setMensagem] = useState('');

    useEffect(() => {
        let ativo = true;
        setCarregando(true);
        setErro('');
        listarSolicitacoes({ pagina })
            .then((resultado) => {
                if (ativo) {
                    setSolicitacoes(resultado.solicitacoes);
                    setTotal(resultado.total);
                }
            })
            .catch((error) => {
                if (ativo) {
                    setSolicitacoes([]);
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

    const mudarPagina = (novaPagina) => {
        setPagina(novaPagina);
        window.scrollTo?.({ top: 0, behavior: 'smooth' });
    };

    const verContato = async (solicitacao) => {
        setContatos((atuais) => ({ ...atuais, [solicitacao.id]: { carregando: true } }));
        try {
            const dados = await obterContatos(solicitacao.id);
            const email = ehEstudante ? dados.licenciando_email : dados.estudante_email;
            setContatos((atuais) => ({ ...atuais, [solicitacao.id]: { email } }));
        } catch (error) {
            setContatos((atuais) => ({
                ...atuais,
                [solicitacao.id]: { erro: extrairMensagemErro(error ?? {}) },
            }));
        }
    };

    const pedirConfirmacao = (solicitacao, acao, outro) => {
        setErroAcao('');
        setPendenteConfirmacao({ solicitacao, acao, outro });
        setDialogoAberto(true);
    };

    const confirmarAcao = async () => {
        const { solicitacao, acao, outro } = pendenteConfirmacao;
        setEnviando(true);
        setErroAcao('');
        try {
            const atualizada = await responderSolicitacao(solicitacao.id, acao);
            setSolicitacoes((atuais) => atuais.map((item) => (item.id === atualizada.id ? atualizada : item)));
            setMensagem(configuracaoDaAcao(acao, outro).sucesso);
            setDialogoAberto(false);
            if (acao === 'aceitar') {
                verContato(atualizada);
            }
        } catch (error) {
            if (error?.response?.status === 409) {
                setErroAcao('Este pedido já foi respondido ou cancelado. A lista foi atualizada.');
                setTentativa((n) => n + 1);
            } else {
                setErroAcao(extrairMensagemErro(error ?? {}));
            }
        } finally {
            setEnviando(false);
        }
    };

    const configuracao = pendenteConfirmacao
        ? configuracaoDaAcao(pendenteConfirmacao.acao, pendenteConfirmacao.outro)
        : null;

    return (
        <Box>
            <Paper elevation={1} sx={{ p: { xs: 3, md: 4 }, mb: 3 }}>
                <Typography variant="h2" component="h1" gutterBottom>
                    Minhas Solicitações de Apoio
                </Typography>
                <Typography variant="body1" color="text.secondary">
                    {ehEstudante
                        ? 'Acompanhe os pedidos de apoio que você enviou. Quando um licenciando aceitar, o e-mail dele aparece aqui para vocês combinarem a orientação.'
                        : 'Veja os pedidos de apoio que estudantes enviaram para você. Ao aceitar um pedido, o e-mail do estudante aparece aqui para vocês combinarem a orientação.'}
                </Typography>
            </Paper>

            <Box aria-live="polite" aria-busy={carregando}>
                {carregando && (
                    <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
                        <CircularProgress aria-label="Carregando solicitações" />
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

                {!carregando && !erro && solicitacoes.length === 0 && (
                    <Alert
                        severity="info"
                        action={
                            <Button
                                component={RouterLink}
                                to={ehEstudante ? '/licenciandos' : '/meu-perfil'}
                                color="inherit"
                            >
                                {ehEstudante ? 'Buscar orientadores' : 'Editar meu perfil'}
                            </Button>
                        }
                    >
                        {ehEstudante
                            ? 'Você ainda não enviou nenhum pedido de apoio.'
                            : 'Você ainda não recebeu pedidos de apoio. Mantenha seu perfil atualizado para que os estudantes encontrem você.'}
                    </Alert>
                )}

                {!carregando && !erro && solicitacoes.length > 0 && (
                    <>
                        <Typography variant="body1" sx={{ mb: 2 }}>
                            {`${total.toLocaleString('pt-BR')} ${total === 1 ? 'solicitação' : 'solicitações'}, das mais recentes para as mais antigas`}
                        </Typography>
                        <Grid container spacing={2} component="ul" sx={{ listStyle: 'none', p: 0, m: 0 }}>
                            {solicitacoes.map((solicitacao) => (
                                <Grid key={solicitacao.id} size={{ xs: 12, sm: 6, md: 4 }} component="li">
                                    <CartaoSolicitacao
                                        solicitacao={solicitacao}
                                        ehEstudante={ehEstudante}
                                        contato={contatos[solicitacao.id]}
                                        onAcao={pedirConfirmacao}
                                        onVerContato={verContato}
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
                    totalPaginas={Math.ceil(total / SOLICITACOES_POR_PAGINA)}
                    onMudar={mudarPagina}
                    desabilitada={carregando}
                    rotulo="Paginação das solicitações"
                />
            )}

            <DialogoConfirmacao
                aberto={dialogoAberto}
                titulo={configuracao?.titulo}
                texto={configuracao?.texto}
                rotuloConfirmar={configuracao?.rotulo}
                rotuloEnviando="Salvando…"
                corConfirmar={configuracao?.cor}
                enviando={enviando}
                erro={erroAcao}
                onConfirmar={confirmarAcao}
                onFechar={() => setDialogoAberto(false)}
            />

            <Snackbar
                open={Boolean(mensagem)}
                autoHideDuration={8000}
                onClose={() => setMensagem('')}
                anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
            >
                <Alert severity="success" variant="filled" onClose={() => setMensagem('')} sx={{ width: '100%' }}>
                    {mensagem}
                </Alert>
            </Snackbar>
        </Box>
    );
}
