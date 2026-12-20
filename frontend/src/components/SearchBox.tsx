
import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";

export function SearchBox({ large = false }: { large?: boolean }) {
  const navigate = useNavigate();

  const [location, setLocation] = useState("");
  const [type, setType] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();

    const params = new URLSearchParams();

    if (location.trim()) {
      params.set("q", location.trim());
    }

    if (type) {
      params.set("type", type);
    }

    const query = params.toString();

    navigate(query ? `/properties?${query}` : "/properties");
  };

  return (
    <form
      className={`search-box ${large ? "search-box-large" : ""}`}
      onSubmit={submit}
    >
      <label>
        <span>Location</span>
        <input
          value={location}
          onChange={(event) => setLocation(event.target.value)}
          placeholder="Neighborhood or city"
        />
      </label>

      <label>
        <span>Type</span>
        <select
          value={type}
          onChange={(event) => setType(event.target.value)}
        >
          <option value="">Any property</option>
          <option value="Apartment">Apartment</option>
          <option value="Studio">Studio</option>
          <option value="House">House</option>
          <option value="Villa">Villa</option>
          <option value="Shared room">Shared room</option>
        </select>
      </label>

      <button className="button button-primary" type="submit">
        Search
      </button>
    </form>
  );
}
