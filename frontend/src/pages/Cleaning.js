import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { toast } from 'sonner';
import { Sparkles, Plus, Calendar, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const Cleaning = () => {
  const [schedules, setSchedules] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newSchedule, setNewSchedule] = useState({
    room_id: '',
    scheduled_date: new Date().toISOString().split('T')[0],
    assigned_to: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [schedulesRes, roomsRes] = await Promise.all([
        axios.get(`${API}/cleaning`),
        axios.get(`${API}/rooms`)
      ]);
      setSchedules(schedulesRes.data);
      setRooms(roomsRes.data);
    } catch (error) {
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSchedule = async (e) => {
    e.preventDefault();
    try {
      const scheduleData = {
        ...newSchedule,
        scheduled_date: new Date(newSchedule.scheduled_date + 'T10:00:00').toISOString()
      };
      await axios.post(`${API}/cleaning`, scheduleData);
      setDialogOpen(false);
      setNewSchedule({ room_id: '', scheduled_date: new Date().toISOString().split('T')[0], assigned_to: '' });
      toast.success('Limpeza agendada com sucesso!');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao agendar limpeza');
    }
  };

  const handleUpdateStatus = async (scheduleId, newStatus) => {
    try {
      await axios.patch(`${API}/cleaning/${scheduleId}`, { status: newStatus });
      setSchedules(schedules.map(s => s.id === scheduleId ? { ...s, status: newStatus } : s));
      toast.success('Status atualizado!');
    } catch (error) {
      toast.error('Erro ao atualizar status');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-full"><div className="text-navy-500">Carregando...</div></div>;
  }

  const pendingSchedules = schedules.filter(s => s.status === 'PENDENTE');
  const completedSchedules = schedules.filter(s => s.status === 'CONCLUÍDO');

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-roboto-condensed text-4xl font-bold text-navy-500 uppercase tracking-tight" data-testid="cleaning-title">
            Agenda de Limpeza
          </h1>
          <p className="text-slate-600 mt-1">Programação e controle de limpeza dos quartos</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="btn-accent" data-testid="add-cleaning-btn">
              <Plus className="w-4 h-4 mr-2" />
              Agendar Limpeza
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Nova Agenda de Limpeza</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateSchedule} className="space-y-4">
              <div>
                <Label>Quarto</Label>
                <Select value={newSchedule.room_id} onValueChange={(value) => setNewSchedule({ ...newSchedule, room_id: value })}>
                  <SelectTrigger data-testid="schedule-room-select">
                    <SelectValue placeholder="Selecione o quarto" />
                  </SelectTrigger>
                  <SelectContent>
                    {rooms.map((room) => (
                      <SelectItem key={room.id} value={room.id}>
                        Quarto {room.number} - {room.status}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Data</Label>
                <Input
                  type="date"
                  value={newSchedule.scheduled_date}
                  onChange={(e) => setNewSchedule({ ...newSchedule, scheduled_date: e.target.value })}
                  required
                  data-testid="schedule-date-input"
                />
              </div>
              <div>
                <Label>Responsável (opcional)</Label>
                <Input
                  value={newSchedule.assigned_to}
                  onChange={(e) => setNewSchedule({ ...newSchedule, assigned_to: e.target.value })}
                  placeholder="Nome do responsável"
                  data-testid="schedule-assigned-input"
                />
              </div>
              <Button type="submit" className="w-full btn-primary" data-testid="create-schedule-submit">
                Agendar
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Pending Schedules */}
        <div className="bg-white rounded-lg border border-slate-100 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-amber-100 rounded-lg flex items-center justify-center">
              <Calendar className="w-6 h-6 text-amber-600" strokeWidth={1.5} />
            </div>
            <h2 className="font-roboto-condensed text-2xl font-bold text-navy-500 uppercase tracking-tight">
              Pendentes ({pendingSchedules.length})
            </h2>
          </div>

          <div className="space-y-4 max-h-[600px] overflow-y-auto">
            {pendingSchedules.map((schedule) => (
              <div
                key={schedule.id}
                className="p-4 bg-amber-50 rounded-lg border border-amber-200 hover:shadow-md transition-all"
                data-testid={`schedule-pending-${schedule.id}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-bold text-navy-500">Quarto {schedule.room_number}</h3>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold uppercase border ${
                        schedule.cleaning_type === 'CHECKOUT' ? 'bg-rose-100 text-rose-700 border-rose-300' :
                        schedule.cleaning_type === 'OCCUPIED' ? 'bg-orange-100 text-orange-700 border-orange-300' :
                        'bg-blue-100 text-blue-700 border-blue-300'
                      }`}>
                        {schedule.cleaning_type === 'CHECKOUT' ? 'Após Check-out' :
                         schedule.cleaning_type === 'OCCUPIED' ? 'Quarto Ocupado' :
                         'Manual'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-600 mt-1">
                      <Calendar className="w-4 h-4" strokeWidth={1.5} />
                      <span>{new Date(schedule.scheduled_date).toLocaleDateString('pt-BR')}</span>
                    </div>
                    {schedule.assigned_to && (
                      <p className="text-xs text-slate-500 mt-1">Responsável: {schedule.assigned_to}</p>
                    )}
                  </div>
                  <span className="px-2 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-bold uppercase border border-amber-300">
                    Pendente
                  </span>
                </div>
                <Button
                  onClick={() => handleUpdateStatus(schedule.id, 'CONCLUÍDO')}
                  size="sm"
                  className="w-full btn-primary"
                  data-testid={`complete-schedule-${schedule.id}`}
                >
                  <Check className="w-4 h-4 mr-2" />
                  Marcar como Concluído
                </Button>
              </div>
            ))}

            {pendingSchedules.length === 0 && (
              <div className="text-center py-12">
                <Sparkles className="w-16 h-16 text-slate-300 mx-auto mb-4" strokeWidth={1} />
                <p className="text-slate-500">Nenhuma limpeza pendente</p>
              </div>
            )}
          </div>
        </div>

        {/* Completed Schedules */}
        <div className="bg-white rounded-lg border border-slate-100 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
              <Check className="w-6 h-6 text-emerald-600" strokeWidth={1.5} />
            </div>
            <h2 className="font-roboto-condensed text-2xl font-bold text-navy-500 uppercase tracking-tight">
              Concluídas ({completedSchedules.length})
            </h2>
          </div>

          <div className="space-y-4 max-h-[600px] overflow-y-auto">
            {completedSchedules.map((schedule) => (
              <div
                key={schedule.id}
                className="p-4 bg-emerald-50 rounded-lg border border-emerald-200"
                data-testid={`schedule-completed-${schedule.id}`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="font-bold text-navy-500">Quarto {schedule.room_number}</h3>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-bold uppercase border ${
                        schedule.cleaning_type === 'CHECKOUT' ? 'bg-rose-100 text-rose-700 border-rose-300' :
                        schedule.cleaning_type === 'OCCUPIED' ? 'bg-orange-100 text-orange-700 border-orange-300' :
                        'bg-blue-100 text-blue-700 border-blue-300'
                      }`}>
                        {schedule.cleaning_type === 'CHECKOUT' ? 'Após Check-out' :
                         schedule.cleaning_type === 'OCCUPIED' ? 'Quarto Ocupado' :
                         'Manual'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-slate-600 mt-1">
                      <Calendar className="w-4 h-4" strokeWidth={1.5} />
                      <span>{new Date(schedule.scheduled_date).toLocaleDateString('pt-BR')}</span>
                    </div>
                    {schedule.assigned_to && (
                      <p className="text-xs text-slate-500 mt-1">Responsável: {schedule.assigned_to}</p>
                    )}
                  </div>
                  <span className="px-2 py-1 bg-emerald-100 text-emerald-700 rounded-full text-xs font-bold uppercase border border-emerald-300">
                    Concluído
                  </span>
                </div>
              </div>
            ))}

            {completedSchedules.length === 0 && (
              <div className="text-center py-12">
                <p className="text-slate-500">Nenhuma limpeza concluída</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cleaning;