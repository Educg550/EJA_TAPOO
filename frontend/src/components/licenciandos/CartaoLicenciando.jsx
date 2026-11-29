import React from 'react';
import { Box, Card, CardActions, CardContent, Chip, Typography } from '@mui/material';
import ScheduleIcon from '@mui/icons-material/Schedule';

// Cartão público de um licenciando: nome, disciplinas e disponibilidade.
// Usado na busca de orientadores e na prévia do próprio perfil; `acoes` é opcional.
export default function CartaoLicenciando({ licenciando, acoes, tituloComponente = 'h2' }) {
    return (
        <Card variant="outlined" sx={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
            <CardContent sx={{ flexGrow: 1 }}>
                <Typography variant="h6" component={tituloComponente} gutterBottom>
                    {licenciando.nome_exibicao}
                </Typography>

                <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600, mb: 1 }}>
                    Disciplinas
                </Typography>
                <Box
                    component="ul"
                    aria-label={`Disciplinas de ${licenciando.nome_exibicao}`}
                    sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, listStyle: 'none', p: 0, m: 0, mb: 2 }}
                >
                    {licenciando.disciplinas.map((disciplina) => (
                        <li key={disciplina}>
                            <Chip label={disciplina} color="primary" variant="outlined" />
                        </li>
                    ))}
                </Box>

                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
                    <ScheduleIcon color="action" aria-hidden="true" sx={{ mt: '2px' }} />
                    <Typography variant="body1">
                        <Box component="span" sx={{ fontWeight: 600 }}>
                            Disponibilidade:
                        </Box>{' '}
                        {licenciando.disponibilidade}
                    </Typography>
                </Box>
            </CardContent>
            {acoes && <CardActions sx={{ p: 2, pt: 0 }}>{acoes}</CardActions>}
        </Card>
    );
}
