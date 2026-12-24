/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import { useCallback, useEffect, useState } from "react";
import {
  LuMapPin,
  LuPlus,
  LuPencil,
  LuTrash2,
  LuStar,
  LuLoaderCircle,
  LuX,
  LuCheck,
  LuHouse,
  LuPhone,
  LuUser,
} from "react-icons/lu";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api";

const INITIAL_FORM = {
  fullName: "",
  phone: "",
  division: "",
  district: "",
  area: "",
  fullAddress: "",
  postalCode: "",
};

export default function AddressPage() {
  const [addresses, setAddresses] = useState([]);
  const [form, setForm] = useState(INITIAL_FORM);
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState(null);
  const [showForm, setShowForm] = useState(false);

  const [message, setMessage] = useState({
    type: "",
    text: "",
  });

  const showMessage = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => {
      setMessage({ type: "", text: "" });
    }, 3000);
  };

  // =====================================
  // GET ADDRESSES
  // =====================================

  const fetchAddresses = useCallback(async () => {
    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/auth/getaddresses`, {
        method: "GET",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Failed to load addresses");
      }

      setAddresses(
        Array.isArray(result.data)
          ? result.data
          : Array.isArray(result.addresses)
            ? result.addresses
            : []
      );
    } catch (error) {
      showMessage("error", error.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAddresses();
  }, [fetchAddresses]);

  // =====================================
  // FORM CHANGE
  // =====================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // =====================================
  // RESET FORM
  // =====================================

  const resetForm = () => {
    setForm(INITIAL_FORM);
    setEditingId(null);
    setShowForm(false);
  };

  // =====================================
  // ADD / UPDATE ADDRESS
  // =====================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);

      const url = editingId
        ? `${API_URL}/auth/update-address/${editingId}`
        : `${API_URL}/auth/add-address`;

      const response = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(form),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Address save failed");
      }

      showMessage(
        "success",
        result.message ||
          (editingId
            ? "Address updated successfully"
            : "Address added successfully")
      );

      resetForm();
      await fetchAddresses();
    } catch (error) {
      showMessage("error", error.message || "Something went wrong");
    } finally {
      setSaving(false);
    }
  };

  // =====================================
  // EDIT ADDRESS
  // =====================================

  const handleEdit = (address) => {
    setForm({
      fullName: address.fullName || "",
      phone: address.phone || "",
      division: address.division || "",
      district: address.district || "",
      area: address.area || "",
      fullAddress: address.fullAddress || "",
      postalCode: address.postalCode || "",
    });

    setEditingId(address._id);
    setShowForm(true);

    window.scrollTo({
      top: 0,
      behavior: "smooth",
    });
  };

  // =====================================
  // DELETE ADDRESS
  // =====================================

  const handleDelete = async (addressId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this address?"
    );

    if (!confirmed) return;

    try {
      setActionId(addressId);

      const response = await fetch(
        `${API_URL}/auth/delete-address/${addressId}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Address delete failed");
      }

      showMessage("success", result.message || "Address deleted");
      await fetchAddresses();
    } catch (error) {
      showMessage("error", error.message || "Something went wrong");
    } finally {
      setActionId(null);
    }
  };

  // =====================================
  // SET DEFAULT ADDRESS
  // =====================================

  const handleSetDefault = async (addressId) => {
    try {
      setActionId(addressId);

      const response = await fetch(
        `${API_URL}/auth/set-default-address/${addressId}`,
        {
          method: "PATCH",
          credentials: "include",
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Could not set default address");
      }

      showMessage("success", result.message || "Default address updated");
      await fetchAddresses();
    } catch (error) {
      showMessage("error", error.message || "Something went wrong");
    } finally {
      setActionId(null);
    }
  };

  // =====================================
  // INPUT COMPONENT
  // =====================================

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 outline-none transition placeholder:text-gray-400 focus:border-[#6b3b0a] focus:ring-2 focus:ring-[#6b3b0a]/10";

  const labelClass =
    "mb-2 block text-sm font-semibold text-gray-700";

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">

        {/* HEADER */}

        <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[#6b3b0a]">
              <LuMapPin size={20} />
              <span className="text-xs font-bold uppercase tracking-widest">
                My Account
              </span>
            </div>

            <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">
              My Addresses
            </h1>

            <p className="mt-2 text-sm text-gray-500">
              Manage your delivery addresses.
            </p>
          </div>

          {!showForm && (
            <button
              onClick={() => {
                setForm(INITIAL_FORM);
                setEditingId(null);
                setShowForm(true);
              }}
              className="flex items-center gap-2 rounded-xl bg-[#6b3b0a] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#512b06]"
            >
              <LuPlus size={18} />
              Add Address
            </button>
          )}
        </div>

        {/* MESSAGE */}

        {message.text && (
          <div
            className={`mb-5 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
              message.type === "success"
                ? "border-green-200 bg-green-50 text-green-700"
                : "border-red-200 bg-red-50 text-red-700"
            }`}
          >
            {message.type === "success" ? (
              <LuCheck size={18} />
            ) : (
              <LuX size={18} />
            )}
            {message.text}
          </div>
        )}

        {/* ADDRESS FORM */}

        {showForm && (
          <div className="mb-8 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 sm:px-7">
              <div>
                <h2 className="font-bold text-gray-900">
                  {editingId ? "Update Address" : "Add New Address"}
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Enter your delivery information.
                </p>
              </div>

              <button
                onClick={resetForm}
                type="button"
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
              >
                <LuX size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-5 sm:p-7">
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">

                <div>
                  <label className={labelClass}>Full Name *</label>
                  <input
                    required
                    name="fullName"
                    value={form.fullName}
                    onChange={handleChange}
                    placeholder="Enter your full name"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Phone Number *</label>
                  <input
                    required
                    name="phone"
                    type="tel"
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="01XXXXXXXXX"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Division *</label>
                  <input
                    required
                    name="division"
                    value={form.division}
                    onChange={handleChange}
                    placeholder="e.g. Dhaka"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>District *</label>
                  <input
                    required
                    name="district"
                    value={form.district}
                    onChange={handleChange}
                    placeholder="Enter district"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Area / Thana *</label>
                  <input
                    required
                    name="area"
                    value={form.area}
                    onChange={handleChange}
                    placeholder="Enter area or thana"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>Postal Code</label>
                  <input
                    name="postalCode"
                    value={form.postalCode}
                    onChange={handleChange}
                    placeholder="Postal code"
                    className={inputClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className={labelClass}>Full Address *</label>
                  <textarea
                    required
                    name="fullAddress"
                    value={form.fullAddress}
                    onChange={handleChange}
                    rows={3}
                    placeholder="House, road, block, landmark..."
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="mt-6 flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-xl border border-gray-200 px-5 py-3 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-xl bg-[#6b3b0a] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#512b06] disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? (
                    <LuLoaderCircle className="animate-spin" size={18} />
                  ) : (
                    <LuCheck size={18} />
                  )}

                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Address"
                      : "Save Address"}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* ADDRESS LIST */}

        {loading ? (
          <div className="flex min-h-60 items-center justify-center">
            <LuLoaderCircle
              size={35}
              className="animate-spin text-[#6b3b0a]"
            />
          </div>
        ) : addresses.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 bg-white px-5 py-16 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-[#6b3b0a]/10 text-[#6b3b0a]">
              <LuMapPin size={30} />
            </div>

            <h3 className="text-lg font-bold text-gray-900">
              No Address Found
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Add your first delivery address.
            </p>

            {!showForm && (
              <button
                onClick={() => setShowForm(true)}
                className="mt-5 rounded-xl bg-[#6b3b0a] px-6 py-3 text-sm font-semibold text-white hover:bg-[#512b06]"
              >
                Add Your Address
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            {addresses.map((address) => (
              <div
                key={address._id}
                className={`rounded-2xl border bg-white p-5 shadow-sm transition ${
                  address.isDefault
                    ? "border-[#6b3b0a]/40"
                    : "border-gray-200"
                }`}
              >
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#6b3b0a]/10 text-[#6b3b0a]">
                      <LuHouse size={21} />
                    </div>

                    <div>
                      <h3 className="font-bold text-gray-900">
                        {address.fullName}
                      </h3>
                      <p className="mt-1 text-xs text-gray-500">
                        {address.isDefault
                          ? "Default Address"
                          : "Delivery Address"}
                      </p>
                    </div>
                  </div>

                  {address.isDefault && (
                    <span className="rounded-full bg-green-50 px-3 py-1 text-xs font-bold text-green-700">
                      Default
                    </span>
                  )}
                </div>

                <div className="space-y-3 text-sm text-gray-600">
                  <p className="flex items-center gap-2">
                    <LuPhone size={16} className="shrink-0 text-gray-400" />
                    {address.phone}
                  </p>

                  <p className="flex items-start gap-2">
                    <LuMapPin
                      size={16}
                      className="mt-0.5 shrink-0 text-gray-400"
                    />
                    <span>
                      {address.fullAddress}, {address.area},{" "}
                      {address.district}, {address.division}
                      {address.postalCode
                        ? ` - ${address.postalCode}`
                        : ""}
                    </span>
                  </p>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4">
                  <button
                    onClick={() => handleEdit(address)}
                    className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                  >
                    <LuPencil size={15} />
                    Edit
                  </button>

                  <button
                    onClick={() => handleDelete(address._id)}
                    disabled={actionId === address._id}
                    className="flex items-center gap-2 rounded-lg border border-red-100 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    {actionId === address._id ? (
                      <LuLoaderCircle
                        size={15}
                        className="animate-spin"
                      />
                    ) : (
                      <LuTrash2 size={15} />
                    )}
                    Delete
                  </button>

                  {!address.isDefault && (
                    <button
                      onClick={() => handleSetDefault(address._id)}
                      disabled={actionId === address._id}
                      className="ml-auto flex items-center gap-2 rounded-lg bg-[#6b3b0a]/10 px-3 py-2 text-xs font-semibold text-[#6b3b0a] hover:bg-[#6b3b0a]/20 disabled:opacity-50"
                    >
                      <LuStar size={15} />
                      Set Default
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
