
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { HomePage } from "./pages/HomePage";

function PlaceholderPage({ title }: { title: string }) {
  return (
    <main className="section">
      <h1>{title}</h1>
      <p>This page is currently under development.</p>
      <Link to="/">Back to Home</Link>
    </main>
  );
}

function NotFoundPage() {
  return (
    <main className="section">
      <h1>404 - Page Not Found</h1>
      <p>The page you're looking for doesn't exist.</p>
      <Link to="/">Return Home</Link>
    </main>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Homepage */}
        <Route path="/" element={<HomePage />} />

        {/* Property pages */}
        <Route
          path="/properties"
          element={<PlaceholderPage title="Explore Properties" />}
        />
        <Route
          path="/properties/:id"
          element={<PlaceholderPage title="Property Details" />}
        />

        {/* Landlord pages */}
        <Route
          path="/landlord/properties/new"
          element={<PlaceholderPage title="List Your Property" />}
        />

        {/* Not found */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </BrowserRouter>
  );
}
