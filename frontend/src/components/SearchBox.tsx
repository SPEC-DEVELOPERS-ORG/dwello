import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';

export function SearchBox({ large = false }: { large?: boolean }) {
  const navigate = useNavigate();
  const [location, setLocation] = useState('');
  const submit = (event: FormEvent) => { event.preventDefault(); navigate(location ? `/properties?q=${encodeURIComponent(location)}` : '/properties'); };
  return (
    <form className={`search-box ${large ? 'search-box-large' : ''}`} onSubmit={submit}>
      <label><span>Location</span><input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Neighborhood or city" /></label>
      <label><span>Type</span><select defaultValue=""><option value="">Any property</option><option>Apartment</option><option>Studio</option><option>House</option><option>Villa</option><option>Shared room</option></select></label>
      <button className="button button-primary" type="submit">Search</button>
    </form>
  );
}
