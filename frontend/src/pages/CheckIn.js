import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { API } from '../App';
import { toast } from 'sonner';
import { DoorOpen, DoorClosed, User, CreditCard, Calendar, Clock, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import GuestAutocomplete from '../components/GuestAutocomplete';

const CheckIn = () => {
  const [guests, setGuests] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedGuest, setSelectedGuest] = useState('');
  const [selectedRoom, setSelectedRoom] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('DINHEIRO');
  const [roomReservation, setRoomReservation] = useState(null);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (selectedRoom) {
      checkRoomReservations();
    }
  }, [selectedRoom]);

  const fetchData = async () => {
    try {
      const [guestsRes, roomsRes, bookingsRes] = await Promise.all([
        axios.get(`${API}/guests`),
        axios.get(`${API}/rooms`),
        axios.get(`${API}/bookings`)
      ]);
      setGuests(guestsRes.data);
      setRooms(roomsRes.data.filter(r => r.status === 'DISPONÍVEL'));
      setBookings(bookingsRes.data.filter(b => b.status === 'ATIVO'));
    } catch (error) {
      toast.error('Erro ao carregar dados');
    }
  };

  const checkRoomReservations = async () => {
    try {
      const response = await axios.get(`${API}/reservations/check-room/${selectedRoom}`);
      setRoomReservation(response.data);
    } catch (error) {
      console.error('Erro ao verificar reservas:', error);
    }
  };

  const handleCheckIn = async (e) => {
    e.preventDefault();
    if (!selectedGuest || !selectedRoom) {
      toast.error('Selecione o cliente e o quarto');
      return;
    }

    setLoading(true);
    try {
      await axios.post(`${API}/bookings/checkin`, {
        guest_id: selectedGuest,
        room_id: selectedRoom,
        payment_method: paymentMethod
      });
      toast.success('Check-in realizado com sucesso!');
      setSelectedGuest('');
      setSelectedRoom('');
      setPaymentMethod('DINHEIRO');
      setRoomReservation(null);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao realizar check-in');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckOut = async (bookingId) => {
    try {
      const response = await axios.post(`${API}/bookings/checkout`, { booking_id: bookingId });
      toast.success(response.data.message || 'Check-out realizado! Quarto enviado para limpeza.');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao realizar check-out');
    }
  };

  const selectedGuestData = guests.find(g => g.id === selectedGuest);
  const selectedRoomData = rooms.find(r => r.id === selectedRoom);

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="font-roboto-condensed text-4xl font-bold text-navy-500 uppercase tracking-tight" data-testid="checkin-title">
          Check-in / Check-out
        </h1>
        <p className="text-slate-600 mt-1">Gestão de entrada e saída de hóspedes</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Check-in Form */}
        <div className="bg-white rounded-lg border border-slate-100 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
              <DoorOpen className="w-6 h-6 text-emerald-600" strokeWidth={1.5} />
            </div>
            <h2 className="font-roboto-condensed text-2xl font-bold text-navy-500 uppercase tracking-tight">
              Novo Check-in
            </h2>
          </div>

          <form onSubmit={handleCheckIn} className="space-y-6">
            <div>
              <Label>Cliente</Label>
              <GuestAutocomplete
                guests={guests}
                value={selectedGuest}
                onChange={setSelectedGuest}
                testId="select-guest"
              />
              {selectedGuestData && (
                <div className="mt-2 p-3 bg-slate-50 rounded-md text-sm">
                  <p className="text-slate-600"><strong>Telefone:</strong> {selectedGuestData.phone}</p>
                  {selectedGuestData.email && <p className="text-slate-600"><strong>Email:</strong> {selectedGuestData.email}</p>}
                </div>
              )}
            </div>

            <div>
              <Label>Quarto</Label>
              <Select value={selectedRoom} onValueChange={setSelectedRoom}>
                <SelectTrigger data-testid="select-room">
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
                <div className="mt-2 p-3 bg-slate-50 rounded-md text-sm">
                  <p className="text-slate-600">
                    <strong>Detalhes:</strong> {selectedRoomData.type} | {selectedRoomData.beds} cama(s) |
                    {selectedRoomData.has_ac ? ' AC' : ' Ventilador'}
                    {selectedRoomData.has_fridge ? ' | Frigobar' : ''}
                  </p>
                  <p className="text-navy-500 font-bold mt-1">Valor: R$ {selectedRoomData.price.toFixed(2)}/diária</p>
                  <p className="text-xs text-amber-600 mt-1">⏰ Checkout até 12:00. Após meio-dia: +1 diária</p>
                </div>
              )}
              
              {roomReservation?.has_tomorrow && (
                <div className="mt-2 p-3 bg-gradient-to-r from-amber-50 to-amber-100 border-2 border-amber-300 rounded-md">
                  <div className="flex items-center gap-2 text-amber-800">
                    <AlertTriangle className="w-5 h-5" strokeWidth={2} />
                    <div>
                      <p className="font-bold text-sm">⚠️ ATENÇÃO: Este quarto tem reserva para AMANHÃ!</p>
                      <p className="text-xs mt-1">
                        Hóspede: {roomReservation.tomorrow_reservation?.guest_name}<br />
                        Chegada prevista: {roomReservation.tomorrow_reservation?.estimated_arrival_time || '14:00'}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <div>
              <Label>Forma de Pagamento</Label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger data-testid="select-payment">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="DINHEIRO">Dinheiro</SelectItem>
                  <SelectItem value="CARTÃO DE CRÉDITO">Cartão de Crédito</SelectItem>
                  <SelectItem value="CARTÃO DE DÉBITO">Cartão de Débito</SelectItem>
                  <SelectItem value="PIX">PIX</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <Button
              type="submit"
              disabled={loading || !selectedGuest || !selectedRoom}
              className="w-full btn-primary"
              data-testid="checkin-submit-btn"
            >
              {loading ? 'Processando...' : 'Realizar Check-in'}
            </Button>
          </form>
        </div>

        {/* Active Bookings */}
        <div className="bg-white rounded-lg border border-slate-100 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-rose-100 rounded-lg flex items-center justify-center">
              <DoorClosed className="w-6 h-6 text-rose-600" strokeWidth={1.5} />
            </div>
            <h2 className="font-roboto-condensed text-2xl font-bold text-navy-500 uppercase tracking-tight">
              Reservas Ativas
            </h2>
          </div>

          <div className="space-y-4 max-h-[500px] overflow-y-auto">
            {bookings.map((booking) => (
              <div
                key={booking.id}
                className="p-4 bg-slate-50 rounded-lg border border-slate-200 hover:shadow-md transition-all"
                data-testid={`booking-card-${booking.id}`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <User className="w-4 h-4 text-navy-500" strokeWidth={1.5} />
                      <h3 className="font-bold text-navy-500">{booking.guest_name}</h3>
                    </div>
                    <p className="text-sm text-slate-600">
                      Quarto <span className="font-bold">{booking.room_number}</span>
                    </p>
                  </div>
                  <span className="px-2 py-1 bg-rose-100 text-rose-700 rounded-full text-xs font-bold uppercase border border-rose-200">
                    Ocupado
                  </span>
                </div>

                <div className="space-y-2 mb-3">
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <Calendar className="w-3 h-3" strokeWidth={1.5} />
                    <span><strong>Check-in:</strong> {booking.check_in_time || 'N/A'}</span>
                  </div>
                  {booking.check_in_by_name && (
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <User className="w-3 h-3" strokeWidth={1.5} />
                      <span><strong>Por:</strong> {booking.check_in_by_name}</span>
                    </div>
                  )}
                  <div className="flex items-center gap-2 text-xs text-slate-600">
                    <CreditCard className="w-3 h-3" strokeWidth={1.5} />
                    <span>{booking.payment_method}</span>
                    <span className="text-slate-400">|</span>
                    <span className="font-bold text-navy-500">R$ {booking.total_amount.toFixed(2)}</span>
                  </div>
                </div>

                <Button
                  onClick={() => handleCheckOut(booking.id)}
                  variant="outline"
                  size="sm"
                  className="w-full"
                  data-testid={`checkout-btn-${booking.id}`}
                >
                  Fazer Check-out
                </Button>
              </div>
            ))}

            {bookings.length === 0 && (
              <div className="text-center py-8">
                <p className="text-slate-500">Nenhuma reserva ativa</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CheckIn;