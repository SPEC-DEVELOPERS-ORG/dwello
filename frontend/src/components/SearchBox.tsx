import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { neighborhoods, propertyTypes } from '../lib/catalog';
import { Icon } from './Icon';

export function SearchBox() {
  const navigate = useNavigate();
  const [location, setLocation] = useState('');
  const [type, setType] = useState('');

  const submit = (event: FormEvent) => {
    event.preventDefault();

    const params = new URLSearchParams();
    if (location.trim()) params.set('q', location.trim());
    if (type) params.set('type', type);

    const query = params.toString();
    navigate(query ? `/properties?${query}` : '/properties');
  };

  return (
    <form className="search-box" role="search" onSubmit={submit}>
      <label>
        <span>Where</span>
        <input
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          placeholder="Any area"
          list="neighborhoods"
        />
      </label>
      <datalist id="neighborhoods">
        {neighborhoods.map(({ name }) => <option key={name} value={name} />)}
      </datalist>

      <label>
        <span>Type of home</span>
        <select value={type} onChange={(event) => setType(event.target.value)}>
          <option value="">Any type</option>
          {propertyTypes.map((name) => <option key={name}>{name}</option>)}
        </select>
      </label>

      <button className="button button-primary" type="submit">
        <Icon name="search" />
        Search homes
      </button>
    </form>
  );
}
