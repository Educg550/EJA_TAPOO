import { useState } from 'react';
import { Box, Button, Paper, Stack, TextField, Typography } from '@mui/material';
import CamposLocalidade from '../components/vagas/CamposLocalidade';
import Escolaridade from '../components/vagas/Escolaridade';
import ListaVagas from '../components/vagas/ListaVagas';

const localidadeVazia = { uf: '', cidade: '' };

export default function VagasPage() {
    const [localidade, setLocalidade] = useState(localidadeVazia);
    const [consulta, setConsulta] = useState({ filtros: {}, revisao: 0 });

    function atualizarFiltros(filtros) {
        setConsulta((anterior) => ({ filtros, revisao: anterior.revisao + 1 }));
    }

    function filtrar(evento) {
        evento.preventDefault();
        const dados = new FormData(evento.currentTarget);
        const filtros = {};
        for (const campo of ['cidade', 'uf', 'area_trabalho']) {
            const valor = dados.get(campo).trim();
            if (valor) filtros[campo] = valor;
        }
        const escolaridade = dados.get('escolaridade_minima');
        if (escolaridade === 'desconhecida') {
            filtros.escolaridade_desconhecida = true;
        } else if (escolaridade) {
            filtros.escolaridade = escolaridade;
        }
        atualizarFiltros(filtros);
    }

    return (
        <Box>
            <Paper sx={{ p: { xs: 2, md: 4 }, mb: 3 }}>
                <Typography variant="h2" component="h1" gutterBottom>Vagas de Trabalho</Typography>
                <Stack
                    component="form"
                    role="search"
                    aria-label="Filtros de vagas"
                    spacing={2}
                    onSubmit={filtrar}
                    onReset={() => {
                        setLocalidade(localidadeVazia);
                        atualizarFiltros({});
                    }}
                >
                    <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
                        <CamposLocalidade
                            {...localidade}
                            onChange={(valores) => setLocalidade((atual) => ({ ...atual, ...valores }))}
                        />
                        <TextField
                            name="area_trabalho"
                            label="Área de trabalho"
                            slotProps={{ htmlInput: { maxLength: 120 } }}
                            sx={{ flex: '1 1 200px' }}
                        />
                    </Box>
                    <Escolaridade filtro defaultValue="" />
                    <Stack direction="row" spacing={1}>
                        <Button type="submit" variant="contained">Filtrar vagas</Button>
                        <Button type="reset">Limpar filtros</Button>
                    </Stack>
                </Stack>
            </Paper>
            <ListaVagas key={consulta.revisao} filtros={consulta.filtros} />
        </Box>
    );
}
