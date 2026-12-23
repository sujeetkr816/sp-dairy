
import { useCallback, useEffect, useState } from "react";

const API = "http://localhost:5000/api";

const CONFIG = {
  Riders: {
    type: "riders",
    title: "Rider Management",
    fields: [
      ["name", "Full Name", "text"],
      ["phone", "Mobile Number", "tel"],
      ["address", "Address", "text"],
      ["vehicleType", "Vehicle Type", "text"],
      ["vehicleNumber", "Vehicle Number", "text"],
      ["licenseNumber", "Driving Licence Number", "text"],
    ],
  },
  Employees: {
    type: "employees",
    title: "Employee Management",
    fields: [
      ["name", "Full Name", "text"],
      ["phone", "Mobile Number", "tel"],
      ["address", "Address", "text"],
      ["designation", "Designation", "text"],
      ["department", "Department", "text"],
      ["salary", "Monthly Salary (INR)", "number"],
    ],
  },
};

const EMPTY = {
  name: "",
  phone: "",
  address: "",
  vehicleType: "",
  vehicleNumber: "",
  licenseNumber: "",
  designation: "",
  department: "",
  salary: "",
};

function normalize(record) {
  return {
    ...record,
    vehicleType: record.vehicle_type || "",
    vehicleNumber: record.vehicle_number || "",
    licenseNumber: record.license_number || "",
    employeeCode: record.employee_code || "",
    status:
      String(record.status || "active").toLowerCase() === "inactive"
        ? "Inactive"
        : "Active",
    salary: record.salary ?? 0,
  };
}

async function apiRequest(url, options = {}) {
  let response;

  try {
    response = await fetch(url, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
      },
    });
  } catch {
    throw new Error(
      "PostgreSQL API connect nahi hua. Check karein ki npm run server chal raha hai."
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `Server error (${response.status})`);
  }

  return data;
}

