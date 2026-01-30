import React, { useState, useEffect } from 'react';
import { CreditCard, Calendar, AlertTriangle, CheckCircle, ExternalLink } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import { API } from '../App';
import { Link } from 'react-router-dom';

const Billing = () => {
    const [subscription, setSubscription] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchSubscription();
    }, []);

    const fetchSubscription = async () => {
        try {
            const response = await axios.get(`${API}/hotels/me`, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            setSubscription(response.data);
        } catch (error) {
            console.error(error);
            toast.error('Erro ao carregar dados da assinatura');
        } finally {
            setLoading(false);
        }
    };

    const handlePortalSession = async () => {
        try {
            const response = await axios.post(`${API}/subscription/portal-session`, {
                return_url: window.location.href
            }, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });
            window.location.href = response.data.url;
        } catch (error) {
            toast.error('Erro ao acessar portal de faturamento');
        }
    };

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString('pt-BR');
    };

    if (loading) {
        return <div className="p-8 text-center text-slate-500">Carregando informações...</div>;
    }

    const isTrial = subscription?.plan === 'trial';
    const isActive = subscription?.subscription_status === 'active' || subscription?.subscription_status === 'trialing';

    return (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
            <h1 className="text-3xl font-bold text-navy-500 mb-8">Assinatura e Faturamento</h1>

            {/* Status Card */}
            <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6 mb-8">
                <div className="flex items-start justify-between">
                    <div>
                        <h2 className="text-lg font-bold text-navy-500 mb-1">Plano Atual</h2>
                        <div className="flex items-center gap-2">
                            <span className="text-2xl font-bold text-slate-800 capitalize">
                                {subscription?.plan === 'trial' ? 'Teste Grátis' : subscription?.plan}
                            </span>
                            <span className={`px-2 py-0.5 rounded-full text-xs font-bold capitalize
                ${isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}
              `}>
                                {subscription?.subscription_status}
                            </span>
                        </div>
                        {isTrial && (
                            <p className="text-sm text-amber-600 mt-2 flex items-center gap-1 font-medium">
                                <AlertTriangle className="w-4 h-4" />
                                Seu período de teste termina em {formatDate(subscription?.trial_ends_at)}
                            </p>
                        )}
                    </div>

                    <div className="text-right">
                        {!isTrial ? (
                            <button
                                onClick={handlePortalSession}
                                className="flex items-center gap-2 text-navy-500 hover:text-navy-700 font-medium transition-colors"
                            >
                                <CreditCard className="w-4 h-4" />
                                Gerenciar Assinatura
                            </button>
                        ) : (
                            <Link to="/pricing" className="bg-gold-500 text-white px-4 py-2 rounded-md hover:bg-gold-600 font-medium inline-block shadow-sm">
                                Assinar Agora
                            </Link>
                        )}
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Usage Stats (Mock) */}
                <div className="bg-white rounded-lg shadow-sm border border-slate-200 p-6">
                    <h3 className="font-bold text-navy-500 mb-4 flex items-center gap-2">
                        <span className="bg-navy-100 p-1.5 rounded-md"><CheckCircle className="w-4 h-4 text-navy-500" /></span>
                        Uso do Plano
                    </h3>
                    <ul className="space-y-4">
                        <li className="flex justify-between items-center text-sm">
                            <span className="text-slate-600">Quartos Cadastrados</span>
                            <span className="font-medium text-slate-800">5 / {isTrial ? 10 : '∞'}</span>
                        </li>
                        <li className="flex justify-between items-center text-sm">
                            <span className="text-slate-600">Usuários</span>
                            <span className="font-medium text-slate-800">2 / {isTrial ? 1 : 5}</span>
                        </li>
                    </ul>
                </div>

                {/* Portal Access */}
                <div className="bg-slate-50 rounded-lg border border-slate-200 p-6">
                    <h3 className="font-bold text-navy-500 mb-2">Portal do Cliente</h3>
                    <p className="text-slate-600 text-sm mb-4">
                        Acesse o portal seguro do Stripe para:
                    </p>
                    <ul className="space-y-2 text-sm text-slate-600 mb-6">
                        <li className="flex items-center gap-2"><div className="w-1 h-1 bg-slate-400 rounded-full"></div> Baixar faturas</li>
                        <li className="flex items-center gap-2"><div className="w-1 h-1 bg-slate-400 rounded-full"></div> Alterar cartão de crédito</li>
                        <li className="flex items-center gap-2"><div className="w-1 h-1 bg-slate-400 rounded-full"></div> Cancelar assinatura</li>
                    </ul>
                    <button
                        onClick={handlePortalSession}
                        disabled={isTrial}
                        className={`w-full py-2 border rounded-md font-medium transition-colors flex items-center justify-center gap-2
               ${isTrial
                                ? 'border-slate-200 text-slate-400 cursor-not-allowed'
                                : 'border-navy-500 text-navy-500 hover:bg-navy-50'}
             `}
                    >
                        Acessar Portal <ExternalLink className="w-4 h-4" />
                    </button>
                </div>
            </div>
        </div>
    );
};

export default Billing;
