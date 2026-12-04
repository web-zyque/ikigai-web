"use client";

import { useEffect, useState } from "react";
import { Copy, Eye, EyeOff, RefreshCw, X } from "lucide-react";
import type { StaffMember, StaffFormData } from "@/types/staff.types";

export interface AddEditStaffModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: StaffFormData, staffId?: string) => Promise<void>;
  staffToEdit?: StaffMember | null;
}

function generatePassword() {
  // Format: 1 uppercase + 4 lowercase + 1 symbol + 2 digits
  // Example: Mika@482
  const uppercase = "ABCDEFGHJKLMNPQRSTUVWXYZ";
  const lowercase = "abcdefghijkmnopqrstuvwxyz";
  const symbols = "@#$%&*";
  const digits = "23456789";
  
  const getRandomChar = (str: string) => str[Math.floor(Math.random() * str.length)];
  
  const passwordChars = [
    getRandomChar(uppercase),
    getRandomChar(lowercase),
    getRandomChar(lowercase),
    getRandomChar(lowercase),
    getRandomChar(lowercase),
    getRandomChar(symbols),
    getRandomChar(digits),
    getRandomChar(digits),
  ];
  
  // Shuffle the array to vary positions
  for (let i = passwordChars.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [passwordChars[i], passwordChars[j]] = [passwordChars[j], passwordChars[i]];
  }
  
  return passwordChars.join("");
}

export default function AddEditStaffModal({ isOpen, onClose, onSave, staffToEdit }: AddEditStaffModalProps) {
  const editing = Boolean(staffToEdit);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) return;
    setName(staffToEdit?.name ?? "");
    setEmail(staffToEdit?.email ?? "");
    setPhone(staffToEdit?.phone ?? "");
    setPassword(editing ? "" : generatePassword());
    setVisible(false);
    setError("");
  }, [isOpen, staffToEdit, editing]);

  if (!isOpen) return null;

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (!name.trim() || !email.trim() || !phone.trim()) return setError("Name, email, and phone are required.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError("Enter a valid email address.");
    if (!/^\+?[\d\s().-]{10,20}$/.test(phone.trim())) return setError("Enter a valid phone number with country code.");
    if (!editing && password.length < 8) return setError("Password must be at least 8 characters.");
    
    setBusy(true);
    try {
      const formData: StaffFormData = {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        address: "",
        role: "Staff",
        joinDate: staffToEdit?.joinDate ?? new Date().toISOString().slice(0, 10),
        status: staffToEdit?.status ?? "Active",
      };
      
      // Only include password for new staff
      if (!editing) {
        formData.password = password;
      }
      
      await onSave(formData, staffToEdit?.id);
      setPassword("");
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save staff member.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div role="dialog" aria-modal="true" onClick={onClose} className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4">
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl space-y-5 rounded-3xl border border-white/10 bg-[#121212] p-6 text-white shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h2 className="text-lg font-bold">{editing ? "Edit staff member" : "Add staff member"}</h2>
            <p className="mt-1 text-xs text-white/50">Staff accounts use the existing STAFF access role.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-lg p-2 text-white/60 hover:bg-white/10">
            <X size={18} />
          </button>
        </div>

        {/* Basic Info */}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="space-y-1 text-xs text-white/70">
            Full name
            <input
              required
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-black px-3 text-sm text-white"
            />
          </label>
          <label className="space-y-1 text-xs text-white/70">
            Email address
            <input
              required
              type="email"
              maxLength={254}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-black px-3 text-sm text-white"
            />
          </label>
          <label className="space-y-1 text-xs text-white/70">
            Phone number
            <input
              required
              type="tel"
              placeholder="+91 98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 h-11 w-full rounded-xl border border-white/10 bg-black px-3 text-sm text-white"
            />
          </label>
        </div>

        {/* Password Section (New Staff Only) */}
        {!editing && (
          <div className="space-y-1 text-xs text-white/70">
            <label>Password (8+ characters)</label>
            <div className="flex gap-2">
              <input
                type={visible ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={8}
                required
                className="h-11 min-w-0 flex-1 rounded-xl border border-white/10 bg-black px-3 font-mono text-sm text-white"
              />
              <button
                type="button"
                onClick={() => setVisible(!visible)}
                aria-label={visible ? "Hide password" : "Show password"}
                className="rounded-lg border border-white/10 px-3 hover:bg-white/10 transition-colors"
                title={visible ? "Hide" : "Show"}
              >
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
              <button
                type="button"
                onClick={() => setPassword(generatePassword())}
                aria-label="Generate password"
                className="rounded-lg border border-white/10 px-3 hover:bg-white/10 transition-colors"
                title="Generate"
              >
                <RefreshCw size={18} />
              </button>
              <button
                type="button"
                onClick={() => navigator.clipboard.writeText(password)}
                aria-label="Copy password"
                className="rounded-lg border border-white/10 px-3 hover:bg-white/10 transition-colors"
                title="Copy"
              >
                <Copy size={18} />
              </button>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <p role="alert" className="text-sm text-red-400">
            {error}
          </p>
        )}

        {/* Actions */}
        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border border-white/15 px-5 py-2 text-xs hover:bg-white/5 transition-colors"
          >
            Cancel
          </button>
          <button
            disabled={busy}
            className="rounded-full bg-[#640C0C] px-5 py-2 text-xs font-semibold disabled:opacity-50 hover:bg-[#8b0d0d] transition-colors"
          >
            {busy ? "Saving…" : editing ? "Save changes" : "Create staff"}
          </button>
        </div>
      </form>
    </div>
  );
}
