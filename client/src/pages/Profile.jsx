import { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import { toast } from "react-toastify";
import Navbar from "../components/Navbar";
import DoctorProfileFields from "../components/DoctorProfileFields";
import { emptyDoctorProfile, doctorProfileFrom, doctorProfilePayload } from "../utils/doctorSchedule";

const Profile = () => {
  const { user } = useAuth();
  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState({});
  const [passwordData, setPasswordData] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [loading, setLoading] = useState(false);
  const [pwLoading, setPwLoading] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [docProfile, setDocProfile] = useState(emptyDoctorProfile());
  const fileInputRef = useRef();

  const fetchProfile = async () => {
    try {
      const res = await api.get("/auth/me");
      setProfile(res.data);
      setFormData({
        name: res.data.name || "",
        phone: res.data.phone || "",
        age: res.data.age || "",
        gender: res.data.gender || "",
        address: res.data.address || "",
        specialization: res.data.specialization || "",
        experience: res.data.experience || "",
        fees: res.data.fees || "",
      });
      setDocProfile(doctorProfileFrom(res.data));
    } catch (error) {
      toast.error("Failed to load profile");
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });
  const handlePasswordChange = (e) => setPasswordData({ ...passwordData, [e.target.name]: e.target.value });

  const handlePhotoClick = () => fileInputRef.current.click();

  const handlePhotoChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.size > 3 * 1024 * 1024) {
      toast.error("Image must be smaller than 3MB");
      return;
    }

    const formDataPhoto = new FormData();
    formDataPhoto.append("photo", file);

    setUploadingPhoto(true);
    try {
      const res = await api.post("/auth/upload-photo", formDataPhoto, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setProfile((prev) => ({ ...prev, profilePhoto: res.data.profilePhoto }));
      toast.success("Profile photo updated!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to upload photo");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const body = profile?.role === "doctor" ? { ...formData, ...doctorProfilePayload(docProfile) } : formData;
      const res = await api.put("/auth/me", body);
      if (res.data?.role === "doctor") setDocProfile(doctorProfileFrom(res.data));
      setProfile(res.data);
      toast.success("Profile updated successfully!");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update profile");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast.error("New password and confirm password do not match");
      return;
    }
    setPwLoading(true);
    try {
      const res = await api.put("/auth/change-password", {
        currentPassword: passwordData.currentPassword,
        newPassword: passwordData.newPassword,
      });
      // Server purane login token band kar deta hai, naya token save karo
      if (res.data?.token) localStorage.setItem("token", res.data.token);
      toast.success("Password changed successfully!");
      setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to change password");
    } finally {
      setPwLoading(false);
    }
  };

  if (!profile) {
    return (
      <>
        <Navbar />
        <div className="container mt-4"><p>Loading...</p></div>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <div className="container mt-4 mb-5">
        <h3 className="mb-4">My Profile</h3>

        <div className="card shadow-sm p-4 mb-4">
          <div className="d-flex justify-content-between align-items-center flex-wrap gap-3">
            <div className="d-flex align-items-center gap-3">
              <div className="position-relative" style={{ cursor: "pointer" }} onClick={handlePhotoClick}>
                {profile.profilePhoto ? (
                  <img
                    src={profile.profilePhoto}
                    alt="Profile"
                    className="rounded-circle"
                    style={{ width: "80px", height: "80px", objectFit: "cover", border: "3px solid #0b7f7a" }}
                  />
                ) : (
                  <div
                    className="rounded-circle d-flex align-items-center justify-content-center text-white fw-bold"
                    style={{ width: "80px", height: "80px", background: "linear-gradient(135deg, #0b7f7a, #6f42c1)", fontSize: "1.8rem" }}
                  >
                    {profile.name?.charAt(0) || "U"}
                  </div>
                )}
                <div
                  className="position-absolute bottom-0 end-0 bg-primary rounded-circle d-flex align-items-center justify-content-center"
                  style={{ width: "26px", height: "26px", fontSize: "0.8rem" }}
                >
                  📷
                </div>
                {uploadingPhoto && (
                  <div className="position-absolute top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center bg-dark bg-opacity-50 rounded-circle">
                    <span className="spinner-border spinner-border-sm text-white" />
                  </div>
                )}
              </div>
              <input
                type="file"
                ref={fileInputRef}
                className="d-none"
                accept="image/png, image/jpeg, image/webp"
                onChange={handlePhotoChange}
              />
              <div>
                <h5 className="mb-1">{profile.name}</h5>
                <p className="text-muted mb-1">{profile.email}</p>
                <span className="badge bg-primary text-capitalize">{profile.role}</span>
              </div>
            </div>
            <div className="text-end">
              <p className="mb-0 text-muted small">Hospital ID</p>
              <h5 className="mb-0">{profile.hospitalId || "N/A"}</h5>
            </div>
          </div>
          <p className="text-muted small mt-2 mb-0">Click your photo to upload a new one (max 3MB)</p>
        </div>

        <div className="row g-4">
          <div className="col-md-7">
            <div className="card shadow-sm p-4">
              <h5 className="mb-3">Edit Profile Details</h5>
              <form onSubmit={handleProfileSubmit}>
                <div className="mb-3">
                  <label className="form-label">Full Name</label>
                  <input type="text" name="name" className="form-control" value={formData.name} onChange={handleChange} required />
                </div>
                <div className="mb-3">
                  <label className="form-label">Email (cannot be changed)</label>
                  <input type="email" className="form-control" value={profile.email} disabled />
                </div>
                <div className="mb-3">
                  <label className="form-label">Phone Number</label>
                  <input type="tel" name="phone" className="form-control" value={formData.phone} onChange={handleChange} maxLength={10} />
                </div>

                {profile.role === "patient" && (
                  <div className="row">
                    <div className="col mb-3">
                      <label className="form-label">Age</label>
                      <input type="number" name="age" className="form-control" value={formData.age} onChange={handleChange} />
                    </div>
                    <div className="col mb-3">
                      <label className="form-label">Gender</label>
                      <select name="gender" className="form-select" value={formData.gender} onChange={handleChange}>
                        <option value="">Select</option>
                        <option value="male">Male</option>
                        <option value="female">Female</option>
                        <option value="other">Other</option>
                      </select>
                    </div>
                  </div>
                )}

                {profile.role === "patient" && (
                  <div className="mb-3">
                    <label className="form-label">Address</label>
                    <input type="text" name="address" className="form-control" value={formData.address} onChange={handleChange} />
                  </div>
                )}

                {profile.role === "doctor" && (
                  <>
                    <div className="mb-3">
                      <label className="form-label">Specialization</label>
                      <input type="text" name="specialization" className="form-control" value={formData.specialization} onChange={handleChange} />
                    </div>
                    <div className="row">
                      <div className="col mb-3">
                        <label className="form-label">Experience (yrs)</label>
                        <input type="number" name="experience" className="form-control" value={formData.experience} onChange={handleChange} />
                      </div>
                      <div className="col mb-3">
                        <label className="form-label">Fees (₹)</label>
                        <input type="number" name="fees" className="form-control" value={formData.fees} onChange={handleChange} />
                      </div>
                    </div>
                    <h6 className="mt-4 mb-1">Your page on the hospital website</h6>
                    <p className="small text-muted">Patients see this on the Doctors page and on your profile page.</p>
                    <div className="mb-3">
                      <DoctorProfileFields value={docProfile} onChange={setDocProfile} />
                    </div>
                  </>
                )}

                <button type="submit" className="btn btn-primary" disabled={loading}>
                  {loading ? "Saving..." : "Save Changes"}
                </button>
              </form>
            </div>
          </div>

          <div className="col-md-5">
            <div className="card shadow-sm p-4">
              <h5 className="mb-3">Change Password</h5>
              <form onSubmit={handlePasswordSubmit}>
                <div className="mb-3">
                  <label className="form-label">Current Password</label>
                  <input
                    type="password"
                    name="currentPassword"
                    className="form-control"
                    value={passwordData.currentPassword}
                    onChange={handlePasswordChange}
                    required
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">New Password</label>
                  <input
                    type="password"
                    name="newPassword"
                    className="form-control"
                    value={passwordData.newPassword}
                    onChange={handlePasswordChange}
                    required
                    minLength={8}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label">Confirm New Password</label>
                  <input
                    type="password"
                    name="confirmPassword"
                    className="form-control"
                    value={passwordData.confirmPassword}
                    onChange={handlePasswordChange}
                    required
                    minLength={8}
                  />
                </div>
                <button type="submit" className="btn btn-warning" disabled={pwLoading}>
                  {pwLoading ? "Updating..." : "Change Password"}
                </button>
              </form>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default Profile;