import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import {
  DoorOpen, DoorClosed, Sparkles, Wrench, TrendingUp, Users, Calendar,
  ArrowUpRight, DollarSign, Activity
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar
} from 'recharts';

const StatCard = ({ icon: Icon, label, value, subtitle, color, trend }) => (
  <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow">
    <div className="flex justify-between items-start mb-4">
      <div className={`w-12 h-12 rounded-xl ${color} flex items-center justify-center`}>
        <Icon className="w-6 h-6 text-white" strokeWidth={1.5} />
      </div>
      {trend && (
        <span className="flex items-center text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">
          <ArrowUpRight className="w-3 h-3 mr-1" />
          {trend}
        </span>
      )}
    </div>
    <div>
      <p className="text-slate-500 font-medium text-sm mb-1">{label}</p>
      <h3 className="text-3xl font-bold text-navy-900">{value}</h3>
      {subtitle && <p className="text-xs text-slate-400 mt-2">{subtitle}</p>}
    </div>
  </div>
);

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/dashboard/stats`);
      setStats(response.data);
    } catch (error) {
      console.error('Erro ao buscar estatísticas:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-navy-500"></div>
      </div>
    );
  }

  // Calculate percentages for the circular progress (simple visualization)
  const occupancyRate = stats ? Math.round((stats.occupied_rooms / stats.total_rooms) * 100) : 0;

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-roboto-condensed text-4xl font-bold text-navy-900 uppercase tracking-tight">
            Visão Geral
          </h1>
          <p className="text-slate-500 mt-2 text-lg">
            Bem-vindo ao painel de controle do {stats?.hotel_info?.name}
          </p>
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-500 bg-white px-4 py-2 rounded-full shadow-sm border border-slate-100">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
          Sistema Operacional
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          icon={DoorOpen}
          label="Ocupação Atual"
          value={`${occupancyRate}%`}
          subtitle={`${stats?.occupied_rooms} de ${stats?.total_rooms} quartos ocupados`}
          color="bg-purple-500"
          trend="+5%"
        />
        <StatCard
          icon={TrendingUp}
          label="Vendas Hoje"
          value={`R$ ${(stats?.today_sales || 0).toFixed(2)}`}
          subtitle="Receita de produtos/serviços"
          color="bg-emerald-500"
          trend="+12%"
        />
        <StatCard
          icon={Users}
          label="Check-ins Hoje"
          value={stats?.today_bookings || 0}
          subtitle="Hóspedes chegando"
          color="bg-blue-500"
        />
        <StatCard
          icon={Calendar}
          label="Próx. Reservas"
          value={stats?.tomorrow_reservations || 0}
          subtitle="Agendados para amanhã"
          color="bg-amber-500"
        />
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Revenue Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-lg text-navy-900 flex items-center gap-2">
              <Activity className="w-5 h-5 text-navy-500" />
              Tendência de Vendas (7 Dias)
            </h3>
          </div>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats?.chart_data || []}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.1} />
                    <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis
                  dataKey="name"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  dy={10}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#64748b', fontSize: 12 }}
                  tickFormatter={(value) => `R$${value}`}
                />
                <Tooltip
                  contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  formatter={(value) => [`R$ ${value.toFixed(2)}`, 'Receita']}
                />
                <Area
                  type="monotone"
                  dataKey="receita"
                  stroke="#0ea5e9"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorRevenue)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Room Status Donut/Distribution */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <h3 className="font-bold text-lg text-navy-900 mb-6 flex items-center gap-2">
            <DoorClosed className="w-5 h-5 text-navy-500" />
            Status dos Quartos
          </h3>
          <div className="space-y-6">
            {/* Available */}
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-600 font-medium">Disponíveis</span>
                <span className="text-slate-900 font-bold">{stats?.available_rooms}</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2.5">
                <div
                  className="bg-emerald-500 h-2.5 rounded-full"
                  style={{ width: `${(stats?.available_rooms / stats?.total_rooms * 100) || 0}%` }}
                ></div>
              </div>
            </div>

            {/* Occupied */}
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-600 font-medium">Ocupados</span>
                <span className="text-slate-900 font-bold">{stats?.occupied_rooms}</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2.5">
                <div
                  className="bg-purple-500 h-2.5 rounded-full"
                  style={{ width: `${(stats?.occupied_rooms / stats?.total_rooms * 100) || 0}%` }}
                ></div>
              </div>
            </div>

            {/* Cleaning */}
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-600 font-medium">Em Limpeza</span>
                <span className="text-slate-900 font-bold">{stats?.cleaning_rooms}</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2.5">
                <div
                  className="bg-amber-500 h-2.5 rounded-full"
                  style={{ width: `${(stats?.cleaning_rooms / stats?.total_rooms * 100) || 0}%` }}
                ></div>
              </div>
            </div>

            {/* Maintenance */}
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-slate-600 font-medium">Manutenção</span>
                <span className="text-slate-900 font-bold">{stats?.maintenance_rooms}</span>
              </div>
              <div className="w-full bg-slate-100 rounded-full h-2.5">
                <div
                  className="bg-slate-500 h-2.5 rounded-full"
                  style={{ width: `${(stats?.maintenance_rooms / stats?.total_rooms * 100) || 0}%` }}
                ></div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-100">
            <div className="flex items-center justify-between text-sm text-slate-500">
              <span>Total de Quartos</span>
              <span className="font-bold text-navy-900 text-lg">{stats?.total_rooms}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;