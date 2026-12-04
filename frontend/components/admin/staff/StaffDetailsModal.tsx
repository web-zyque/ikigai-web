"use client";

import React, { useEffect, useState } from "react";
import {
  X,
  Edit,
  Power,
  Trash2,
  Copy,
  Mail,
  Phone,
  Calendar,
  Check,
} from "lucide-react";
import { StaffMember } from "@/types/staff.types";
import ConfirmDialog from "@/components/ui/ConfirmDialog";

export interface StaffDetailsModalProps {
  staff: StaffMember | null;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (staff: StaffMember) => void;
  onToggleStatus: (staffId: string) => void;
  onDelete?: (staff: StaffMember) => void;
}

export default function StaffDetailsModal({
  staff,
  isOpen,
  onClose,
  onEdit,
  onToggleStatus,
  onDelete,
}: StaffDetailsModalProps) {
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isStatusDialogOpen, setIsStatusDialogOpen] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [localStatus, setLocalStatus] = useState<"Active" | "Inactive" | null>(null);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === "Escape") onClose();
      };
      window.addEventListener("keydown", handleKeyDown);
      return () => {
        document.body.style.overflow = "unset";
        window.removeEventListener("keydown", handleKeyDown);
      };
    }
  }, [isOpen, onClose]);

  // Sync local status with staff prop when it changes
  useEffect(() => {
    setLocalStatus(null);
  }, [staff?.id]);

  if (!isOpen || !staff) return null;

  const formatJoinDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) return dateStr;
      return date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      });
    } catch {
      return dateStr;
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((word) => word[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const handleCopyId = async () => {
    await navigator.clipboard.writeText(staff.adminId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  };

  // Use optimistic local status if set, otherwise use current staff status
  const isStaffActive = (localStatus ?? staff.status) === "Active";
  const initials = getInitials(staff.name);

  return (
    <>
      <div
        role="dialog"
        aria-modal="true"
        onClick={onClose}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md transition-opacity duration-200 animate-in fade-in"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative flex flex-col w-full max-w-2xl max-h-[90vh] bg-[#121212] text-white border border-white/10 rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200"
        >
          {/* Header with Avatar and Profile Info */}
          <div className="px-6 pt-6 pb-4 border-b border-white/10 bg-[#0a0a0a]">
            <div className="flex items-start gap-4">
              {/* Avatar Monogram */}
              <div className="relative shrink-0">
                <div className="h-14 w-14 rounded-full bg-gradient-to-br from-zinc-700 to-zinc-900 border border-white/20 flex items-center justify-center">
                  <span className="text-sm font-bold text-white">{initials}</span>
                </div>
              </div>

              {/* Name and Badges */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 flex-wrap">
                  <h2 className="text-xl font-bold tracking-tight text-white leading-tight">
                    {staff.name}
                  </h2>

                  {/* Status Badge */}
                  <div
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium whitespace-nowrap ${
                      isStaffActive
                        ? "bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                        : "bg-zinc-500/15 text-zinc-300 border border-zinc-500/30"
                    }`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        isStaffActive ? "bg-emerald-400" : "bg-zinc-400"
                      }`}
                    />
                    {localStatus ?? staff.status}
                  </div>

                  {/* ID Badge */}
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-mono font-medium bg-zinc-900/80 border border-white/15 text-white/80 group hover:bg-zinc-900 transition-colors cursor-pointer"
                    onClick={handleCopyId}
                    title="Click to copy">
                    {staff.adminId}
                    {copiedId ? (
                      <Check className="h-3 w-3 text-emerald-400" />
                    ) : (
                      <Copy className="h-3 w-3 text-white/40 group-hover:text-white/60 transition-colors" />
                    )}
                  </div>
                </div>

                {/* Staff Role */}
                <div className="mt-2 text-xs text-white/50">
                  Role: <span className="text-white/80 font-medium">{staff.role}</span>
                </div>
              </div>

              {/* Close Button */}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close modal"
                className="shrink-0 grid h-8 w-8 place-items-center rounded-lg bg-white/5 border border-white/10 text-white/60 hover:bg-[#640C0C] hover:text-white transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="px-6 py-3 border-b border-white/10 bg-[#0e0e0e] flex items-center gap-2 overflow-x-auto [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            <button
              type="button"
              onClick={() => {
                onEdit(staff);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white text-black hover:bg-white/90 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-sm h-9"
            >
              <Edit className="h-3.5 w-3.5" />
              <span>Edit Staff</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setIsStatusDialogOpen(true);
              }}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap h-9 ${
                isStaffActive
                  ? "border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300"
                  : "border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300"
              }`}
            >
              <Power className="h-3.5 w-3.5" />
              <span>{isStaffActive ? "Deactivate" : "Activate"}</span>
            </button>

            {onDelete && (
              <button
                type="button"
                onClick={() => setIsDeleteDialogOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-400 px-4 py-2 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ml-auto h-9"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Delete</span>
              </button>
            )}
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto px-6 py-6 space-y-4 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
            {/* Contact Information Card */}
            <div className="bg-zinc-900/60 border border-white/10 rounded-xl p-4 space-y-3">
              <h3 className="text-xs uppercase tracking-wider font-semibold text-zinc-400">
                Contact Information
              </h3>
              <div className="space-y-3">
                {/* Email */}
                <div className="flex items-start gap-3 group">
                  <Mail className="h-4 w-4 text-zinc-500 mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-zinc-500 mb-0.5">Email Address</p>
                    <p className="text-sm font-medium text-white/90 break-all font-mono">
                      {staff.email}
                    </p>
                  </div>
                  <button
                    onClick={() => navigator.clipboard.writeText(staff.email)}
                    className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 hover:bg-white/10 rounded-md"
                    title="Copy email"
                  >
                    <Copy className="h-3.5 w-3.5 text-white/50" />
                  </button>
                </div>

                {/* Phone */}
                <div className="flex items-start gap-3 group">
                  <Phone className="h-4 w-4 text-zinc-500 mt-0.5 shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-zinc-500 mb-0.5">Phone Number</p>
                    <p className="text-sm font-medium text-white/90 font-mono">
                      {staff.phone}
                    </p>
                  </div>
                  <button
                    onClick={() => navigator.clipboard.writeText(staff.phone)}
                    className="shrink-0 opacity-0 group-hover:opacity-100 transition-opacity p-1.5 hover:bg-white/10 rounded-md"
                    title="Copy phone"
                  >
                    <Copy className="h-3.5 w-3.5 text-white/50" />
                  </button>
                </div>
              </div>
            </div>

            {/* Account & Access Card */}
            <div className="bg-zinc-900/60 border border-white/10 rounded-xl p-4 space-y-3">
              <h3 className="text-xs uppercase tracking-wider font-semibold text-zinc-400">
                Account & Access
              </h3>
              <div className="grid grid-cols-2 gap-4">
                {/* Join Date */}
                <div>
                  <p className="text-xs text-zinc-500 mb-2">Join Date</p>
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-zinc-600" />
                    <p className="text-sm font-medium text-white/90">
                      {formatJoinDate(staff.joinDate)}
                    </p>
                  </div>
                </div>

                {/* Staff Identifier */}
                <div>
                  <p className="text-xs text-zinc-500 mb-2">Staff ID</p>
                  <div className="flex items-center gap-2 group">
                    <p className="text-sm font-mono font-medium text-white/90">
                      {staff.adminId}
                    </p>
                    <button
                      onClick={handleCopyId}
                      className="opacity-0 group-hover:opacity-100 transition-opacity p-1 hover:bg-white/10 rounded-md"
                      title="Copy ID"
                    >
                      {copiedId ? (
                        <Check className="h-3.5 w-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="h-3.5 w-3.5 text-white/40 hover:text-white/60" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Confirm Deactivation / Activation Dialog */}
      <ConfirmDialog
        isOpen={isStatusDialogOpen}
        onClose={() => setIsStatusDialogOpen(false)}
        onConfirm={() => {
          setLocalStatus(isStaffActive ? "Inactive" : "Active");
          setIsStatusDialogOpen(false);
          onToggleStatus(staff.id);
        }}
        title={`${isStaffActive ? "Deactivate" : "Activate"} Staff Member`}
        description={`Are you sure you want to mark ${staff.name} as ${
          isStaffActive ? "Inactive" : "Active"
        }? ${
          isStaffActive
            ? "They will no longer be able to log in to the administrative portal."
            : "Their system credentials and access will be re-enabled."
        }`}
        confirmText={isStaffActive ? "Deactivate Staff" : "Activate Staff"}
        variant={isStaffActive ? "warning" : "info"}
      />

      {/* Confirm Delete Dialog */}
      {onDelete && (
        <ConfirmDialog
          isOpen={isDeleteDialogOpen}
          onClose={() => setIsDeleteDialogOpen(false)}
          onConfirm={() => {
            setIsDeleteDialogOpen(false);
            onClose();
            onDelete(staff);
          }}
          title="Delete Staff Member"
          description={`This action cannot be undone. Are you sure you want to permanently delete the profile for ${staff.name} (${staff.adminId})?`}
          confirmText="Delete Permanently"
          variant="danger"
        />
      )}
    </>
  );
}
