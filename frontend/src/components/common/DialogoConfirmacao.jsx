import React from 'react';
import {
    Alert,
    Button,
    CircularProgress,
    Dialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
} from '@mui/material';

// Diálogo de confirmação para ações que mudam dados. Enquanto `enviando`, não fecha e mostra progresso.
export default function DialogoConfirmacao({
    aberto,
    titulo,
    texto,
    rotuloConfirmar,
    rotuloEnviando = 'Enviando…',
    corConfirmar = 'primary',
    iconeConfirmar,
    enviando = false,
    erro = '',
    onConfirmar,
    onFechar,
}) {
    return (
        <Dialog open={aberto} onClose={enviando ? undefined : onFechar} maxWidth="sm" fullWidth>
            <DialogTitle>{titulo}</DialogTitle>
            <DialogContent>
                <DialogContentText>{texto}</DialogContentText>
                {erro && (
                    <Alert severity="error" role="alert" sx={{ mt: 2 }}>
                        {erro}
                    </Alert>
                )}
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}>
                <Button onClick={onFechar} disabled={enviando}>
                    Voltar
                </Button>
                <Button
                    variant="contained"
                    color={corConfirmar}
                    onClick={onConfirmar}
                    disabled={enviando}
                    startIcon={
                        enviando ? <CircularProgress size={20} color="inherit" aria-hidden="true" /> : iconeConfirmar
                    }
                >
                    {enviando ? rotuloEnviando : rotuloConfirmar}
                </Button>
            </DialogActions>
        </Dialog>
    );
}
