import { BusFront } from "lucide-react";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest } from "../services/api.js";

function RegisterPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ full_name: "", email: "", mobile_number: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [loading, setLoading] = useState(false);

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
    setServerError("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;
    const next = {};
    if (form.full_name.trim().length < 3) next.full_name = "Enter your full name.";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = "Enter a valid email address.";
    if (form.mobile_number.trim() && !/^09\d{9}$/.test(form.mobile_number.trim())) next.mobile_number = "Use an 11-digit mobile number starting with 09.";
    if (form.password.length < 6) next.password = "Password must contain at least 6 characters.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const body = { full_name: form.full_name.trim(), email: form.email.trim(), password: form.password };
      if (form.mobile_number.trim()) body.mobile_number = form.mobile_number.trim();
      await apiRequest("/auth/register", { method: "POST", body: JSON.stringify(body) });
      navigate("/login", { state: { message: "Account created. You can now sign in." } });
    } catch (error) {
      setServerError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const field = (name, label, type = "text", extra = {}) => (
    <label>
      {label}
      <input type={type} value={form[name]} onChange={(event) => update(name, event.target.value)} aria-invalid={Boolean(errors[name])} {...extra} />
      {errors[name] && <span className="field-error">{errors[name]}</span>}
    </label>
  );

  return (
    <main className="login-page">
      <section className="login-panel" aria-label="Create account">
        <div className="login-card">
          <p className="eyebrow"><BusFront size={16} aria-hidden="true" /> BIYAHEGO</p>
          <h2>Create a passenger account</h2>
          <form className="login-form" onSubmit={handleSubmit} noValidate>
            {serverError && <p className="error-message" role="alert">{serverError}</p>}
            {field("full_name", "Full name", "text", { autoComplete: "name" })}
            {field("email", "Email address", "email", { autoComplete: "email" })}
            {field("mobile_number", "Mobile number (optional)", "tel", { autoComplete: "tel", placeholder: "09171234567" })}
            {field("password", "Password (at least 6 characters)", "password", { autoComplete: "new-password" })}
            <button className="primary-button login-submit" type="submit" disabled={loading}>{loading ? "Creating account..." : "Create account"}</button>
          </form>
          <p className="login-footer">Already registered? <Link to="/login">Sign in</Link></p>
        </div>
      </section>
    </main>
  );
}

export default RegisterPage;
