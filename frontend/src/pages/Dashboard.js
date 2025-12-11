import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { DoorOpen, DoorClosed, Sparkles, Wrench, TrendingUp, Users, Calendar } from 'lucide-react';

const StatCard = ({ icon: Icon, label, value, subtitle, color, testId }) => (
  <div className="stat-card p-6" data-testid={testId}>
    <div className="flex items-start justify-between">
      <div className="flex-1">
        <p className="text-sm font-medium text-slate-600 uppercase tracking-wide mb-1">{label}</p>
        <p className={`text-3xl font-bold ${color}`}>{value}</p>
        {subtitle && <p className="text-xs text-slate-500 mt-1">{subtitle}</p>}
      </div>
      <div className={`w-12 h-12 rounded-lg ${color.replace('text', 'bg').replace('navy-500', 'navy-100')} flex items-center justify-center`}>
        <Icon className={`w-6 h-6 ${color}`} strokeWidth={1.5} />
      </div>
    </div>
  </div>
);

const Dashboard = () => {
  const [stats, setStats] = useState(null);
  const [hotelInfo, setHotelInfo] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await axios.get(`${API}/dashboard/stats`);
      setStats(response.data);
      setHotelInfo(response.data.hotel_info);
    } catch (error) {
      console.error('Erro ao buscar estatísticas:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-navy-500 font-roboto-condensed text-xl">Carregando...</div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-roboto-condensed text-4xl font-bold text-navy-500 uppercase tracking-tight" data-testid="dashboard-title">
              Dashboard
            </h1>
            <p className="text-slate-600 mt-1">Visão geral do hotel</p>
          </div>
          {hotelInfo && (
            <div className="bg-gradient-to-r from-navy-50 to-gold-50 rounded-xl p-4 border-2 border-gold-200">
              <h3 className="font-bold text-navy-600 text-lg">{hotelInfo.name}</h3>
              {hotelInfo.phone && <p className="text-sm text-slate-600">📞 {hotelInfo.phone}</p>}
              {hotelInfo.email && <p className="text-sm text-slate-600">✉️ {hotelInfo.email}</p>}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          icon={DoorClosed}
          label="Total de Quartos"
          value={stats?.total_rooms || 0}
          color="text-navy-500"
          testId="stat-total-rooms"
        />
        <StatCard
          icon={DoorOpen}
          label="Quartos Ocupados"
          value={stats?.occupied_rooms || 0}
          subtitle={`${stats?.available_rooms || 0} disponíveis`}
          color="text-rose-600"
          testId="stat-occupied-rooms"
        />
        <StatCard
          icon={Sparkles}
          label="Em Limpeza"
          value={stats?.cleaning_rooms || 0}
          color="text-amber-600"
          testId="stat-cleaning-rooms"
        />
        <StatCard
          icon={Wrench}
          label="Manutenção"
          value={stats?.maintenance_rooms || 0}
          color="text-slate-600"
          testId="stat-maintenance-rooms"
        />
      </div>

      {stats?.tomorrow_reservations > 0 && (
        <div className="bg-gradient-to-r from-amber-50 to-amber-100 border-2 border-amber-300 rounded-xl p-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 bg-amber-500 rounded-full flex items-center justify-center">
              <Calendar className="w-6 h-6 text-white" strokeWidth={2} />
            </div>
            <div>
              <p className="font-bold text-amber-800">⚠️ Atenção: {stats.tomorrow_reservations} reserva(s) para amanhã!</p>
              <p className="text-sm text-amber-700">Verifique a disponibilidade dos quartos na aba Reservas</p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatCard
          icon={TrendingUp}
          label="Vendas Hoje"
          value={`R$ ${(stats?.today_sales || 0).toFixed(2)}`}
          color="text-emerald-600"
          testId="stat-today-sales"
        />
        <StatCard
          icon={Users}
          label="Check-ins Hoje"
          value={stats?.today_bookings || 0}
          color="text-blue-600"
          testId="stat-today-bookings"
        />
        <StatCard
          icon={Calendar}
          label="Próximos Check-outs"
          value={stats?.upcoming_checkouts || 0}
          subtitle="Reservas ativas"
          color="text-purple-600"
          testId="stat-upcoming-checkouts"
        />
      </div>

      <div className="mt-8 bg-white rounded-lg border border-slate-100 shadow-sm p-6">
        <h2 className="font-roboto-condensed text-2xl font-bold text-navy-500 uppercase tracking-tight mb-4">
          Visão Rápida
        </h2>
        <div className="space-y-3">
          <div className="flex items-center justify-between py-2 border-b border-slate-100">
            <span className="text-slate-600">Taxa de Ocupação</span>
            <span className="font-bold text-navy-500">
              {stats?.total_rooms > 0 ? ((stats.occupied_rooms / stats.total_rooms) * 100).toFixed(1) : 0}%
            </span>
          </div>
          <div className="flex items-center justify-between py-2 border-b border-slate-100">
            <span className="text-slate-600">Receita de Vendas (Hoje)</span>
            <span className="font-bold text-emerald-600">R$ {(stats?.today_sales || 0).toFixed(2)}</span>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="text-slate-600">Status Geral</span>
            <span className="px-3 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold uppercase border border-emerald-200">
              Operacional
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;