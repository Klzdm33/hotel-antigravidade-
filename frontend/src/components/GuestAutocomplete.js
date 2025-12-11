import React, { useState, useEffect, useRef } from 'react';
import { Search, User } from 'lucide-react';
import { Input } from '@/components/ui/input';

const GuestAutocomplete = ({ guests, value, onChange, testId }) => {
  const [search, setSearch] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [filteredGuests, setFilteredGuests] = useState([]);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (search.length > 0) {
      const filtered = guests.filter(guest =>
        guest.name.toLowerCase().includes(search.toLowerCase()) ||
        guest.cpf.includes(search) ||
        guest.phone.includes(search)
      );
      setFilteredGuests(filtered);
      setShowDropdown(filtered.length > 0);
    } else {
      setFilteredGuests([]);
      setShowDropdown(false);
    }
  }, [search, guests]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelect = (guest) => {
    onChange(guest.id);
    setSearch(guest.name);
    setShowDropdown(false);
  };

  const handleInputChange = (e) => {
    setSearch(e.target.value);
    if (!e.target.value) {
      onChange('');
    }
  };

  const selectedGuest = guests.find(g => g.id === value);

  return (
    <div className="relative" ref={dropdownRef}>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" strokeWidth={1.5} />
        <Input
          type="text"
          value={search || (selectedGuest ? selectedGuest.name : '')}
          onChange={handleInputChange}
          onFocus={() => search && setShowDropdown(filteredGuests.length > 0)}
          placeholder="Digite o nome, CPF ou telefone do cliente..."
          className="pl-10"
          data-testid={testId}
        />
      </div>

      {showDropdown && (
        <div className="absolute z-50 w-full mt-1 bg-white border border-slate-200 rounded-md shadow-lg max-h-60 overflow-auto">
          {filteredGuests.map((guest) => (
            <div
              key={guest.id}
              onClick={() => handleSelect(guest)}
              className="px-4 py-3 hover:bg-slate-50 cursor-pointer border-b border-slate-100 last:border-0 transition-colors"
              data-testid={`guest-option-${guest.id}`}
            >
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-full bg-navy-100 flex items-center justify-center">
                  <User className="w-4 h-4 text-navy-500" strokeWidth={1.5} />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-navy-500">{guest.name}</p>
                  <p className="text-xs text-slate-500">
                    CPF: {guest.cpf} | Tel: {guest.phone}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default GuestAutocomplete;