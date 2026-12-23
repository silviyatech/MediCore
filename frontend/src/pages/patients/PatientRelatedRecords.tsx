
import { useEffect, useState, type FormEvent } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  MapPin,
  Phone,
  Mail,
  X,
} from "lucide-react";

import Button from "../../components/ui/Button";
import StatusBadge from "../../components/ui/StatusBadge";

import type {
  PatientAddress,
  EmergencyContact,
} from "../../types/patient";

import {
  createPatientAddress,
  updatePatientAddress,
  deletePatientAddress,
  createEmergencyContact,
  updateEmergencyContact,
  deleteEmergencyContact,
  type PatientAddressData,
  type EmergencyContactData,
} from "../../services/patientService";

interface Props {
  patientId: number;
  addresses: PatientAddress[];
  contacts: EmergencyContact[];
  onChanged: () => void;
}

type FormType = "address" | "contact";

const emptyAddress: PatientAddressData = {
  address_type: "HOME",
  address_line_1: "",
  address_line_2: "",
  city: "",
  state: "",
  postal_code: "",
  country: "India",
  is_primary: false,
};

const emptyContact: EmergencyContactData = {
  name: "",
  relationship: "",
  phone: "",
  email: "",
  is_primary: false,
};

function PatientRelatedRecords({
  patientId,
  addresses,
  contacts,
  onChanged,
}: Props) {
  const [modalType, setModalType] = useState<FormType | null>(null);
  const [editingAddress, setEditingAddress] =
    useState<PatientAddress | null>(null);
  const [editingContact, setEditingContact] =
    useState<EmergencyContact | null>(null);

  const [addressForm, setAddressForm] =
    useState<PatientAddressData>(emptyAddress);
  const [contactForm, setContactForm] =
    useState<EmergencyContactData>(emptyContact);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setAddressForm(emptyAddress);
    setContactForm(emptyContact);
  }, [patientId]);

  const closeModal = () => {
    setModalType(null);
    setEditingAddress(null);
    setEditingContact(null);
    setAddressForm(emptyAddress);
    setContactForm(emptyContact);
    setError("");
  };

  const openAddressForm = (address?: PatientAddress) => {
    setEditingAddress(address ?? null);

    setAddressForm(
      address
        ? {
            address_type: address.address_type,
            address_line_1: address.address_line_1,
            address_line_2: address.address_line_2,
            city: address.city,
            state: address.state,
            postal_code: address.postal_code,
            country: address.country,
            is_primary: address.is_primary,
          }
        : { ...emptyAddress }
    );

    setError("");
    setModalType("address");
  };

  const openContactForm = (contact?: EmergencyContact) => {
    setEditingContact(contact ?? null);

    setContactForm(
      contact
        ? {
            name: contact.name,
            relationship: contact.relationship,
            phone: contact.phone,
            email: contact.email,
            is_primary: contact.is_primary,
          }
        : { ...emptyContact }
    );

    setError("");
    setModalType("contact");
  };

  const handleAddressSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (
      !addressForm.address_line_1.trim() ||
      !addressForm.city.trim() ||
      !addressForm.state.trim() ||
      !addressForm.postal_code.trim()
    ) {
      setError("Please complete all required address fields.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const data = {
        ...addressForm,
        address_line_1: addressForm.address_line_1.trim(),
        address_line_2: addressForm.address_line_2.trim(),
        city: addressForm.city.trim(),
        state: addressForm.state.trim(),
        postal_code: addressForm.postal_code.trim(),
        country: addressForm.country.trim(),
      };

      if (editingAddress) {
        await updatePatientAddress(
          patientId,
          editingAddress.id,
          data
        );
      } else {
        await createPatientAddress(patientId, data);
      }

      closeModal();
      onChanged();
    } catch (err) {
      console.error("Address save failed:", err);
      setError("Unable to save address. Please check the details and try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleContactSubmit = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (
      !contactForm.name.trim() ||
      !contactForm.relationship.trim() ||
      contactForm.phone.trim().length < 7
    ) {
      setError("Enter the contact name, relationship and a valid phone number.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const data = {
        ...contactForm,
        name: contactForm.name.trim(),
        relationship: contactForm.relationship.trim(),
        phone: contactForm.phone.trim(),
        email: contactForm.email.trim(),
      };

      if (editingContact) {
        await updateEmergencyContact(
          patientId,
          editingContact.id,
          data
        );
      } else {
        await createEmergencyContact(patientId, data);
      }

      closeModal();
      onChanged();
    } catch (err) {
      console.error("Emergency contact save failed:", err);
      setError("Unable to save emergency contact. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAddress = async (address: PatientAddress) => {
    if (!window.confirm("Are you sure you want to delete this address?")) {
      return;
    }

    try {
      await deletePatientAddress(patientId, address.id);
      onChanged();
    } catch (err) {
      console.error("Address deletion failed:", err);
      window.alert("Unable to delete address. Please try again.");
    }
  };

  const handleDeleteContact = async (contact: EmergencyContact) => {
    if (
      !window.confirm(
        `Are you sure you want to delete ${contact.name} from emergency contacts?`
      )
    ) {
      return;
    }

    try {
      await deleteEmergencyContact(patientId, contact.id);
      onChanged();
    } catch (err) {
      console.error("Contact deletion failed:", err);
      window.alert("Unable to delete emergency contact. Please try again.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Addresses */}
      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-gray-800">Addresses</h2>
            <p className="text-sm text-gray-500">
              Manage patient residential and other addresses.
            </p>
          </div>

          <Button
            size="sm"
            leftIcon={<Plus size={15} />}
            onClick={() => openAddressForm()}
          >
            Add Address
          </Button>
        </div>

        {addresses.length === 0 ? (
          <p className="py-5 text-center text-sm text-gray-500">
            No addresses have been added.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {addresses.map((address) => (
              <div
                key={address.id}
                className="rounded-lg border border-gray-200 p-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MapPin size={18} className="text-green-700" />
                    <span className="font-semibold text-gray-800">
                      {address.address_type} Address
                    </span>
                  </div>

                  {address.is_primary && (
                    <StatusBadge variant="success">Primary</StatusBadge>
                  )}
                </div>

                <p className="mt-3 text-sm leading-6 text-gray-600">
                  {address.address_line_1}
                  {address.address_line_2 &&
                    `, ${address.address_line_2}`}
                  <br />
                  {address.city}, {address.state}
                  <br />
                  {address.postal_code}, {address.country}
                </p>

                <div className="mt-4 flex gap-2 border-t border-gray-100 pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Pencil size={14} />}
                    onClick={() => openAddressForm(address)}
                  >
                    Edit
                  </Button>

                  <Button
                    size="sm"
                    variant="danger"
                    leftIcon={<Trash2 size={14} />}
                    onClick={() => handleDeleteAddress(address)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Emergency contacts */}
      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold text-gray-800">
              Emergency Contacts
            </h2>
            <p className="text-sm text-gray-500">
              Manage people to contact in an emergency.
            </p>
          </div>

          <Button
            size="sm"
            leftIcon={<Plus size={15} />}
            onClick={() => openContactForm()}
          >
            Add Contact
          </Button>
        </div>

        {contacts.length === 0 ? (
          <p className="py-5 text-center text-sm text-gray-500">
            No emergency contacts have been added.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {contacts.map((contact) => (
              <div
                key={contact.id}
                className="rounded-lg border border-gray-200 p-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-gray-800">
                    {contact.name}
                  </h3>

                  {contact.is_primary && (
                    <StatusBadge variant="success">Primary</StatusBadge>
                  )}
                </div>

                <p className="mt-2 text-sm text-gray-600">
                  Relationship: {contact.relationship}
                </p>

                <p className="mt-2 flex items-center gap-2 text-sm text-gray-600">
                  <Phone size={15} />
                  {contact.phone}
                </p>

                {contact.email && (
                  <p className="mt-2 flex items-center gap-2 text-sm text-gray-600">
                    <Mail size={15} />
                    {contact.email}
                  </p>
                )}

                <div className="mt-4 flex gap-2 border-t border-gray-100 pt-3">
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Pencil size={14} />}
                    onClick={() => openContactForm(contact)}
                  >
                    Edit
                  </Button>

                  <Button
                    size="sm"
                    variant="danger"
                    leftIcon={<Trash2 size={14} />}
                    onClick={() => handleDeleteContact(contact)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add/edit modal */}
      {modalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-xl rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-800">
                {modalType === "address"
                  ? editingAddress
                    ? "Edit Address"
                    : "Add Address"
                  : editingContact
                    ? "Edit Emergency Contact"
                    : "Add Emergency Contact"}
              </h2>

              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            {modalType === "address" ? (
              <form onSubmit={handleAddressSubmit} className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Address Type *
                  </label>
                  <select
                    required
                    value={addressForm.address_type}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        address_type: e.target.value as PatientAddressData["address_type"],
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
                  >
                    <option value="HOME">Home</option>
                    <option value="WORK">Work</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Address Line 1 *
                  </label>
                  <input
                    required
                    value={addressForm.address_line_1}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        address_line_1: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Address Line 2
                  </label>
                  <input
                    value={addressForm.address_line_2}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        address_line_2: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      City *
                    </label>
                    <input
                      required
                      value={addressForm.city}
                      onChange={(e) =>
                        setAddressForm({
                          ...addressForm,
                          city: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      State *
                    </label>
                    <input
                      required
                      value={addressForm.state}
                      onChange={(e) =>
                        setAddressForm({
                          ...addressForm,
                          state: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      Postal Code *
                    </label>
                    <input
                      required
                      value={addressForm.postal_code}
                      onChange={(e) =>
                        setAddressForm({
                          ...addressForm,
                          postal_code: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium">
                      Country *
                    </label>
                    <input
                      required
                      value={addressForm.country}
                      onChange={(e) =>
                        setAddressForm({
                          ...addressForm,
                          country: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={addressForm.is_primary}
                    onChange={(e) =>
                      setAddressForm({
                        ...addressForm,
                        is_primary: e.target.checked,
                      })
                    }
                  />
                  Set as primary address
                </label>

                {error && (
                  <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {error}
                  </p>
                )}

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={closeModal}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" loading={saving}>
                    Save Address
                  </Button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleContactSubmit} className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Contact Name *
                  </label>
                  <input
                    required
                    value={contactForm.name}
                    onChange={(e) =>
                      setContactForm({
                        ...contactForm,
                        name: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Relationship *
                  </label>
                  <input
                    required
                    value={contactForm.relationship}
                    onChange={(e) =>
                      setContactForm({
                        ...contactForm,
                        relationship: e.target.value,
                      })
                    }
                    placeholder="Example: Father, Mother, Spouse"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Phone Number *
                  </label>
                  <input
                    required
                    type="tel"
                    value={contactForm.phone}
                    onChange={(e) =>
                      setContactForm({
                        ...contactForm,
                        phone: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={contactForm.email}
                    onChange={(e) =>
                      setContactForm({
                        ...contactForm,
                        email: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border border-gray-300 px-3 py-2.5"
                  />
                </div>

                <label className="flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={contactForm.is_primary}
                    onChange={(e) =>
                      setContactForm({
                        ...contactForm,
                        is_primary: e.target.checked,
                      })
                    }
                  />
                  Set as primary emergency contact
                </label>

                {error && (
                  <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                    {error}
                  </p>
                )}

                <div className="flex justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={closeModal}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" loading={saving}>
                    Save Contact
                  </Button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default PatientRelatedRecords;
