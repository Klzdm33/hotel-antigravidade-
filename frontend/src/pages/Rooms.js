import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { API, AuthContext } from '../App';
import { toast } from 'sonner';
import { DoorOpen, Plus, AirVent, Wind, Bed, Refrigerator } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';

const RoomCard = ({ room, onStatusChange }) => {
  const statusColors = {
    'DISPONÍVEL': 'status-disponivel',
    'OCUPADO': 'status-ocupado',
    'EM LIMPEZA': 'status-limpeza',
    'MANUTENÇÃO': 'status-manutencao'
  };

  return (
    <div className="room-card-hover bg-white rounded-lg border border-slate-100 shadow-sm p-4" data-testid={`room-card-${room.number}`}>
      <div className="flex items-start justify-between mb-3">
        <div className="flex items-center gap-2">
          <DoorOpen className="w-5 h-5 text-navy-500" strokeWidth={1.5} />
          <h3 className="font-roboto-condensed text-2xl font-bold text-navy-500">{room.number}</h3>
        </div>
        <span className={`status-badge ${statusColors[room.status]}`} data-testid={`room-status-${room.number}`}>
          {room.status}
        </span>
      </div>

      <div className="space-y-2 mb-4">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Bed className="w-4 h-4" strokeWidth={1.5} />
          <span className="font-medium uppercase">{room.type}</span>
          <span className="text-slate-400">|</span>
          <span>{room.beds} CAMA{room.beds > 1 ? 'S' : ''}</span>
        </div>
        <div className="flex items-center gap-2 text-sm">
          {room.has_ac ? (
            <span className="flex items-center gap-1 text-gold-600 font-medium">
              <AirVent className="w-4 h-4" strokeWidth={1.5} />
              AC
            </span>
          ) : (
            <span className="flex items-center gap-1 text-slate-500">
              <Wind className="w-4 h-4" strokeWidth={1.5} />
              VENTILADOR
            </span>
          )}
          {room.has_fridge && (
            <>
              <span className="text-slate-400">|</span>
              <span className="flex items-center gap-1 text-gold-600 font-medium">
                <Refrigerator className="w-4 h-4" strokeWidth={1.5} />
                FRIGOBAR
              </span>
            </>
          )}
        </div>
        <div className="text-lg font-bold text-navy-500">
          R$ {room.price.toFixed(2)}
          <span className="text-xs font-normal text-slate-500 ml-1">/diária</span>
        </div>
      </div>

      <Select value={room.status} onValueChange={(value) => onStatusChange(room.id, value)}>
        <SelectTrigger data-testid={`room-status-select-${room.number}`}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="DISPONÍVEL">Disponível</SelectItem>
          <SelectItem value="OCUPADO">Ocupado</SelectItem>
          <SelectItem value="EM LIMPEZA">Em Limpeza</SelectItem>
          <SelectItem value="MANUTENÇÃO">Manutenção</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
};

const Rooms = () => {
  const { user } = useContext(AuthContext);
  const [rooms, setRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newRoom, setNewRoom] = useState({
    number: '',
    type: 'SOLTEIRO',
    has_ac: false,
    beds: 1,
    has_fridge: false,
    price: 0
  });

  useEffect(() => {
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    try {
      const response = await axios.get(`${API}/rooms`);
      setRooms(response.data);
    } catch (error) {
      toast.error('Erro ao carregar quartos');
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (roomId, newStatus) => {
    try {
      await axios.patch(`${API}/rooms/${roomId}/status`, { status: newStatus });
      setRooms(rooms.map(room => room.id === roomId ? { ...room, status: newStatus } : room));
      
      // Se mudou para EM LIMPEZA, criar agenda automática
      if (newStatus === 'EM LIMPEZA') {
        try {
          await axios.post(`${API}/cleaning`, {
            room_id: roomId,
            scheduled_date: new Date().toISOString(),
            cleaning_type: 'MANUAL'\n          });\n          toast.success('Status atualizado e limpeza agendada!');\n        } catch (cleaningError) {\n          toast.success('Status atualizado!');\n        }\n      } else {\n        toast.success('Status atualizado!');\n      }\n    } catch (error) {\n      toast.error('Erro ao atualizar status');\n    }\n  };

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    try {
      const response = await axios.post(`${API}/rooms`, newRoom);
      setRooms([...rooms, response.data]);
      setDialogOpen(false);
      setNewRoom({ number: '', type: 'SOLTEIRO', has_ac: false, beds: 1, has_fridge: false, price: 0 });
      toast.success('Quarto criado com sucesso!');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Erro ao criar quarto');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-full"><div className="text-navy-500">Carregando...</div></div>;
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="font-roboto-condensed text-4xl font-bold text-navy-500 uppercase tracking-tight" data-testid="rooms-title">
            Quartos
          </h1>
          <p className="text-slate-600 mt-1">Mapa visual e controle de status</p>
        </div>
        {user?.role === 'manager' && (
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="btn-accent" data-testid="add-room-btn">
                <Plus className="w-4 h-4 mr-2" />
                Adicionar Quarto
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Novo Quarto</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateRoom} className="space-y-4">
                <div>
                  <Label>Número</Label>
                  <Input
                    value={newRoom.number}
                    onChange={(e) => setNewRoom({ ...newRoom, number: e.target.value })}
                    placeholder="101"
                    required
                    data-testid="new-room-number"
                  />
                </div>
                <div>
                  <Label>Tipo</Label>
                  <Select value={newRoom.type} onValueChange={(value) => setNewRoom({ ...newRoom, type: value })}>
                    <SelectTrigger data-testid="new-room-type">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="SOLTEIRO">Solteiro</SelectItem>
                      <SelectItem value="CASAL">Casal</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Número de Camas</Label>
                  <Input
                    type="number"
                    min="1"
                    value={newRoom.beds}
                    onChange={(e) => setNewRoom({ ...newRoom, beds: parseInt(e.target.value) })}
                    required
                    data-testid="new-room-beds"
                  />
                </div>
                <div>
                  <Label>Preço (R$)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    min="0"
                    value={newRoom.price}
                    onChange={(e) => setNewRoom({ ...newRoom, price: parseFloat(e.target.value) })}
                    required
                    data-testid="new-room-price"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Ar Condicionado</Label>
                  <Switch
                    checked={newRoom.has_ac}
                    onCheckedChange={(checked) => setNewRoom({ ...newRoom, has_ac: checked })}
                    data-testid="new-room-ac"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Frigobar</Label>
                  <Switch
                    checked={newRoom.has_fridge}
                    onCheckedChange={(checked) => setNewRoom({ ...newRoom, has_fridge: checked })}
                    data-testid="new-room-fridge"
                  />
                </div>
                <Button type="submit" className="w-full btn-primary" data-testid="create-room-submit">
                  Criar Quarto
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {rooms.map((room) => (
          <RoomCard key={room.id} room={room} onStatusChange={handleStatusChange} />
        ))}
      </div>

      {rooms.length === 0 && (
        <div className="text-center py-12">
          <DoorOpen className="w-16 h-16 text-slate-300 mx-auto mb-4" strokeWidth={1} />
          <p className="text-slate-500">Nenhum quarto cadastrado</p>
        </div>
      )}
    </div>
  );
};

export default Rooms;