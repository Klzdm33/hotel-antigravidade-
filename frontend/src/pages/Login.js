import React, { useState, useContext } from 'react';
import { AuthContext } from '../App';
import { API } from '../App';
import axios from 'axios';
import { toast } from 'sonner';
import { showError } from '@/utils/error';
import { Hotel, Mail, Lock } from 'lucide-react';

const Login = () => {
  const { login } = useContext(AuthContext);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await axios.post(`${API}/auth/login`, { email, password });
      login(response.data.access_token, response.data.user);
      toast.success('Login realizado com sucesso!');
    } catch (error) {
      showError(error, 'Erro ao fazer login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50">
      <div className="flex w-full max-w-5xl bg-white rounded-2xl shadow-2xl overflow-hidden min-h-[600px]">

        {/* Left Side - Form */}
        <div className="w-full md:w-1/2 p-12 flex flex-col justify-center relative">
          <div className="mb-10">
            <div className="inline-flex items-center justify-center w-12 h-12 bg-navy-500 rounded-lg mb-4 shadow-lg shadow-navy-500/20">
              <Hotel className="w-6 h-6 text-white" strokeWidth={2} />
            </div>
            <h1 className="font-roboto-condensed text-3xl font-bold text-navy-500 uppercase tracking-tight">
              HotelFlow <span className="text-gold-500">Pro</span>
            </h1>
            <p className="text-slate-500 mt-2">Bem-vindo de volta! Por favor, entre com seus dados.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" data-testid="login-form">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700">Email</label>
              <div className="relative group">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-navy-500 transition-colors" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500/20 focus:border-navy-500 transition-all font-medium text-slate-700 placeholder:text-slate-400"
                  placeholder="ex: admin@hotel.com"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center">
                <label className="text-sm font-semibold text-slate-700">Senha</label>
                <a href="#" className="text-xs font-semibold text-navy-500 hover:text-navy-600">Esqueceu a senha?</a>
              </div>
              <div className="relative group">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-navy-500 transition-colors" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-navy-500/20 focus:border-navy-500 transition-all font-medium text-slate-700 placeholder:text-slate-400"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-navy-500 text-white py-3.5 rounded-lg font-bold hover:bg-navy-600 transition-all shadow-lg shadow-navy-500/20 active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed mt-2"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Entrando...
                </span>
              ) : 'Acessar Conta'}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-slate-500">
            Não tem uma conta? <a href="/signup" className="font-bold text-navy-500 hover:text-navy-600 hover:underline">Crie seu hotel agora</a>
          </p>

          <div className="mt-8 pt-6 border-t border-slate-100">
            <p className="text-xs text-slate-400 font-medium mb-3 uppercase tracking-wider text-center">Para Testes</p>
            <div className="flex gap-2 justify-center">
              <button
                onClick={() => { setEmail('admin@hotel.com'); setPassword('admin123') }}
                className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-1.5 rounded-md transition-colors"
              >
                Admin
              </button>
              <button
                onClick={() => { setEmail('recepcao@hotel.com'); setPassword('recepcao123') }}
                className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-1.5 rounded-md transition-colors"
              >
                Recepção
              </button>
            </div>
          </div>
        </div>

        {/* Right Side - Image/Decor */}
        <div className="hidden md:flex w-1/2 bg-navy-600 relative overflow-hidden items-center justify-center p-12">
          <div className="absolute inset-0 bg-gradient-to-br from-navy-600 to-navy-800 z-10 opacity-90"></div>
          <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1566073771259-6a8506099945?ixlib=rb-4.0.3&auto=format&fit=crop&w=2070&q=80')] bg-cover bg-center"></div>

          <div className="relative z-20 text-white max-w-md">
            <div className="w-16 h-1 bg-gold-500 mb-6"></div>
            <h2 className="text-4xl font-bold font-roboto-condensed mb-6 leading-tight">
              Gestão Hoteleira de Excelência
            </h2>
            <p className="text-slate-200 text-lg leading-relaxed mb-8 opacity-90">
              Otimize suas operações, aumente suas reservas e ofereça a melhor experiência para seus hóspedes com o HotelFlow SaaS.
            </p>

            <div className="grid grid-cols-2 gap-6">
              <div>
                <h4 className="text-2xl font-bold text-gold-500">2.5k+</h4>
                <span className="text-sm text-slate-300">Hotéis Ativos</span>
              </div>
              <div>
                <h4 className="text-2xl font-bold text-gold-500">98%</h4>
                <span className="text-sm text-slate-300">Satisfação</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default Login;