export default function AdminPeople({ section = "Riders" }) {
  const config = CONFIG[section] || CONFIG.Riders;
  const apiType = config.type;

  const [records, setRecords] = useState([]);
  const [form, setForm] = useState({ ...EMPTY });
  const [editingId, setEditingId] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadRecords = useCallback(async () => {
    setLoading(true);

    try {
      const data = await apiRequest(`${API}/people/${apiType}`);
      setRecords(Array.isArray(data) ? data.map(normalize) : []);
      setError("");
    } catch (err) {
      console.error("People loading error:", err);
      setError(err.message || "Records load nahi hue.");
    } finally {
      setLoading(false);
    }
  }, [apiType]);

  useEffect(() => {
    loadRecords();
  }, [loadRecords]);

  const openAdd = () => {
    setForm({ ...EMPTY });
    setEditingId("");
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const openEdit = (record) => {
    const updatedForm = { ...EMPTY };

    config.fields.forEach(([key]) => {
      updatedForm[key] = record[key] ?? "";
    });

    setForm(updatedForm);
    setEditingId(record.id);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!form.name.trim() || !form.phone.trim()) {
      setError("Name aur mobile number zaroori hain.");
      return;
    }

    if (!/^[6-9]\d{9}$/.test(form.phone.trim())) {
      setError("Valid 10-digit mobile number enter karein.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const data = {};

      config.fields.forEach(([key]) => {
        data[key] =
          key === "salary"
            ? form.salary === ""
              ? 0
              : Number(form.salary)
            : String(form[key] ?? "").trim();
      });

      if (editingId) {
        await apiRequest(`${API}/people/${apiType}/${editingId}`, {
          method: "PUT",
          body: JSON.stringify(data),
        });
        setSuccess("Record updated successfully.");
      } else {
        await apiRequest(`${API}/people/${apiType}`, {
          method: "POST",
          body: JSON.stringify(data),
        });
        setSuccess("New record saved successfully in PostgreSQL.");
      }

      setForm({ ...EMPTY });
      setEditingId("");
      setShowForm(false);
      await loadRecords();
    } catch (err) {
      console.error("Save record error:", err);
      setError(err.message || "Record save nahi hua.");
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (record) => {
    const nextStatus =
      record.status === "Inactive" ? "active" : "inactive";

    setError("");
    setSuccess("");

    try {
      await apiRequest(`${API}/people/${apiType}/${record.id}`, {
        method: "PUT",
        body: JSON.stringify({ status: nextStatus }),
      });

      setSuccess(
        `${record.name} is now ${
          nextStatus === "active" ? "Active" : "Inactive"
        }.`
      );

      await loadRecords();
    } catch (err) {
      console.error("Status update error:", err);
      setError(err.message || "Status update nahi hua.");
    }
  };

  const filtered = records.filter((record) =>
    [
      record.name,
      record.phone,
      record.designation,
      record.vehicleNumber,
      record.employeeCode,
      record.department,
    ]
      .join(" ")
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <section className="people-module">
      <div className="people-heading">
        <div>
          <h2>{config.title}</h2>
          <p>
            Register, update and manage {section.toLowerCase()} records.
          </p>
        </div>

        <button className="people-primary-btn" onClick={openAdd}>
          + Add {section === "Riders" ? "Rider" : "Employee"}
        </button>
      </div>

      <div className="people-summary">
        <div>
          <span>Total Records</span>
          <strong>{records.length}</strong>
        </div>
        <div>
          <span>Active</span>
          <strong>
            {records.filter((r) => r.status === "Active").length}
          </strong>
        </div>
        <div>
          <span>Inactive</span>
          <strong>
            {records.filter((r) => r.status === "Inactive").length}
          </strong>
        </div>
      </div>

      {error && <div className="people-error">{error}</div>}
      {success && <div className="people-success">{success}</div>}

      {showForm && (
        <form className="people-form" onSubmit={handleSubmit}>
          <h3>
            {editingId
              ? "Edit Record"
              : `Register New ${
                  section === "Riders" ? "Rider" : "Employee"
                }`}
          </h3>

          <div className="people-form-grid">
            {config.fields.map(([key, label, type]) => (
              <label key={key}>
                {label}
                {key === "name" || key === "phone" ? " *" : ""}

                <input
                  type={type}
                  min={type === "number" ? "0" : undefined}
                  value={form[key] ?? ""}
                  required={key === "name" || key === "phone"}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      [key]: event.target.value,
                    }))
                  }
                />
              </label>
            ))}
          </div>

          <div className="people-form-actions">
            <button
              type="button"
              className="people-cancel-btn"
              onClick={() => setShowForm(false)}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="people-primary-btn"
              disabled={saving}
            >
              {saving
                ? "Saving..."
                : editingId
                  ? "Update Record"
                  : "Save Record"}
            </button>
          </div>
        </form>
      )}

      <div className="people-list-card">
        <div className="people-list-heading">
          <h3>All {section}</h3>

          <input
            placeholder="Search name, mobile or details..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        {loading ? (
          <p className="people-empty">Loading records...</p>
        ) : filtered.length === 0 ? (
          <p className="people-empty">
            No records found. Add your first{" "}
            {section === "Riders" ? "rider" : "employee"}.
          </p>
        ) : (
          <div className="people-table-wrap">
            <table className="people-table">
              <thead>
                <tr>
                  <th>Name / Code</th>
                  <th>Mobile</th>
                  <th>
                    {section === "Riders" ? "Vehicle" : "Designation"}
                  </th>
                  <th>
                    {section === "Riders" ? "Vehicle Number" : "Salary"}
                  </th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map((record) => (
                  <tr key={record.id}>
                    <td>
                      <strong>{record.name}</strong>
                      {record.employeeCode && (
                        <small>{record.employeeCode}</small>
                      )}
                    </td>

                    <td>{record.phone}</td>

                    <td>
                      {section === "Riders"
                        ? record.vehicleType || "-"
                        : record.designation || "-"}
                    </td>

                    <td>
                      {section === "Riders"
                        ? record.vehicleNumber || "-"
                        : `Rs. ${record.salary || 0}`}
                    </td>

                    <td>
                      <span
                        className={`people-status ${
                          record.status === "Inactive"
                            ? "inactive"
                            : "active"
                        }`}
                      >
                        {record.status}
                      </span>
                    </td>

                    <td>
                      <div className="people-actions">
                        <button onClick={() => openEdit(record)}>
                          Edit
                        </button>

                        <button onClick={() => toggleStatus(record)}>
                          {record.status === "Inactive"
                            ? "Activate"
                            : "Deactivate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
