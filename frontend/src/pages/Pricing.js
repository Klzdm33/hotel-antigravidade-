import React, { useState } from 'react';
import { Check, Star, Zap, Shield, HelpCircle } from 'lucide-react';
import { toast } from 'sonner';
import axios from 'axios';
import { API } from '../App';

const Pricing = () => {
    const [loading, setLoading] = useState(false);

    // Mock plans data (should come from API in real app)
    const plans = [
        {
            id: 'trial',
            name: 'Teste Grátis',
            price: 0,
            period: '/ 14 dias',
            description: 'Ideal para conhecer a plataforma sem compromisso.',
            features: ['10 quartos', '1 usuário', 'Relatórios básicos', 'Suporte por email'],
            recommended: false,
            buttonText: 'Plano Atual',
            disabled: true
        },
        {
            id: 'basic',
            name: 'Básico',
            price: 99,
            period: '/ mês',
            description: 'Perfeito para pequenas pousadas e hotéis familiares.',
            features: ['20 quartos', '2 usuários', 'Relatórios básicos', 'Suporte por email', 'Backup diário'],
            recommended: false,
            buttonText: 'Assinar Básico',
            disabled: false
        },
        {
            id: 'pro',
            name: 'Profissional',
            price: 199,
            period: '/ mês',
            description: 'Para hotéis em crescimento que precisam de mais controle.',
            features: ['Quartos ilimitados', '5 usuários', 'Relatórios avançados', 'Suporte prioritário', 'Gestão de estoque', 'API de integração'],
            recommended: true,
            buttonText: 'Assinar Profissional',
            disabled: false
        }
    ];

    const handleSubscribe = async (planId) => {
        setLoading(true);
        try {
            const response = await axios.post(`${API}/subscription/checkout-session`, {
                price_id: planId,
                success_url: window.location.origin + '/billing?success=true',
                cancel_url: window.location.origin + '/pricing?canceled=true'
            }, {
                headers: { Authorization: `Bearer ${localStorage.getItem('token')}` }
            });

            // Redirect to Stripe Checkout (or mock URL)
            window.location.href = response.data.url;
        } catch (error) {
            console.error(error);
            toast.error('Erro ao iniciar assinatura. Tente novamente.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="container mx-auto px-4 py-12">
            <div className="text-center mb-16">
                <h1 className="text-4xl font-bold text-navy-500 mb-4">Escolha o Plano Ideal</h1>
                <p className="text-xl text-slate-600 max-w-2xl mx-auto">
                    Monetize seu estabelecimento com ferramentas profissionais de gestão.
                    Cancele quando quiser.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-6xl mx-auto px-4">
                {plans.map((plan) => (
                    <div
                        key={plan.id}
                        className={`relative bg-white rounded-2xl shadow-xl border-2 transition-all duration-300 hover:-translate-y-2 hover:shadow-2xl flex flex-col
              ${plan.recommended ? 'border-gold-500 shadow-gold-500/20 md:scale-105 z-10' : 'border-transparent'}
              ${plan.disabled ? 'opacity-70 grayscale' : ''}
            `}
                    >
                        {plan.recommended && (
                            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-gold-500 text-white px-4 py-1 rounded-full text-sm font-bold flex items-center gap-1 shadow-lg tracking-wide uppercase">
                                <Star className="w-4 h-4 fill-current" /> Recomendado
                            </div>
                        )}

                        <div className="p-8 flex-1 flex flex-col">
                            <h3 className="text-xl font-bold text-navy-500 mb-2">{plan.name}</h3>
                            <p className="text-slate-500 text-sm mb-6 min-h-[40px]">{plan.description}</p>

                            <div className="flex items-baseline mb-8 pb-8 border-b border-slate-100">
                                <span className="text-5xl font-extrabold text-navy-500">R$ {plan.price}</span>
                                <span className="text-slate-500 ml-2 font-medium">{plan.period}</span>
                            </div>

                            <div className="space-y-4 mb-8 flex-1">
                                {plan.features.map((feature, idx) => (
                                    <div key={idx} className="flex items-start gap-3">
                                        <div className="bg-green-100 p-1 rounded-full mt-0.5">
                                            <Check className="w-3 h-3 text-green-600 shrink-0" strokeWidth={3} />
                                        </div>
                                        <span className="text-slate-600 text-sm font-medium">{feature}</span>
                                    </div>
                                ))}
                            </div>

                            <button
                                onClick={() => handleSubscribe(plan.id)}
                                disabled={plan.disabled || loading}
                                className={`w-full py-4 px-6 rounded-xl font-bold text-lg transition-all shadow-lg active:scale-[0.98] flex items-center justify-center gap-2
                  ${plan.recommended
                                        ? 'bg-gold-500 text-white hover:bg-gold-600 shadow-gold-500/30'
                                        : plan.disabled
                                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none'
                                            : 'bg-navy-500 text-white hover:bg-navy-600 shadow-navy-500/30'}
                `}
                            >
                                {loading && !plan.disabled ? 'Processando...' : plan.buttonText}
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            <div className="mt-16 text-center">
                <h2 className="text-2xl font-bold text-navy-500 mb-8">Dúvidas Frequentes</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto text-left">
                    <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-100">
                        <h4 className="font-bold text-navy-500 mb-2 flex items-center gap-2">
                            <Shield className="w-5 h-5 text-gold-500" /> É seguro?
                        </h4>
                        <p className="text-slate-600 text-sm">
                            Sim! Seus dados são criptografados e os pagamentos são processados pelo Stripe, líder mundial em segurança.
                        </p>
                    </div>
                    <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-100">
                        <h4 className="font-bold text-navy-500 mb-2 flex items-center gap-2">
                            <Zap className="w-5 h-5 text-gold-500" /> Posso cancelar?
                        </h4>
                        <p className="text-slate-600 text-sm">
                            A qualquer momento. Não há fidelidade. Você pode usar até o fim do período pago.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Pricing;
