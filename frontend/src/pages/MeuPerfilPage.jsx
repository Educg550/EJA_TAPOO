import React, { useState } from 'react';
import { Alert, Box, Button, Chip, CircularProgress, Grid, Paper, Snackbar, TextField, Typography } from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';
import CartaoLicenciando from '../components/licenciandos/CartaoLicenciando';
import { useAuth } from '../context/AuthContext';
import { atualizarMeuPerfil } from '../services/licenciandos';
import { extrairMensagemErro } from '../services/erros';

// Limites de PerfilLicenciando no backend.
const MAX_DISCIPLINAS = 30;
const MAX_TAMANHO_DISCIPLINA = 120;
const MAX_TAMANHO_DISPONIBILIDADE = 500;

const normalizar = (texto) => texto.trim().toLocaleLowerCase('pt-BR');

export default function MeuPerfilPage() {
    const { usuario, atualizarUsuarioLocal } = useAuth();

    const [disciplinas, setDisciplinas] = useState(usuario?.disciplinas ?? []);
    const [disponibilidade, setDisponibilidade] = useState(usuario?.disponibilidade ?? '');
    const [novaDisciplina, setNovaDisciplina] = useState('');
    const [avisoDisciplina, setAvisoDisciplina] = useState('');
    const [salvando, setSalvando] = useState(false);
    const [erro, setErro] = useState('');
    const [mensagem, setMensagem] = useState('');

    // Inclui o texto digitado na lista; devolve a lista resultante, ou null se o texto foi rejeitado.
    const incluirDisciplina = (lista, texto) => {
        const disciplina = texto.trim();
        if (!disciplina) {
            return lista;
        }
        if (lista.some((item) => normalizar(item) === normalizar(disciplina))) {
            setAvisoDisciplina(`“${disciplina}” já está na lista.`);
            return null;
        }
        if (lista.length >= MAX_DISCIPLINAS) {
            setAvisoDisciplina(`Você pode informar até ${MAX_DISCIPLINAS} disciplinas.`);
            return null;
        }
        return [...lista, disciplina];
    };

    const adicionarDisciplina = () => {
        const lista = incluirDisciplina(disciplinas, novaDisciplina);
        if (lista) {
            setDisciplinas(lista);
            setNovaDisciplina('');
            setAvisoDisciplina('');
        }
    };

    const removerDisciplina = (disciplina) => {
        setDisciplinas((atuais) => atuais.filter((item) => item !== disciplina));
        setAvisoDisciplina('');
    };

    // Enter no campo de disciplina adiciona a disciplina em vez de enviar o formulário.
    const handleTeclaDisciplina = (evento) => {
        if (evento.key === 'Enter') {
            evento.preventDefault();
            adicionarDisciplina();
        }
    };

    const handleSalvar = async (evento) => {
        evento.preventDefault();
        setErro('');

        // Uma disciplina digitada e não adicionada também é salva.
        const lista = incluirDisciplina(disciplinas, novaDisciplina);
        if (!lista) {
            return;
        }
        if (lista.length === 0) {
            setErro('Informe pelo menos uma disciplina em que você pode orientar.');
            return;
        }
        if (!disponibilidade.trim()) {
            setErro('Informe quando você está disponível para orientar.');
            return;
        }

        setSalvando(true);
        try {
            const perfil = await atualizarMeuPerfil({ disciplinas: lista, disponibilidade: disponibilidade.trim() });
            setDisciplinas(perfil.disciplinas);
            setDisponibilidade(perfil.disponibilidade);
            setNovaDisciplina('');
            setAvisoDisciplina('');
            atualizarUsuarioLocal({ disciplinas: perfil.disciplinas, disponibilidade: perfil.disponibilidade });
            setMensagem('Perfil atualizado. Os estudantes já veem as novas informações.');
        } catch (error) {
            setErro(extrairMensagemErro(error ?? {}));
        } finally {
            setSalvando(false);
        }
    };

    const previa = {
        nome_exibicao: usuario?.nome_exibicao ?? '',
        disciplinas,
        disponibilidade: disponibilidade.trim() || 'Não informada',
    };

    return (
        <Box>
            <Paper elevation={1} sx={{ p: { xs: 3, md: 4 }, mb: 3 }}>
                <Typography variant="h2" component="h1" gutterBottom>
                    Meu Perfil de Licenciando
                </Typography>
                <Typography variant="body1" color="text.secondary">
                    Estudantes da EJA escolhem quem vai orientá-los pelas disciplinas e pela disponibilidade. Mantenha
                    essas informações atualizadas.
                </Typography>
            </Paper>

            <Grid container spacing={3}>
                <Grid size={{ xs: 12, md: 7 }}>
                    <Paper
                        elevation={1}
                        component="form"
                        onSubmit={handleSalvar}
                        aria-labelledby="titulo-formulario-perfil"
                        sx={{ p: { xs: 3, md: 4 }, display: 'flex', flexDirection: 'column', gap: 3 }}
                    >
                        <Typography variant="h4" component="h2" id="titulo-formulario-perfil">
                            Editar informações
                        </Typography>

                        {erro && (
                            <Alert severity="error" role="alert">
                                {erro}
                            </Alert>
                        )}

                        <Box>
                            <Box sx={{ display: 'flex', gap: 1, alignItems: 'flex-start' }}>
                                <TextField
                                    label="Adicionar disciplina"
                                    disabled={salvando}
                                    value={novaDisciplina}
                                    onChange={(e) => {
                                        setNovaDisciplina(e.target.value);
                                        setAvisoDisciplina('');
                                    }}
                                    onKeyDown={handleTeclaDisciplina}
                                    error={Boolean(avisoDisciplina)}
                                    helperText={avisoDisciplina || 'Digite uma disciplina e aperte Enter ou “Adicionar”.'}
                                    slotProps={{ htmlInput: { maxLength: MAX_TAMANHO_DISCIPLINA } }}
                                    sx={{ flexGrow: 1 }}
                                />
                                <Button
                                    variant="outlined"
                                    size="large"
                                    startIcon={<AddIcon />}
                                    onClick={adicionarDisciplina}
                                    disabled={salvando || !novaDisciplina.trim()}
                                    sx={{ mt: 0.5 }}
                                >
                                    Adicionar
                                </Button>
                            </Box>

                            <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600, mt: 2, mb: 1 }}>
                                Disciplinas em que você orienta ({disciplinas.length})
                            </Typography>
                            {disciplinas.length === 0 ? (
                                <Typography variant="body2" color="text.secondary">
                                    Nenhuma disciplina adicionada.
                                </Typography>
                            ) : (
                                <Box
                                    component="ul"
                                    aria-label="Disciplinas em que você orienta"
                                    sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, listStyle: 'none', p: 0, m: 0 }}
                                >
                                    {disciplinas.map((disciplina) => (
                                        <li key={disciplina}>
                                            <Chip
                                                label={disciplina}
                                                color="primary"
                                                onDelete={salvando ? undefined : () => removerDisciplina(disciplina)}
                                                deleteIcon={<CancelIcon titleAccess={`Remover ${disciplina}`} />}
                                            />
                                        </li>
                                    ))}
                                </Box>
                            )}
                        </Box>

                        <TextField
                            label="Disponibilidade"
                            disabled={salvando}
                            required
                            multiline
                            minRows={3}
                            value={disponibilidade}
                            onChange={(e) => setDisponibilidade(e.target.value)}
                            helperText={`Ex.: terças e quintas, das 19h às 21h. ${disponibilidade.length}/${MAX_TAMANHO_DISPONIBILIDADE} caracteres.`}
                            slotProps={{ htmlInput: { maxLength: MAX_TAMANHO_DISPONIBILIDADE } }}
                        />

                        <Box>
                            <Button
                                type="submit"
                                variant="contained"
                                size="large"
                                disabled={salvando}
                                startIcon={
                                    salvando ? (
                                        <CircularProgress size={20} color="inherit" aria-hidden="true" />
                                    ) : (
                                        <SaveIcon />
                                    )
                                }
                            >
                                {salvando ? 'Salvando…' : 'Salvar alterações'}
                            </Button>
                        </Box>
                    </Paper>
                </Grid>

                <Grid size={{ xs: 12, md: 5 }}>
                    <Box component="section" aria-labelledby="titulo-previa">
                        <Typography variant="h4" component="h2" id="titulo-previa" sx={{ mb: 1 }}>
                            Como os estudantes veem você
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                            Prévia do seu cartão na busca de orientadores. Ela muda enquanto você edita; as mudanças só
                            valem depois de salvar.
                        </Typography>
                        <CartaoLicenciando licenciando={previa} tituloComponente="h3" />
                    </Box>
                </Grid>
            </Grid>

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
