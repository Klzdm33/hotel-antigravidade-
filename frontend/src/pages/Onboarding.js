import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import { showError } from '@/utils/error';
import {
    Building2, MapPin, Phone, FileText, Check, ArrowRight, ArrowLeft,
    Loader2, DoorOpen, Plus, Trash2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AuthContext } from '@/App';

const API = process.env.REACT_APP_BACKEND_URL + '/api';

const Onboarding = () => {
    const navigate = useNavigate();
    const { user, login, setHotel } = useContext(AuthContext);
    const [loading, setLoading] = useState(false);
    const [step, setStep] = useState(1);

    const [hotelData, setHotelData] = useState({
        cnpj: '',
        address: '',
        phone: ''
    });

    const [rooms, setRooms] = useState([
        { number: '101', type: 'CASAL', has_ac: true, beds: 1, has_fridge: true, price: 150 }
    ]);

    // Check if user is logged in
    useEffect(() => {
        const token = localStorage.getItem('token');
        if (!token) {
            navigate('/signup');
        }
    }, [navigate]);

    const handleHotelChange = (e) => {
        setHotelData({ ...hotelData, [e.target.name]: e.target.value });
    };

    const handleRoomChange = (index, field, value) => {
        const newRooms = [...rooms];
        newRooms[index][field] = value;
        setRooms(newRooms);
    };

    const addRoom = () => {
        const lastRoom = rooms[rooms.length - 1];
        const nextNumber = parseInt(lastRoom?.number || '100') + 1;
        setRooms([...rooms, {
            number: String(nextNumber),
            type: 'CASAL',
            has_ac: true,
            beds: 1,
            has_fridge: true,
            price: 150
        }]);
    };

    const removeRoom = (index) => {
        if (rooms.length > 1) {
            setRooms(rooms.filter((_, i) => i !== index));
        }
    };

    const handleCompleteOnboarding = async () => {
        setLoading(true);

        try {
            // Complete hotel onboarding
            await axios.post(`${API}/hotels/onboarding`, hotelData);

            // Create rooms
            for (const room of rooms) {
                await axios.post(`${API}/rooms`, room);
            }

            toast.success('Configuração concluída! Bem-vindo ao HotelFlow!');

            // Refresh user data and redirect
            const response = await axios.get(`${API}/auth/me`);
            login(localStorage.getItem('token'), response.data);

            // Fetch updated hotel data to update context and avoid loop
            const hotelResponse = await axios.get(`${API}/hotels/me`);
            setHotel(hotelResponse.data);

            navigate('/');
        } catch (error) {
            showError(error, 'Erro ao completar configuração');
        } finally {
            setLoading(false);
        }
    };

    const nextStep = () => setStep(step + 1);
    const prevStep = () => setStep(step - 1);

    return (
        <div className="min-h-screen bg-gradient-to-br from-navy-50 via-white to-gold-50 p-4 md:p-8">
            <div className="max-w-2xl mx-auto">
                {/* Progress indicator */}
                <div className="flex items-center justify-center gap-4 mb-8">
                    {[1, 2, 3].map((s) => (
                        <div key={s} className="flex items-center">
                            <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${s < step ? 'bg-emerald-500 text-white' :
                                s === step ? 'bg-navy-500 text-white' :
                                    'bg-slate-200 text-slate-500'
                                }`}>
                                {s < step ? <Check className="w-5 h-5" /> : s}
                            </div>
                            {s < 3 && (
                                <div className={`w-16 h-1 mx-2 ${s < step ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                            )}
                        </div>
                    ))}
                </div>

                {/* Step 1: Hotel Info */}
                {step === 1 && (
                    <Card className="shadow-xl border-2 border-navy-100">
                        <CardHeader className="text-center">
                            <div className="mx-auto w-14 h-14 bg-navy-100 rounded-xl flex items-center justify-center mb-4">
                                <Building2 className="w-7 h-7 text-navy-600" />
                            </div>
                            <CardTitle className="font-roboto-condensed text-2xl text-navy-600">
                                Dados do Hotel
                            </CardTitle>
                            <CardDescription>
                                Complete as informações do seu estabelecimento
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="cnpj" className="text-navy-600 font-medium">
                                    CNPJ (opcional)
                                </Label>
                                <div className="relative">
                                    <FileText className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                    <Input
                                        id="cnpj"
                                        name="cnpj"
                                        type="text"
                                        placeholder="00.000.000/0001-00"
                                        value={hotelData.cnpj}
                                        onChange={handleHotelChange}
                                        className="pl-10"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="address" className="text-navy-600 font-medium">
                                    Endereço
                                </Label>
                                <div className="relative">
                                    <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                    <Input
                                        id="address"
                                        name="address"
                                        type="text"
                                        placeholder="Rua, número, cidade"
                                        value={hotelData.address}
                                        onChange={handleHotelChange}
                                        className="pl-10"
                                    />
                                </div>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="phone" className="text-navy-600 font-medium">
                                    Telefone
                                </Label>
                                <div className="relative">
                                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                                    <Input
                                        id="phone"
                                        name="phone"
                                        type="tel"
                                        placeholder="(00) 00000-0000"
                                        value={hotelData.phone}
                                        onChange={handleHotelChange}
                                        className="pl-10"
                                    />
                                </div>
                            </div>

                            <Button
                                onClick={nextStep}
                                className="w-full mt-6 bg-navy-500 hover:bg-navy-600 py-6"
                            >
                                Próximo <ArrowRight className="w-5 h-5 ml-2" />
                            </Button>
                        </CardContent>
                    </Card>
                )}

                {/* Step 2: Rooms */}
                {step === 2 && (
                    <Card className="shadow-xl border-2 border-navy-100">
                        <CardHeader className="text-center">
                            <div className="mx-auto w-14 h-14 bg-navy-100 rounded-xl flex items-center justify-center mb-4">
                                <DoorOpen className="w-7 h-7 text-navy-600" />
                            </div>
                            <CardTitle className="font-roboto-condensed text-2xl text-navy-600">
                                Cadastro de Quartos
                            </CardTitle>
                            <CardDescription>
                                Adicione os quartos do seu hotel
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            {rooms.map((room, index) => (
                                <div key={index} className="p-4 bg-slate-50 rounded-lg border border-slate-200">
                                    <div className="flex items-center justify-between mb-3">
                                        <span className="font-semibold text-navy-600">Quarto {index + 1}</span>
                                        {rooms.length > 1 && (
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => removeRoom(index)}
                                                className="text-rose-500 hover:text-rose-600 hover:bg-rose-50"
                                            >
                                                <Trash2 className="w-4 h-4" />
                                            </Button>
                                        )}
                                    </div>

                                    <div className="grid grid-cols-2 gap-3">
                                        <div>
                                            <Label className="text-xs">Número</Label>
                                            <Input
                                                value={room.number}
                                                onChange={(e) => handleRoomChange(index, 'number', e.target.value)}
                                                placeholder="101"
                                            />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Tipo</Label>
                                            <Select
                                                value={room.type}
                                                onValueChange={(v) => handleRoomChange(index, 'type', v)}
                                            >
                                                <SelectTrigger>
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="SOLTEIRO">Solteiro</SelectItem>
                                                    <SelectItem value="CASAL">Casal</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div>
                                            <Label className="text-xs">Camas</Label>
                                            <Input
                                                type="number"
                                                value={room.beds}
                                                onChange={(e) => handleRoomChange(index, 'beds', parseInt(e.target.value) || 1)}
                                                min="1"
                                            />
                                        </div>
                                        <div>
                                            <Label className="text-xs">Preço (R$)</Label>
                                            <Input
                                                type="number"
                                                value={room.price}
                                                onChange={(e) => handleRoomChange(index, 'price', parseFloat(e.target.value) || 0)}
                                                min="0"
                                                step="10"
                                            />
                                        </div>
                                    </div>

                                    <div className="flex gap-4 mt-3">
                                        <div className="flex items-center gap-2">
                                            <Switch
                                                checked={room.has_ac}
                                                onCheckedChange={(v) => handleRoomChange(index, 'has_ac', v)}
                                            />
                                            <Label className="text-xs">Ar-condicionado</Label>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Switch
                                                checked={room.has_fridge}
                                                onCheckedChange={(v) => handleRoomChange(index, 'has_fridge', v)}
                                            />
                                            <Label className="text-xs">Frigobar</Label>
                                        </div>
                                    </div>
                                </div>
                            ))}

                            <Button
                                variant="outline"
                                onClick={addRoom}
                                className="w-full border-dashed border-2"
                            >
                                <Plus className="w-4 h-4 mr-2" /> Adicionar Quarto
                            </Button>

                            <div className="flex gap-3 mt-6">
                                <Button variant="outline" onClick={prevStep} className="flex-1">
                                    <ArrowLeft className="w-5 h-5 mr-2" /> Voltar
                                </Button>
                                <Button onClick={nextStep} className="flex-1 bg-navy-500 hover:bg-navy-600">
                                    Próximo <ArrowRight className="w-5 h-5 ml-2" />
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                )}

                {/* Step 3: Confirmation */}
                {step === 3 && (
                    <Card className="shadow-xl border-2 border-navy-100">
                        <CardHeader className="text-center">
                            <div className="mx-auto w-14 h-14 bg-emerald-100 rounded-xl flex items-center justify-center mb-4">
                                <Check className="w-7 h-7 text-emerald-600" />
                            </div>
                            <CardTitle className="font-roboto-condensed text-2xl text-navy-600">
                                Tudo Pronto!
                            </CardTitle>
                            <CardDescription>
                                Revise as informações e finalize a configuração
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="p-4 bg-slate-50 rounded-lg">
                                <h4 className="font-semibold text-navy-600 mb-2">Dados do Hotel</h4>
                                <div className="text-sm text-slate-600 space-y-1">
                                    <p><span className="font-medium">CNPJ:</span> {hotelData.cnpj || 'Não informado'}</p>
                                    <p><span className="font-medium">Endereço:</span> {hotelData.address || 'Não informado'}</p>
                                    <p><span className="font-medium">Telefone:</span> {hotelData.phone || 'Não informado'}</p>
                                </div>
                            </div>

                            <div className="p-4 bg-slate-50 rounded-lg">
                                <h4 className="font-semibold text-navy-600 mb-2">Quartos ({rooms.length})</h4>
                                <div className="text-sm text-slate-600 space-y-1">
                                    {rooms.map((room, index) => (
                                        <p key={index}>
                                            <span className="font-medium">Quarto {room.number}:</span>{' '}
                                            {room.type}, {room.beds} cama(s), R$ {room.price.toFixed(2)}
                                        </p>
                                    ))}
                                </div>
                            </div>

                            <div className="flex gap-3 mt-6">
                                <Button variant="outline" onClick={prevStep} className="flex-1">
                                    <ArrowLeft className="w-5 h-5 mr-2" /> Voltar
                                </Button>
                                <Button
                                    onClick={handleCompleteOnboarding}
                                    disabled={loading}
                                    className="flex-1 bg-emerald-500 hover:bg-emerald-600"
                                >
                                    {loading ? (
                                        <Loader2 className="w-5 h-5 animate-spin mr-2" />
                                    ) : (
                                        <Check className="w-5 h-5 mr-2" />
                                    )}
                                    {loading ? 'Finalizando...' : 'Começar a Usar'}
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
};

export default Onboarding;
