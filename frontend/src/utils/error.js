import { toast } from 'sonner';

export const showError = (error, defaultMessage = 'Ocorreu um erro') => {
    console.error(error);
    const detail = error.response?.data?.detail;
    let message = defaultMessage;

    if (typeof detail === 'string') {
        message = detail;
    } else if (Array.isArray(detail)) {
        // Pydantic validation error
        message = detail.map(err => err.msg).join(', ');
    }

    toast.error(message);
};
