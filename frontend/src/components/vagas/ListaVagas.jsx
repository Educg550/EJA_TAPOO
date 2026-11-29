import { useEffect, useState } from 'react';
import {
    Alert, Box, Button, Card, CardActions, CardContent, CircularProgress, Grid, Typography,
} from '@mui/material';
import { listarVagas } from '../../services/vagas';
import { extrairMensagemErro } from '../../services/erros';
import { rotuloEscolaridade } from './Escolaridade';

export default function ListaVagas({ filtros, administracao = false, revisao = 0, acoes }) {
    const [pagina, setPagina] = useState(0);
    const [resultado, setResultado] = useState(null);
    const [erro, setErro] = useState('');
    const [tentativa, setTentativa] = useState(0);

    useEffect(() => {
        let ativo = true;
        setResultado(null);
        setErro('');
        listarVagas({ administracao, filtros, pagina })
            .then((dados) => {
                if (!ativo) return;
                if (pagina > 0 && dados.vagas.length === 0) {
                    setPagina(pagina - 1);
                    return;
                }
                setResultado(dados);
            })
            .catch((falha) => {
                if (ativo) setErro(extrairMensagemErro(falha));
            });
        return () => { ativo = false; };
    }, [administracao, filtros, pagina, revisao, tentativa]);

    function mudarPagina(novaPagina) {
        setPagina(novaPagina);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    return (
        <Box>
            <Box aria-live="polite" aria-busy={!erro && !resultado}>
                {erro && (
                    <Alert severity="error" action={
                        <Button color="inherit" onClick={() => setTentativa((n) => n + 1)}>
                            Tentar novamente
                        </Button>
                    }>
                        {erro}
                    </Alert>
                )}
                {!erro && !resultado && <CircularProgress aria-label="Carregando vagas" />}
                {resultado?.vagas.length === 0 && <Alert severity="info">Nenhuma vaga encontrada.</Alert>}
                <Grid container spacing={2}>
                    {resultado?.vagas.map((vaga) => (
                        <Grid key={vaga.id} size={{ xs: 12, sm: 6, md: 4 }}>
                            <Card component="article" variant="outlined" sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
                                <CardContent sx={{ flexGrow: 1, overflowWrap: 'anywhere' }}>
                                    <Typography variant="h6" component="h2">{vaga.titulo}</Typography>
                                    <Typography>{vaga.empresa}</Typography>
                                    <Typography color="text.secondary">{vaga.cidade} – {vaga.uf}</Typography>
                                    <Typography>Área: {vaga.area_trabalho}</Typography>
                                    <Typography>Escolaridade: {rotuloEscolaridade(vaga.escolaridade_minima)}</Typography>
                                    {vaga.inscricoes_ate && (
                                        <Typography>
                                            Inscrições até {vaga.inscricoes_ate.split('-').reverse().join('/')}
                                        </Typography>
                                    )}
                                    {administracao && <Typography>{vaga.ativa ? 'Ativa' : 'Encerrada'}</Typography>}
                                    {vaga.contato_candidatura && (
                                        <Typography>Contato para candidatura: {vaga.contato_candidatura}</Typography>
                                    )}
                                </CardContent>
                                <CardActions sx={{ flexWrap: 'wrap' }}>
                                    {administracao ? acoes(vaga) : /^https?:\/\//i.test(vaga.url_candidatura ?? '') && (
                                        <Button
                                            href={vaga.url_candidatura}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            variant="contained"
                                            aria-label={`Candidatar-se à vaga ${vaga.titulo} (abre em nova aba)`}
                                        >
                                            Candidatar-se
                                        </Button>
                                    )}
                                </CardActions>
                            </Card>
                        </Grid>
                    ))}
                </Grid>
            </Box>
            {(pagina > 0 || resultado?.temProxima) && (
                <Box component="nav" aria-label="Paginação das vagas" sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, mt: 3 }}>
                    <Button disabled={pagina === 0 || (!resultado && !erro)} onClick={() => mudarPagina(pagina - 1)}>
                        Anterior
                    </Button>
                    <Typography>Página {pagina + 1}</Typography>
                    <Button disabled={!resultado?.temProxima} onClick={() => mudarPagina(pagina + 1)}>
                        Próxima
                    </Button>
                </Box>
            )}
        </Box>
    );
}
