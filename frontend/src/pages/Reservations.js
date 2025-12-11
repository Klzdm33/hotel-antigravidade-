import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { toast } from 'sonner';
import { Calendar, Plus, X, User, DoorOpen } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import GuestAutocomplete from '../components/GuestAutocomplete';

const Reservations = () => {
  const [reservations, setReservations] = useState([]);
  const [guests, setGuests] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newReservation, setNewReservation] = useState({
    guest_id: '',
    room_id: '',
    reservation_date: '',
    estimated_arrival_time: '14:00',
    notes: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [reservationsRes, guestsRes, roomsRes] = await Promise.all([
        axios.get(`${API}/reservations`),
        axios.get(`${API}/guests`),
        axios.get(`${API}/rooms`)
      ]);
      setReservations(reservationsRes.data);
      setGuests(guestsRes.data);
      setRooms(roomsRes.data);
    } catch (error) {
      toast.error('Erro ao carregar dados');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateReservation = async (e) => {
    e.preventDefault();
    try {
      await axios.post(`${API}/reservations`, {
        guest_id: newReservation.guest_id,
        room_id: newReservation.room_id,
        reservation_date: new Date(newReservation.reservation_date + 'T14:00:00').toISOString(),
        estimated_arrival_time: newReservation.estimated_arrival_time,
        notes: newReservation.notes
      });
      setDialogOpen(false);
      setNewReservation({ guest_id: '', room_id: '', reservation_date: '', estimated_arrival_time: '14:00', notes: '' });
      toast.success('Reserva criada com sucesso!');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao criar reserva');
    }
  };

  const handleCancelReservation = async (reservationId) => {
    if (!window.confirm('Deseja realmente cancelar esta reserva?')) return;
    
    try {
      await axios.patch(`${API}/reservations/${reservationId}/cancel`);
      toast.success('Reserva cancelada!');
      fetchData();
    } catch (error) {
      toast.error('Erro ao cancelar reserva');
    }
  };

  const selectedGuestData = guests.find(g => g.id === newReservation.guest_id);
  const selectedRoomData = rooms.find(r => r.id === newReservation.room_id);
  const activeReservations = reservations.filter(r => r.status === 'ATIVA');
  const cancelledReservations = reservations.filter(r => r.status === 'CANCELADA');

  if (loading) {
    return <div className="flex items-center justify-center h-full"><div className="text-navy-500">Carregando...</div></div>;
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-roboto-condensed text-4xl font-bold text-navy-500 uppercase tracking-tight" data-testid="reservations-title">
            Reservas Futuras
          </h1>
          <p className="text-slate-600 mt-1">Gerenciamento de reservas antecipadas</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-gradient-to-r from-gold-500 to-gold-600 hover:from-gold-600 hover:to-gold-700 text-navy-700 font-bold shadow-lg hover:shadow-xl transition-all" data-testid="add-reservation-btn">
              <Plus className="w-4 h-4 mr-2" />
              Nova Reserva
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-2xl font-roboto-condensed uppercase">Nova Reserva Futura</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleCreateReservation} className="space-y-6">
              <div>
                <Label>Cliente</Label>
                <GuestAutocomplete
                  guests={guests}
                  value={newReservation.guest_id}
                  onChange={(id) => setNewReservation({ ...newReservation, guest_id: id })}
                  testId="reservation-guest-select"
                />
                {selectedGuestData && (
                  <div className="mt-2 p-3 bg-gradient-to-r from-slate-50 to-slate-100 rounded-md text-sm border border-slate-200">
                    <p className="text-slate-600"><strong>Telefone:</strong> {selectedGuestData.phone}</p>
                    {selectedGuestData.email && <p className="text-slate-600"><strong>Email:</strong> {selectedGuestData.email}</p>}
                  </div>
                )}
              </div>

              <div>
                <Label>Quarto</Label>
                <Select value={newReservation.room_id} onValueChange={(value) => setNewReservation({ ...newReservation, room_id: value })}>
                  <SelectTrigger data-testid="reservation-room-select">
                    <SelectValue placeholder="Selecione o quarto" />
                  </SelectTrigger>
                  <SelectContent>
                    {rooms.map((room) => (
                      <SelectItem key={room.id} value={room.id}>
                        Quarto {room.number} - {room.type} - R$ {room.price.toFixed(2)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {selectedRoomData && (
                  <div className="mt-2 p-3 bg-gradient-to-r from-gold-50 to-gold-100 rounded-md text-sm border border-gold-200">
                    <p className="text-slate-600">
                      <strong>Detalhes:</strong> {selectedRoomData.type} | {selectedRoomData.beds} cama(s) |
                      {selectedRoomData.has_ac ? ' AC' : ' Ventilador'}
                      {selectedRoomData.has_fridge ? ' | Frigobar' : ''}
                    </p>
                    <p className="text-gold-700 font-bold mt-1">Valor: R$ {selectedRoomData.price.toFixed(2)}</p>
                  </div>
                )}
              </div>

              <div>
                <Label>Data da Reserva</Label>
                <Input
                  type="date"
                  value={newReservation.reservation_date}
                  onChange={(e) => setNewReservation({ ...newReservation, reservation_date: e.target.value })}
                  min={new Date().toISOString().split('T')[0]}
                  required
                  data-testid="reservation-date-input"
                />
              </div>

              <div>
                <Label>Hora Estimada de Chegada</Label>
                <Input
                  type="time"
                  value={newReservation.estimated_arrival_time}
                  onChange={(e) => setNewReservation({ ...newReservation, estimated_arrival_time: e.target.value })}
                  data-testid="reservation-time-input"
                />
                <p className="text-xs text-slate-500 mt-1">Horário previsto para chegada do hóspede</p>
              </div>

              <div>
                <Label>Observações (opcional)</Label>
                <Textarea
                  value={newReservation.notes}
                  onChange={(e) => setNewReservation({ ...newReservation, notes: e.target.value })}
                  placeholder="Ex: Hóspede solicita quarto com vista para o mar"
                  rows={3}
                  data-testid="reservation-notes-input"
                />
              </div>

              <Button type="submit" className="w-full btn-primary" data-testid="create-reservation-submit">
                Confirmar Reserva
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Active Reservations */}
        <div className="bg-gradient-to-br from-white to-slate-50 rounded-xl border border-slate-200 shadow-lg p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-emerald-100 to-emerald-200 rounded-xl flex items-center justify-center shadow-md">
              <Calendar className="w-6 h-6 text-emerald-600" strokeWidth={2} />
            </div>
            <div>
              <h2 className="font-roboto-condensed text-2xl font-bold text-navy-500 uppercase tracking-tight">
                Reservas Ativas
              </h2>
              <p className="text-sm text-slate-600">{activeReservations.length} reserva(s)</p>
            </div>
          </div>

          <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
            {activeReservations.map((reservation) => (
              <div
                key={reservation.id}
                className="group p-5 bg-white rounded-xl border-2 border-slate-200 hover:border-gold-300 hover:shadow-xl transition-all duration-300 transform hover:-translate-y-1"
                data-testid={`reservation-active-${reservation.id}`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-navy-100 to-navy-200 flex items-center justify-center">
                      <User className="w-5 h-5 text-navy-600" strokeWidth={2} />
                    </div>
                    <div>
                      <h3 className="font-bold text-navy-600 text-lg">{reservation.guest_name}</h3>
                      <p className="text-sm text-slate-600">Quarto <span className="font-bold text-gold-600">{reservation.room_number}</span></p>
                    </div>
                  </div>
                  <span className="px-3 py-1.5 bg-gradient-to-r from-emerald-100 to-emerald-200 text-emerald-700 rounded-full text-xs font-bold uppercase border border-emerald-300 shadow-sm">
                    Ativa
                  </span>
                </div>

                <div className="space-y-2 mb-4">
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <Calendar className="w-4 h-4 text-gold-600" strokeWidth={2} />
                    <span><strong>Data:</strong> {reservation.reservation_date_formatted}</span>
                  </div>
                  {reservation.estimated_arrival_time && (
                    <div className="flex items-center gap-2 text-sm text-slate-600">
                      <span>🕒</span>
                      <span><strong>Chegada prevista:</strong> {reservation.estimated_arrival_time}</span>
                    </div>
                  )}
                  {reservation.notes && (
                    <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                      <p className="text-xs text-slate-600"><strong>Obs:</strong> {reservation.notes}</p>
                    </div>
                  )}
                </div>

                <Button
                  onClick={() => handleCancelReservation(reservation.id)}
                  variant="outline"
                  size="sm"
                  className="w-full border-rose-300 text-rose-600 hover:bg-rose-50 hover:border-rose-400"
                  data-testid={`cancel-reservation-${reservation.id}`}
                >
                  <X className="w-4 h-4 mr-2" />
                  Cancelar Reserva
                </Button>
              </div>
            ))}

            {activeReservations.length === 0 && (
              <div className="text-center py-16">
                <Calendar className="w-20 h-20 text-slate-300 mx-auto mb-4" strokeWidth={1} />
                <p className="text-slate-500 text-lg">Nenhuma reserva futura</p>
              </div>
            )}
          </div>
        </div>

        {/* Cancelled Reservations */}
        <div className="bg-gradient-to-br from-white to-slate-50 rounded-xl border border-slate-200 shadow-lg p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-slate-100 to-slate-200 rounded-xl flex items-center justify-center shadow-md">
              <X className="w-6 h-6 text-slate-600" strokeWidth={2} />
            </div>
            <div>
              <h2 className="font-roboto-condensed text-2xl font-bold text-navy-500 uppercase tracking-tight">
                Canceladas
              </h2>
              <p className="text-sm text-slate-600">{cancelledReservations.length} cancelamento(s)</p>
            </div>
          </div>

          <div className="space-y-4 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
            {cancelledReservations.map((reservation) => (
              <div
                key={reservation.id}
                className="p-5 bg-slate-50 rounded-xl border border-slate-200 opacity-75"
                data-testid={`reservation-cancelled-${reservation.id}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-slate-200 flex items-center justify-center">
                      <User className="w-5 h-5 text-slate-600" strokeWidth={2} />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-600">{reservation.guest_name}</h3>
                      <p className="text-sm text-slate-500">Quarto {reservation.room_number}</p>
                    </div>
                  </div>
                  <span className="px-3 py-1.5 bg-slate-200 text-slate-600 rounded-full text-xs font-bold uppercase">
                    Cancelada
                  </span>
                </div>

                <div className="flex items-center gap-2 text-sm text-slate-500">
                  <Calendar className="w-4 h-4" strokeWidth={2} />
                  <span>Era para: {reservation.reservation_date_formatted}</span>
                </div>
              </div>
            ))}

            {cancelledReservations.length === 0 && (
              <div className="text-center py-16">
                <p className="text-slate-400">Nenhum cancelamento</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reservations;